import type { Metadata } from "next";
import Link from "next/link";
import { BackHome } from "@/components/BackHome";

export const metadata: Metadata = {
  title: "Help & Account Support — A2EFlow",
  description: "Account access, sign-in, workspace sync, API keys, billing guidance, privacy and deletion help for A2EFlow.",
};

export default function SupportPage() {
  return (
    <div className="a2e-public-shell flex min-h-screen flex-col">
      <BackHome />
      <main className="a2e-page-content a2e-help-page flex flex-1 flex-col gap-8">
        <div>
          <h1 className="text-2xl font-semibold">Help &amp; Support</h1>
          <p className="mt-1.5 text-sm text-mute">Find help for your A2EFlow account, workspace, API setup, and product usage. The A2EFlow canvas is free; model-generation charges are handled by your selected API provider.</p>
        </div>

        <section id="account-access" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">Account access &amp; sign-in</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">
            <li>Sign in with Google or request a secure one-time sign-in link by email. A2EFlow does not require a password for this sign-in flow.</li>
            <li>If a sign-in link does not work, request a fresh link and open it in the same browser where you want to use your workspace. Check your inbox and spam folder.</li>
            <li>If you cannot access the email address connected to your account, contact support from an address where we can reach you. We may need to verify account ownership before changing account access.</li>
            <li>Sign out from the account menu. Signing out does not cancel or delete your third-party API provider accounts.</li>
          </ul>
          <p className="text-sm text-mute"> <Link className="underline underline-offset-2 hover:text-ink" href="/login">Open sign-in ↗</Link></p>
        </section>

        <section id="workspace-sync" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">Workspace, saved data &amp; sync</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">
            <li>Your canvas can be used locally in the browser. Signing in enables account-linked workspace sync where supported.</li>
            <li>If your workflows do not appear, confirm you are signed in with the same account and browser profile you used when creating them.</li>
            <li>Locally stored workflows and settings may remain on your device after sign-out or account deletion. Clearing browser site data can permanently remove local-only work.</li>
            <li>Do not share sign-in links, verification codes, passwords, or API credentials with anyone offering to troubleshoot your account.</li>
          </ul>
        </section>

        <section id="api-keys" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">API keys, profiles &amp; generation usage</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">
            <li>Choose Cheap.dev or compatible A2E.ai API credentials in the relevant API token settings. Plaintext keys stay in your browser and are sent only to their selected API hosts; optional account backups are encrypted in the browser before storage.</li>
            <li>Named API-key profiles are credentials for third-party providers. They are separate from your A2EFlow sign-in and do not create, change, or recover your provider account.</li>
            <li>Real model runs are billed by the selected API provider. A2EFlow displays live USD estimates for matched Cheap.dev requests and A2E-published credit estimates for exact supported A2E requests. Other A2E variants may not have a displayed estimate.</li>
            <li>For provider balance, usage charges, API-key validity, provider account access, or API refunds, contact the provider that handled the request. See <a href="https://cheap.dev/pricing" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">Cheap.dev pricing ↗</a> or <a href="https://a2e.ai/" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">A2E.ai ↗</a>.</li>
            <li>Cheap.dev API documentation: <a href="https://cheap.dev/model" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">cheap.dev/model ↗</a>.</li>
          </ul>
        </section>

        <section id="account-deletion" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">Delete your account &amp; personal data</h2>
          <p className="text-sm leading-relaxed text-mute">To request deletion of your A2EFlow account and personal data associated with the hosted service, email <a href="mailto:support@a2eflow.com?subject=Account%20deletion%20request" className="underline underline-offset-2 hover:text-ink">support@a2eflow.com</a> with the subject “Account deletion request”. Identify the account using its registered email address. Never send your password, sign-in link, authentication code, or API key.</p>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">
            <li>We may ask you to verify account ownership before processing the request.</li>
            <li>Deletion may remove or make inaccessible cloud-synced workflows, account preferences, and account-linked records.</li>
            <li>Some records may be retained where required for security, fraud prevention, dispute resolution, legal compliance, or accounting. Backups may take additional time to expire through routine rotation.</li>
            <li>Deleting your A2EFlow account does not delete your accounts or API keys with third-party providers. Contact those providers separately.</li>
            <li>Locally stored workflows, browser settings, and API profiles may remain on your device until you clear the browser&apos;s site data.</li>
          </ul>
          <p className="text-sm text-mute">Read the <Link className="underline underline-offset-2 hover:text-ink" href="/privacy">Privacy Policy</Link> for more information.</p>
        </section>

        <section id="billing" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">Billing, payments &amp; refunds</h2>
          <p className="text-sm leading-relaxed text-mute">A2EFlow provides the workflow canvas and does not collect charges for model runs made with your own provider credentials. Generation charges, provider subscriptions, balances, and refunds are handled by the provider that received the request. A2EFlow cannot reverse third-party API charges.</p>
          <p className="text-sm text-mute">If you believe an A2EFlow payment was duplicated or unauthorized, contact support with the transaction reference and date. Never include full card numbers or security codes. See our <Link className="underline underline-offset-2 hover:text-ink" href="/refund-policy">Refund Policy</Link>.</p>
        </section>

        <section id="faqs" className="scroll-mt-6 space-y-4 rounded-2xl border border-line bg-panel/80 p-6">
          <div>
            <h2 className="text-base font-semibold text-ink">Frequently asked questions</h2>
            <p className="mt-1 text-sm text-mute">Quick answers to common account, workspace, API, and billing questions.</p>
          </div>
          <div className="divide-y divide-line">
            <details className="group py-4 first:pt-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Is A2EFlow free to use?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">The A2EFlow workflow canvas is free to use. Generating with external models may incur charges from the API provider connected to the node. Check the estimate and your provider&apos;s pricing before running a job.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Do I need a password to sign in?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">No. You can continue with Google or request a one-time sign-in link by email. Keep the link private and open it in the browser where you want to sign in.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                I did not receive my sign-in email. What should I do?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">Check that the email address is correct, then look in your spam or junk folder. Request a new sign-in link and use the newest email. If it still does not arrive, contact <a href="mailto:support@a2eflow.com" className="underline underline-offset-2 hover:text-ink">support@a2eflow.com</a>.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Why are my workflows or settings missing?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">First confirm that you are using the same sign-in method, account, and browser profile. Some work may be stored locally, while account sync is available only for supported data. Avoid clearing browser site data until you have confirmed that local workflows are backed up.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Does my A2EFlow account include API credits?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">Your A2EFlow sign-in is separate from your A2E.ai or Cheap.dev provider account and balance. You need compatible API credentials for the provider selected in your workflow. Provider credits and balances are managed by that provider.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Why does a model show no price estimate?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">An estimate is shown only when A2EFlow has a matching price for the selected model, provider, and options. An unavailable estimate does not mean the provider&apos;s generation is free. Check the provider&apos;s current pricing before submitting the request.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Who handles failed jobs, API charges, and refunds?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">The provider that receives your API request controls its usage records, charges, balance adjustments, and refund decisions. Contact that provider with the job or transaction reference. A2EFlow cannot reverse a third-party API charge.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                Can I change or remove an API key?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">Manage your provider credentials and named profiles in the API token settings in your workspace. Remove or replace a key if it is no longer needed. If you believe a key was exposed, revoke it with the provider and create a replacement.</p>
            </details>
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                What happens when I delete my A2EFlow account?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">Verified deletion requests may remove or make inaccessible cloud-synced workflows, preferences, and account-linked records. Local browser data and third-party provider accounts are not automatically deleted. Follow the <a href="#account-deletion" className="underline underline-offset-2 hover:text-ink">account deletion instructions</a> above.</p>
            </details>
            <details className="group py-4 last:pb-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink [&amp;::-webkit-details-marker]:hidden">
                How do I contact a real person?
                <span aria-hidden="true" className="text-mute transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-mute">Email <a href="mailto:support@a2eflow.com" className="underline underline-offset-2 hover:text-ink">support@a2eflow.com</a> with a short description of the issue and any relevant job reference. Never include your password, sign-in code, full card details, or API key.</p>
            </details>
          </div>
        </section>

        <section id="contact" className="scroll-mt-6 space-y-3 rounded-2xl border border-line bg-panel/80 p-6">
          <h2 className="text-base font-semibold text-ink">Contact A2EFlow support</h2>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mute">
            <li><strong className="text-ink">Email:</strong> <a href="mailto:support@a2eflow.com" className="underline underline-offset-2 hover:text-ink">support@a2eflow.com</a> — account access, privacy requests, product help, and bug reports.</li>
            <li><strong className="text-ink">Discord:</strong> <a href="https://discord.com/users/1519802157141069834" target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink"><code className="rounded bg-field px-1 py-0.5 text-ink">jdsdev.official</code></a> — product questions and community help.</li>
          </ul>
          <p className="text-xs leading-relaxed text-mute">When contacting us, describe the issue, affected page or feature, and approximate date and time. Include a job or transaction reference only when relevant. Never send passwords, sign-in codes, full payment-card details, or API keys.</p>
          <p className="text-xs leading-relaxed text-mute">A2EFlow is powered by A2E and Cheap.dev.</p>
        </section>
      </main>
    </div>
  );
}
