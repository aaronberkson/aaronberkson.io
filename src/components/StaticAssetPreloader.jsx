// src/components/StaticAssetPreloader.jsx
import { useEffect } from "react";
import { useAppReady } from "../contexts/AppReadyContext";

// Small helper: concurrency-limited runner
function runWithConcurrency(jobs, max = 6) {
  let i = 0;
  const workers = Array.from({ length: Math.min(max, jobs.length) }, async () => {
    while (i < jobs.length) {
      const my = i++;
      try { await jobs[my](); } catch { /* ignore individual failures */ }
    }
  });
  return Promise.all(workers);
}

// Image vs “generic” (svg/pdf) strategies
const preloadImage = (url) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = img.onerror = () => resolve();
    img.decoding = "async";
    img.src = url;
  });

const preloadGeneric = (url) =>
  fetch(url, { cache: "force-cache" }).then(() => {}).catch(() => {});

export default function StaticAssetPreloader() {
  const { setAssetsLoaded } = useAppReady();

  useEffect(() => {
    let cancelled = false;

    // 1) Build the static asset manifest (non-3D only).
    //    We explicitly EXCLUDE exp-logos, coin-logos, and all GLBs.
    const allStatic = Object.entries(
      import.meta.glob(
        [
          "../assets/**/*.{png,webp,jpg,jpeg,gif,svg,pdf}",
          // add other doc types if you decide to preload them: "{woff,woff2,ttf}" etc.
        ],
        { eager: true, import: "default", query: "?url" }
      )
    )
      .map(([, url]) => url)
      .filter((url) => {
        const u = String(url);
        if (u.endsWith(".glb")) return false;
        if (u.includes("/exp-logos/")) return false;
        if (u.includes("/coin-logos/")) return false;
        if (u.includes("/exp-glbs/")) return false;
        if (u.includes("/skills-glbs/")) return false;
        return true;
      });

    // 2) Turn each URL into a job function.
    const jobs = allStatic.map((url) => {
      const isRaster = /\.(png|webp|jpe?g|gif)$/i.test(url);
      const fn = isRaster ? preloadImage : preloadGeneric;
      return () => fn(url);
    });

    // 3) Optionally nudge critical fonts so titles/subtitles don’t pop late.
    const fontJobs = [];
    if (document?.fonts?.load) {
      // Adjust the family/weights to match your CSS. These names appear in your code.
      fontJobs.push(() => document.fonts.load("700 24px Doto"));
      fontJobs.push(() => document.fonts.load("500 18px 'Focal Medium'"));
    }

    (async () => {
      try {
        // Preload fonts first, then images/docs with a small concurrency pool.
        await Promise.all(fontJobs.map((f) => f().catch(() => {})));
        await runWithConcurrency(jobs, Math.min(6, navigator?.hardwareConcurrency || 4));
      } finally {
        if (!cancelled) setAssetsLoaded(true);
      }
    })();

    return () => { cancelled = true; };
  }, [setAssetsLoaded]);

  return null;
}
