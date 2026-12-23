import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Notification, Order, Payment, PaymentMethod } from "@/models";
import { CloudinaryConfigurationError, CloudinaryUploadError, deleteCloudinaryImage, uploadPaymentProof } from "@/lib/cloudinary";
import { ImageUploadValidationError, validateImageFile } from "@/lib/image-uploads";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;

  let uploadedProof: { publicId: string; secureUrl: string } | undefined;
  let proofMimeType: string | undefined;
  let paymentId: string | undefined;
  try {
    await dbConnect();
    const form = await req.formData();
    const orderReference = String(form.get("orderReference") || "").trim();
    const methodSlug = String(form.get("paymentMethod") || "").trim();
    const transactionId = String(form.get("transactionId") || "").trim();
    const studentNote = String(form.get("studentNote") || "").trim();
    const proofValue = form.get("proof");
    const proofFile =
      proofValue && typeof proofValue !== "string" && "arrayBuffer" in proofValue
        ? (proofValue as File)
        : null;

    if (!orderReference || !methodSlug) {
      return NextResponse.json({ error: "Order reference and payment method are required." }, { status: 400 });
    }
    if (transactionId && (transactionId.length < 3 || transactionId.length > 120)) {
      return NextResponse.json({ error: "Transaction ID must be between 3 and 120 characters." }, { status: 400 });
    }
    if (studentNote.length > 1000) {
      return NextResponse.json({ error: "Note must be 1000 characters or fewer." }, { status: 400 });
    }
    if (!transactionId && (!proofFile || proofFile.size === 0)) {
      return NextResponse.json({ error: "Provide a transaction ID or payment screenshot." }, { status: 400 });
    }

    const order = await Order.findOne({
      user: auth.user._id,
      $or: [{ orderNumber: orderReference }, { invoiceNumber: orderReference }],
    });
    if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
    if (!order.package && order.deletedCourseSnapshot) {
      return NextResponse.json({ error: "This course was permanently deleted, so its historical order cannot accept new payment submissions." }, { status: 409 });
    }
    if (!order.package && order.course && !await Course.exists({ _id: order.course, isDeletionPending: { $ne: true } })) {
      return NextResponse.json({ error: "This course is no longer available for payment submission." }, { status: 409 });
    }
    if (!["pending", "rejected"].includes(order.status)) {
      return NextResponse.json({ error: "This order is not awaiting payment verification." }, { status: 409 });
    }

    const method = await PaymentMethod.findOne({ slug: methodSlug, enabled: true }).select("slug");
    if (!method) return NextResponse.json({ error: "That payment method is unavailable." }, { status: 400 });
    const existingPending = await Payment.exists({ order: order._id, status: "pending" });
    if (existingPending) {
      return NextResponse.json({ error: "A payment submission for this order is already awaiting review." }, { status: 409 });
    }
    if (transactionId && await Payment.exists({ transactionId, status: { $in: ["pending", "approved"] } })) {
      return NextResponse.json({ error: "This transaction ID has already been submitted." }, { status: 409 });
    }

    if (proofFile && proofFile.size > 0) {
      const validatedImage = await validateImageFile(proofFile);
      uploadedProof = await uploadPaymentProof(
        validatedImage.buffer,
        String(auth.user._id),
        String(order._id)
      );
      proofMimeType = validatedImage.mimeType;
    }

    const payment = await Payment.create({
      order: order._id,
      user: auth.user._id,
      amount: order.amount,
      currency: order.currency,
      method: method.slug,
      status: "pending",
      transactionId: transactionId || undefined,
      proofPublicId: uploadedProof?.publicId,
      proofUrl: uploadedProof?.secureUrl,
      proofMimeType,
      studentNote: studentNote || undefined,
    });
    paymentId = payment._id.toString();

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      {
        $set: {
          status: "pending_verification",
          paymentMethod: method.slug,
          ...(transactionId ? { transactionId } : {}),
          ...(uploadedProof ? {
            paymentProof: uploadedProof.publicId,
            paymentProofPublicId: uploadedProof.publicId,
            paymentProofUrl: uploadedProof.secureUrl,
          } : {}),
          ...(studentNote ? { studentNote } : {}),
        },
        $unset: {
          ...(!transactionId ? { transactionId: 1 } : {}),
          ...(!uploadedProof ? {
            paymentProof: 1,
            paymentProofPublicId: 1,
            paymentProofUrl: 1,
          } : {}),
          ...(!studentNote ? { studentNote: 1 } : {}),
          rejectionReason: 1,
        },
      },
      { new: true, runValidators: true }
    );
    if (!updatedOrder) {
      await payment.deleteOne();
      paymentId = undefined;
      if (uploadedProof) {
        try {
          await deleteCloudinaryImage(uploadedProof.publicId);
          uploadedProof = undefined;
        } catch (cleanupError) {
          console.error("Could not remove unreferenced payment proof:", cleanupError);
        }
      }
      return NextResponse.json({ error: "This order is no longer available for payment submission." }, { status: 409 });
    }

    try {
      await Notification.create({
        user: auth.user._id,
        type: "payment_submitted",
        title: "Payment submitted",
        message: `Payment proof for order ${order.orderNumber || order.invoiceNumber} is awaiting verification.`,
        actionUrl: "/student/orders",
        data: { orderId: String(order._id), paymentId: String(payment._id) },
      });
    } catch (notificationError) {
      console.error("Payment submitted notification error:", notificationError);
    }

    return NextResponse.json({
      success: true,
      message: "Payment submitted successfully. Awaiting admin verification.",
      orderNumber: order.orderNumber || order.invoiceNumber,
      amount: order.amount,
      paymentId: payment._id,
      status: updatedOrder.status,
    }, { status: 201 });
  } catch (error) {
    if (paymentId) await Payment.deleteOne({ _id: paymentId });
    if (uploadedProof) {
      try {
        await deleteCloudinaryImage(uploadedProof.publicId);
      } catch (cleanupError) {
        console.error("Could not remove unreferenced payment proof:", cleanupError);
      }
    }
    if ((error as { code?: number }).code === 11000) {
      return NextResponse.json({ error: "A payment submission for this order is already awaiting review." }, { status: 409 });
    }
    if (error instanceof ImageUploadValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof CloudinaryConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof CloudinaryUploadError) {
      console.error("Cloudinary payment proof upload failed:", error.cause);
      return NextResponse.json({ error: "Cloudinary could not store the payment screenshot. Check the server credentials and try again." }, { status: 502 });
    }
    console.error("Payment submission error:", error);
    return NextResponse.json({ error: "Could not submit the payment proof." }, { status: 500 });
  }
}
