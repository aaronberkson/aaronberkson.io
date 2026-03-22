// src/components/Experience.jsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import ExpCanvas                from "./ExpCanvas";
import { useGridDimensions }    from "../hooks/useGridDimensions";
import { computePositions }     from "../utilities/positionUtils";
import models                   from "../data/experienceGLBs";
import { useAppReady }          from "../contexts/AppReadyContext";
import { usePageHeight }        from "../contexts/PageHeightContext";
import "./Experience.css";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][Exp][Experience]", ...a);

// Layout constants
const ROW_FACTOR     = 0.43;
const GUTTER         = 3;
const TOP_ROW_HEIGHT = 90; // vertical reserve under the fixed filter bar

function usePrevious(value) {
  const ref = useRef(value);
  useEffect(() => { ref.current = value; }, [value]);
  return ref.current;
}

export default function Experience({
  direction = 1,
  isActive = false,
  selectedTag,
  setSelectedTag
}) {
  const { setPagesReady } = useAppReady();
  const { report, chromeOffset } = usePageHeight(); // report(section, px)

  useEffect(() => {
    log("mount");
    return () => log("unmount");
  }, []);

  const visible = useMemo(
    () => (selectedTag === "All" ? models : models.filter(m => m.tags?.includes(selectedTag))),
    [selectedTag]
  );
  const prevVisible = usePrevious(visible) || visible;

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

  // Reset any inner scroll on tag flip while active (defensive)
  useEffect(() => {
    if (isActive && wrapperRef.current) wrapperRef.current.scrollTop = 0;
  }, [isActive, selectedTag, wrapperRef]);

  // Heights
  const worldHeightPx  = readyForCanvas ? (dims.gridH + TOP_ROW_HEIGHT) : 0;
  const viewportHeight = `calc(100vh - ${TOP_ROW_HEIGHT}px)`;
  log("heights → world:", worldHeightPx, "px | viewport:", viewportHeight);

  // Report Experience world height (raw = world + chromeOffset) only when this panel is active
  useEffect(() => {
    if (worldHeightPx > 0 && isActive) {
      const raw = worldHeightPx + Math.max(0, chromeOffset || 0);
      log("report(worldHeight + offset) →", raw, "(world:", worldHeightPx, "offset:", chromeOffset, ")");
      report("experience", raw);
    }
  }, [worldHeightPx, isActive, report, chromeOffset]);

  // Signal once when canvas is ready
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
      <div
        ref={wrapperRef}
        className="canvas-wrapper"
        style={{
          position: "relative",
          height:   viewportHeight,  // window over the world; page min-height is handled by provider
          overflow: "visible",
          background: "transparent"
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
