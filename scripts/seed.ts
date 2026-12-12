/* Run with: npm run seed  (needs MONGODB_URI, loaded from .env.local) */
import fs from "fs";
import path from "path";
import mongoose from "mongoose";

// Minimal .env.local loader (tsx doesn't load it automatically)
for (const file of [".env.local", ".env"]) {
  const p = path.join(process.cwd(), file);
  if (!fs.existsSync(p)) continue;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

import { User, Role, Category, Course, Package, Wallet } from "../src/models";
import { CATEGORIES, COURSES, PACKAGES } from "../src/lib/catalog";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/ai_explorer";

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  await Promise.all([
    User.deleteMany({}),
    Role.deleteMany({}),
    Category.deleteMany({}),
    Course.deleteMany({}),
    Package.deleteMany({}),
    Wallet.deleteMany({}),
  ]);

  await Role.create([
    { name: "student", description: "Learner", permissions: ["view_courses", "enroll", "view_dashboard"], isSystemRole: true },
    { name: "instructor", description: "Course author", permissions: ["view_courses", "create_courses"], isSystemRole: true },
    { name: "affiliate", description: "Affiliate partner", permissions: ["view_affiliate_dashboard"], isSystemRole: true },
    { name: "admin", description: "Administrator", permissions: ["manage_all"], isSystemRole: true },
    { name: "super_admin", description: "Super administrator", permissions: ["manage_all"], isSystemRole: true },
  ]);

  // NOTE: pass plain passwords - the User model hashes them in its pre-save hook.
  const admin = await User.create({
    name: "System Administrator",
    email: process.env.ADMIN_EMAIL || "admin@aiexplorer.website",
    password: process.env.ADMIN_PASSWORD || "Admin@123",
    role: "super_admin",
    isEmailVerified: true,
  });
  const instructor = await User.create({
    name: "Sarah Ahmed",
    email: "instructor@aiexplorer.website",
    password: "Instructor@123",
    role: "instructor",
    isEmailVerified: true,
  });
  await Wallet.create([{ user: admin._id }, { user: instructor._id }]);

  const cats = await Category.create(CATEGORIES.map((c, i) => ({ ...c, sortOrder: i + 1 })));
  const catByName = new Map(cats.map((c) => [c.name, c._id]));

  await Course.create(
    COURSES.map((c, i) => ({
      title: c.title,
      slug: c.slug,
      description: c.description,
      shortDescription: c.description.split(".")[0],
      thumbnail: c.thumbnail,
      category: catByName.get(c.category),
      instructor: instructor._id,
      level: c.level,
      language: "English",
      duration: c.duration,
      price: c.price,
      isPublished: true,
      isFeatured: i < 3,
      totalLessons: c.lessons,
      totalModules: Math.ceil(c.lessons / 6),
      averageRating: c.rating,
      totalEnrollments: c.students,
    }))
  );

  await Package.create(
    PACKAGES.map((p, i) => ({
      name: p.name,
      slug: p.slug,
      description: p.description,
      shortDescription: `${p.courses.length} courses, lifetime access.`,
      image: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=800",
      price: p.price,
      currency: "PKR",
      includedCourses: p.courses,
      features: [`${p.courses.length} Courses`, ...p.features],
      accessDuration: "Lifetime",
      affiliateEligible: p.affiliateEligible,
      affiliateCommissionRate: p.affiliateEligible ? 30 : undefined,
      isPublished: true,
      isFeatured: i === 1,
    }))
  );

  console.log("Seed completed!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
