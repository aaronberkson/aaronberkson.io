import React from "react";
import { motion } from "framer-motion";
import ExpFilterBar from "./ExpFilterBar";

/**
 * Viewport-fixed filter bar that inherits the Experience layer MotionValues
 * from ForegroundContent (passed as props). No self-animating, no direction
 * logic here. It moves and fades exactly with the Experience layer.
 */
export default function ExpFilterBarEmbed({
  selectedTag,
  setSelectedTag,
  isActive = false,

  // MotionValues coming from ForegroundContent
  xMV,
  opacityMV,

  // If --exp-filter-offset isn't defined in CSS, this fallback is used.
  viewportOffset = 168
}) {
  return (
    <motion.div
      style={{
        position: "fixed", // truly fixed to viewport (no scroll/bounce)
        top: `var(--exp-filter-offset, ${viewportOffset}px)`,
        left: 0,
        width: "100vw",
        zIndex: 1000,
        pointerEvents: isActive ? "auto" : "none",
        // bind to parent's MotionValues (NO internal animations)
        x: xMV,
        opacity: opacityMV,
        willChange: "transform, opacity",
        transform: "translateZ(0)"
      }}
      aria-hidden={!isActive}
    >
      <div
        style={{
          width: "min(100%, var(--content-width, 1280px))",
          padding: "0 var(--container-padding-x, 24px)",
          margin: "0 auto",
          display: "flex",
          alignItems: "center"
        }}
      >
        <ExpFilterBar
          selectedTag={selectedTag}
          setSelectedTag={setSelectedTag}
        />
      </div>
    </motion.div>
  );
}
