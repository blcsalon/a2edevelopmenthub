import type { Metadata } from "next";
import { BackHome } from "@/components/BackHome";
import Link from "next/link";

export const metadata: Metadata = { title: "Pricing — A2EFlow" };

export default function PricingPage() {
  return <div className="a2e-public-shell flex min-h-screen flex-col"><BackHome /><main className="a2e-page-content a2e-doc flex-1">
    <h1 className="text-2xl font-semibold">Pricing</h1><p className="text-xs text-mute">Last updated: 29 December 2026</p>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Using A2EFlow</h2><p>A2EFlow provides the workflow canvas and model interface. Access to the public site and workflow-building features may be available without an A2EFlow subscription. Any paid A2EFlow feature or plan will be identified before checkout.</p></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Generation costs</h2><p>AI generation is performed by the provider or API gateway you select, such as Cheap.dev or A2E.ai. That provider sets the applicable rates, usage units, billing rules, taxes and payment requirements. You are responsible for charges incurred through your own API credentials.</p><p>Where supported, the app may display live catalog-backed estimates. Estimates are informational, can change, and may differ from the provider&apos;s final charge. A missing estimate does not mean a request is free.</p></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Shared access and credits</h2><p>Any shared API allowance, promotional credits, or owner-issued access code is optional and subject to its displayed balance, eligibility and usage conditions. A displayed estimate is not a guaranteed maximum provider charge.</p></section>
    <p className="text-sm leading-relaxed text-mute">Browse the <Link className="underline" href="/models">model catalogue</Link> for currently supported models and available price estimates.</p>
  </main></div>;
}
