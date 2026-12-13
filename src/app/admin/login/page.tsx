import { redirect } from "next/navigation";
import LoginPage from "@/app/login/page";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminLoginPage() {
  const user = await getCurrentUser(["admin", "super_admin"]);
  if (user) redirect("/admin");

  return <LoginPage />;
}
