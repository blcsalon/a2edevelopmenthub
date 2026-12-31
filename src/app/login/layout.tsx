import type { Metadata } from "next";

/** Login is a client page — its metadata lives on this server layout. */
export const metadata: Metadata = {
  title: "Sign in — A2EFlow",
  description: "Sign in to A2EFlow — your workflows and settings follow you across devices.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
