// src/components/SkillsCanvas.jsx

import React, { Suspense, useEffect } from "react";
import { Canvas }                      from "@react-three/fiber";
import { Preload }                     from "@react-three/drei";
import SkillsScene                     from "./SkillsScene";

// ADD: platform-specific throttling wrapper (no other files need to change)
import CanvasQuality                   from "../three/CanvasQuality";

const DEBUG_BORDER   = false;
const FADE_INNER_PCT = 75;
const FADE_OUTER_PCT = 100;

/**
 * Calls onReady exactly once after everything in Suspense has mounted.
 */
function CallOnReady({ onReady }) {
  useEffect(() => {
    // console.log("[IO][SkillsCanvas] CallOnReady → firing onReady");
    onReady();
  }, [onReady]);
  return null;
}

export default function SkillsCanvas({ width, height, onReady }) {
  useEffect(() => {
    // console.log("[IO][SkillsCanvas] mounted with", { width, height });
  }, [width, height]);

  const safeWidth  = Number.isFinite(width)  && width  > 0 ? width  : 1;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 1;

  const maskValue = `radial-gradient(
    circle at center,
    rgba(0,0,0,1) ${FADE_INNER_PCT}%,
    rgba(0,0,0,0) ${FADE_OUTER_PCT}%
  )`;

  const maskStyle = {
    maskImage:        maskValue,
    maskMode:         "alpha",
    maskSize:         "100% 100%",
    maskPosition:     "center center",
    maskRepeat:       "no-repeat",
    WebkitMaskImage:  maskValue,
    WebkitMaskMode:   "alpha",
    WebkitMaskSize:   "100% 100%",
    WebkitMaskPosition: "center center",
    WebkitMaskRepeat:   "no-repeat",
  };

  return (
    <div
      style={{
        position: DEBUG_BORDER ? "relative" : "absolute",
        top:      0,
        left:     0,
        right:    0,
        bottom:   0,
        border:   DEBUG_BORDER ? "2px solid yellow" : "none",
      }}
    >
      {/* WRAP the Canvas with CanvasQuality to apply desktop/tablet/phone guardrails */}
      <CanvasQuality
        role="skills"
        orthographic
        flat
        dpr={typeof window !== "undefined" ? window.devicePixelRatio : 1}
        gl={{ antialias: true }}
        camera={{
          left:   -safeWidth / 2,
          right:   safeWidth / 2,
          bottom: -safeHeight / 2,
          top:     safeHeight / 2,
          near:   -1000,
          far:     1000,
          position: [0, 0, 500],
          zoom:     1,
        }}
        style={{
          width:   "100%",
          height:  "100%",
          display: "block",
          ...maskStyle,
        }}
      >
        <Suspense fallback={null}>
          <SkillsScene width={safeWidth} height={safeHeight} />
          <Preload all />
          {onReady && <CallOnReady onReady={onReady} />}
        </Suspense>
      </CanvasQuality>
    </div>
  );
}
