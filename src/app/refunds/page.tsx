import type { Metadata } from "next";
import { BackHome } from "@/components/BackHome";

export const metadata: Metadata = { title: "Refund Policy — A2EFlow" };

export default function RefundsPage() {
  return (
    <div className="a2e-public-shell flex min-h-screen flex-col">
      <BackHome />
      <main className="a2e-page-content a2e-doc flex-1">
        <h1 className="text-2xl font-semibold">Refund Policy</h1>
        <p className="text-xs text-mute">Last updated: 12 December 2026</p>
        <section className="space-y-2 text-sm leading-relaxed text-mute">
          <h2 className="text-base font-semibold text-ink">A2EFlow</h2>
          <p>The A2EFlow canvas is free to use and we do not charge for product access. Model runs are billed by the provider you connect: an A2E.ai API subscription, if that is your provider, is bought from A2E.ai, not from us.</p>
        </section>
        <section className="space-y-2 text-sm leading-relaxed text-mute">
          <h2 className="text-base font-semibold text-ink">Third-party API usage is separate</h2>
          <p>
            Real model runs use a token for your selected provider, such as Cheap.dev or compatible
            A2E.ai API access. Usage is billed by that provider under its own billing and refund
            terms. Any balance, usage charge, or refund request must be handled with the provider
            that received the request; A2EFlow cannot refund third-party API charges.
          </p>
        </section>
      </main>
    </div>
  );
}
