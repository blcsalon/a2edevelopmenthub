import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "@/styles/globals.css";
import "@/styles/film-studio.css";
import { AmbientBackground } from "@/components/AmbientBackground";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

// DESIGN.md: one family, Archivo, self-hosted with its width and weight axes.
const archivo = localFont({
  src: "./fonts/archivo-var-latin.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-archivo",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://a2eflow.com"),
  title: "A2EFlow — Node Workflow Canvas",
  description: "Visual node-based workflow canvas for AI video, image and audio with Cheap.dev or A2E.ai API access.",
  openGraph: {
    title: "A2EFlow — Build AI video workflows like LEGO",
    description:
      "A free visual node canvas for video, image and audio models. Connect Cheap.dev or compatible A2E.ai API access; generation usage is billed by the selected provider.",
    url: "https://a2eflow.com",
    siteName: "A2EFlow",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "A2EFlow — visual workflow canvas for AI media models",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "A2EFlow — Build AI video workflows like LEGO",
    description: "Free visual canvas; API generation costs are billed separately by your selected provider.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${archivo.variable} a2e-boot-loading`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              const reveal = () => {
                document.documentElement.classList.remove("a2e-boot-loading");
                document.documentElement.classList.add("a2e-boot-ready");
              };
              const ceiling = new Promise((resolve) => window.setTimeout(resolve, 4000));
              const ready = new Promise((resolve) => {
                const begin = () => {
                  const fontReady = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
                  const main = document.querySelector("main");
                  const heroVideo = main && main.querySelector("video");
                  const heroImage = main && main.querySelector("img:not([loading='lazy'])");
                  let mediaReady = Promise.resolve();
                  if (heroVideo) {
                    mediaReady = new Promise((done) => {
                      if (heroVideo.readyState >= 2) return done();
                      heroVideo.addEventListener("loadeddata", done, { once: true });
                      heroVideo.addEventListener("error", done, { once: true });
                    });
                  } else if (heroImage) {
                    mediaReady = new Promise((done) => {
                      if (heroImage.complete && heroImage.naturalWidth > 0) return done();
                      heroImage.addEventListener("load", done, { once: true });
                      heroImage.addEventListener("error", done, { once: true });
                    }).then(() => heroImage.decode ? heroImage.decode().catch(() => {}) : undefined);
                  }
                  Promise.all([fontReady, mediaReady]).then(resolve);
                };
                if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", begin, { once: true });
                else begin();
              });
              Promise.race([ready, ceiling]).then(reveal);
              window.addEventListener("pageshow", (event) => { if (event.persisted) reveal(); });
            })();`,
          }}
        />
        <noscript><style>{`html.a2e-boot-loading #a2e-app-content { opacity: 1 !important; } #a2e-boot-loader { display: none !important; }`}</style></noscript>
      </head>
      <body>
        <AmbientBackground />
        <div id="a2e-boot-loader" aria-hidden="true">
          <img src="/brand/a2eflow-mark-white.webp" alt="" width="48" height="48" />
        </div>
        <div id="a2e-app-content" className="relative z-[1] flex min-h-screen flex-col"><SiteHeader />{children}<SiteFooter /></div>
      </body>
    </html>
  );
}
