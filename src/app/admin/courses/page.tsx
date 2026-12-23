"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { showAdminSuccessToast } from "@/lib/admin-toast";

interface Option {
  _id: string;
  name: string;
  email?: string;
}

interface CourseItem {
  _id: string;
  title: string;
  slug: string;
  price?: number;
  isPublished: boolean;
  isComingSoon?: boolean;
  isArchived?: boolean;
  isDeletionPending?: boolean;
  category?: Option | string;
  instructor?: Option | string;
}

interface CourseDeletionImpact {
  course: { id: string; title: string; slug: string };
  counts: {
    courseOrders: number;
    packageOrders: number;
    enrollments: number;
    lessonProgress: number;
    certificates: number;
    payments: number;
    commissions: number;
    walletTransactions: number;
    reviews: number;
    assignmentSubmissions: number;
    notifications: number;
    packageReferences: number;
    modules: number;
    lessons: number;
    quizzes: number;
    assignments: number;
    videoAssets: number;
    affectedStudents: number;
    auditLogs: number;
  };
  blockers: { key: string; label: string; count: number }[];
  safeDeleteAllowed: boolean;
  isDeletionPending: boolean;
}

interface CourseForm {
  title: string;
  slug: string;
  description: string;
  shortDescription: string;
  thumbnail: string;
  previewVideo: string;
  category: string;
  instructor: string;
  level: "beginner" | "intermediate" | "advanced";
  language: string;
  duration: string;
  price: string;
  learningOutcomes: string;
  requirements: string;
  isPublished: boolean;
  isFeatured: boolean;
  isComingSoon: boolean;
  coverImage: string;
  salePrice: string;
  accessDuration: string;
  lifetimeAccess: boolean;
  tags: string;
  targetAudience: string;
  prerequisites: string;
  visibility: "public" | "private" | "unlisted";
}

const emptyForm: CourseForm = {
  title: "", slug: "", description: "", shortDescription: "", thumbnail: "", previewVideo: "",
  category: "", instructor: "", level: "beginner", language: "English", duration: "",
  price: "", learningOutcomes: "", requirements: "", isPublished: false, isFeatured: false, isComingSoon: false,
  coverImage: "", salePrice: "", accessDuration: "Lifetime", lifetimeAccess: true,
  tags: "", targetAudience: "", prerequisites: "", visibility: "public",
};

