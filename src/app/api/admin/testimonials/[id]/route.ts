import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { testimonialSchema } from "@/lib/testimonials";
import { Testimonial } from "@/models";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = testimonialSchema.parse(await req.json());
    const item = await Testimonial.findByIdAndUpdate(params.id, { $set: input }, { new: true, runValidators: true }).lean();
    if (!item) return NextResponse.json({ error: "Testimonial not found." }, { status: 404 });
    return NextResponse.json({ success: true, item });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid testimonial." }, { status: 400 });
    }
    console.error("Update testimonial error:", error);
    return NextResponse.json({ error: "Could not update testimonial." }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const item = await Testimonial.findByIdAndDelete(params.id);
  if (!item) return NextResponse.json({ error: "Testimonial not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
