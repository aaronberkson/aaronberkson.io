// src/components/ExpCanvasHost.jsx
import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from "react";
import ExpCanvas from "./ExpCanvas";
import models    from "../data/experienceGLBs";
import { useAppReady } from "../contexts/AppReadyContext";

/** Flip to false to silence this file */
const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][Exp][Host]", ...a);

/**
 * We keep ONE fixed, body-level overlay <div> that never unmounts (except HMR).
 * Inside it we render ONE <ExpCanvas>. Pages tell us:
 *   - which DOM rect to follow (wrapper.getBoundingClientRect())
 *   - the ExpCanvas props to use (dims, layoutFrom, layoutTo, visible, etc.)
 */
const Ctx = createContext(null);

function ensureOverlayDiv() {
  let el = document.getElementById("exp-canvas-overlay");
  if (!el) {
    el = document.createElement("div");
    el.id = "exp-canvas-overlay";
    Object.assign(el.style, {
      position: "fixed",
      left: "0px", top: "0px", width: "1px", height: "1px",
      background: "transparent",
      zIndex: "900",            // below your filter bar (1000), above background
      pointerEvents: "none",
      visibility: "hidden",
      willChange: "transform,width,height"
    });
    document.body.appendChild(el);
    log("overlay created");
  }
  return el;
}

export function ExpCanvasHost({ children }) {
  const { setPagesReady } = useAppReady();

  // Stable overlay element
  const overlayRef = useRef(null);
  // Render props for the single ExpCanvas
  const [canvasProps, setCanvasProps] = useState({
    dims:     { width: 1, cols: 3, cellW: 1, cellH: 1, gridH: 1 },
    layoutFrom: {},
    layoutTo: {},
    visible:  models,
    prevVisible: models,
    topRowHeight: 0,
    allModels: models,
    animateTransitions: false,
  });

  // Following loop state (non-React to avoid update-depth storms)
  const follow = useRef({
    raf: 0,
    target: null,       // DOM element (the wrapper)
    last: { l: -1, t: -1, w: -1, h: -1 },
    running: false,
  });

  useEffect(() => {
    overlayRef.current = ensureOverlayDiv();
    log("mount (host)");
    return () => {
      // Do not remove the overlay on unmount in normal use; but during HMR it’s okay.
      // document.getElementById("exp-canvas-overlay")?.remove();
      log("unmount (host)");
    };
  }, []);

  const placeOverlay = useCallback((r) => {
    const el = overlayRef.current;
    if (!el || !r) return;
    el.style.visibility = "visible";
    el.style.pointerEvents = "auto";
    el.style.left   = `${Math.round(r.left)}px`;
    el.style.top    = `${Math.round(r.top)}px`;
    el.style.width  = `${Math.round(r.width)}px`;
    el.style.height = `${Math.round(r.height)}px`;
  }, []);

  const startFollow = useCallback((target) => {
    const el = overlayRef.current;
    if (!el || !target) return;
    follow.current.target = target;
    if (follow.current.running) return;
    follow.current.running = true;

    const tick = () => {
      if (!follow.current.running || !follow.current.target) return;
      const r = follow.current.target.getBoundingClientRect();
      // Throttle DOM writes to real rect changes (within 0.5px threshold)
      const { l, t, w, h } = follow.current.last;
      const dl = Math.abs(r.left - l), dt = Math.abs(r.top - t), dw = Math.abs(r.width - w), dh = Math.abs(r.height - h);
      if (dl > 0.5 || dt > 0.5 || dw > 0.5 || dh > 0.5) {
        placeOverlay(r);
        follow.current.last = { l: r.left, t: r.top, w: r.width, h: r.height };
        log("follow→rect", { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
      }
      follow.current.raf = requestAnimationFrame(tick);
    };
    follow.current.raf = requestAnimationFrame(tick);
  }, [placeOverlay]);

  const stopFollow = useCallback(() => {
    if (follow.current.raf) cancelAnimationFrame(follow.current.raf);
    follow.current.raf = 0;
    follow.current.running = false;
    log("follow→stop");
  }, []);

  const attach = useCallback((wrapperEl) => {
    if (!wrapperEl) return;
    const r = wrapperEl.getBoundingClientRect();
    placeOverlay(r);
    startFollow(wrapperEl);
    log("attach()", { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  }, [placeOverlay, startFollow]);

  const detach = useCallback(() => {
    stopFollow();
    const el = overlayRef.current;
    if (el) {
      el.style.visibility = "hidden";
      el.style.pointerEvents = "none";
    }
    log("detach()");
  }, [stopFollow]);

  const onSceneReady = useCallback(() => {
    // same “two frames” as before
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        log("setPagesReady(true)");
        setPagesReady(true);
      });
    });
  }, [setPagesReady]);

  const update = useCallback((next) => {
    setCanvasProps(prev => {
      const merged = { ...prev, ...next };
      DEBUG && log("update()", { keys: Object.keys(next), dims: merged.dims, topRow: merged.topRowHeight, animate: merged.animateTransitions });
      return merged;
    });
  }, []);

  const api = useMemo(() => ({ attach, detach, update }), [attach, detach, update]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {/* single, persistent canvas */}
      <div id="exp-canvas-overlay" />
      {/* React portals are not necessary; we just render the canvas next to children; the overlay div anchors position via fixed coords */}
      <ExpCanvas {...canvasProps} onReady={onSceneReady} />
    </Ctx.Provider>
  );
}

export function useExpCanvasHost() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useExpCanvasHost must be used inside <ExpCanvasHost>");
  return ctx;
}
