// src/components/PreloaderWrapper.jsx

import React, { useEffect, useState } from "react";
import { useAppReady }                 from "../contexts/AppReadyContext";
import GearIcons                       from "./GearIcons";
import "./PreloaderWrapper.css";

const SPINNER_SIZE      = 120;
const GEAR_SIZE         =  80;
const SPINNER_THICKNESS =  12;

export default function PreloaderWrapper({ children }) {
  const { assetsLoaded, backgroundReady, pagesReady } = useAppReady();
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (assetsLoaded && backgroundReady && pagesReady) {
      const timer = setTimeout(() => setShow(false), 400);
      return () => clearTimeout(timer);
    }
  }, [assetsLoaded, backgroundReady, pagesReady]);

  if (!show) return <>{children}</>;

  return (
    <div className="preloader-overlay">
      <div
        className="preloader-center"
        style={{ width: SPINNER_SIZE, height: SPINNER_SIZE }}
      >
        {/* OUTER SPINNER */}
        <div
          className="preloader-spinner"
          style={{
            width: SPINNER_SIZE,
            height: SPINNER_SIZE,
            border: `${SPINNER_THICKNESS}px solid rgba(255,255,255,0.2)`,
            borderTop: `${SPINNER_THICKNESS}px solid #00E5FF`,
            borderRadius: "50%",
          }}
        />

        {/* INNER GEAR */}
        <div
          style={{
            position:     "absolute",
            top:          "50%",
            left:         "50%",
            width:        GEAR_SIZE,
            height:       GEAR_SIZE,
            transform:    "translate(-50%, -50%)",
            overflow:     "hidden",
            borderRadius: "50%",
          }}
        >
          <div
            className="preloader-gear"
            style={{
              width:         "100%",
              height:        "100%",
              transformOrigin: "50% 50%",
            }}
          >
            <GearIcons
              style={{ width: "100%", height: "100%" }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
