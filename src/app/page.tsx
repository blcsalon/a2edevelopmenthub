import type { Metadata } from "next";
import { ReferenceLanding } from "@/components/Landing/ReferenceLanding";

export const metadata: Metadata = {
  title: "A2EFlow — One visual studio for every AI workflow",
  description:
    "Connect prompts, image, video and audio models in one visual workflow. Compare outputs, preview scenes and check available provider estimates before you generate.",
  openGraph: {
    title: "A2EFlow — One visual studio for every AI workflow",
    description:
      "From first idea to finished media. Build connected AI workflows in one visual canvas.",
    url: "https://a2eflow.com",
    siteName: "A2EFlow",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function Home() {
  return <ReferenceLanding />;
}
