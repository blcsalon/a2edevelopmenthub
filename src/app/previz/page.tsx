"use client";

import dynamic from "next/dynamic";
import "@/styles/previz-studio.css";

function PrevizLoadingScreen() {
  return (
    <main className="previz-loading" role="status" aria-live="polite" aria-label="Loading Previz Studio">
      <div className="previz-loading__ambient" />
      <div className="previz-loading__content">
        <div className="previz-loading__mark" aria-hidden="true">
          <span className="previz-loading__mark-inner">P</span>
          <span className="previz-loading__orbit previz-loading__orbit--one" />
          <span className="previz-loading__orbit previz-loading__orbit--two" />
        </div>
        <div className="previz-loading__eyebrow">A2EFLOW · VIRTUAL PRODUCTION</div>
        <h1>PREVIZ<span>·</span>STUDIO</h1>
        <p className="previz-loading__message">Preparing your production workspace</p>
        <div className="previz-loading__track" aria-hidden="true"><span /></div>
        <div className="previz-loading__status"><span className="previz-loading__pulse" />INITIALIZING STUDIO</div>
      </div>
      <div className="previz-loading__footer">
        <span>SCENE DESIGN</span><span>CAMERA · LIGHTING · TIMELINE</span>
      </div>
    </main>
  );
}

const PrevizStudio = dynamic(() => import("@/PrevizApp"), {
  ssr: false,
  loading: () => <PrevizLoadingScreen />,
});

export default function PrevizPage() {
  return <div className="previz-studio"><PrevizStudio /></div>;
}
