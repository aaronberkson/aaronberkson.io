// src/components/SkillsDynamicCoins.jsx

import React, { useEffect }                      from "react";
import { VIEWPORT_BREAKPOINTS }                  from "../data/skillsGLBs";
import SkillsDesktopCoins                        from "./SkillsDesktopCoins";
import SkillsTabletCoins                         from "./SkillsTabletCoins";
import SkillsMobileCoins                         from "./SkillsMobileCoins";

export default function SkillsDynamicCoins({ width, hexSize }) {
  useEffect(() => {
    // console.log("[IO][SkillsDynamicCoins] viewport width:", width);
  }, [width]);

  if (width >= VIEWPORT_BREAKPOINTS.DESKTOP) {
    // console.log("[IO][SkillsDynamicCoins] rendering DesktopCoins");
    return <SkillsDesktopCoins hexSize={hexSize} />;
  }

  if (width >= VIEWPORT_BREAKPOINTS.TABLET) {
    // console.log("[IO][SkillsDynamicCoins] rendering TabletCoins");
    return <SkillsTabletCoins hexSize={hexSize} />;
  }

  // console.log("[IO][SkillsDynamicCoins] rendering MobileCoins");
  return <SkillsMobileCoins hexSize={hexSize} />;
}
