import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { ResetDataButton } from "@/components/admin/ResetDataButton";
import { SignOutButton } from "@/components/admin/SignOutButton";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get("x-ai-explorer-pathname");
  if (pathname === "/admin/login") return <>{children}</>;

  const user = await getCurrentUser(["admin", "super_admin"]);
  if (!user) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="min-h-screen lg:ml-72">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-2 border-b border-slate-100 bg-white px-3 sm:gap-4 sm:px-5 lg:px-8">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">Platform Administration</p>
            <p className="hidden truncate text-xs text-slate-500 sm:block">Signed in as {user.name} · {user.role.replace("_", " ")}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <ResetDataButton />
            <SignOutButton portal="admin" />
          </div>
        </header>
        <AdminSidebar />
        <main className="min-w-0 p-3 sm:p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
