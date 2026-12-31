import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Demo canvas — A2EFlow",
  description:
    "Try the A2EFlow node canvas with a ready-made setup — prompts written, sample media on the nodes, cost shown before every run.",
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
