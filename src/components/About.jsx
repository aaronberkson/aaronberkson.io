// src/components/About.jsx
import React, { useEffect, useState, useRef, useCallback } from "react";
import AboutDesktop from "./AboutDesktop";
import AboutMobile from "./AboutMobile";
import useSectionAutoReport from "../hooks/useSectionAutoReport";
import { usePageHeight } from "../contexts/PageHeightContext";

const MOBILE_BREAKPOINT = 768;
const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][About]", ...a);

/**
 * This wrapper guarantees the About content never ends up with 0 width:
 * - We measure the host width; if it's 0, we fall back to window.innerWidth.
 * - We clamp to min(92vw, 1100px) and center via a 3-column CSS grid.
 * - We remeasure on mount, on next rAF, on resize, and whenever About becomes active.
 */
export default function About() {
  const [vw, setVw] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1024
  );
  const isMobile = vw <= MOBILE_BREAKPOINT;

  // Height reporting to PageHeightContext (already working)
  const rootRef = useRef(null);
  useSectionAutoReport(rootRef, "about", {
    label: "About",
    measure: "scrollHeight",
    includeChromeOffset: true,
    deferMs: 20,
    onlyWhenActive: false,
  });

  // We want to re-measure when About becomes the active section
  const { activeSection } = usePageHeight();

  // The inline width we apply to the center column (in px)
  const [inlineW, setInlineW] = useState(0);

  const measure = useCallback(
    (why) => {
      const host = rootRef.current;
      const hostW = host
        ? Math.round(host.getBoundingClientRect().width)
        : 0;
      const viewportW =
        typeof window !== "undefined" ? window.innerWidth : 0;

      // If the layer is still collapsed or off-screen for a frame,
      // hostW can be 0 → fall back to viewport width and retry on rAF.
      let base = hostW > 0 ? hostW : viewportW;

      // Clamp to your design limits (centered column)
      const MAX = 1100; // px
      const PAD = 0.92; // 92vw “soft” cap
      let next = Math.floor(Math.min(base * PAD, MAX));

      // Ensure we never set 0 (guard questionable reads)
      if (!Number.isFinite(next) || next <= 0) {
        if (DEBUG) console.warn("[AboutWidth] bad read →", { hostW, viewportW, next, why });
        return false;
      }

      if (DEBUG) {
        console.log("[AboutWidth] measure", {
          why,
          hostW,
          viewportW,
          chosenPx: next,
        });
      }

      setInlineW(next);
      return true;
    },
    [setInlineW]
  );

  // Track viewport width (for isMobile + fallback when host width is 0)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => {
      setVw(window.innerWidth);
      measure("resize");
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure]);

  // Initial measurement + next rAF (catches the “0 on first frame” case)
  useEffect(() => {
    const okNow = measure("mount");
    let raf = 0;
    if (!okNow) {
      raf = requestAnimationFrame(() => measure("raf-after-mount"));
    } else {
      // Even if it was OK, a next-frame verify is cheap and robust
      raf = requestAnimationFrame(() => measure("raf-verify"));
    }
    return () => cancelAnimationFrame(raf);
  }, [measure]);

  // Re-measure when About becomes active (after slide animation settles)
  useEffect(() => {
    if (activeSection !== "about") return;
    const okNow = measure("became-active");
    let raf = 0;
    if (!okNow) {
      raf = requestAnimationFrame(() => measure("raf-after-active"));
    } else {
      raf = requestAnimationFrame(() => measure("raf-verify-active"));
    }
    return () => cancelAnimationFrame(raf);
  }, [activeSection, measure]);

  log("render vw=", vw, "isMobile:", isMobile);

  return (
    <div
      ref={rootRef}
      className="about-root"
      style={{
        position: "relative",
        width: "100%",
        // Height is owned by PageHeightProvider (via --page-min-height on <html>)
        // so we keep About content layout unconstrained here.
      }}
    >
      {/* Centering row: 1fr | content | 1fr */}
      <div
        className="about-centering-row"
        style={{
          position: "relative",
          display: "grid",
          gridTemplateColumns: `1fr min(100%, ${
            inlineW > 0 ? `${inlineW}px` : "min(92vw, 1100px)"
          }) 1fr`,
          alignItems: "start",
          width: "100%",
          // Important: isolate this row from any parent clipping/collapsing behavior.
          contain: "layout style",
        }}
      >
        <div className="about-center-col" style={{ width: "100%", minWidth: 0 }}>
          {isMobile ? <AboutMobile /> : <AboutDesktop />}
        </div>
      </div>
    </div>
  );
}
