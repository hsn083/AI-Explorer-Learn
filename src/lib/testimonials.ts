import { extractYoutubeVideoId } from "@/lib/youtube";
import { z } from "zod";

export function isSupportedTestimonialVideoUrl(value: string) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") return false;
  return Boolean(extractYoutubeVideoId(value)) || /\.(mp4|webm|ogg)$/i.test(url.pathname);
}

export const testimonialSchema = z.object({
  name: z.string().trim().min(2).max(120),
  designation: z.string().trim().max(120).optional(),
  quote: z.string().trim().min(3).max(2000),
  rating: z.number().int().min(1).max(5),
  mediaType: z.enum(["image", "video"]),
  mediaUrl: z.string().trim().url().max(2000),
  isPublished: z.boolean(),
  order: z.number().int().min(0).max(10000),
}).strict().superRefine((value, context) => {
  let mediaUrl: URL;
  try {
    mediaUrl = new URL(value.mediaUrl);
  } catch {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["mediaUrl"], message: "Enter a valid media URL." });
    return;
  }
  if (mediaUrl.protocol !== "https:") {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["mediaUrl"], message: "Media URLs must use HTTPS." });
  }
  if (value.mediaType === "video" && !isSupportedTestimonialVideoUrl(value.mediaUrl)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["mediaUrl"], message: "Use a YouTube, MP4, WebM, or OGG video URL." });
  }
});
