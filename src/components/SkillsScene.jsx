// src/components/SkillsScene.jsx

import React, { useEffect } from "react";
import SkillsStaticContent from "./SkillsStaticContent";
import SkillsDynamicCoins  from "./SkillsDynamicCoins";

export default function SkillsScene({ width, height }) {
  // useEffect(() => {
  //   console.log("[IO][SkillsScene] mounted with", { width, height });
  // }, []);

  return (
    <>
      <SkillsStaticContent width={width} height={height} />
      <SkillsDynamicCoins width={width} hexSize={59} />
    </>
  );
}
