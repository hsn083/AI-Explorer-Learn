import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getCurrentUser } from "@/lib/auth";
import { getRoleHome } from "@/lib/role-routing";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser(["affiliate"]);
  if (!user) redirect("/login?next=%2Fdashboard");
  if (user.role !== "affiliate") redirect(getRoleHome(user.role));

  return <DashboardShell>{children}</DashboardShell>;
}
