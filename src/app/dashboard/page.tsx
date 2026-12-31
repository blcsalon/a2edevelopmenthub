import { redirect } from "next/navigation";

/**
 * The canonical post-login destination.
 *
 * Every sign-in path names `/dashboard` — the auth callback's default `next`,
 * the login page's default, the middleware redirect for a signed-in visitor on
 * /login, and the admin/campaign back-links — but the canvas has always lived at
 * `/canvas` and no route answered at `/dashboard`. Signed-in users landed on the
 * 404 page. Rather than rewrite eight call sites (and invalidate every bookmark
 * and emailed link), this route forwards to the canvas.
 */
// `redirect()` inside a static page is baked into the client payload, which answers 200 and then
// navigates in the browser. A bookmark or an emailed link should get a server-side 307, so this
// route is rendered per request.
export const dynamic = "force-dynamic";

export default function DashboardPage() {
  redirect("/canvas");
}
