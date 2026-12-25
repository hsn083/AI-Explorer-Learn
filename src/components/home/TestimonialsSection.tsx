import { Quote, Star } from "lucide-react";
import { extractYoutubeVideoId } from "@/lib/youtube";

export interface PublicTestimonial {
  _id: string;
  name: string;
  designation?: string;
  quote: string;
  rating: number;
  mediaType: "image" | "video";
  mediaUrl: string;
}

export function TestimonialsSection({ testimonials }: { testimonials: PublicTestimonial[] }) {
  if (!testimonials.length) return null;

  return (
    <section className="home-section" aria-labelledby="testimonials-heading">
      <div className="section-heading">
        <span className="eyebrow">Learner stories</span>
        <h2 id="testimonials-heading">Reviews from our community</h2>
        <p>See what learners say about their experience with AI Explorer Academy.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((testimonial) => {
          const youtubeVideoId = testimonial.mediaType === "video"
            ? extractYoutubeVideoId(testimonial.mediaUrl)
            : null;
          return (
            <article key={testimonial._id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              {testimonial.mediaType === "image" ? (
                <a
                  href={testimonial.mediaUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open full-size review photo from ${testimonial.name}`}
                  className="flex max-h-56 w-full items-center justify-center overflow-hidden bg-slate-100 p-3"
                >
                  <img
                    src={testimonial.mediaUrl}
                    alt={`${testimonial.name} review`}
                    loading="lazy"
                    className="h-auto max-h-48 w-auto max-w-full object-contain"
                  />
                </a>
              ) : (
                <div className="aspect-video w-full overflow-hidden bg-slate-100">
                  {youtubeVideoId ? (
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}`}
                      title={`${testimonial.name} video review`}
                      loading="lazy"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  ) : (
                    <video src={testimonial.mediaUrl} controls preload="metadata" className="h-full w-full object-contain" aria-label={`${testimonial.name} video review`} />
                  )}
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex text-amber-500" aria-label={`${testimonial.rating} out of 5 stars`}>
                    {Array.from({ length: testimonial.rating }, (_, index) => <Star key={index} size={16} fill="currentColor" />)}
                  </div>
                  <Quote size={20} className="text-primary/50" aria-hidden="true" />
                </div>
                <p className="flex-1 whitespace-pre-wrap text-sm leading-6 text-slate-600">{testimonial.quote}</p>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="font-semibold text-text">{testimonial.name}</p>
                  {testimonial.designation && <p className="mt-1 text-xs text-slate-500">{testimonial.designation}</p>}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
