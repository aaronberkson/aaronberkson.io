// src/components/ExpCanvas.jsx
import React, { Suspense, useEffect, useRef, useState } from "react";
import { Canvas }          from "@react-three/fiber";
import { Html }            from "@react-three/drei";
import ExpScene            from "./ExpScene";

// ADD (surgical): quality wrapper for platform throttling
import CanvasQuality       from "../three/CanvasQuality";

const DEBUG = false;

let __EXP_CANVAS_SEQ = 0;

export default function ExpCanvas({
  dims,
  layoutFrom,
  layoutTo,
  visible,
  prevVisible,
  topRowHeight,
  onReady,        // signal once
  allModels,
  worldHeight     // tall canvas height in px (gridH + topRowHeight)
}) {
  const MOUNT_ID = useRef(++__EXP_CANVAS_SEQ).current;
  const [ctxKey, setCtxKey] = useState(0);
  const canvasRef = useRef(null);
  const detachFnsRef = useRef({});

  useEffect(() => {
    DEBUG && console.log(`[IO][ExpCanvas#${MOUNT_ID}] mount`);
    return () => {
      DEBUG && console.log(`[IO][ExpCanvas#${MOUNT_ID}] unmount`);
      const c = canvasRef.current;
      const { onLost, onRestored } = detachFnsRef.current;
      if (c && onLost)     c.removeEventListener("webglcontextlost", onLost, false);
      if (c && onRestored) c.removeEventListener("webglcontextrestored", onRestored, false);
    };
  }, [MOUNT_ID]);

  useEffect(() => {
    DEBUG && console.log(`[IO][ExpCanvas#${MOUNT_ID}] dims`, { ...dims, topRowHeight, worldHeight });
  }, [dims, topRowHeight, worldHeight, MOUNT_ID]);

  function handleCreated(state) {
    const { gl } = state;
    try { gl.setClearAlpha(0); } catch {}
    const c = gl.domElement;
    canvasRef.current = c;

    const onLost = (e) => {
      e.preventDefault();
      DEBUG && console.warn(`[IO][ExpCanvas#${MOUNT_ID}] WebGL context lost → remounting Canvas`);
      setCtxKey(k => k + 1);
    };
    const onRestored = () => {
      DEBUG && console.log(`[IO][ExpCanvas#${MOUNT_ID}] WebGL context restored`);
    };

    c.addEventListener("webglcontextlost", onLost, false);
    c.addEventListener("webglcontextrestored", onRestored, false);
    detachFnsRef.current = { onLost, onRestored };

    onReady?.();
  }

  // Make the canvas as tall as the world. No internal scrollbars.
  const canvasHeightPx = Math.max(1, Number.isFinite(worldHeight) ? worldHeight : 1);

  return (
    <CanvasQuality
      role="experience"      /* ADD: throttle/guardrails per platform */
      key={ctxKey}
      orthographic
      flat
      shadows
      dpr={typeof window !== "undefined" ? window.devicePixelRatio : 1}
      gl={{ antialias: true, alpha: true }}
      camera={{
        left:   0,
        right:  dims.width,
        bottom: 0,
        top:    dims.gridH + (topRowHeight ?? 0),  // world frustum = full grid
        near:   -1000,
        far:     1000,
        position: [0, 0, 150],
        zoom:     1
      }}
      style={{
        width: "100%",
        height: `${canvasHeightPx}px`,
        background: "transparent",
        display: "block" // keep layout predictable
      }}
      onCreated={handleCreated}
    >
      <Suspense fallback={<Html center><div>Loading…</div></Html>}>
        <ExpScene
          dims={dims}
          layoutFrom={layoutFrom}
          layoutTo={layoutTo}
          visible={visible}
          prevVisible={prevVisible}
          topRowHeight={topRowHeight ?? 0}
          allModels={allModels}
        />
      </Suspense>
    </CanvasQuality>
  );
}
