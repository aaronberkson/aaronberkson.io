// src/components/SkillsCanvasHidden.jsx

import React, { useEffect }    from "react";
import { useLoader }           from "@react-three/fiber";
import { SVGLoader }           from "three/examples/jsm/loaders/SVGLoader";
import { useAppReady }         from "../contexts/AppReadyContext";
import SkillsCanvas            from "./SkillsCanvas";
import skillsDataByViewport    from "../data/skillsData";

export default function SkillsCanvasHidden() {
  const { setAssetsLoaded, setPagesReady } = useAppReady();

  useEffect(() => {
    console.log("[IO][SkillsCanvasHidden] mounted");

    // 1) Prefetch code bundles
    import(/* webpackPrefetch: true */ "./SkillsCanvas").then(() =>
      console.log("[IO][SkillsCanvasHidden] prefetched SkillsCanvas")
    );
    import(/* webpackPrefetch: true */ "./SkillsScene").then(() =>
      console.log("[IO][SkillsCanvasHidden] prefetched SkillsScene")
    );

    // 2) Prime SVGLoader cache
    const allUrls = [
      ...skillsDataByViewport.desktop,
      ...skillsDataByViewport.tablet,
      ...skillsDataByViewport.mobile,
    ]
      .map((c) => c.logoUrl)
      .filter((v, i, a) => a.indexOf(v) === i);

    console.log(
      "[IO][SkillsCanvasHidden] priming SVGLoader with",
      allUrls.length,
      "URLs"
    );
    useLoader.preload(SVGLoader, allUrls);

    // 3) Immediately mark both flags so the spinner clears
    console.log(
      "[IO][SkillsCanvasHidden] marking assetsLoaded & pagesReady = true"
    );
    setAssetsLoaded(true);
    setPagesReady(true);
  }, [setAssetsLoaded, setPagesReady]);

  // 4) Fake dims so SkillsCanvas actually draws (must be > 0)
  const width  = window.innerWidth || 1;
  const height = 590; // match your Skills canvas height

  // 5) Mount the real SkillsCanvas offscreen at full size
  return (
    <div
      style={{
        position:      "fixed",
        top:           0,
        left:          0,
        width:         "100vw",
        height:        "100vh",
        visibility:    "hidden",
        pointerEvents: "none",
        zIndex:       -1,
      }}
    >
      <SkillsCanvas width={width} height={height} />
    </div>
  );
}
