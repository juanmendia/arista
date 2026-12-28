import { redirect } from "next/navigation";
import { userFromCookies } from "@/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await userFromCookies();
  if (!user) redirect("/login");
  return children;
}
