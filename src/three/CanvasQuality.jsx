// src/three/CanvasQuality.jsx
// One-file helper for platform-specific throttling of your four canvases:
// roles: 'wave' | 'smoke' | 'experience' | 'skills'
//
// • No remounting, no visibility checks. Everything is fixed at boot.
// • Phones use conservative settings to avoid iOS Safari crash-loops.
// • Tablets/desktops stay rich.
// • Includes tiny hooks to tame looping animation heat without changing your mount strategy.
//
// How to use:
//   import CanvasQuality, { useFixedFpsUpdate } from './CanvasQuality';
//   <CanvasQuality role="experience">{(cfg) => <ExpScene cfg={cfg} />}</CanvasQuality>
//
// R3F v9 note: The Canvas `gl` callback receives constructor props.
// We avoid a function here and pass a plain params object so R3F creates the renderer.

import * as React from 'react';
import * as THREE from 'three';
import { Canvas, useThree, useFrame } from '@react-three/fiber';

/* ------------------------------------------------------------- */
/* Tier detection (run once; no runtime switching)                */
/* ------------------------------------------------------------- */
function getTierOnce() {
  try {
    const hasMM = typeof matchMedia === 'function';
    const coarse = hasMM && matchMedia('(pointer: coarse)').matches;
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    // Desktop = fine pointer; Tablet = coarse & wide; Phone = coarse & narrow
    return !coarse ? 'desktop' : (shortSide >= 820 ? 'tablet' : 'phone');
  } catch {
    return 'desktop';
  }
}

/* ------------------------------------------------------------- */
/* Static per-role profiles for your four canvases                */
/* - phone presets keep total VRAM and "hot" RTs well under cap   */
/* - tablet/desktop stay visually rich                            */
/* ------------------------------------------------------------- */
function buildProfiles(nativeDpr) {
  return {
    phone: {
      // BACKGROUNDS (always visible)
      wave:        { dprMax: 1.0,  postFxMax: 0, envMax: 512,  shadows:   0,  useFloat: false, msaa: false, targetFPS: 30, frameloop: 'demand' },
      smoke:       { dprMax: 1.0,  postFxMax: 0, envMax: 512,  shadows:   0,  useFloat: false, msaa: false, targetFPS: 30, frameloop: 'demand' },

      // FOREGROUNDS (mounted, may be off-screen; still fixed config)
      experience:  { dprMax: 1.5,  postFxMax: 1, envMax: 1536, shadows: 1024, useFloat: false, msaa: false, targetFPS: 60, frameloop: 'always' },
      skills:      { dprMax: 1.25, postFxMax: 1, envMax: 1024, shadows: 1024, useFloat: false, msaa: false, targetFPS: 45, frameloop: 'always' },
    },

    tablet: {
      wave:        { dprMax: 2.0,  postFxMax: 0, envMax: 1024, shadows:   0,  useFloat: false, msaa: false, targetFPS: 45, frameloop: 'always' },
      smoke:       { dprMax: 2.0,  postFxMax: 0, envMax: 1024, shadows:   0,  useFloat: false, msaa: false, targetFPS: 45, frameloop: 'always' },
      experience:  { dprMax: 2.0,  postFxMax: 2, envMax: 2048, shadows: 2048, useFloat: false, msaa: false, targetFPS: 60, frameloop: 'always' },
      skills:      { dprMax: 2.0,  postFxMax: 2, envMax: 2048, shadows: 2048, useFloat: false, msaa: false, targetFPS: 60, frameloop: 'always' },
    },

    desktop: {
      wave:        { dprMax: nativeDpr, postFxMax: 0, envMax: 2048, shadows:   0,  useFloat: true,  msaa: true,  targetFPS: 60, frameloop: 'always' },
      smoke:       { dprMax: nativeDpr, postFxMax: 0, envMax: 2048, shadows:   0,  useFloat: true,  msaa: true,  targetFPS: 60, frameloop: 'always' },
      experience:  { dprMax: nativeDpr, postFxMax: 4, envMax: 4096, shadows: 4096, useFloat: true,  msaa: true,  targetFPS: 60, frameloop: 'always' },
      skills:      { dprMax: nativeDpr, postFxMax: 3, envMax: 4096, shadows: 4096, useFloat: true,  msaa: true,  targetFPS: 60, frameloop: 'always' },
    }
  };
}

