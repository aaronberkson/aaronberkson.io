// src/components/ExpFilterBarInline.jsx
import React from "react";
import ExpFilterBar from "./ExpFilterBar";

/**
 * Pure overlay (no portal) that sits INSIDE Experience’s layer so it slides together.
 * - Horizontally centered to your content width
 * - Absolutely positioned; does NOT push the canvas down
 * - Z-index above the canvas; pointer events enabled
 *
 * Adjust `maxContentWidth` or `offsetPx` if you change site metrics.
 */
export default function ExpFilterBarInline({
  selectedTag,
  setSelectedTag,
  offsetPx = 186,               // matches your original portal offset
  maxContentWidth = 1200        // same content width target as the site
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: `${offsetPx}px`,
        left: "50%",
        transform: "translateX(-50%)",
        width: "100%",
        maxWidth: `${maxContentWidth}px`,
        padding: "0 16px",
        boxSizing: "border-box",
        zIndex: 6,                           // above canvas, below header icons
        pointerEvents: "auto",
        display: "flex",
        justifyContent: "center",
        // a little lift so it reads like the old overlay
        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))"
      }}
    >
      <div style={{ width: "100%" }}>
        <ExpFilterBar
          selectedTag={selectedTag}
          setSelectedTag={setSelectedTag}
        />
      </div>
    </div>
  );
}
