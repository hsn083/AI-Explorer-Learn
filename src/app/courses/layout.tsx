import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Online Courses",
  description: "Browse practical online courses in AI, digital skills, design, video editing, and web development from AI Explorer.",
  alternates: { canonical: "/courses" },
};

export default function CoursesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
