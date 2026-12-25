import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  Check,
  GraduationCap,
  Laptop,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { PageShell } from "@/components/layout/PageShell";
import { formatPrice } from "@/lib/catalog-helpers";
import dbConnect from "@/lib/db";
import { getSettings } from "@/lib/settings";
import type { Metadata } from "next";
import { GOOGLE_SITE_VERIFICATION_CODE, SITE_URL } from "@/lib/site-url";
import { Course, Lesson, Package, Testimonial, User } from "@/models";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings(["seoTitle", "seoDescription", "seoKeywords", "openGraphImage", "googleVerificationCode"]);
  const title = typeof settings.seoTitle === "string" && settings.seoTitle.trim()
    ? settings.seoTitle.trim()
    : "AI Explorer | Practical Online Courses in Pakistan";
  const description = typeof settings.seoDescription === "string" && settings.seoDescription.trim()
    ? settings.seoDescription.trim().slice(0, 320)
    : "Learn practical AI, design, video editing, digital marketing, and web development skills with flexible online courses from AI Explorer.";
  const keywords = typeof settings.seoKeywords === "string"
    ? settings.seoKeywords.split(",").map((keyword) => keyword.trim()).filter(Boolean)
    : [];
  const openGraphImage = typeof settings.openGraphImage === "string" && settings.openGraphImage.trim()
    ? settings.openGraphImage.trim()
    : undefined;
  const verificationCode = typeof settings.googleVerificationCode === "string" && settings.googleVerificationCode.trim()
    ? settings.googleVerificationCode.trim()
    : GOOGLE_SITE_VERIFICATION_CODE;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: "/" },
    ...(verificationCode ? { verification: { google: verificationCode } } : {}),
    openGraph: {
      title,
      description,
      type: "website",
      url: SITE_URL,
      siteName: "AI Explorer",
      ...(openGraphImage ? { images: [openGraphImage] } : {}),
    },
    twitter: {
      card: openGraphImage ? "summary_large_image" : "summary",
      title,
      description,
      ...(openGraphImage ? { images: [openGraphImage] } : {}),
    },
  };
}

const steps = [
  {
    title: "Learn",
    description: "Build practical, in-demand skills with lessons made for real-world work.",
    icon: BookOpen,
  },
  {
    title: "Put it into practice",
    description: "Follow along, work at your own pace, and turn new knowledge into experience.",
    icon: Laptop,
  },
  {
    title: "Grow your career",
    description: "Use your skills to pursue new projects, clients, and opportunities.",
    icon: BriefcaseBusiness,
  },
];

const faqs = [
  {
    question: "What is AI Explorer?",
    answer:
      "AI Explorer is an online learning platform offering practical courses in digital skills, creative work, and online business.",
  },
  {
    question: "How do I get started with a course?",
    answer:
      "Browse the course catalog, choose a course that interests you, and follow the enrollment steps on its page.",
  },
  {
    question: "What is included in a learning package?",
    answer:
      "Each package bundles a selection of courses with the access and support features listed on its details page.",
  },
  {
    question: "Can I learn at my own pace?",
    answer:
      "Yes. Courses are online, so you can work through the lessons at a pace that suits your schedule.",
  },
];

