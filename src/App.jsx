// src/App.jsx
import React from "react";

import BackgroundLayers       from "./components/BackgroundLayers";
import PreloaderWrapper       from "./components/PreloaderWrapper";
import ForegroundContent      from "./components/ForegroundContent";
import ExpAssetsPreloader     from "./components/ExpAssetsPreloader";
import SkillsAssetsPreloader  from "./components/SkillsAssetsPreloader";
import StaticAssetPreloader   from "./components/StaticAssetPreloader";
import PageWarmUp             from "./components/PageWarmUp";

import { AppReadyProvider }     from "./contexts/AppReadyContext";
import { WaveAnimationProvider } from "./contexts/WaveAnimationContext";
import { NavbarHoverProvider }   from "./contexts/NavbarHoverContext";
import { PageHeightProvider }    from "./contexts/PageHeightContext";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][App]", ...a);

export default function App() {
  log("render");

  return (
    <AppReadyProvider>
      {log("inside <AppReadyProvider>") || null}
      <WaveAnimationProvider>
        {log("inside <WaveAnimationProvider>") || null}

        {/* background & one-time boot helpers */}
        <BackgroundLayers />
        <ExpAssetsPreloader />
        <SkillsAssetsPreloader />
        <StaticAssetPreloader />
        <PageWarmUp />

        <NavbarHoverProvider>
          {log("render <NavbarHoverProvider>") || null}

          {/* Provide page height context to ForegroundContent + sections */}
          <PageHeightProvider>
            <PreloaderWrapper>
              {log("render <PreloaderWrapper>") || null}
              {/* all visible UI lives here */}
              <ForegroundContent />
            </PreloaderWrapper>
          </PageHeightProvider>
        </NavbarHoverProvider>
      </WaveAnimationProvider>
    </AppReadyProvider>
  );
}
