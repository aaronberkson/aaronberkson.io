// src/components/Skills.jsx
import React, { useRef } from "react";
import SkillsCanvas from "./SkillsCanvas";
import "./Skills.css";
import { useSkillsViewport } from "../hooks/useSkillsViewport";
import useSectionAutoReport from "../hooks/useSectionAutoReport";

const DEBUG_BORDER    = false;
const CANVAS_HEIGHT   = 590;
const NAVBAR_HEIGHT   = 78;
const BOTTOM_MARGIN   = 30;   // adjust this value to control the space below the canvas

export default function Skills() {
  const [wrapperRef, width] = useSkillsViewport();

  // Root element reported to PageHeight (measures below the clamp; we add chromeOffset in the hook)
  const rootRef = useRef(null);
  useSectionAutoReport(rootRef, "skills", {
    label: "Skills",
    measure: "scrollHeight",
    includeChromeOffset: true,
    deferMs: 20,
    onlyWhenActive: false,
  });

  return (
    <div ref={rootRef} className="app-container">
      <div
        ref={wrapperRef}
        className="canvas-wrapper"
        style={{
          position:    "relative",
          overflow:    "hidden",
          marginTop:   NAVBAR_HEIGHT,
          marginBottom:BOTTOM_MARGIN,
          height:      CANVAS_HEIGHT,
          width:       "100%",
          border:      DEBUG_BORDER ? "2px solid red" : "none",
        }}
      >
        <SkillsCanvas width={width} height={CANVAS_HEIGHT} />
      </div>
    </div>
  );
}
