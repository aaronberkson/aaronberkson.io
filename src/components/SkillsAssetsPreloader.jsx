// src/components/SkillsAssetsPreloader.jsx
import React, { useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import { useAppReady } from "../contexts/AppReadyContext";
import SkillsCanvas from "./SkillsCanvas";
import { ALL_SKILL_GLB_URLS, skillsDataByViewport } from "../data/skillsGLBs";

export default function SkillsAssetsPreloader() {
  const { setAssetsLoaded, setPagesReady } = useAppReady();

  useEffect(() => {
    // console.log("[IO][SkillsAssetsPreloader] mount → prefetch modules & preload GLTFs");

    // 1) Prefetch code for the skills canvas & scene (keeps first paint snappy)
    import(/* webpackPrefetch: true */ "./SkillsCanvas");
    import(/* webpackPrefetch: true */ "./SkillsScene");

    // 2) Prime ALL GLB assets (desktop/tablet/mobile share the same pool).
    //    Use useGLTF.preload so three.js fetches & parses ahead of time.
    const allUrls = [...ALL_SKILL_GLB_URLS];
    // console.log("[IO][SkillsAssetsPreloader] GLTF urls:", allUrls.length);

    allUrls.forEach((url) => {
      try {
        useGLTF.preload(url);
      } catch {
        // ignore; preloader or cache likely already warmed
      }
    });
    // console.log("[IO][SkillsAssetsPreloader] preloaded keys:", allUrls);

    // 3) Idle “touch” loop to mirror the old off-thread prepare step.
    //    (No SVG pipeline anymore; just yield control while requests settle.)
    let idx = 0;
    function next() {
      if (idx >= allUrls.length) {
        setAssetsLoaded(true);
        return;
      }
      idx += 1;
      if (typeof window !== "undefined" && window.requestIdleCallback) {
        window.requestIdleCallback(next);
      } else {
        setTimeout(next, 0);
      }
    }
    next();
  }, [setAssetsLoaded]);

  const width = typeof window !== "undefined" ? (window.innerWidth || 1) : 1;
  const height = 590;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        visibility: "hidden",
        pointerEvents: "none",
        zIndex: -1,
      }}
    >
      <SkillsCanvas
        width={width}
        height={height}
        onReady={() => {
          // two-frame warm-up, then show
          requestAnimationFrame(() =>
            requestAnimationFrame(() => setPagesReady(true))
          );
        }}
      />
    </div>
  );
}
