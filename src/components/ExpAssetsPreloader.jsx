// src/components/ExpAssetsPreloader.jsx
import React, { useEffect } from "react";
import { useGLTF }          from "@react-three/drei";
import { useAppReady }      from "../contexts/AppReadyContext";
import models               from "../data/experienceGLBs";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][Exp][Preload]", ...a);

/**
 * Preloads GLTFs + code, sets assetsLoaded(true).
 * We do NOT create any hidden Canvas here.
 * Pages become "ready" when Experience’s ExpCanvas fires onReady.
 */
export default function ExpAssetsPreloader() {
  const { setAssetsLoaded } = useAppReady();

  useEffect(() => {
    log("mount → prefetch modules & preload GLTFs");

    // Prefetch modules (hinting to the browser)
    import(/* webpackPrefetch: true */ "./ExpCanvas");
    import(/* webpackPrefetch: true */ "./ExpScene");
    import(/* webpackPrefetch: true */ "./ExpGLBLogo");

    // Warm the GLTF cache
    const urls = (Array.isArray(models) ? models : []).map(m => m.glbUrl).filter(Boolean);
    log("GLTF urls:", urls.length);
    urls.forEach(u => useGLTF.preload(u));
    log("preloaded keys:", urls);

    setAssetsLoaded(true);
    log("setAssetsLoaded(true)");

    return () => log("unmount (noop)");
  }, [setAssetsLoaded]);

  return null;
}
