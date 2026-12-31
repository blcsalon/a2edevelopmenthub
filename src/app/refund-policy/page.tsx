import type { Metadata } from "next";
import { BackHome } from "@/components/BackHome";

export const metadata: Metadata = { title: "Refund Policy — A2EFlow" };

export default function RefundPolicyPage() {
  return <div className="a2e-public-shell flex min-h-screen flex-col"><BackHome /><main className="a2e-page-content a2e-doc flex-1">
    <h1 className="text-2xl font-semibold">Refund Policy</h1><p className="text-xs text-mute">Last updated: 29 December 2026</p>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Third-party generation charges</h2><p>A2EFlow is a workflow interface. When you use your own API credentials, generation charges are assessed by the API gateway or model provider, not collected by A2EFlow. Refund requests for those charges must be submitted to the provider under its billing and refund terms. A2EFlow cannot reverse a third-party charge.</p></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">A2EFlow payments and credits</h2><p>If A2EFlow offers a paid product, subscription, or credit purchase in the future, the checkout terms shown at purchase will govern eligibility, cancellation and refunds. For an erroneous duplicate charge or a payment you believe was not authorized, contact support promptly with the transaction reference and date. Do not include full card numbers or security codes.</p><p>Promotional, complimentary, or owner-issued shared API allowances have no cash value and are not transferable unless the offer expressly says otherwise. Unused allowances may expire or be revoked according to the terms of the offer.</p></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Consumer rights</h2><p>Nothing in this policy limits mandatory rights or remedies available under the consumer-protection laws that apply to you.</p></section>
    <p className="text-sm leading-relaxed text-mute">For help, use the Contact Us page and include only the minimum information needed to identify the transaction.</p>
  </main></div>;
}
