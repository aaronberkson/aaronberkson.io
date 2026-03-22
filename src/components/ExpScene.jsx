// src/components/ExpScene.jsx
import React, { useEffect, useState, useRef, useMemo } from "react";
import { useThree }                           from "@react-three/fiber";
import { OrthographicCamera }                 from "@react-three/drei";
import { useSpring, a, config }               from "@react-spring/three";
import ExpGLBLogo                             from "./ExpGLBLogo";

// ADD: read device tier once (phone/tablet/desktop) from CanvasQuality
import { CanvasQualityTier }                  from "../three/CanvasQuality";

// flip to false to silence logs from this file
const DEBUG_CONSOLE = false;

let __EXP_SCENE_SEQ = 0;

export default function ExpScene({
  dims,
  layoutFrom,
  layoutTo,
  visible,
  prevVisible,
  topRowHeight
}) {
  const MOUNT_ID = useRef(++__EXP_SCENE_SEQ).current;
  const isFirstMount = useRef(true);
  const { width, gridH, cellW, cellH } = dims;
  const { camera, gl, size } = useThree();

  useEffect(() => {
    DEBUG_CONSOLE && console.log(`[IO][ExpScene#${MOUNT_ID}] mount`);
    return () => DEBUG_CONSOLE && console.log(`[IO][ExpScene#${MOUNT_ID}] unmount`);
  }, [MOUNT_ID]);

  useEffect(() => {
    gl.setSize(size.width, size.height);
    camera.left   = 0;
    camera.right  = width;
    camera.bottom = 0;
    camera.top    = gridH + topRowHeight;
    camera.updateProjectionMatrix();
    DEBUG_CONSOLE && console.log(`[IO][ExpScene#${MOUNT_ID}] camera sync →`, { right: width, top: gridH + topRowHeight });
  }, [size.width, size.height, width, gridH, topRowHeight, camera, gl, MOUNT_ID]);

  const [data, setData] = useState({ items: prevVisible, layout: layoutFrom });

  const keys = useMemo(
    () => (Array.isArray(visible) ? visible.map(i => i.glbUrl).filter(Boolean) : []),
    [visible]
  );
  const prevKeys = useRef("");
  useEffect(() => {
    const next = keys.join("|");
    if (next !== prevKeys.current) {
      DEBUG_CONSOLE && console.log(`[IO][ExpScene#${MOUNT_ID}] assets set changed`, keys);
      prevKeys.current = next;
    } else {
      DEBUG_CONSOLE && console.log(`[IO][ExpScene#${MOUNT_ID}] no assets change → layout only`);
    }
  }, [keys, MOUNT_ID]);

  const [spring, api] = useSpring(() => ({ y: 0 }));

  useEffect(() => {
    if (isFirstMount.current) {
      setData({ items: visible, layout: layoutTo });
      isFirstMount.current = false;
      return;
    }
    let cancelled = false;
    async function doSlide() {
      await api.start({ y: -(gridH + topRowHeight), config: { ...config.default, duration: 400 } });
      if (cancelled) return;
      setData({ items: visible, layout: layoutTo });
      api.set({ y: gridH + topRowHeight });
      await api.start({ y: 0, config: { ...config.wobbly, mass: 1, tension: 200, friction: 20 } });
    }
    doSlide();
    return () => {
      cancelled = true;
      api.stop(); // avoid lingering springs if user navigates away mid‑animation
    };
  }, [visible, layoutFrom, layoutTo, gridH, topRowHeight, api]);

  // ADD: disable per-logo idle/parallax loops on phones to cut per-frame work
  const motionDisabledForTier = CanvasQualityTier === "phone";

  return (
    <>
      <OrthographicCamera
        makeDefault
        left={0}
        right={width}
        bottom={0}
        top={gridH + topRowHeight}
        near={-1000}
        far={1000}
        position={[0, 0, 150]}
        zoom={1}
      />
      <a.group position-y={spring.y}>
        {data.items.map((item) => {
          const [x = 0, y = 0] = data.layout[item.glbUrl] || [];
          return (
            <group key={item.glbUrl} position={[x, y, 0]}>
              {/* Pass cell dims + per‑logo overrides (scale, tiltX, depthBoost, sideBrightness) */}
              {/* ADD: motionDisabled prop uses your existing flag inside ExpGLBLogo */}
              <ExpGLBLogo
                {...item}
                cellW={cellW}
                cellH={cellH}
                motionDisabled={motionDisabledForTier}
              />
            </group>
          );
        })}
      </a.group>
    </>
  );
}
