import { redirect } from "next/navigation";

// Keep the former contact URL working while centralizing support requests.
export default function ContactPage() {
  redirect("/support#contact");
}
