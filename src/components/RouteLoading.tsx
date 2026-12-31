import { Sparkles } from "lucide-react";

export function RouteLoading({ title = "Preparing your workspace" }: { title?: string }) {
  return (
    <main className="a2e-route-loading" role="status" aria-live="polite" aria-label={title}>
      <div className="a2e-route-loading__content">
        <div className="a2e-route-loading__mark" aria-hidden="true">
          <Sparkles strokeWidth={1.6} />
        </div>
        <p className="a2e-route-loading__eyebrow">A2EFLOW / SYSTEM READY</p>
        <h1 className="a2e-route-loading__title">{title}</h1>
        <div className="a2e-route-loading__track" aria-hidden="true" />
      </div>
    </main>
  );
}
