import crypto from "crypto";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Course, Order, Package } from "@/models";
import { z } from "zod";

const createOrderSchema = z
  .object({
    courseSlug: z.string().min(1).optional(),
    packageSlug: z.string().min(1).optional(),
  })
  .strict();

function createOrderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `AE-${date}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function POST(req: Request) {
  const auth = await requireUser(["student"]);
  if (auth.error) return auth.error;

  try {
    await dbConnect();
    const body = createOrderSchema.parse(await req.json());
    if (body.courseSlug) {
      return NextResponse.json(
        { error: "Individual course purchases are unavailable. Please choose a package." },
        { status: 400 }
      );
    }
    if (!body.packageSlug) {
      return NextResponse.json({ error: "Choose a package to continue." }, { status: 400 });
    }
    const orderNumber = createOrderNumber();
    const pkg = await Package.findOne({ slug: body.packageSlug, isPublished: true })
      .select("_id price discountedPrice name currency includedCourses");
    if (!pkg) return NextResponse.json({ error: "Package not found or unavailable." }, { status: 404 });
    const refs = pkg.includedCourses || [];
    const ids = refs.filter((ref) => /^[a-f\d]{24}$/i.test(ref));
    const slugs = refs.filter((ref) => !/^[a-f\d]{24}$/i.test(ref));
    if (await Course.exists({
      $and: [
        { $or: [{ isArchived: true }, { isDeletionPending: true }] },
        { $or: [{ slug: { $in: slugs } }, { _id: { $in: ids } }] },
      ],
    })) {
      return NextResponse.json({ error: "This package includes an unavailable course and is unavailable for new purchases." }, { status: 409 });
    }
    const order = await Order.create({
      user: auth.user._id,
      itemType: "PACKAGE",
      package: pkg._id,
      amount: pkg.discountedPrice ?? pkg.price,
      currency: pkg.currency || "PKR",
      status: "pending",
      orderNumber,
      invoiceNumber: orderNumber,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order._id,
        orderNumber,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
      },
      student: { name: auth.user.name, email: auth.user.email },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid purchase." }, { status: 400 });
    }
    console.error("Create order error:", error);
    return NextResponse.json({ error: "Could not create the order." }, { status: 500 });
  }
}
