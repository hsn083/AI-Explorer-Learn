import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function DashboardBrand({
  href,
  compact = false,
}: {
  href: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="AI Explorer dashboard home"
      className="flex min-w-0 items-center gap-2"
    >
      <GraduationCap
        className={
          compact
            ? "h-8 w-8 shrink-0 text-[#1261F5]"
            : "h-9 w-9 shrink-0 text-[#1261F5]"
        }
        strokeWidth={2.2}
        aria-hidden="true"
      />
      <span
        className={`whitespace-nowrap font-bold tracking-tight ${
          compact ? "text-lg" : "text-xl"
        }`}
      >
        <span className="text-[#071B49]">AI</span>{" "}
        <span className="text-[#1261F5]">Explorer</span>
      </span>
    </Link>
  );
}
