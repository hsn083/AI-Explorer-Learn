import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Learning Packages",
  description: "Explore AI Explorer learning packages and build practical digital skills with flexible online courses.",
  alternates: { canonical: "/packages" },
};

export default function PackagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
