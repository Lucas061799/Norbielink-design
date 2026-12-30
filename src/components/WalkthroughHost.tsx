"use client";

import { useEffect, useRef, useState } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { WALKTHROUGHS, type Walkthrough } from "@/lib/walkthroughs";

const FONT = "var(--font-montserrat), Montserrat, sans-serif";
const RAZZ = "#A614C3";
const VIOLET = "#5C2ED4";

type Props = {
  walkthroughId: string | null;
  /** Called when the host needs to switch pages (spots where a step
   *  lives on a different activePage). */
  setActivePage: (page: string) => void;
  /** Called when the walkthrough ends — host clears the id and
   *  unmounts the overlay. */
  onClose: () => void;
  /** Current activePage, used to tell whether we already landed on
   *  the right page or need to navigate first. */
  activePage: string;
};

type Rect = { top: number; left: number; width: number; height: number };

export default function WalkthroughHost({ walkthroughId, setActivePage, onClose, activePage }: Props) {
  const wt: Walkthrough | undefined = walkthroughId ? WALKTHROUGHS[walkthroughId] : undefined;
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [resolving, setResolving] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userInteractedRef = useRef(false);

  // Reset step when a new walkthrough starts.
  useEffect(() => {
    if (walkthroughId) {
      setStepIdx(0);
      userInteractedRef.current = false;
    }
  }, [walkthroughId]);

  const step = wt && wt.steps[stepIdx];

  // Navigate to the step's page if needed.
  useEffect(() => {
    if (!step?.page) return;
    if (step.page !== activePage) setActivePage(step.page);
  }, [step, activePage, setActivePage]);

  // Resolve the target rect once the DOM settles.
  useEffect(() => {
    if (!step) { setRect(null); return; }
    if (!step.target) { setRect(null); return; }
    setResolving(true);

    let raf1 = 0, raf2 = 0, tries = 0;
    const tryResolve = () => {
      const el = document.querySelector<HTMLElement>(step.target!);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
        setResolving(false);
        // Scroll into view if partly offscreen.
        if (r.top < 40 || r.bottom > window.innerHeight - 40) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          raf2 = window.requestAnimationFrame(() => {
            const r2 = el.getBoundingClientRect();
            setRect({ top: r2.top, left: r2.left, width: r2.width, height: r2.height });
          });
        }
        return;
      }
      // Element not mounted yet — keep retrying a short window after
      // page navigation, in case the new page is still rendering.
      if (tries++ < 40) {
        raf1 = window.requestAnimationFrame(tryResolve);
      } else {
        setRect(null);
        setResolving(false);
      }
    };
    raf1 = window.requestAnimationFrame(tryResolve);
    return () => { cancelAnimationFrame(raf1); cancelAnimationFrame(raf2); };
  }, [step, activePage]);

  // Reposition on resize/scroll.
  useEffect(() => {
    if (!step?.target) return;
    const update = () => {
      const el = document.querySelector<HTMLElement>(step.target!);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      }
    };
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step]);

  // Keyboard controls.
  useEffect(() => {
    if (!wt) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
      else if (e.key === "ArrowRight" || e.key === "Enter") { e.preventDefault(); next(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wt, stepIdx]);

  // Swap audio src per step. Missing files just stay silent.
  useEffect(() => {
    if (!wt || !audioRef.current) return;
    const idxStr = String(stepIdx + 1).padStart(2, "0");
    const src = `/walkthroughs-audio/${wt.id}/${idxStr}.mp4`;
    audioRef.current.src = src;
    audioRef.current.load();
    if (userInteractedRef.current) audioRef.current.play().catch(() => {});
  }, [wt, stepIdx]);

  if (!wt) return null;

  const close = () => {
    audioRef.current?.pause();
    onClose();
  };
  const next = () => {
    userInteractedRef.current = true;
    if (stepIdx < wt.steps.length - 1) setStepIdx(stepIdx + 1);
    else close();
  };
  const prev = () => {
    userInteractedRef.current = true;
    if (stepIdx > 0) setStepIdx(stepIdx - 1);
  };

  if (!step) return null;

  // Compute bubble placement around the rect.
  const PAD = 12;      // breathing room between ring and bubble
  const BUBBLE_W = 340;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;

  let bubbleTop = 0, bubbleLeft = 0;
  let placement = step.placement || "bottom";

  if (!rect || placement === "center") {
    bubbleTop = Math.max(40, vh / 2 - 120);
    bubbleLeft = Math.max(40, vw / 2 - BUBBLE_W / 2);
    placement = "center";
  } else {
    // Pick a side if default doesn't fit.
    const tryPlace = (p: "top" | "bottom" | "left" | "right"): [number, number] | null => {
      if (p === "bottom") {
        const top = rect.top + rect.height + PAD;
        if (top + 160 > vh - 24) return null;
        const left = Math.min(Math.max(16, rect.left + rect.width / 2 - BUBBLE_W / 2), vw - BUBBLE_W - 16);
        return [top, left];
      }
      if (p === "top") {
        const top = rect.top - 160 - PAD;
        if (top < 24) return null;
        const left = Math.min(Math.max(16, rect.left + rect.width / 2 - BUBBLE_W / 2), vw - BUBBLE_W - 16);
        return [top, left];
      }
      if (p === "right") {
        const left = rect.left + rect.width + PAD;
        if (left + BUBBLE_W > vw - 16) return null;
        const top = Math.min(Math.max(16, rect.top + rect.height / 2 - 70), vh - 160);
        return [top, left];
      }
      if (p === "left") {
        const left = rect.left - BUBBLE_W - PAD;
        if (left < 16) return null;
        const top = Math.min(Math.max(16, rect.top + rect.height / 2 - 70), vh - 160);
        return [top, left];
      }
      return null;
    };
    const order: Array<"top" | "bottom" | "left" | "right"> = [
      placement as "top" | "bottom" | "left" | "right",
      "bottom", "top", "right", "left",
    ];
    let placed: [number, number] | null = null;
    for (const p of order) {
      const r = tryPlace(p);
      if (r) { placed = r; placement = p; break; }
    }
    if (!placed) { placed = [vh / 2 - 80, vw / 2 - BUBBLE_W / 2]; placement = "center"; }
    [bubbleTop, bubbleLeft] = placed;
  }

  // Ring around the target (12px padding).
  const RING_PAD = 8;
  const ring = rect ? {
    top: rect.top - RING_PAD,
    left: rect.left - RING_PAD,
    width: rect.width + RING_PAD * 2,
    height: rect.height + RING_PAD * 2,
  } : null;

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === wt.steps.length - 1;

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 9000, fontFamily: FONT }} aria-live="polite">
      {/* Dim backdrop — painted as four rects that form a picture-frame
          around the spotlit target so the target itself stays bright and
          clickable. Each rect catches pointer events so a click anywhere
          outside the ring closes the walkthrough. If there's no target,
          one full-viewport dim covers everything. */}
      {ring ? (() => {
        const BG = "rgba(10,8,22,0.58)";
        const pieces: React.CSSProperties[] = [
          // Top band
          { position: "absolute", top: 0, left: 0, right: 0, height: Math.max(0, ring.top), background: BG, pointerEvents: "auto" },
          // Bottom band
          { position: "absolute", top: ring.top + ring.height, left: 0, right: 0, bottom: 0, background: BG, pointerEvents: "auto" },
          // Left strip (height of ring)
          { position: "absolute", top: ring.top, left: 0, width: Math.max(0, ring.left), height: ring.height, background: BG, pointerEvents: "auto" },
          // Right strip
          { position: "absolute", top: ring.top, left: ring.left + ring.width, right: 0, height: ring.height, background: BG, pointerEvents: "auto" },
        ];
        return <>{pieces.map((s, i) => <div key={i} style={s} onClick={close} />)}</>;
      })() : (
        <div onClick={close} style={{ position: "absolute", inset: 0, background: "rgba(10,8,22,0.58)", pointerEvents: "auto" }} />
      )}

      {/* Razz glowing ring around the spotlit element. */}
      {ring && (
        <div style={{
          position: "absolute", top: ring.top, left: ring.left, width: ring.width, height: ring.height,
          borderRadius: 12, border: `2px solid ${RAZZ}`,
          boxShadow: `0 0 0 4px rgba(166,20,195,0.25), 0 0 24px rgba(166,20,195,0.45)`,
          pointerEvents: "none",
          animation: "wt-pulse 1.8s ease-in-out infinite",
        }} />
      )}

      {/* Caption bubble. */}
      <div style={{
        position: "absolute",
        top: bubbleTop,
        left: bubbleLeft,
        width: BUBBLE_W,
        background: "#FFFFFF",
        color: "#1F1A2E",
        borderRadius: 14,
        boxShadow: "0 20px 60px rgba(10,8,22,0.4), 0 2px 6px rgba(10,8,22,0.15)",
        padding: "16px 18px 14px",
        border: `1px solid rgba(166,20,195,0.3)`,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: RAZZ, textTransform: "uppercase" }}>{wt.topic}</div>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: "#9CA3AF" }}>Step {stepIdx + 1} of {wt.steps.length}</div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close walkthrough"
            style={{ background: "transparent", border: 0, padding: 4, borderRadius: 6, cursor: "pointer", color: "#6B7280" }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#1F1A2E", marginBottom: 6 }}>{wt.title}</div>
        <div style={{ fontSize: 13, lineHeight: 1.55, color: "#374151" }} dangerouslySetInnerHTML={{ __html: step.caption }} />
        {resolving && step.target && !rect && (
          <div style={{ fontSize: 11, color: "#9CA3AF", marginTop: 8 }}>Finding the control on the page…</div>
        )}
        <div style={{ height: 3, background: "#F3F4F6", borderRadius: 999, marginTop: 12, overflow: "hidden" }}>
          <div style={{
            height: "100%",
            width: `${((stepIdx + 1) / wt.steps.length) * 100}%`,
            background: `linear-gradient(90deg, ${VIOLET}, ${RAZZ})`,
            transition: "width .35s ease",
          }} />
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 12, justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={prev}
            disabled={isFirst}
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              padding: "7px 12px", borderRadius: 8, fontSize: 12, fontWeight: 700,
              background: "#FFFFFF", color: isFirst ? "#D1D5DB" : "#4B5563",
              border: `1px solid ${isFirst ? "#F3F4F6" : "#E5E7EB"}`,
              cursor: isFirst ? "not-allowed" : "pointer",
            }}
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            type="button"
            onClick={next}
            style={{
              display: "inline-flex", alignItems: "center", gap: 4,
              padding: "7px 14px", borderRadius: 8, fontSize: 12, fontWeight: 700,
              background: `linear-gradient(90deg, ${VIOLET}, ${RAZZ})`, color: "#fff",
              border: 0, cursor: "pointer",
            }}
          >
            {isLast ? "Done" : <>Next <ChevronRight className="w-3.5 h-3.5" /></>}
          </button>
        </div>
      </div>

      <audio ref={audioRef} preload="none" style={{ display: "none" }} onEnded={() => {
        // Auto-advance to next step when the current narration finishes.
        if (!isLast) next();
      }} />

      <style jsx global>{`
        @keyframes wt-pulse {
          0%, 100% { box-shadow: 0 0 0 4px rgba(166,20,195,0.25), 0 0 24px rgba(166,20,195,0.45); }
          50%      { box-shadow: 0 0 0 8px rgba(166,20,195,0.10), 0 0 32px rgba(166,20,195,0.25); }
        }
      `}</style>
    </div>
  );
}
