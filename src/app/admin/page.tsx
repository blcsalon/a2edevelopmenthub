import { redirect } from "next/navigation";
import { OwnerCodes } from "@/components/OwnerCodes";
import { isOwner } from "@/lib/redeem/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner dashboard — A2EFlow" };

export default async function AdminPage() {
  const { user, allowed } = await isOwner();
  if (!user) redirect("/login?next=%2Fadmin");
  if (!allowed) redirect("/dashboard");
  return <OwnerCodes />;
}
