import { Play } from "lucide-react";
import { YouTubeVideoPlayer } from "@/components/video/YouTubeVideoPlayer";

export interface FreePreviewModule {
  _id: string;
  title: string;
  lessons: {
    _id: string;
    title: string;
    description?: string;
    richTextContent?: string;
    duration: string;
    youtubeVideoId?: string;
  }[];
}

function toPlainText(content: string) {
  return content
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .trim();
}

export function FreePreviewLessons({ modules }: { modules: FreePreviewModule[] }) {
  if (!modules.length) return null;

  return (
    <section className="mt-10 w-full min-w-0" aria-labelledby="free-preview-heading">
      <div className="mb-5">
        <span className="badge bg-emerald-100 text-emerald-800">Free preview</span>
        <h2 id="free-preview-heading" className="mt-3 text-2xl font-bold text-text">
          Try a lesson for free
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Watch these course previews without signing in or purchasing.
        </p>
      </div>
      <div className="space-y-6">
        {modules.map((module) => (
          <section key={module._id} className="card min-w-0 p-3 sm:p-5">
            <h3 className="mb-4 text-lg font-semibold text-text">{module.title}</h3>
            <div className="space-y-5">
              {module.lessons.map((lesson) => {
                const lessonText = lesson.richTextContent ? toPlainText(lesson.richTextContent) : "";
                return (
                  <article key={lesson._id} className="grid min-w-0 grid-cols-1 gap-5 border-t border-slate-100 pt-5 first:border-0 first:pt-0 lg:grid-cols-2">
                    <div className="w-full min-w-0">
                      {lesson.youtubeVideoId ? (
                        <YouTubeVideoPlayer videoId={lesson.youtubeVideoId} title={lesson.title} />
                      ) : (
                        <div className="flex aspect-video items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
                          <Play className="mr-2 h-5 w-5" /> Preview lesson
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="break-words font-semibold text-text">{lesson.title}</h4>
                        {lesson.duration && <span className="text-xs text-slate-500">{lesson.duration}</span>}
                      </div>
                      {lesson.description && <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{lesson.description}</p>}
                      {lessonText && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{lessonText}</p>}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}
