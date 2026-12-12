import { cn } from "@/lib/utils";

export interface ThumbnailProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
}

export function Thumbnail({ src, alt, width = 200, height = 133, className }: ThumbnailProps) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-xl transition-all duration-300 hover:opacity-90", className)}
      style={{ width: "100%", maxWidth: width, aspectRatio: `${width} / ${height}` }}
    >
      <img src={src} alt={alt} width={width} height={height} className="h-full w-full object-cover" />
    </div>
  );
}
