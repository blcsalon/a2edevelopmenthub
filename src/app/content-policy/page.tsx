import type { Metadata } from "next";
import { BackHome } from "@/components/BackHome";

export const metadata: Metadata = { title: "Content Policy — A2EFlow" };

export default function ContentPolicyPage() {
  return <div className="a2e-public-shell flex min-h-screen flex-col"><BackHome /><main className="a2e-page-content a2e-doc flex-1">
    <h1 className="text-2xl font-semibold">Content Policy</h1>
    <p className="text-xs text-mute">Last updated: 29 December 2026</p>
    <p className="text-sm leading-relaxed text-mute">This policy applies to prompts, uploaded media, generated outputs, shared workflows and other activity using A2EFlow. You are responsible for ensuring your use complies with applicable law and the terms of the model provider and API gateway you select.</p>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Prohibited use</h2><ul className="list-disc space-y-2 pl-5"><li>Content that sexually exploits or endangers minors, or depicts child sexual abuse.</li><li>Credible threats, targeted harassment, doxxing, or encouragement of violence.</li><li>Fraud, scams, phishing, malware, or instructions intended to facilitate serious wrongdoing.</li><li>Non-consensual intimate imagery or sexualized depictions of identifiable people without consent.</li><li>Impersonation, deceptive synthetic media, or use of another person&apos;s likeness in ways that violate their rights or applicable law.</li><li>Content that infringes copyright, trademark, privacy, publicity, or other third-party rights.</li><li>Attempts to bypass safety systems, provider restrictions, rate limits, or access controls.</li></ul></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Your responsibilities</h2><p>Only upload media you are authorized to use. Obtain consent where required, label synthetic or materially altered media when appropriate, and review generated outputs before publishing or relying on them. You are responsible for downstream distribution and compliance with local laws.</p></section>
    <section className="space-y-2 text-sm leading-relaxed text-mute"><h2 className="text-base font-semibold text-ink">Enforcement and reporting</h2><p>We may investigate reports, restrict access, remove or disable access to content, or suspend accounts where reasonably necessary to protect users, comply with law, or enforce this policy. Provider-level moderation may separately reject requests or restrict your provider account.</p><p>To report suspected abuse, use the Report abuse link in the site footer and include the relevant page or generation identifier. Do not send passwords, API keys, or other secrets.</p></section>
  </main></div>;
}
