// src/components/SkillsMobileCoins.jsx
import React, { useMemo, useEffect } from "react";
import { useGLTF } from "@react-three/drei";
import SkillsCoin from "./SkillsCoin";
import { skillsDataByViewport } from "../data/skillsGLBs";

export default function SkillsMobileCoins({ hexSize }) {
  const data = skillsDataByViewport.mobile;

  // useEffect(() => {
  //   console.log("[IO][SkillsMobileCoins] data length:", data.length);
  // }, [data]);

  // Preload all GLBs referenced by the mobile set.
  const glbUrls = useMemo(
    () => data.map((coin) => coin.glbUrl).filter(Boolean),
    [data]
  );

  useEffect(() => {
    glbUrls.forEach((url) => {
      try {
        useGLTF.preload(url);
      } catch {
        // ignore; cache may already be warm
      }
    });
    // console.log("[IO][SkillsMobileCoins] GLBs queued for preload:", glbUrls.length);
  }, [glbUrls]);

  // Compute hex-grid positions (same spacing math as Desktop/5.2).
  const items = useMemo(() => {
    return data.map((coin, i) => {
      const coinHex = coin.hexSize ?? hexSize;

      // flat‑topped hex grid spacing
      const H_SP = coinHex * 1.5;
      const V_SP = coinHex * Math.sqrt(3);

      const x = coin.q * H_SP;
      const y = coin.r * V_SP + ((coin.q & 1) * (V_SP / 2));
      const z = 0.5;

      return {
        key: `${coin.title}-${i}`,
        coin,
        coinHex,
        groupPosition: [x, y, z],
      };
    });
  }, [data, hexSize]);

  return items.map(({ key, coin, coinHex, groupPosition }) => (
    <SkillsCoin
      key={key}
      // positional + layout parity
      q={coin.q}
      r={coin.r}
      hexSize={coinHex}
      groupPosition={groupPosition}

      // identity + behavior
      title={coin.title}
      link={coin.link}

      // GLB source of truth
      glbUrl={coin.glbUrl}

      // pass-through of original per-coin tuning fields for API parity
      logoSideBrightness={coin.logoSideBrightness}
      logoSizeFactor={coin.logoSizeFactor}
      logoYFactor={coin.logoYFactor}
      logoZOffset={coin.logoZOffset}
      extrudeFactor={coin.extrudeFactor}
      textSize={coin.textSize}
      color={coin.color}
      colorHex={coin.colorHex}
    />
  ));
}
