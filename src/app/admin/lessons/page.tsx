"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { showAdminSuccessToast } from "@/lib/admin-toast";
import { YouTubeVideoPlayer } from "@/components/video/YouTubeVideoPlayer";
import { extractYoutubeVideoId, isYoutubeVideoId } from "@/lib/youtube";

type CourseOption = { _id: string; title: string };
type ModuleOption = { _id: string; course: string | { _id: string }; title: string; order: number; isVisible: boolean };
type LessonLink = { title?: string; name?: string; url: string };
type AdminLesson = {
  _id: string;
  course: string | CourseOption;
  module: string | (ModuleOption & { _id: string });
  title: string;
  slug: string;
  description?: string;
  type?: string;
  lessonType?: string;
  videoUrl?: string;
  videoDuration?: number;
  youtubeVideoId?: string;
  providerVideoId?: string;
  videoProvider?: string;
  videoUid?: string;
  duration?: string;
  isPreview: boolean;
  isPublished: boolean;
  richTextContent?: string;
  resources?: { name: string; url: string }[];
  externalLinks?: { title: string; url: string }[];
  order: number;
  updatedAt: string;
};

type LessonForm = {
  courseId: string;
  moduleId: string;
  title: string;
  slug: string;
  description: string;
  richTextContent: string;
  videoUrl: string;
  duration: string;
  order: string;
  lessonType: string;
  isPreview: boolean;
  isPublished: boolean;
  resources: { name: string; url: string }[];
  externalLinks: { title: string; url: string }[];
};

type LessonData = {
  courses: CourseOption[];
  modules: ModuleOption[];
  lessons: AdminLesson[];
  stats: { courses: number; modules: number; lessons: number; publishedLessons: number; draftLessons: number };
};

const emptyStats = { courses: 0, modules: 0, lessons: 0, publishedLessons: 0, draftLessons: 0 };
const emptyForm = (courseId = "", moduleId = ""): LessonForm => ({
  courseId,
  moduleId,
  title: "",
  slug: "",
  description: "",
  richTextContent: "",
  videoUrl: "",
  duration: "0:00",
  order: "",
  lessonType: "video",
  isPreview: false,
  isPublished: false,
  resources: [],
  externalLinks: [],
});

function relatedId(value: string | { _id: string } | undefined): string {
  return typeof value === "string" ? value : value?._id || "";
}

function relatedTitle(value: string | { title: string } | undefined): string {
  return typeof value === "string" ? value : value?.title || "Unknown";
}

function youtubeId(lesson: AdminLesson): string | null {
  if (isYoutubeVideoId(lesson.youtubeVideoId)) return lesson.youtubeVideoId;
  if (lesson.videoProvider === "youtube" && isYoutubeVideoId(lesson.providerVideoId)) return lesson.providerVideoId;
  return extractYoutubeVideoId(lesson.videoUrl || "");
}

function validHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function formatUpdatedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function AdminLessonsPage() {
  const [data, setData] = useState<LessonData>({ courses: [], modules: [], lessons: [], stats: emptyStats });
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);
  const [form, setForm] = useState<LessonForm | null>(null);
  const [editingLesson, setEditingLesson] = useState<AdminLesson | null>(null);
  const [viewingLesson, setViewingLesson] = useState<AdminLesson | null>(null);
  const [saving, setSaving] = useState(false);
  const [workingLessonId, setWorkingLessonId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (courseFilter) params.set("courseId", courseFilter);
    if (moduleFilter) params.set("moduleId", moduleFilter);
    if (statusFilter !== "all") params.set("status", statusFilter);
    setLoading(true);
    apiFetch(`/api/admin/lessons?${params.toString()}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await readApiResponse(response);
        if (!response.ok) throw new Error(result.error || "Could not load lessons.");
        setData({
          courses: result.courses || [],
          modules: result.modules || [],
          lessons: result.lessons || [],
          stats: result.stats || emptyStats,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        toast.error(error instanceof Error ? error.message : "Could not load lessons.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [courseFilter, moduleFilter, refreshKey, search, statusFilter]);

  const formModules = useMemo(
    () => data.modules.filter((module) => relatedId(module.course) === form?.courseId),
    [data.modules, form?.courseId]
  );
  const moduleFilterOptions = useMemo(
    () => data.modules.filter((module) => !courseFilter || relatedId(module.course) === courseFilter),
    [courseFilter, data.modules]
  );
  const selectedCourse = data.courses.find((course) => course._id === courseFilter);
  const curriculumModules = useMemo(
    () => data.modules.filter((module) => relatedId(module.course) === courseFilter),
    [courseFilter, data.modules]
  );

  const startCreate = () => {
    const courseId = courseFilter || data.courses[0]?._id || "";
    const firstModule = data.modules.find((module) => relatedId(module.course) === courseId);
    setEditingLesson(null);
    setForm(emptyForm(courseId, firstModule?._id || ""));
  };

  const startEdit = (lesson: AdminLesson) => {
    const courseId = relatedId(lesson.course);
    setCourseFilter(courseId);
    setModuleFilter("");
    setEditingLesson(lesson);
    setForm({
      courseId,
      moduleId: relatedId(lesson.module),
      title: lesson.title || "",
      slug: lesson.slug || "",
      description: lesson.description || "",
      richTextContent: lesson.richTextContent || "",
      videoUrl: youtubeId(lesson) ? lesson.videoUrl || `https://www.youtube.com/watch?v=${youtubeId(lesson)}` : "",
      duration: lesson.duration || "0:00",
      order: String(lesson.order ?? 0),
      lessonType: lesson.lessonType || lesson.type || "video",
      isPreview: Boolean(lesson.isPreview),
      isPublished: Boolean(lesson.isPublished),
      resources: lesson.resources || [],
      externalLinks: lesson.externalLinks || [],
    });
  };

  const saveLesson = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    if (!form.courseId || !form.moduleId) return toast.error("Select a course and module.");
    if (form.title.trim().length < 2) return toast.error("Lesson title must be at least 2 characters.");
    const videoUrl = form.videoUrl.trim();
    const videoId = videoUrl ? extractYoutubeVideoId(videoUrl) : null;
    if (videoUrl && !videoId) return toast.error("Enter a valid YouTube watch, Shorts, or youtu.be URL.");

    const resources = form.resources.filter((item) => item.name.trim() || item.url.trim());
    const externalLinks = form.externalLinks.filter((item) => item.title.trim() || item.url.trim());
    if (resources.some((item) => !item.name.trim() || !validHttpUrl(item.url.trim()))) {
      return toast.error("Each attachment needs a name and a valid HTTP(S) URL.");
    }
    if (externalLinks.some((item) => !item.title.trim() || !validHttpUrl(item.url.trim()))) {
      return toast.error("Each external link needs a title and a valid HTTP(S) URL.");
    }

    const payload: Record<string, unknown> = {
      action: editingLesson ? "update" : "create",
      moduleId: editingLesson ? relatedId(editingLesson.module) : form.moduleId,
      ...(editingLesson ? { lessonId: editingLesson._id, targetModuleId: form.moduleId } : {}),
      title: form.title.trim(),
      description: form.description.trim(),
      richTextContent: form.richTextContent,
      lessonType: form.lessonType,
      duration: form.duration.trim() || "0:00",
      order: form.order === "" ? undefined : Number(form.order),
      isPreview: form.isPreview,
      isPublished: form.isPublished,
      resources: resources.map((item) => ({ name: item.name.trim(), url: item.url.trim() })),
      externalLinks: externalLinks.map((item) => ({ title: item.title.trim(), url: item.url.trim() })),
    };
    if (form.slug.trim()) payload.slug = form.slug.trim().toLowerCase();
    const originalYoutubeUrl = editingLesson ? youtubeId(editingLesson) : null;
    if (videoUrl || originalYoutubeUrl) payload.videoUrl = videoUrl;

    setSaving(true);
    try {
      const response = await apiFetch(`/api/admin/courses/${form.courseId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Could not save lesson.");
      toast.success(editingLesson ? "Lesson updated." : "Lesson created.");
      setForm(null);
      setEditingLesson(null);
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save lesson.");
    } finally {
      setSaving(false);
    }
  };

  const sendLessonAction = async (lesson: AdminLesson, action: "update" | "delete", patch: Record<string, unknown> = {}) => {
    const courseId = relatedId(lesson.course);
    const moduleId = relatedId(lesson.module);
    setWorkingLessonId(lesson._id);
    try {
      const response = await apiFetch(`/api/admin/courses/${courseId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, moduleId, lessonId: lesson._id, ...patch }),
      });
      const result = await readApiResponse(response);
      if (!response.ok) throw new Error(result.error || "Could not update lesson.");
      if (action === "delete") showAdminSuccessToast(result.archived ? "Lesson archived." : "Lesson deleted.");
      else toast.success(lesson.isPublished ? "Lesson unpublished." : "Lesson published.");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update lesson.");
    } finally {
      setWorkingLessonId("");
    }
  };

  const deleteLesson = (lesson: AdminLesson) => {
    if (!window.confirm(`Delete "${lesson.title}"? Lessons with student progress will be archived instead.`)) return;
    void sendLessonAction(lesson, "delete");
  };

  const reorderLesson = async (lesson: AdminLesson, direction: -1 | 1) => {
    const courseId = relatedId(lesson.course);
    const moduleId = relatedId(lesson.module);
    setWorkingLessonId(lesson._id);
    try {
      const response = await apiFetch(`/api/admin/courses/${courseId}/curriculum`, { cache: "no-store" });
      const curriculum = await readApiResponse(response);
      if (!response.ok) throw new Error(curriculum.error || "Could not load module lessons.");
      const curriculumModule = (curriculum.modules || []).find((item: { _id: string }) => item._id === moduleId);
      const orderedLessons: AdminLesson[] = curriculumModule?.lessons || [];
      const index = orderedLessons.findIndex((item) => item._id === lesson._id);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= orderedLessons.length) return;
      [orderedLessons[index], orderedLessons[targetIndex]] = [orderedLessons[targetIndex], orderedLessons[index]];
      const reorderResponse = await apiFetch(`/api/admin/courses/${courseId}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reorder", moduleId, orderIds: orderedLessons.map((item) => item._id) }),
      });
      const result = await readApiResponse(reorderResponse);
      if (!reorderResponse.ok) throw new Error(result.error || "Could not reorder lessons.");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reorder lesson.");
    } finally {
      setWorkingLessonId("");
    }
  };

  const updateForm = <K extends keyof LessonForm>(key: K, value: LessonForm[K]) => {
    setForm((current) => current ? { ...current, [key]: value } : current);
  };

  const lessonsForModule = (moduleId: string) => data.lessons.filter((lesson) => relatedId(lesson.module) === moduleId);

  return (
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-primary">Platform management</p>
          <h1 className="mt-1 text-3xl font-bold text-text">Lessons Management</h1>
          <p className="mt-2 text-sm text-slate-500">Manage course lessons, curriculum, learning content, and publishing.</p>
        </div>
        <Button onClick={startCreate} disabled={data.courses.length === 0}>Add New Lesson</Button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Total courses" value={data.stats.courses} />
        <Stat label="Total modules" value={data.stats.modules} />
        <Stat label="Total lessons" value={data.stats.lessons} />
        <Stat label="Published lessons" value={data.stats.publishedLessons} />
        <Stat label="Draft lessons" value={data.stats.draftLessons} />
      </div>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
        <form
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.3fr)_minmax(180px,1fr)_minmax(180px,1fr)_minmax(140px,.7fr)_auto]"
          onSubmit={(event) => { event.preventDefault(); setSearch(searchText.trim()); }}
        >
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search lessons, courses, modules"
            aria-label="Search lessons"
            className="min-w-0 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            value={courseFilter}
            onChange={(event) => { setCourseFilter(event.target.value); setModuleFilter(""); }}
            aria-label="Filter by course"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All courses</option>
            {data.courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}
          </select>
          <select
            value={moduleFilter}
            onChange={(event) => setModuleFilter(event.target.value)}
            aria-label="Filter by module"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All modules</option>
            {moduleFilterOptions.map((module) => <option key={module._id} value={module._id}>{module.title}</option>)}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
          <Button type="submit" variant="outline">Search</Button>
        </form>
      </section>

      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-text">Course curriculum</h2>
            <p className="text-sm text-slate-500">Choose a course to expand its modules and lessons.</p>
          </div>
          <label className="text-sm font-medium text-slate-700">
            Course
            <select
              value={courseFilter}
              onChange={(event) => { setCourseFilter(event.target.value); setModuleFilter(""); }}
              className="ml-2 min-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2"
            >
              <option value="">Select a course</option>
              {data.courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}
            </select>
          </label>
        </div>
        {courseFilter ? (
          <div className="space-y-3">
            {curriculumModules.map((module, index) => {
              const moduleLessons = lessonsForModule(module._id).sort((a, b) => a.order - b.order);
              return (
                <details key={module._id} open className="rounded-2xl border border-slate-200 bg-white">
                  <summary className="cursor-pointer list-none px-5 py-4">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Module {index + 1}</span>
                    <span className="ml-3 font-semibold text-text">{module.title}</span>
                    <span className="ml-2 text-sm text-slate-500">({moduleLessons.length} lessons)</span>
                  </summary>
                  <div className="border-t border-slate-100 px-5 py-3">
                    {moduleLessons.length ? (
                      <ol className="space-y-2">
                        {moduleLessons.map((lesson) => (
                          <li key={lesson._id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                            <span className="min-w-0 truncate font-medium text-slate-700">{lesson.order + 1}. {lesson.title}</span>
                            <span className="text-xs text-slate-500">{lesson.isPublished ? "Published" : "Draft"} · {youtubeId(lesson) ? "YouTube" : lesson.videoUid ? "Legacy video" : "No video"}</span>
                          </li>
                        ))}
                      </ol>
                    ) : <p className="text-sm text-slate-500">No lessons match the current filters in this module.</p>}
                    <Button className="mt-3" size="sm" variant="outline" onClick={() => {
                      setEditingLesson(null);
                      setForm(emptyForm(courseFilter, module._id));
                    }}>Add lesson to module</Button>
                  </div>
                </details>
              );
            })}
            {!curriculumModules.length && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">
                {selectedCourse?.title || "This course"} has no modules. Create modules in its existing course builder before adding lessons.
                {selectedCourse && <a className="ml-1 font-medium text-primary hover:underline" href={`/admin/courses/${selectedCourse._id}/builder`}>Open course builder</a>}
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">Select a course above to view its modules and lessons.</p>
        )}
      </section>

      <section className="mt-7">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-text">Lessons</h2>
          <span className="text-sm text-slate-500">{loading ? "Loading…" : `${data.lessons.length} results`}</span>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          {loading ? <p className="p-6 text-sm text-slate-500">Loading lessons…</p> : data.lessons.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-medium text-slate-700">No lessons found</p>
              <p className="mt-1 text-sm text-slate-500">Adjust your filters or add a lesson to a course module.</p>
            </div>
          ) : (
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>{["Lesson", "Course", "Module", "Type", "Video", "Duration", "Status", "Updated", "Actions"].map((heading) => <th key={heading} className="px-4 py-3 font-semibold">{heading}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.lessons.map((lesson) => {
                  const videoId = youtubeId(lesson);
                  const busy = workingLessonId === lesson._id;
                  return (
                    <tr key={lesson._id} className="align-middle">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{lesson.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{lesson.slug}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{relatedTitle(lesson.course)}</td>
                      <td className="px-4 py-3 text-slate-600">{relatedTitle(lesson.module)}</td>
                      <td className="px-4 py-3 capitalize text-slate-600">{lesson.lessonType || lesson.type || "video"}</td>
                      <td className="px-4 py-3 text-slate-600">{videoId ? "YouTube" : lesson.videoUid || lesson.providerVideoId ? "Available (legacy)" : "Not attached"}</td>
                      <td className="px-4 py-3 text-slate-600">{lesson.duration || "—"}</td>
                      <td className="px-4 py-3"><StatusBadge published={lesson.isPublished} /></td>
                      <td className="px-4 py-3 text-slate-500">{formatUpdatedAt(lesson.updatedAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <button type="button" onClick={() => setViewingLesson(lesson)} className="font-medium text-primary hover:underline">View</button>
                          <button type="button" onClick={() => startEdit(lesson)} className="font-medium text-primary hover:underline">Edit</button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void sendLessonAction(lesson, "update", { isPublished: !lesson.isPublished })}
                            className="font-medium text-primary hover:underline disabled:opacity-50"
                          >{lesson.isPublished ? "Unpublish" : "Publish"}</button>
                          <button type="button" disabled={busy} onClick={() => void reorderLesson(lesson, -1)} aria-label={`Move ${lesson.title} up`} className="font-medium text-slate-600 hover:text-primary disabled:opacity-50">↑</button>
                          <button type="button" disabled={busy} onClick={() => void reorderLesson(lesson, 1)} aria-label={`Move ${lesson.title} down`} className="font-medium text-slate-600 hover:text-primary disabled:opacity-50">↓</button>
                          <button type="button" disabled={busy} onClick={() => deleteLesson(lesson)} className="font-medium text-red-600 hover:underline disabled:opacity-50">Delete</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      {form && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="lesson-form-title">
          <form onSubmit={saveLesson} className="my-auto w-full max-w-4xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="lesson-form-title" className="text-xl font-bold text-text">{editingLesson ? "Edit lesson" : "Add new lesson"}</h2>
                <p className="mt-1 text-sm text-slate-500">Manage content and resources for this course lesson.</p>
              </div>
              <button type="button" onClick={() => { setForm(null); setEditingLesson(null); }} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="Close form">✕</button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Course" required>
                <select
                  required
                  disabled={Boolean(editingLesson)}
                  value={form.courseId}
                  onChange={(event) => {
                    const courseId = event.target.value;
                    const firstModule = data.modules.find((item) => relatedId(item.course) === courseId);
                    setForm((current) => current ? { ...current, courseId, moduleId: firstModule?._id || "" } : current);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                >
                  <option value="">Select course</option>
                  {data.courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}
                </select>
                {editingLesson && <span className="mt-1 block text-xs font-normal text-slate-500">Course stays fixed when editing; lessons can be moved between its modules.</span>}
              </Field>
              <Field label="Module / section" required>
                <select required value={form.moduleId} onChange={(event) => updateForm("moduleId", event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2">
                  <option value="">Select module</option>
                  {formModules.map((module) => <option key={module._id} value={module._id}>{module.title}</option>)}
                </select>
                {!formModules.length && <span className="mt-1 block text-xs font-normal text-amber-700">This course has no modules. Add one in the course builder first.</span>}
              </Field>
              <Field label="Lesson title" required>
                <input required minLength={2} maxLength={180} value={form.title} onChange={(event) => updateForm("title", event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="Lesson slug">
                <input maxLength={180} pattern="[a-z0-9-]+" value={form.slug} onChange={(event) => updateForm("slug", event.target.value.toLowerCase())} placeholder="Generated from title if empty" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="Lesson type">
                <select value={form.lessonType} onChange={(event) => updateForm("lessonType", event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2">
                  {["video", "text", "pdf", "quiz", "assignment", "mixed", "download"].map((type) => <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>)}
                </select>
              </Field>
              <Field label="Duration">
                <input maxLength={20} value={form.duration} onChange={(event) => updateForm("duration", event.target.value)} placeholder="e.g. 15:30" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="Lesson order">
                <input type="number" min={0} step={1} value={form.order} onChange={(event) => updateForm("order", event.target.value)} placeholder="Automatically placed last" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="Status">
                <select value={form.isPublished ? "published" : "draft"} onChange={(event) => updateForm("isPublished", event.target.value === "published")} className="w-full rounded-xl border border-slate-200 px-3 py-2">
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={form.isPreview} onChange={(event) => updateForm("isPreview", event.target.checked)} />
                Free preview
              </label>
              <Field label="Description" className="sm:col-span-2">
                <textarea maxLength={5000} rows={3} value={form.description} onChange={(event) => updateForm("description", event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="Lesson content (text / HTML)" className="sm:col-span-2">
                <textarea maxLength={100000} rows={5} value={form.richTextContent} onChange={(event) => updateForm("richTextContent", event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
              </Field>
              <Field label="YouTube video URL" className="sm:col-span-2">
                <input
                  type="url"
                  value={form.videoUrl}
                  onChange={(event) => updateForm("videoUrl", event.target.value)}
                  placeholder="https://www.youtube.com/watch?v=…"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <p className="mt-1 text-xs font-normal text-slate-500">Upload to YouTube as Unlisted, then paste a watch, Shorts, or youtu.be URL. Unlisted links can be shared by anyone who has them.</p>
                {form.videoUrl && extractYoutubeVideoId(form.videoUrl) && (
                  <div className="mt-3 max-w-lg">
                    <YouTubeVideoPlayer videoId={extractYoutubeVideoId(form.videoUrl)!} title={form.title || "Lesson preview"} />
                  </div>
                )}
                {form.videoUrl && !extractYoutubeVideoId(form.videoUrl) && <p role="alert" className="mt-1 text-xs font-normal text-red-600">Enter a valid YouTube video URL.</p>}
              </Field>
              <LinkEditor
                title="PDFs and downloadable attachments"
                items={form.resources}
                nameLabel="Resource name"
                urlLabel="File or resource URL"
                onChange={(items) => updateForm("resources", items.map((item) => ({ name: item.title || "", url: item.url })))}
              />
              <LinkEditor
                title="External resource links"
                items={form.externalLinks}
                nameLabel="Link title"
                urlLabel="External URL"
                onChange={(items) => updateForm("externalLinks", items.map((item) => ({ title: item.title || item.name || "", url: item.url })))}
              />
            </div>
            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-4">
              <Button type="button" variant="outline" onClick={() => { setForm(null); setEditingLesson(null); }}>Cancel</Button>
              <Button type="submit" disabled={saving || !formModules.length}>{saving ? "Saving…" : editingLesson ? "Save lesson" : "Create lesson"}</Button>
            </div>
          </form>
        </div>
      )}

      {viewingLesson && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="lesson-view-title">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="lesson-view-title" className="text-xl font-bold text-text">{viewingLesson.title}</h2>
                <p className="mt-1 text-sm text-slate-500">{relatedTitle(viewingLesson.course)} · {relatedTitle(viewingLesson.module)}</p>
              </div>
              <button type="button" onClick={() => setViewingLesson(null)} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="Close lesson details">✕</button>
            </div>
            {youtubeId(viewingLesson) && <div className="mt-5"><YouTubeVideoPlayer videoId={youtubeId(viewingLesson)!} title={viewingLesson.title} /></div>}
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <Detail label="Type" value={viewingLesson.lessonType || viewingLesson.type || "video"} />
              <Detail label="Duration" value={viewingLesson.duration || "—"} />
              <Detail label="Status" value={viewingLesson.isPublished ? "Published" : "Draft"} />
              <Detail label="Free preview" value={viewingLesson.isPreview ? "Yes" : "No"} />
              <Detail label="Slug" value={viewingLesson.slug || "—"} />
              <Detail label="Last updated" value={formatUpdatedAt(viewingLesson.updatedAt)} />
            </dl>
            {viewingLesson.description && <p className="mt-4 whitespace-pre-wrap text-sm text-slate-700">{viewingLesson.description}</p>}
            {viewingLesson.richTextContent && <pre className="mt-4 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm text-slate-700">{viewingLesson.richTextContent}</pre>}
            {Boolean(viewingLesson.resources?.length || viewingLesson.externalLinks?.length) && (
              <div className="mt-5">
                <h3 className="font-semibold text-text">Resources</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {[...(viewingLesson.resources || []).map((item) => ({ title: item.name, url: item.url })), ...(viewingLesson.externalLinks || [])].map((item, index) => (
                    <li key={`${item.url}-${index}`}><a className="text-primary hover:underline" href={item.url} target="_blank" rel="noreferrer">{item.title || item.url}</a></li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 flex justify-end"><Button variant="outline" onClick={() => setViewingLesson(null)}>Close</Button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-text">{value.toLocaleString()}</p></div>;
}

function StatusBadge({ published }: { published: boolean }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${published ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{published ? "Published" : "Draft"}</span>;
}

function Field({ label, required, className = "", children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return <label className={`block text-sm font-medium text-slate-700 ${className}`}>{label}{required && <span className="ml-1 text-red-600">*</span>}<div className="mt-1">{children}</div></label>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-medium capitalize text-slate-800">{value}</dd></div>;
}

function LinkEditor({
  title,
  items,
  nameLabel,
  urlLabel,
  onChange,
}: {
  title: string;
  items: { title?: string; name?: string; url: string }[];
  nameLabel: string;
  urlLabel: string;
  onChange: (items: { title?: string; name?: string; url: string }[]) => void;
}) {
  return (
    <div className="sm:col-span-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
        <button type="button" onClick={() => onChange([...items, { title: "", name: "", url: "" }])} className="text-sm font-medium text-primary hover:underline">Add resource</button>
      </div>
      {items.length === 0 && <p className="mt-2 text-xs text-slate-500">No resources added.</p>}
      <div className="mt-2 space-y-2">
        {items.map((item, index) => (
          <div key={index} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <input
              aria-label={nameLabel}
              maxLength={200}
              value={item.title ?? item.name ?? ""}
              onChange={(event) => onChange(items.map((entry, entryIndex) => entryIndex === index ? { ...entry, title: event.target.value, name: event.target.value } : entry))}
              placeholder={nameLabel}
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <input
              aria-label={urlLabel}
              type="url"
              maxLength={2000}
              value={item.url}
              onChange={(event) => onChange(items.map((entry, entryIndex) => entryIndex === index ? { ...entry, url: event.target.value } : entry))}
              placeholder="https://…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2"
            />
            <button type="button" onClick={() => onChange(items.filter((_, entryIndex) => entryIndex !== index))} className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
