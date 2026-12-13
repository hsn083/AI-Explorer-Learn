import Image from "next/image";
import Link from "next/link";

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
      <Image
        src="/logo.png"
        alt=""
        width={1672}
        height={941}
        aria-hidden="true"
        className={compact ? "h-8 w-auto" : "h-9 w-auto"}
      />
      <span
        className={`whitespace-nowrap font-bold text-navy ${
          compact ? "text-base" : "text-xl"
        }`}
      >
        AI Explorer
      </span>
    </Link>
  );
}
