import { NextResponse } from "next/server";
import { z } from "zod";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resetSelectedOperationalData, ResetDataError } from "@/lib/admin-data-reset";
import { RESET_DATA_CATEGORY_IDS } from "@/lib/reset-data-categories";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const resetSchema = z.object({
  categories: z.array(z.enum(RESET_DATA_CATEGORY_IDS)).min(1).max(RESET_DATA_CATEGORY_IDS.length).refine(
    (categories) => new Set(categories).size === categories.length,
    "Duplicate reset categories are not allowed."
  ),
  confirmation: z.literal("RESET DATA"),
}).strict();

export async function POST(req: Request) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;

  try {
    const input = resetSchema.parse(await req.json());
    await dbConnect();
    await resetSelectedOperationalData({
      adminId: auth.user._id,
      categories: input.categories,
      request: req,
    });
    const response = NextResponse.json({
      success: true,
      message: "Selected data reset successfully.",
    });
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Select valid reset categories." }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The reset request was not valid JSON." }, { status: 400 });
    }
    if (error instanceof ResetDataError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Selected operational data reset failed:", error);
    return NextResponse.json({ error: "Selected data could not be reset. Review the audit log or contact support." }, { status: 500 });
  }
}
