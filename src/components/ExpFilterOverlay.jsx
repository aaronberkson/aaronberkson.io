// src/components/ExpFilterBarOverlay.jsx
import React, { useLayoutEffect, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import ExpFilterBar from "./ExpFilterBar";

const DEBUG = false;

// Match your page slide feel
const SPRING = {
  type: "spring", stiffness: 220, damping: 25, mass: 1.2,
  bounce: 0.1, restSpeedThreshold: 0.3, restDelta: 2
};

/**
 * Overlay that lives INSIDE Experience, so it slides with the section.
 * - `onHeight(h)` is called whenever its height changes (wrapping etc.)
 * - Sticky at the top of the viewport; centered to the content width.
 */
export default function ExpFilterBarOverlay({
  selectedTag,
  setSelectedTag,
  stickyTop = 12,          // px from viewport top
  onHeight = () => {},
  animateIn = true         // when Experience enters
}) {
  const wrapRef = useRef(null);
  const innerRef = useRef(null);

  // center + width clamp (inlined to avoid external CSS)
  const wrapStyle = {
    position: "sticky",
    top: `${stickyTop}px`,
    left: 0,
    right: 0,
    zIndex: 6,
    display: "flex",
    justifyContent: "center",
    pointerEvents: "auto",            // interactive
    // subtle shadow to separate from scene when it overlaps
    filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
  };

  const innerStyle = {
    width: "100%",
    maxWidth: "1200px",               // <-- match your content width
    padding: "0 16px",
    boxSizing: "border-box",
  };

  // Report height to Experience so it can reserve space above the canvas.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const send = () => {
      const h = el.getBoundingClientRect().height;
      if (DEBUG) console.log("[ExpFilterBarOverlay] height =", h);
      onHeight(Math.ceil(h));
    };
    send();
    const ro = new ResizeObserver(send);
    ro.observe(el);
    window.addEventListener("resize", send);
    return () => {
      try { ro.disconnect(); } catch {}
      window.removeEventListener("resize", send);
    };
  }, [onHeight]);

  return (
    <motion.div
      ref={wrapRef}
      style={wrapStyle}
      initial={animateIn ? { opacity: 0, y: -4 } : false}
      animate={animateIn ? { opacity: 1, y: 0, transition: SPRING } : undefined}
    >
      <div ref={innerRef} style={innerStyle}>
        <ExpFilterBar selectedTag={selectedTag} setSelectedTag={setSelectedTag} />
      </div>
    </motion.div>
  );
}
