// src/components/ExpFilterPortal.jsx
import React, { useEffect, useRef } from "react";
import { Portal } from "react-overlays";
import { motion, useAnimationControls } from "framer-motion";
import ExpFilterBar from "./ExpFilterBar";
import "./ExpFilterPortal.css";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][ExpFilterPortal]", ...a);

const FILTER_BAR_OFFSET = 186; // must match your CSS offset

// Match react-spring (tension≈200, friction≈20) feel
const SPRING = {
  type: "spring", stiffness: 220, damping: 25, mass: 1.2,
  bounce: 0.1, restSpeedThreshold: 0.3, restDelta: 2
};

/**
 * Always-mounted portal for the Experience filter bar.
 * We respond only when Experience becomes active/inactive.
 * On ENTER we pre-position to the correct offscreen side for 'direction',
 * then animate to center so it always enters from the expected side.
 */
export default function ExpFilterPortal({
  isActive = false,
  selectedTag,
  setSelectedTag,
  direction = 0, // +1 (forward), -1 (backward), 0 unknown on first visit
}) {
  const controls   = useAnimationControls();
  const didInit    = useRef(false);
  const prevActive = useRef(isActive);
  const lastDirRef = useRef(1); // remember most recent non-zero dir

  // dir = +1 → offscreen right (100%), dir = -1 → offscreen left (-100%)
  const offXForDir = (d) => `${100 * d}%`;

  // First paint: place without animation
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    if (isActive) {
      log("init:set (active) → x=0%, opacity=1");
      controls.set({ x: "0%", opacity: 1 });
    } else {
      log("init:set (inactive) → x=100%, opacity=0");
      controls.set({ x: "100%", opacity: 0 });
    }
    prevActive.current = isActive;
  }, [isActive, controls]);

  // Only react when active flips (ignore direction churn while the bar is inactive)
  useEffect(() => {
    if (!didInit.current) return;

    const becameActive = isActive && !prevActive.current;
    const becameInactive = !isActive && prevActive.current;

    if (becameActive) {
      const dir = Math.sign(direction || lastDirRef.current || 1) || 1;
      lastDirRef.current = dir;

      const startX = offXForDir(dir);
      log("enter:pre-position → dir:", dir, "  x=", startX, " opacity=0");
      controls.set({ x: startX, opacity: 0 });

      log("enter:animate → x=0%, opacity=1");
      requestAnimationFrame(() => {
        controls.start({ x: "0%", opacity: 1, transition: SPRING });
      });
    } else if (becameInactive) {
      const dir = Math.sign(direction || lastDirRef.current || 1) || 1;
      lastDirRef.current = dir;

      const offX = offXForDir(dir);
      log("exit:start → dir:", dir, "  x=", offX, " opacity=0");
      controls.start({ x: offX, opacity: 0, transition: SPRING });
    } else {
      if (DEBUG) log("ignore direction churn (no active flip):", { isActive, direction });
    }

    prevActive.current = isActive;
  }, [isActive, direction, controls]);

  return (
    <Portal container={document.body}>
      <div
        className="experience-header"
        style={{
          top: `${FILTER_BAR_OFFSET}px`,
          pointerEvents: isActive ? "auto" : "none",
          zIndex: 1000,
          willChange: "transform",
        }}
      >
        <div className="header-inner">
          <motion.div animate={controls}>
            <ExpFilterBar
              selectedTag={selectedTag}
              setSelectedTag={setSelectedTag}
            />
          </motion.div>
        </div>
      </div>
    </Portal>
  );
}
