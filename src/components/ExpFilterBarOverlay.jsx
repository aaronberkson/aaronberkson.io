// src/components/Experience.jsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import ExpFilterBarOverlay   from "./ExpFilterBarOverlay";
import ExpCanvas             from "./ExpCanvas";
import { useGridDimensions } from "../hooks/useGridDimensions";
import { computePositions }  from "../utilities/positionUtils";
import models                from "../data/experienceGLBs";
import { useAppReady }       from "../contexts/AppReadyContext";
import "./Experience.css";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][Exp][Experience]", ...a);

// Layout constants
const ROW_FACTOR     = 0.43;
const GUTTER         = 3;
const TOP_ROW_HEIGHT = 90; // top row used by positions
const STICKY_TOP_PX  = 12; // distance from viewport top for the filter bar

function usePrevious(value) {
  const ref = useRef(value);
  useEffect(() => { ref.current = value; }, [value]);
  return ref.current;
}

export default function Experience({ direction = 1, isActive = false }) {
  const { setPagesReady } = useAppReady();

  useEffect(() => {
    log("mount");
    return () => log("unmount");
  }, []);

  const [selectedTag, setSelectedTag] = useState("All");

  // Visible models based on tag
  const visible = useMemo(
    () => (selectedTag === "All" ? models : models.filter(m => m.tags?.includes(selectedTag))),
    [selectedTag]
  );
  const prevVisible = usePrevious(visible) || visible;

  // computePositions expects .svgPath as the key; alias glbUrl
  const visForLayout     = useMemo(() => visible.map(m     => ({ ...m, svgPath: m.glbUrl })), [visible]);
  const prevVisForLayout = useMemo(() => prevVisible.map(m => ({ ...m, svgPath: m.glbUrl })), [prevVisible]);

  const [wrapperRef, dims] = useGridDimensions(visible.length, ROW_FACTOR, GUTTER);
  const readyForCanvas = dims.width > 0 && dims.cellW > 0;

  useEffect(() => {
    log("dims:", dims, "readyForCanvas:", readyForCanvas);
    if (!readyForCanvas) log("waiting to render <ExpCanvas>");
  }, [dims, readyForCanvas]);

  const layoutFrom = useMemo(() => computePositions(prevVisForLayout, dims), [prevVisForLayout, dims]);
  const layoutTo   = useMemo(() => computePositions(visForLayout,      dims), [visForLayout,      dims]);

  // Reset scroll on tag change when Experience is active
  useEffect(() => {
    if (isActive && wrapperRef.current) wrapperRef.current.scrollTop = 0;
  }, [isActive, selectedTag, wrapperRef]);

  // ***** FILTER BAR HEIGHT HANDOFF *****
  const [barH, setBarH] = useState(0);           // actual overlay height (wrap-aware)
  const worldHeightPx   = readyForCanvas ? (dims.gridH + TOP_ROW_HEIGHT) : 0;

  // Broadcast total height to ForegroundContent so browser-level scroll can grow
  useEffect(() => {
    // total = filter-bar + scene
    const total = Math.max(0, barH) + Math.max(0, worldHeightPx);
    window.dispatchEvent(new CustomEvent("fc:activeHeight", { detail: total }));
    if (DEBUG) console.log("[IO][Exp] heights → world:", worldHeightPx, "bar:", barH, "total:", total);
  }, [barH, worldHeightPx]);

  // Ready → tell preloader
  const readyOnce = useRef(false);
  const handleCanvasReady = () => {
    if (readyOnce.current) return;
    readyOnce.current = true;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        log("onReady → setPagesReady(true)");
        setPagesReady(true);
      });
    });
  };

  return (
    <div className="experience-page" style={{ position: "relative" }}>
      {/* 1) The overlay bar (sticky, centered, reports its height via ResizeObserver) */}
      <ExpFilterBarOverlay
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        stickyTop={STICKY_TOP_PX}
        onHeight={setBarH}
        animateIn={isActive}
      />

      {/* 2) Spacer that exactly matches the overlay’s current height.
            This guarantees the logos never collide with (or “push up” under) the bar,
            including when the pills wrap to 2 rows. */}
      <div aria-hidden="true" style={{ height: `${barH}px` }} />

      {/* 3) The scrollable world below the bar */}
      <div
        ref={wrapperRef}
        className="canvas-wrapper"
        style={{
          position: "relative",
          overflow: "visible",                // ← browser handles page scrolling (not internal)
          background: "transparent",
          minHeight: worldHeightPx ? `${worldHeightPx}px` : 0
        }}
      >
        {readyForCanvas && (
          <ExpCanvas
            dims={dims}
            layoutFrom={layoutFrom}
            layoutTo={layoutTo}
            visible={visible}
            prevVisible={prevVisible}
            topRowHeight={TOP_ROW_HEIGHT}
            allModels={models}
            worldHeight={worldHeightPx}
            onReady={handleCanvasReady}
          />
        )}
      </div>
    </div>
  );
}
