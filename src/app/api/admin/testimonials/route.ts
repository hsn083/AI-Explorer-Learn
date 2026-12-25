import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { testimonialSchema } from "@/lib/testimonials";
import { Testimonial } from "@/models";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  await dbConnect();
  const items = await Testimonial.find().sort({ order: 1, createdAt: -1 }).lean();
  return NextResponse.json({ success: true, items });
}

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  try {
    await dbConnect();
    const input = testimonialSchema.parse(await req.json());
    const item = await Testimonial.create(input);
    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid testimonial." }, { status: 400 });
    }
    console.error("Create testimonial error:", error);
    return NextResponse.json({ error: "Could not create testimonial." }, { status: 500 });
  }
}