const NATIVE_DPR = typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1;
export const CanvasQualityTier = getTierOnce();
const PROFILES = buildProfiles(NATIVE_DPR);

/* ------------------------------------------------------------- */
/* Hook: run HEAVY updates at fixed FPS (bones, morphs, instances)*/
/* Canvas may still render at 60; you update costly state less.   */
/* ------------------------------------------------------------- */
export function useFixedFpsUpdate(targetFps, updateFn) {
  const step = 1 / Math.max(1, targetFps || 60);
  const acc = React.useRef(0);
  useFrame((state, delta) => {
    acc.current += delta;
    if (acc.current < step) return;
    if (updateFn) updateFn(state, acc.current); // pass accumulated dt => correct motion speed
    acc.current = 0;
  });
}

/* ------------------------------------------------------------- */
/* For frameloop="demand": keep a canvas ticking at fixed FPS     */
/* (static schedule; no visibility logic; no remounting)          */
/* Uses rAF gating for robust boot-time behavior.                 */
/* ------------------------------------------------------------- */
function RenderAtFps({ fps }) {
  const invalidate = useThree((s) => s.invalidate);
  React.useEffect(() => {
    let alive = true;
    let raf = 0;
    let last = performance.now();
    const stepMs = 1000 / Math.max(1, fps || 30);

    const loop = (now) => {
      if (!alive) return;
      if (now - last >= stepMs) {
        invalidate();
        last = now;
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [invalidate, fps]);

  return null;
}

/* ------------------------------------------------------------- */
/* Optional: stagger heavy work to avoid spikes                   */
/* e.g., call useFramePhaseEvery(4, 0..3, fn) across canvases.    */
/* ------------------------------------------------------------- */
export function useFramePhaseEvery(n, phase, fn) {
  const i = React.useRef(0);
  useFrame((state, dt) => {
    const N = Math.max(1, n|0);
    i.current = (i.current + 1) % N;
    if (i.current === (phase % N)) fn && fn(state, dt * N);
  });
}

/* ------------------------------------------------------------- */
/* Main wrapper for each canvas                                   */
/* - role: 'wave' | 'smoke' | 'experience' | 'skills'             */
/* - overrides: optional per-canvas tweaks (e.g., { dprMax: 1.4 })*/
/* - forceWebGL1: true to dodge iOS WebGL2/float FBO edge cases   */
/* Children can be JSX or a function receiving the resolved cfg.  */
/* ------------------------------------------------------------- */
export function CanvasQuality({ role, overrides, children, forceWebGL1 = false, ...canvasProps }) {
  const roles = PROFILES[CanvasQualityTier];
  const base = (roles && roles[role]) || roles.experience; // default safely
  const cfg = { ...base, ...(overrides || {}) };

  // **Important**: pass a plain params object so R3F creates the renderer.
  const glParams = React.useMemo(() => ({
    antialias: !!cfg.msaa,
    alpha: true,
    powerPreference: 'high-performance',
    stencil: false,
    preserveDrawingBuffer: false,
    // NOTE: We don’t force WebGL1 here. If you need it for a specific canvas,
    // call <CanvasQuality forceWebGL1 overrides={...}> and handle at scene level.
  }), [cfg.msaa]);

  return (
    <Canvas
      {...canvasProps}                /* forward your existing Canvas props untouched */
      dpr={[1, cfg.dprMax]}
      shadows={!!cfg.shadows}
      gl={glParams}
      frameloop={cfg.frameloop}       /* fixed for the session; no runtime switches */
    >
      {cfg.frameloop === 'demand' ? <RenderAtFps fps={cfg.targetFPS} /> : null}
      {typeof children === 'function' ? children(cfg) : children}
    </Canvas>
  );
}

// Optional default export for convenience
export default CanvasQuality;