const toId = (value?: Option | string) => typeof value === "string" ? value : value?._id || "";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [instructors, setInstructors] = useState<Option[]>([]);
  const [form, setForm] = useState<CourseForm>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletionCourse, setDeletionCourse] = useState<CourseItem | null>(null);
  const [deletionImpact, setDeletionImpact] = useState<CourseDeletionImpact | null>(null);
  const [checkingImpact, setCheckingImpact] = useState(false);
  const [courseAction, setCourseAction] = useState(false);
  const [permanentDeleteOpen, setPermanentDeleteOpen] = useState(false);
  const [permanentTitle, setPermanentTitle] = useState("");
  const [permanentAcknowledged, setPermanentAcknowledged] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch("/api/admin/courses");
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load courses.");
      setCourses(data.courses || []);
      setCategories(data.categories || []);
      setInstructors(data.instructors || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const edit = (course: any) => {
    setEditingId(course._id);
    setForm({
      title: course.title || "", slug: course.slug || "", description: course.description || "",
      shortDescription: course.shortDescription || "", thumbnail: course.thumbnail || "",
      previewVideo: course.previewVideo || "", category: toId(course.category), instructor: toId(course.instructor),
      level: course.level || "beginner", language: course.language || "English", duration: course.duration || "",
      price: String(course.price ?? ""), learningOutcomes: (course.learningOutcomes || []).join("\n"),
      requirements: (course.requirements || []).join("\n"), isPublished: Boolean(course.isPublished),
      isFeatured: Boolean(course.isFeatured), isComingSoon: Boolean(course.isComingSoon),
      coverImage: course.coverImage || "", salePrice: course.salePrice == null ? "" : String(course.salePrice),
      accessDuration: course.accessDuration || "Lifetime", lifetimeAccess: course.lifetimeAccess !== false,
      tags: (course.tags || []).join(", "), targetAudience: (course.targetAudience || []).join("\n"),
      prerequisites: (course.prerequisites || []).join("\n"), visibility: course.visibility || "public",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.category || !form.instructor) return toast.error("Choose a category and instructor.");
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: form.price === "" ? undefined : Number(form.price),
        learningOutcomes: form.learningOutcomes.split("\n").map((value) => value.trim()).filter(Boolean),
        requirements: form.requirements.split("\n").map((value) => value.trim()).filter(Boolean),
        coverImage: form.coverImage,
        salePrice: form.salePrice === "" ? undefined : Number(form.salePrice),
        accessDuration: form.accessDuration,
        lifetimeAccess: form.lifetimeAccess,
        tags: form.tags.split(",").map((value) => value.trim()).filter(Boolean),
        targetAudience: form.targetAudience.split("\n").map((value) => value.trim()).filter(Boolean),
        prerequisites: form.prerequisites.split("\n").map((value) => value.trim()).filter(Boolean),
        visibility: form.visibility,
      };
      const response = await apiFetch(editingId ? `/api/admin/courses/${editingId}` : "/api/admin/courses", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save course.");
      toast.success(editingId ? "Course updated." : "Course created.");
      setEditingId("");
      setForm(emptyForm);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save course.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (course: CourseItem) => {
    setDeletionCourse(course);
    setDeletionImpact(null);
    setPermanentDeleteOpen(false);
    setPermanentTitle("");
    setPermanentAcknowledged(false);
    setCheckingImpact(true);
    try {
      const response = await apiFetch(`/api/admin/courses/${course._id}/deletion-impact`, { cache: "no-store" });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not inspect course history.");
      setDeletionImpact(data.impact);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not inspect course history.");
      setDeletionCourse(null);
    } finally {
      setCheckingImpact(false);
    }
  };

  const safeDelete = async () => {
    if (!deletionCourse || !deletionImpact?.safeDeleteAllowed) return;
    setCourseAction(true);
    try {
      const response = await apiFetch(`/api/admin/courses/${deletionCourse._id}`, { method: "DELETE" });
      const data = await readApiResponse(response);
      if (!response.ok) {
        if (data.impact) setDeletionImpact(data.impact);
        throw new Error(data.error || "Could not safely delete course.");
      }
      showAdminSuccessToast("Course deleted successfully.");
      setDeletionCourse(null);
      setDeletionImpact(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not safely delete course.");
    } finally {
      setCourseAction(false);
    }
  };

  const permanentlyDelete = async () => {
    if (!deletionCourse || !deletionImpact || !permanentAcknowledged || permanentTitle !== deletionCourse.title) return;
    setCourseAction(true);
    try {
      const response = await apiFetch(`/api/admin/courses/${deletionCourse._id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "permanent", titleConfirmation: permanentTitle }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not permanently delete course.");
      showAdminSuccessToast("Course deleted successfully.");
      setDeletionCourse(null);
      setDeletionImpact(null);
      setPermanentDeleteOpen(false);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not permanently delete course.");
    } finally {
      setCourseAction(false);
    }
  };

  const setArchived = async (course: CourseItem, isArchived: boolean) => {
    setCourseAction(true);
    try {
      const response = await apiFetch(`/api/admin/courses/${course._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isArchived }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || `Could not ${isArchived ? "archive" : "restore"} course.`);
      showAdminSuccessToast(isArchived ? "Course archived." : "Course restored.");
      setDeletionCourse(null);
      setDeletionImpact(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not ${isArchived ? "archive" : "restore"} course.`);
    } finally {
      setCourseAction(false);
    }
  };

  const set = <K extends keyof CourseForm>(key: K, value: CourseForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold text-text">Courses Management</h1>
      <p className="mt-1 text-sm text-slate-500">Create and maintain the course catalog, including upcoming courses. Safe delete is blocked by history; permanent deletion requires explicit confirmation and preserves financial records.</p>

      <form onSubmit={save} className="mt-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">{editingId ? "Edit Course" : "Create Course"}</h2>
          {editingId && <Button type="button" size="sm" variant="outline" onClick={() => { setEditingId(""); setForm(emptyForm); }}>Cancel edit</Button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Course title" value={form.title} onChange={(value) => set("title", value)} required minLength={2} maxLength={160} />
          <Field label="Slug (lowercase, hyphenated)" value={form.slug} onChange={(value) => set("slug", value)} required minLength={2} maxLength={180} pattern="[a-z0-9-]+" />
          <Field label="Short description" value={form.shortDescription} onChange={(value) => set("shortDescription", value)} required minLength={5} maxLength={300} />
          <ImageUploadField label="Course thumbnail" folder="courses" value={form.thumbnail} onChange={(value) => set("thumbnail", value)} required />
          <Field label="Preview video URL (optional)" value={form.previewVideo} onChange={(value) => set("previewVideo", value)} />
          <Field label="Duration" value={form.duration} onChange={(value) => set("duration", value)} required minLength={2} maxLength={100} />
          <Field label="Price (PKR, optional)" type="number" value={form.price} onChange={(value) => set("price", value)} min="0" step="any" />
          <Field label="Sale price (PKR, optional)" type="number" value={form.salePrice} onChange={(value) => set("salePrice", value)} />
          <Field label="Course access duration" value={form.accessDuration} onChange={(value) => set("accessDuration", value)} />
          <Field label="Language" value={form.language} onChange={(value) => set("language", value)} required minLength={2} maxLength={60} />
          <label className="block text-sm font-medium text-text">Category <span className="text-red-600" aria-hidden="true">*</span>
            <select required value={form.category} onChange={(event) => set("category", event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5">
              <option value="">Select category</option>{categories.map((option) => <option key={option._id} value={option._id}>{option.name}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-text">Instructor <span className="text-red-600" aria-hidden="true">*</span>
            <select required value={form.instructor} onChange={(event) => set("instructor", event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5">
              <option value="">Select instructor</option>{instructors.map((option) => <option key={option._id} value={option._id}>{option.name} {option.email ? `(${option.email})` : ""}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-text">Level
            <select value={form.level} onChange={(event) => set("level", event.target.value as CourseForm["level"])} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5">
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-text">Visibility
            <select value={form.visibility} onChange={(event) => set("visibility", event.target.value as CourseForm["visibility"])} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5">
              <option value="public">Public</option><option value="private">Private</option><option value="unlisted">Unlisted</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-text">Description <span className="text-red-600" aria-hidden="true">*</span>
            <textarea required minLength={10} maxLength={20000} value={form.description} onChange={(event) => set("description", event.target.value)} rows={4} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
          </label>
          <label className="block text-sm font-medium text-text">Learning outcomes (one per line)
            <textarea value={form.learningOutcomes} onChange={(event) => set("learningOutcomes", event.target.value)} rows={4} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
          </label>
          <label className="block text-sm font-medium text-text">Requirements (one per line)
            <textarea value={form.requirements} onChange={(event) => set("requirements", event.target.value)} rows={4} className="mt-1 block w-full rounded-xl border border-slate-200 p-3" />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPublished} disabled={Boolean(courses.find((course) => course._id === editingId)?.isArchived)} onChange={(event) => set("isPublished", event.target.checked)} /> Published{Boolean(courses.find((course) => course._id === editingId)?.isArchived) && <span className="text-xs text-slate-500">(restore before publishing)</span>}</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(event) => set("isFeatured", event.target.checked)} /> Featured</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.isComingSoon} onChange={(event) => set("isComingSoon", event.target.checked)} /> Coming Soon</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={form.lifetimeAccess} onChange={(event) => set("lifetimeAccess", event.target.checked)} /> Lifetime access</label>
        </div>
        <Button type="submit" className="mt-5" disabled={saving}>{saving ? "Saving..." : editingId ? "Save Course" : "Create Course"}</Button>
      </form>

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-text">Existing courses {loading ? "" : `(${courses.length})`}</h2>
        <div className="mt-3 space-y-3">
          {courses.map((course) => (
            <article key={course._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-4">
              <div><p className="font-semibold text-text">{course.title} {course.isComingSoon && <span className="ml-1 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">Coming Soon</span>} {course.isDeletionPending ? <span className="ml-1 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">Deletion pending</span> : course.isArchived && <span className="ml-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">Archived</span>}</p><p className="text-xs text-slate-500">{course.slug} · {course.isDeletionPending ? "Deletion pending" : course.isArchived ? "Archived" : course.isPublished ? "Published" : "Draft"}{course.price != null ? ` · PKR ${course.price}` : ""}</p></div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => edit(course)} disabled={course.isDeletionPending}>Edit</Button>
                {course.isDeletionPending
                  ? <Button size="sm" variant="secondary" disabled>Curriculum</Button>
                  : <Button size="sm" variant="secondary" asChild><a href={`/admin/courses/${course._id}/builder`}>Curriculum</a></Button>}
                {course.isArchived && !course.isDeletionPending && <Button size="sm" variant="outline" onClick={() => void setArchived(course, false)}>Restore</Button>}
                <Button size="sm" variant="destructive" onClick={() => void remove(course)}>{course.isDeletionPending ? "Resume deletion" : "Delete"}</Button>
              </div>
            </article>
          ))}
          {!loading && courses.length === 0 && <p className="rounded-xl bg-white p-5 text-sm text-slate-500">No courses found.</p>}
        </div>
      </section>

      {deletionCourse && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="course-delete-title">
          <section className="my-auto w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-primary">Course lifecycle</p>
                <h2 id="course-delete-title" className="mt-1 text-xl font-bold text-text">Delete or archive “{deletionCourse.title}”</h2>
                <p className="mt-1 text-sm text-slate-500">Private or unlisted visibility does not change purchase or learning history.</p>
              </div>
              <button type="button" onClick={() => { setDeletionCourse(null); setDeletionImpact(null); }} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="Close dialog">✕</button>
            </div>

            {checkingImpact ? (
              <p className="mt-6 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">Checking orders, enrollments, certificates, learning progress, and financial records…</p>
            ) : deletionImpact ? (
              <>
                <div className={`mt-5 rounded-xl p-4 text-sm ${deletionImpact.safeDeleteAllowed ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
                  <p className="font-semibold">{deletionImpact.safeDeleteAllowed ? "Safe delete is available." : "Safe delete is blocked by existing history."}</p>
                  <p className="mt-1">
                    {deletionImpact.safeDeleteAllowed
                      ? "No related purchase, enrollment, learning, certificate, or financial history was found."
                      : `Found: ${deletionImpact.blockers.map((item) => `${item.count} ${item.label}`).join(", ")}.`}
                  </p>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    ["Course orders", deletionImpact.counts.courseOrders],
                    ["Package orders including course", deletionImpact.counts.packageOrders],
                    ["Course enrollments", deletionImpact.counts.enrollments],
                    ["Affected students", deletionImpact.counts.affectedStudents],
                    ["Lesson progress", deletionImpact.counts.lessonProgress],
                    ["Certificates", deletionImpact.counts.certificates],
                    ["Payment records", deletionImpact.counts.payments],
                    ["Affiliate commissions", deletionImpact.counts.commissions],
                    ["Wallet transactions", deletionImpact.counts.walletTransactions],
                    ["Course reviews", deletionImpact.counts.reviews],
                    ["Assignment submissions", deletionImpact.counts.assignmentSubmissions],
                    ["Course notifications", deletionImpact.counts.notifications],
                    ["Package references (not history by themselves)", deletionImpact.counts.packageReferences],
                    ["Modules / lessons", `${deletionImpact.counts.modules} / ${deletionImpact.counts.lessons}`],
                    ["Quizzes / assignments", `${deletionImpact.counts.quizzes} / ${deletionImpact.counts.assignments}`],
                    ["Lesson video records", deletionImpact.counts.videoAssets],
                    ["Audit log entries (always preserved)", deletionImpact.counts.auditLogs],
                  ].map(([label, count]) => (
                    <div key={String(label)} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                      <span className="text-slate-600">{label}</span><strong className="text-slate-800">{count}</strong>
                    </div>
                  ))}
                </div>
                {deletionImpact.safeDeleteAllowed && (
                  <p className="mt-4 text-xs text-slate-500">
                    Safe delete removes the course’s own modules, lessons, quizzes, and assignments and detaches it from {deletionImpact.counts.packageReferences} package(s). Orders, payments, commissions, wallet and withdrawal records, and audit logs are never deleted.
                  </p>
                )}
                {deletionImpact.isDeletionPending && (
                  <p role="status" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                    A permanent deletion was started but did not finish. Confirm the course title again to resume the safe recovery process.
                  </p>
                )}
              </>
            ) : (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">Could not load the course history report. Close and try again.</p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => { setDeletionCourse(null); setDeletionImpact(null); }} disabled={courseAction}>Cancel</Button>
              <Button
                variant="secondary"
                onClick={() => void setArchived(deletionCourse, true)}
                disabled={courseAction || checkingImpact || Boolean(deletionCourse.isArchived)}
              >
                {deletionCourse.isArchived ? "Already archived" : courseAction ? "Saving…" : "Archive — preserve student access"}
              </Button>
              <Button
                variant="destructive"
                onClick={() => void safeDelete()}
                disabled={courseAction || checkingImpact || deletionImpact?.isDeletionPending || !deletionImpact?.safeDeleteAllowed}
              >
                {courseAction ? "Deleting…" : "Safe delete"}
              </Button>
            </div>
            {!permanentDeleteOpen ? (
              <div className="mt-4 flex justify-end border-t border-slate-100 pt-4">
                <Button
                  variant="destructive"
                  onClick={() => {
                    setPermanentDeleteOpen(true);
                    setPermanentTitle("");
                    setPermanentAcknowledged(false);
                  }}
                  disabled={courseAction || checkingImpact || !deletionImpact}
                >
                  Permanently Delete Course
                </Button>
              </div>
            ) : (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                <p className="font-semibold text-red-900">Permanent deletion cannot be undone.</p>
                <p className="mt-1 text-sm text-red-800">
                  This removes the course, enrollments, progress, certificates, reviews, lessons and package reference. Orders, payments, wallet transactions, commissions and audit history are preserved. The package and its other courses remain available. External Cloudinary files are retained because this app does not track global reuse; this avoids deleting shared media.
                </p>
                <label className="mt-4 flex items-start gap-2 text-sm text-red-900">
                  <input
                    type="checkbox"
                    checked={permanentAcknowledged}
                    onChange={(event) => setPermanentAcknowledged(event.target.checked)}
                    className="mt-1"
                  />
                  I understand this permanent deletion removes access and course-specific learning history.
                </label>
                <label className="mt-4 block text-sm font-medium text-red-900">
                  Type <span className="font-bold">{deletionCourse.title}</span> to confirm
                  <input
                    value={permanentTitle}
                    onChange={(event) => setPermanentTitle(event.target.value)}
                    autoComplete="off"
                    className="mt-1 block w-full rounded-xl border border-red-200 bg-white px-3 py-2.5 text-text"
                  />
                </label>
                <div className="mt-4 flex justify-end gap-3">
                  <Button variant="outline" onClick={() => setPermanentDeleteOpen(false)} disabled={courseAction}>Go back</Button>
                  <Button
                    variant="destructive"
                    onClick={() => void permanentlyDelete()}
                    disabled={courseAction || !permanentAcknowledged || permanentTitle !== deletionCourse.title}
                  >
                    {courseAction ? "Deleting…" : "Confirm Permanent Deletion"}
                  </Button>
                </div>
              </div>
            )}
            {deletionCourse.isArchived && <p className="mt-3 text-right text-xs text-slate-500">Archived courses are hidden from public listings and new purchases; existing enrolled learners retain access.</p>}
          </section>
        </div>
      )}
    </div>
  );
}

function Field({ label, value, onChange, type = "text", required = false, ...constraints }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string; max?: string; minLength?: number; maxLength?: number; pattern?: string; step?: string }) {
  return (
    <label className="block text-sm font-medium text-text">
      {label}{required && <span className="ml-1 text-red-600" aria-hidden="true">*</span>}
      <input type={type} required={required} {...constraints} value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block w-full rounded-xl border border-slate-200 px-3 py-2.5" />
    </label>
  );
}
