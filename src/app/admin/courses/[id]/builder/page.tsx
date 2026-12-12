"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { showAdminSuccessToast } from "@/lib/admin-toast";
import { YouTubeVideoPlayer } from "@/components/video/YouTubeVideoPlayer";
import { extractYoutubeVideoId, isYoutubeVideoId } from "@/lib/youtube";

function getSavedYoutubeUrl(lesson: any): string {
  const savedId = isYoutubeVideoId(lesson.youtubeVideoId)
    ? lesson.youtubeVideoId
    : lesson.videoProvider === "youtube" && isYoutubeVideoId(lesson.providerVideoId)
      ? lesson.providerVideoId
      : null;
  if (savedId) return lesson.videoUrl || `https://www.youtube.com/watch?v=${savedId}`;
  return extractYoutubeVideoId(lesson.videoUrl || "") ? lesson.videoUrl : "";
}

export default function CourseBuilderPage() {
  const params = useParams<{ id: string }>();
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [moduleTitle, setModuleTitle] = useState("");
  const [lessonDraft, setLessonDraft] = useState<Record<string, any>>({});
  const [videoDraft, setVideoDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState("");

  const load = async () => {
    try {
      const response = await apiFetch(`/api/admin/courses/${params.id}/curriculum`);
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not load curriculum.");
      setCourse(data.course);
      setModules(data.modules || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load curriculum.");
    }
  };
  useEffect(() => { load(); }, [params.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const addModule = async () => {
    if (!moduleTitle.trim()) return;
    try {
      const response = await apiFetch(`/api/admin/courses/${params.id}/curriculum`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", title: moduleTitle }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not add module.");
      toast.success("Module added.");
      setModuleTitle("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add module.");
    }
  };

  const deleteModule = async (moduleId: string) => {
    if (!window.confirm("Delete this module? Lessons with student progress will be preserved and archived.")) return;
    try {
      const response = await apiFetch(`/api/admin/courses/${params.id}/curriculum`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", moduleId }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete module.");
      showAdminSuccessToast(data.archived ? "Module archived." : "Module deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete module.");
    }
  };

  const saveLesson = async (moduleId: string, lessonId?: string) => {
    setSaving(moduleId);
    try {
      const draft = lessonDraft[moduleId] || {};
      const payload = { action: lessonId ? "update" : "create", moduleId, lessonId, ...draft };
      const response = await apiFetch(`/api/admin/courses/${params.id}/lessons`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save lesson.");
      toast.success("Lesson saved.");
      setLessonDraft((current) => ({ ...current, [moduleId]: {} }));
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save lesson.");
    } finally {
      setSaving("");
    }
  };

  const deleteLesson = async (moduleId: string, lessonId: string) => {
    if (!window.confirm("Delete this lesson? Lessons with student progress will be archived.")) return;
    try {
      const response = await apiFetch(`/api/admin/courses/${params.id}/lessons`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete", moduleId, lessonId }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not delete lesson.");
      showAdminSuccessToast(data.archived ? "Lesson archived." : "Lesson deleted.");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete lesson.");
    }
  };

  const saveVideoUrl = async (moduleId: string, lessonId: string, videoUrl: string) => {
    const videoId = videoUrl ? extractYoutubeVideoId(videoUrl) : null;
    if (videoUrl && !videoId) return toast.error("Enter a valid YouTube video URL (watch, Shorts, or youtu.be).");

    setSaving(lessonId);
    try {
      const response = await apiFetch(`/api/admin/courses/${params.id}/lessons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update", moduleId, lessonId, videoUrl }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) throw new Error(data.error || "Could not save YouTube video.");
      toast.success(videoId ? "YouTube video saved." : "Lesson video removed.");
      setVideoDraft((current) => {
        const next = { ...current };
        delete next[lessonId];
        return next;
      });
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save YouTube video.");
    } finally {
      setSaving("");
    }
  };

  if (!course) return <p className="text-sm text-slate-500">Loading curriculum...</p>;
  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-sm font-medium text-primary">Course curriculum</p>
      <h1 className="mt-1 text-3xl font-bold text-text">{course.title}</h1>
      <div className="mt-6 flex gap-3">
        <input value={moduleTitle} onChange={(event) => setModuleTitle(event.target.value)} placeholder="New module title" className="flex-1 rounded-xl border border-slate-200 px-3 py-2" />
        <Button onClick={addModule}>Add module</Button>
      </div>
      <div className="mt-6 space-y-5">
        {modules.map((module, moduleIndex) => (
          <section key={module._id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs uppercase text-slate-400">Module {moduleIndex + 1}</p><h2 className="text-lg font-semibold">{module.title}</h2></div>
              <button onClick={() => deleteModule(module._id)} className="text-sm text-red-600">Delete module</button>
            </div>
            <div className="mt-4 space-y-3">
              {module.lessons.map((lesson: any) => (
                <article key={lesson._id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><p className="font-medium text-text">{lesson.title}</p><p className="text-xs text-slate-500">{lesson.lessonType || lesson.type} · {lesson.isPublished ? "Published" : "Draft"} · {getSavedYoutubeUrl(lesson) ? "YouTube video attached" : lesson.videoUid ? "Legacy video attached; add a YouTube URL to replace it" : "No video attached"}</p></div>
                    <button onClick={() => deleteLesson(module._id, lesson._id)} className="text-sm text-red-600">Delete lesson</button>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div>
                      <label htmlFor={`youtube-url-${lesson._id}`} className="block text-sm font-medium text-slate-700">YouTube video URL</label>
                      <input
                        id={`youtube-url-${lesson._id}`}
                        type="url"
                        value={videoDraft[lesson._id] ?? getSavedYoutubeUrl(lesson)}
                        onChange={(event) => setVideoDraft((current) => ({ ...current, [lesson._id]: event.target.value }))}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                      />
                      <p className="mt-1 text-xs text-slate-500">Upload your course video to YouTube and set its visibility to Unlisted. Copy its URL and paste it here. Private videos cannot be watched through normal embedding. Unlisted videos can still be shared by anyone with the link.</p>
                      {videoDraft[lesson._id] && !extractYoutubeVideoId(videoDraft[lesson._id]) && (
                        <p role="alert" className="mt-1 text-xs text-red-600">Enter a valid YouTube video URL (watch, Shorts, or youtu.be).</p>
                      )}
                      <Button className="mt-3" variant="outline" size="sm" onClick={() => saveVideoUrl(module._id, lesson._id, videoDraft[lesson._id] ?? getSavedYoutubeUrl(lesson))} disabled={saving === lesson._id}>
                        {saving === lesson._id ? "Saving..." : "Save video URL"}
                      </Button>
                    </div>
                    {extractYoutubeVideoId(videoDraft[lesson._id] ?? getSavedYoutubeUrl(lesson)) && (
                      <YouTubeVideoPlayer
                        key={extractYoutubeVideoId(videoDraft[lesson._id] ?? getSavedYoutubeUrl(lesson))!}
                        videoId={extractYoutubeVideoId(videoDraft[lesson._id] ?? getSavedYoutubeUrl(lesson))!}
                        title={lesson.title}
                      />
                    )}
                  </div>
                </article>
              ))}
            </div>
            <details className="mt-4 rounded-xl border border-slate-100 p-4">
              <summary className="cursor-pointer font-medium">Add lesson</summary>
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <input placeholder="Lesson title" value={lessonDraft[module._id]?.title || ""} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], title: e.target.value } }))} className="rounded-xl border border-slate-200 px-3 py-2" />
                <select value={lessonDraft[module._id]?.lessonType || "video"} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], lessonType: e.target.value } }))} className="rounded-xl border border-slate-200 px-3 py-2"><option value="video">Video</option><option value="text">Text</option><option value="pdf">PDF</option><option value="quiz">Quiz</option><option value="assignment">Assignment</option><option value="mixed">Mixed</option></select>
                <textarea placeholder="Lesson description" value={lessonDraft[module._id]?.description || ""} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], description: e.target.value } }))} className="min-h-24 rounded-xl border border-slate-200 px-3 py-2 md:col-span-2" />
                <textarea placeholder="Rich text / written lesson content (HTML supported)" value={lessonDraft[module._id]?.richTextContent || ""} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], richTextContent: e.target.value } }))} className="min-h-32 rounded-xl border border-slate-200 px-3 py-2 md:col-span-2" />
                <div className="md:col-span-2">
                  <label htmlFor={`new-youtube-url-${module._id}`} className="block text-sm font-medium text-slate-700">YouTube video URL</label>
                  <input id={`new-youtube-url-${module._id}`} type="url" placeholder="https://www.youtube.com/watch?v=..." value={lessonDraft[module._id]?.videoUrl || ""} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], videoUrl: e.target.value } }))} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />
                  <p className="mt-1 text-xs text-slate-500">Upload your course video to YouTube and set its visibility to Unlisted. Copy its URL and paste it here. Private videos cannot be watched through normal embedding. Unlisted videos can still be shared by anyone with the link.</p>
                  {lessonDraft[module._id]?.videoUrl && extractYoutubeVideoId(lessonDraft[module._id].videoUrl) && (
                    <div className="mt-3 max-w-xl">
                      <YouTubeVideoPlayer key={extractYoutubeVideoId(lessonDraft[module._id].videoUrl)!} videoId={extractYoutubeVideoId(lessonDraft[module._id].videoUrl)!} title={lessonDraft[module._id]?.title || "Lesson preview"} />
                    </div>
                  )}
                  {lessonDraft[module._id]?.videoUrl && !extractYoutubeVideoId(lessonDraft[module._id].videoUrl) && (
                    <p role="alert" className="mt-1 text-xs text-red-600">Enter a valid YouTube video URL (watch, Shorts, or youtu.be).</p>
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(lessonDraft[module._id]?.isPreview)} onChange={(e) => setLessonDraft((c) => ({ ...c, [module._id]: { ...c[module._id], isPreview: e.target.checked } }))} />Free preview</label>
              </div>
              <Button className="mt-4" onClick={() => saveLesson(module._id)} disabled={saving === module._id}>{saving === module._id ? "Saving..." : "Save lesson"}</Button>
            </details>
          </section>
        ))}
        {modules.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">No modules yet.</p>}
      </div>
    </div>
  );
}
