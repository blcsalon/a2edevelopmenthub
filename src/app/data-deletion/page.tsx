import { redirect } from "next/navigation";

// Keep the former deletion URL working while centralizing account help in Support.
export default function DataDeletionPage() {
  redirect("/support#account-deletion");
}
