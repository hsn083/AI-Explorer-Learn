import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Affiliate, Category, Commission, User, Wallet, WithdrawalRequest } from "@/models";

export const dynamic = "force-dynamic";

const models: Record<string, any> = {
  categories: Category,
  affiliates: Affiliate,
  commissions: Commission,
  wallets: Wallet,
  withdrawals: WithdrawalRequest,
  students: User,
  instructors: User,
};

export async function GET(req: Request, { params }: { params: { resource: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  const Model = models[params.resource];
  if (!Model) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || 20)));
  const search = searchParams.get("search")?.trim();
  const query: Record<string, unknown> = {};
  if (params.resource === "students") {
    query.role = "student";
    query.isDeleted = { $ne: true };
  }
  if (params.resource === "instructors") query.role = "instructor";
  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    if (params.resource === "students" || params.resource === "instructors") query.$or = [{ name: regex }, { email: regex }];
    else if (params.resource === "categories") query.$or = [{ name: regex }, { slug: regex }];
    else if (params.resource === "commissions") query["deletedCourseSnapshot.title"] = regex;
  }
  const findQuery = Model.find(query).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
  if (params.resource === "students" || params.resource === "instructors") {
    findQuery.select("-password -emailVerificationToken -emailVerificationExpires -passwordResetToken -passwordResetExpires");
  }
  if (params.resource === "commissions") findQuery.populate("affiliate", "name email").populate("order", "orderNumber amount").populate("course", "title").populate("package", "name");
  if (params.resource === "withdrawals") findQuery.populate("user", "name email").populate("wallet", "availableBalance pendingBalance");
  const [items, total] = await Promise.all([
    findQuery.lean(),
    Model.countDocuments(query),
  ]);
  const response = NextResponse.json({ success: true, items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  if (["withdrawals", "commissions", "wallets"].includes(params.resource)) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }
  return response;
}

export async function POST(req: Request, { params }: { params: { resource: string } }) {
  const auth = await requireUser(["admin", "super_admin"]);
  if (auth.error) return auth.error;
  const Model = models[params.resource];
  if (!Model) return NextResponse.json({ error: "Unknown resource." }, { status: 404 });
  try {
    await dbConnect();
    const body = await req.json();
    if (params.resource === "categories") body.slug = String(body.slug || body.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (params.resource === "instructors") {
      body.role = "instructor";
      body.isActive = body.isActive !== false;
      body.password = body.password || `Instructor@${Math.random().toString(36).slice(-10)}`;
      body.email = String(body.email || "").trim().toLowerCase();
      if (typeof body.expertise === "string") body.expertise = body.expertise.split(",").map((value: string) => value.trim()).filter(Boolean);
      if (typeof body.certificates === "string") body.certificates = body.certificates.split("\n").map((value: string) => value.trim()).filter(Boolean);
      if (typeof body.qualifications === "string") body.qualifications = body.qualifications.split("\n").map((value: string) => value.trim()).filter(Boolean);
      if (Array.isArray(body.certificateImages)) body.certificateImages = body.certificateImages.filter((value: unknown) => typeof value === "string" && /^https?:\/\//i.test(value.trim())).map((value: string) => value.trim());
    }
    const item = await Model.create(body);
    if (params.resource === "instructors") {
      const safeItem = await User.findById(item._id)
        .select("-password -emailVerificationToken -emailVerificationExpires -passwordResetToken -passwordResetExpires")
        .lean();
      return NextResponse.json({ success: true, item: safeItem }, { status: 201 });
    }
    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error: any) {
    if (error?.code === 11000) return NextResponse.json({ error: "This value already exists." }, { status: 409 });
    console.error(`Create ${params.resource} error:`, error);
    return NextResponse.json({ error: "Could not create record." }, { status: 400 });
  }
}
