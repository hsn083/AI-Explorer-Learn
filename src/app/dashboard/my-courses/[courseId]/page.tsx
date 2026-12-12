"use client";

import { apiFetch, readApiResponse } from "@/lib/api-response";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingBox, ErrorBox } from "@/components/dashboard/State";
import { YouTubeVideoPlayer } from "@/components/video/YouTubeVideoPlayer";

interface LearnLesson {
  _id: string;
  title: string;
  lessonType: string;
  duration: string;
  progress?: { isCompleted?: boolean; lastPosition?: number; watchTimeSeconds?: number } | null;
}
interface LearnModule {
  _id: string;
  title: string;
  lessons: LearnLesson[];
}

export default function CourseLearningPage({ params }: { params: { courseId: string } }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [course, setCourse] = useState<any>(null);
  const [modules, setModules] = useState<LearnModule[]>([]);
  const [currentLesson, setCurrentLesson] = useState<LearnLesson | null>(null);
  const [lessonDetail, setLessonDetail] = useState<any>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    apiFetch(`/api/student/courses/${params.courseId}/learn`)
      .then(async (response) => {
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.error || "Could not load course.");
        setCourse(data.course);
        setModules(data.modules || []);
        const first = data.modules?.flatMap((module: LearnModule) => module.lessons)[0];
        if (first) setCurrentLesson(first);
      })
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : "Could not load course."))
      .finally(() => setLoading(false));
  }, [params.courseId]);

  useEffect(() => {
    if (!currentLesson) return;
    const controller = new AbortController();
    setLessonDetail(null);
    setError("");
    apiFetch(`/api/student/courses/${params.courseId}/lessons/${currentLesson._id}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.error || "Could not load lesson.");
        setLessonDetail(data.lesson);
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) {
          setError(loadError instanceof Error ? loadError.message : "Could not load lesson.");
        }
      });
    return () => controller.abort();
  }, [currentLesson, params.courseId]);

  const markComplete = async () => {
    if (!currentLesson) return;
    const response = await apiFetch(`/api/student/courses/${params.courseId}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: currentLesson._id, completed: true }),
    });
    const data = await readApiResponse(response);
    if (!response.ok) setError(data.error || "Could not save progress.");
    else {
      const progress = { ...(currentLesson.progress || {}), isCompleted: true };
      setCurrentLesson({ ...currentLesson, progress });
      setModules((current) => current.map((module) => ({
        ...module,
        lessons: module.lessons.map((lesson) => lesson._id === currentLesson._id ? { ...lesson, progress } : lesson),
      })));
    }
  };

  const savePlaybackProgress = async (progress: { lastPosition: number; duration: number; watchedSeconds: number }) => {
    if (!currentLesson) return;
    try {
      const response = await apiFetch(`/api/student/courses/${params.courseId}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId: currentLesson._id, ...progress }),
      });
      const data = await readApiResponse(response);
      if (!response.ok) setError(data.error || "Could not save lesson progress.");
      else {
        setModules((current) => current.map((module) => ({
          ...module,
          lessons: module.lessons.map((lesson) => lesson._id === currentLesson._id ? { ...lesson, progress: data.progress } : lesson),
        })));
      }
    } catch {
      setError("Could not save lesson progress. Check your connection and try again.");
    }
  };

  if (loading) return <LoadingBox />;
  if (error && !course) return <ErrorBox message={error} />;
  if (!course) return <ErrorBox message="Course is unavailable." />;
  const flatLessons = modules.flatMap((module) => module.lessons);
  const currentIndex = currentLesson ? flatLessons.findIndex((lesson) => lesson._id === currentLesson._id) : -1;

  return (
    <div>
      <h1 className="mb-6 break-words text-2xl font-bold text-text">{course.title}</h1>
      <Button className="mb-3 lg:hidden" variant="outline" aria-expanded={drawerOpen} aria-controls="course-curriculum" onClick={() => setDrawerOpen((open) => !open)}>Course curriculum</Button>
      <div className="grid min-w-0 gap-6 lg:grid-cols-12">
        <div id="course-curriculum" className={`${drawerOpen ? "block" : "hidden"} min-w-0 max-h-[55vh] overflow-y-auto rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:col-span-4 lg:block lg:max-h-[70vh]`}>
          <h2 className="text-lg font-bold text-text pb-3 border-b border-slate-100 mb-2">Course Content</h2>
          {modules.map((module) => (
            <div key={module._id} className="mt-3">
              <p className="px-2 py-1 text-sm font-semibold text-slate-700">{module.title}</p>
              {module.lessons.map((lesson) => (
                <button key={lesson._id} onClick={() => { setCurrentLesson(lesson); setDrawerOpen(false); }} className={`my-1 w-full rounded-lg px-3 py-2 text-left text-sm ${currentLesson?._id === lesson._id ? "bg-primary/10 text-primary" : "text-slate-600 hover:bg-slate-50"}`}>
                  {lesson.progress?.isCompleted ? "✓ " : ""}{lesson.title}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="min-w-0 lg:col-span-8">
          <div className="mb-6">
            {lessonDetail?.youtubeVideoId ? (
              <YouTubeVideoPlayer key={`${currentLesson?._id}-${lessonDetail.youtubeVideoId}`} videoId={lessonDetail.youtubeVideoId} title={currentLesson?.title || "Course lesson"} onProgress={savePlaybackProgress} />
            ) : (
              <div className="aspect-video rounded-xl bg-slate-100 flex flex-col items-center justify-center gap-2">
                <Play className="w-8 h-8 text-primary" />
                <p className="text-sm text-slate-600">{lessonDetail ? "No video is available for this lesson yet." : currentLesson?.title || "Select a lesson"}</p>
              </div>
            )}
          </div>
          {lessonDetail?.richTextContent && <article className="prose mb-6 max-w-none rounded-xl bg-white p-5" dangerouslySetInnerHTML={{ __html: lessonDetail.richTextContent }} />}
          {lessonDetail?.description && <p className="mb-6 rounded-xl bg-white p-5 text-sm text-slate-600">{lessonDetail.description}</p>}
          {lessonDetail?.resources?.length > 0 && <div className="mb-6 rounded-xl bg-white p-5"><p className="font-semibold">Resources</p>{lessonDetail.resources.map((resource: any) => <a key={resource.url} href={resource.url} target="_blank" rel="noreferrer" className="mt-2 block text-sm text-primary">{resource.name}</a>)}</div>}
          {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
          <div className="flex flex-wrap justify-between gap-3">
            <Button variant="outline" size="sm" disabled={currentIndex <= 0} onClick={() => setCurrentLesson(flatLessons[currentIndex - 1])}>Previous</Button>
            <Button variant="secondary" size="sm" onClick={markComplete}>Mark Complete</Button>
            <Button size="sm" disabled={currentIndex < 0 || currentIndex === flatLessons.length - 1} onClick={() => setCurrentLesson(flatLessons[currentIndex + 1])}>Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