export default async function HomePage() {
  await dbConnect();
  const [courseRecords, packages, instructorRecords, testimonialRecords] = await Promise.all([
    Course.find({
      isPublished: true,
      isArchived: { $ne: true },
      isDeletionPending: { $ne: true },
      $or: [{ visibility: "public" }, { visibility: { $exists: false } }],
    })
      .sort({ isFeatured: -1, totalEnrollments: -1, createdAt: -1 })
      .limit(4)
      .select("_id slug title thumbnail category instructor totalLessons averageRating totalEnrollments isFeatured createdAt")
      .populate<{ category: { name: string } | null }>("category", "name")
      .populate<{ instructor: { _id: string; name: string; profileImage?: string; biography?: string; expertise?: string[]; qualifications?: string[]; certificateImages?: string[] } | null }>("instructor", "name profileImage biography expertise qualifications certificateImages")
      .lean(),
    Package.find({ isPublished: true }).sort({ isFeatured: -1, createdAt: -1 }).lean(),
    User.find({ role: "instructor", isActive: true, isSuspended: false })
      .select("_id name profileImage biography expertise qualifications certificateImages")
      .sort({ name: 1 })
      .limit(4)
      .lean(),
    Testimonial.find({ isPublished: true })
      .sort({ order: 1, createdAt: -1 })
      .limit(6)
      .select("_id name designation quote rating mediaType mediaUrl")
      .lean(),
  ]);
  const lessonCounts = await Lesson.aggregate([
    { $match: { course: { $in: courseRecords.map((course) => course._id) }, isPublished: true } },
    { $group: { _id: "$course", count: { $sum: 1 } } },
  ]);
  const lessonCountByCourse = new Map(lessonCounts.map((item) => [String(item._id), item.count]));
  const courses = courseRecords.map((course) => ({
    ...course,
    category: course.category?.name || "Course",
    instructor: course.instructor?.name || "AI Explorer",
    lessons: lessonCountByCourse.get(String(course._id)) || 0,
    rating: course.averageRating || 0,
  }));
  const instructors = instructorRecords;
  const testimonials = testimonialRecords.map((testimonial) => ({
    ...testimonial,
    _id: String(testimonial._id),
    mediaType: testimonial.mediaType as "image" | "video",
  }));
  const stats = [
    { value: "90+", label: "Students", icon: Users },
    { value: "6+", label: "Available courses", icon: BookOpen },
    { value: "6+", label: "Instructors", icon: GraduationCap },
    { value: "90+", label: "Certificates issued", icon: Star },
  ];
  return (
    <PageShell>
      <div className="home-page">
        <section className="home-hero">
          <div className="home-hero-inner">
            <div className="hero-copy">
              <span className="eyebrow"><GraduationCap size={17} /> Learn Without Limits</span>
              <h1>
                Your Journey to
                <br />
                <span className="hero-accent-word">Success<svg viewBox="0 0 170 15" aria-hidden="true"><path d="M3 10C46 1 112 1 167 9" /></svg></span>{" "}
                <span className="hero-heading-ending">Starts Here.</span>
              </h1>
              <p className="hero-description">
                Explore expert-led courses, build new skills, and achieve your goals with AI Explorer.
              </p>
              <div className="hero-actions">
                <Link href="/courses" className="home-button home-button-primary">
                  Explore Courses <ArrowRight size={17} />
                </Link>
                <Link href="/packages" className="home-button home-button-light">
                  View learning packages
                </Link>
              </div>
            </div>

            <div className="hero-visual">
              <picture>
                <source media="(max-width: 640px)" srcSet="/mobile%20hero.png" />
                <Image
                  src="/hero.png"
                  alt="Student learning online with AI Explorer"
                  width={1536}
                  height={1024}
                  sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 690px"
                  priority
                />
              </picture>
            </div>
            <div className="hero-proof">
              <span><BookOpen size={17} /> Expert Instructors</span>
              <span><Laptop size={17} /> Flexible Learning</span>
              <span><BriefcaseBusiness size={17} /> Better Career</span>
            </div>
          </div>
        </section>

        <section className="home-stats" aria-label="AI Explorer at a glance">
          <div className="home-stats-inner">
            {stats.map(({ value, label, icon: Icon }) => (
              <div className="stat-card" key={label}>
                <span className="stat-icon"><Icon size={22} /></span>
                <span className="stat-copy"><strong>{value}</strong><small>{label}</small></span>
              </div>
            ))}
          </div>
        </section>

        <section className="home-section packages-section" id="packages">
          <div className="section-heading">
            <span className="eyebrow">A smarter way to learn</span>
            <h2>Learning packages</h2>
            <p>Find a bundle that fits your goals and start learning with a clear path forward.</p>
          </div>
          <div className="package-grid">
            {packages.map((bundle) => (
              <article className={`package-card${bundle.isFeatured ? " package-featured" : ""}`} key={bundle.slug}>
                <div className="package-card-top">
                  <span className="package-tier">{bundle.name}</span>
                  {bundle.isFeatured && <span className="package-tag">Featured</span>}
                </div>
                <p className="package-description">{bundle.shortDescription || bundle.description}</p>
                <p className="package-price">{formatPrice(bundle.discountedPrice ?? bundle.price)} <span>/ one-time</span></p>
                <p className="package-course-count"><BookOpen size={15} /> {bundle.includedCourses.length} included courses</p>
                <ul>
                  {bundle.features.slice(0, 4).map((feature) => (
                    <li key={feature}><Check size={15} />{feature}</li>
                  ))}
                </ul>
                <Link href={`/packages/${bundle.slug}`} className="package-link">
                  Explore package <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section">
          <div className="home-section how-inner">
            <div className="section-heading">
              <span className="eyebrow">A simple path to progress</span>
              <h2>Learn it. Use it. Grow.</h2>
              <p>Turn curiosity into capability with a learning journey built around practical skills.</p>
            </div>
            <div className="steps-grid">
              {steps.map(({ title, description, icon: Icon }, index) => (
                <article className="step-card" key={title}>
                  <span className="step-number">0{index + 1}</span>
                  <span className="step-icon"><Icon size={26} /></span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="home-section courses-section" id="courses">
          <div className="section-heading">
            <span className="eyebrow">Made for your next move</span>
            <h2>Explore popular courses</h2>
            <p>Get hands-on with skills you can start using in the real world.</p>
          </div>
          <div className="home-course-grid">
            {courses.map((course) => (
              <Link href={`/courses/${course.slug}`} className="home-course-card" key={course.slug}>
                <div className="course-image">
                  {course.thumbnail && <img src={course.thumbnail} alt={course.title} loading="lazy" />}
                  <span className="course-category">{course.category}</span>
                </div>
                <div className="course-content">
                  <div className="course-rating">{course.rating > 0 ? <><Star size={14} fill="currentColor" /> {course.rating.toFixed(1)}</> : "New course"} <span>· {course.lessons} lessons</span></div>
                  <h3>{course.title}</h3>
                  <p>Learn with {course.instructor}</p>
                  <div className="course-bottom">
                    <span>Explore course</span>
                    <span>View course <ArrowRight size={15} /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          {courses.length === 0 && <p className="text-center text-slate-500">Courses will appear here when they are published.</p>}
          <div className="section-action">
            <Link href="/courses" className="home-button home-button-outline">
              Browse all courses <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <section className="mentors-section">
          <TestimonialsSection testimonials={testimonials} />
          <div className="home-section">
            <div className="section-heading">
              <span className="eyebrow">Guidance from people in the field</span>
              <h2>Meet your instructors</h2>
              <p>Learn from practitioners sharing knowledge across our course catalog.</p>
            </div>
            <div className="mentor-grid">
              {instructors.map((instructor, index) => (
                <article className="mentor-card" key={String(instructor._id)}>
                  <Link href={`/instructors/${String(instructor._id)}`} className="block">
                    {instructor.profileImage ? (
                      <img src={instructor.profileImage} alt={instructor.name} className={`mentor-avatar mentor-avatar-${index + 1} object-cover`} />
                    ) : (
                      <div className={`mentor-avatar mentor-avatar-${index + 1}`} aria-hidden="true">
                        {instructor.name.split(" ").map((part) => part[0]).join("")}
                      </div>
                    )}
                    <h3>{instructor.name}</h3>
                    <p>{instructor.expertise?.slice(0, 2).join(", ") || "Course instructor"}</p>
                    {instructor.biography && <p>{instructor.biography}</p>}
                    {instructor.qualifications?.length ? (
                      <p>{instructor.qualifications.slice(0, 2).join(" • ")}</p>
                    ) : null}
                    {instructor.certificateImages?.length ? (
                      <p>{instructor.certificateImages.length} certificate image{instructor.certificateImages.length === 1 ? "" : "s"}</p>
                    ) : null}
                    <span><Star size={14} fill="currentColor" /> View profile</span>
                  </Link>
                </article>
              ))}
            </div>
            <div className="section-action">
              <Link href="/instructors" className="text-link">Meet all instructors <ArrowRight size={16} /></Link>
            </div>
          </div>
        </section>

        <section className="why-section">
          <div className="home-section why-inner">
            <div className="why-copy">
              <span className="eyebrow">Why learn with us?</span>
              <h2>Skills for the way the world works today.</h2>
              <p>
                Make room for growth with online learning that focuses on practical knowledge,
                flexible study, and skills you can carry into your next opportunity.
              </p>
              <Link href="/about" className="home-button home-button-primary">
                More about AI Explorer <ArrowRight size={16} />
              </Link>
            </div>
            <div className="why-benefits">
              <article><span><Laptop size={21} /></span><div><h3>Learn on your schedule</h3><p>Study online and move through lessons at your own pace.</p></div></article>
              <article><span><BriefcaseBusiness size={21} /></span><div><h3>Focus on practical skills</h3><p>Explore topics designed to help you build real-world capability.</p></div></article>
              <article><span><BadgeCheck size={21} /></span><div><h3>Keep your progress moving</h3><p>Choose a course or bundle that suits the goals you have today.</p></div></article>
            </div>
          </div>
        </section>

        <section className="home-section faq-section">
          <div className="section-heading">
            <span className="eyebrow">Good to know</span>
            <h2>Frequently asked questions</h2>
            <p>Quick answers to help you take the next step.</p>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>{faq.question}<span aria-hidden="true">+</span></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="home-cta">
          <div className="cta-decoration"><Sparkles size={30} /></div>
          <div>
            <span className="eyebrow">Your next chapter can start today</span>
            <h2>Ready to learn something new?</h2>
            <p>Find a course, build a skill, and take your next step with AI Explorer.</p>
          </div>
          <Link href="/courses" className="home-button home-button-primary">
            Get started <ArrowRight size={17} />
          </Link>
        </section>
      </div>
    </PageShell>
  );
}
