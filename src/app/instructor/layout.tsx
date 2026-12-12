import { redirect } from "next/navigation";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { getCurrentUser } from "@/lib/auth";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser(["instructor"]);
  if (!user) redirect("/login?portal=instructor&next=%2Finstructor");

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-5">
          <a href="/instructor" className="min-w-0 truncate font-bold text-lg text-navy">AI Explorer <span className="text-sm font-medium text-slate-500">Instructor</span></a>
          <SignOutButton portal="instructor" />
        </div>
      </header>
      <main className="mx-auto max-w-7xl min-w-0 p-4 sm:p-5 lg:p-8">{children}</main>
    </div>
  );
}
