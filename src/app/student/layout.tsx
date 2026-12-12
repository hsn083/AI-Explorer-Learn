import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getCurrentUser } from "@/lib/auth";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser(["student"]);
  if (!user) redirect("/login?portal=student&next=%2Fstudent");

  return <DashboardShell>{children}</DashboardShell>;
}
