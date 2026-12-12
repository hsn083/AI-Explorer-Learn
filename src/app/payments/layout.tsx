import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function PaymentsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser(["student"]);
  if (!user) redirect("/login?portal=student&next=%2Fpayments");

  return children;
}
