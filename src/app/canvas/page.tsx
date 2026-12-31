import type { Metadata } from "next";
import { CanvasAppLoader } from "@/components/CanvasAppLoader";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Workflow Canvas — A2EFlow",
  description: "Build and run connected AI image, video and audio workflows on the A2EFlow node canvas.",
};

export default function CanvasPage() {
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  const supabaseConfig = url && key ? { url, key } : null;

  return <CanvasAppLoader supabaseConfig={supabaseConfig} />;
}
