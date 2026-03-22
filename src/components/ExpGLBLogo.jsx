// src/components/ExpGLBLogo.jsx
import React, { useMemo, useRef, useLayoutEffect, useEffect, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber"; // [ADDED useThree]
import { useGLTF, Html } from "@react-three/drei";
import * as THREE from "three";
import {
  Box3,
  Vector3,
  PlaneGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  DoubleSide,
  Color
} from "three";

// flip to false to silence logs from this file
const DEBUG_CONSOLE = false;

const DEFAULT_SIZE_PCT = 0.75; // similar fill to your old visuals

export default function ExpGLBLogo({
  glbUrl,
  link,
  sizePct = undefined, // optional per-logo override
  scale = 1,
  tiltX = 0.1,
  depthBoost = 1.75,        // Z-only before; now along detected thickness axis
  sideBrightness = 0.33,    // 0..1: brighter side walls (emissive-ish)
  cellW,
  cellH,
  motionDisabled = false     // ← NEW: freeze idle/parallax while scene slides
}) {
  const groupRef = useRef();
  const hitRef = useRef();

  const [hovered, setHovered] = useState(false);
  const [clicked, setClicked] = useState(false);

  // [ADDED] device detection for the Html overlay anchor
  const [isCoarse, setIsCoarse] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  useEffect(() => {
    try {
      const any  = window.matchMedia?.('(any-pointer: coarse)')?.matches;
      const prim = window.matchMedia?.('(pointer: coarse)')?.matches;
      setIsCoarse(!!(any || prim));
      const ua = navigator.userAgent || '';
      setIsIOS(/iPad|iPhone|iPod|Macintosh/.test(ua) && 'ontouchend' in window);
    } catch {}
  }, []);

  // --- [ADDED] Hidden <a> anchor for safe, mobile-friendly opens --------------
  // Many mobile browsers are stricter about what counts as a "user gesture".
  // Programmatically clicking a real <a> during the pointer event is the most
  // reliable way to open in a new tab without triggering popup blockers.
  const hiddenAnchorRef = useRef(null);
  useEffect(() => {
    try {
      const a = document.createElement("a");
      a.style.position = "absolute";
      a.style.left = "-99999px";
      a.style.top = "-99999px";
      a.rel = "noopener noreferrer";
      a.target = "_blank";
      a.tabIndex = -1;
      document.body.appendChild(a);
      hiddenAnchorRef.current = a;
      return () => {
        try { a.remove(); } catch {}
        hiddenAnchorRef.current = null;
      };
    } catch {}
  }, []);

  // [ADDED] Try opening via the hidden anchor; returns true iff it succeeded.
  const openViaHiddenAnchor = (url) => {
    if (!url) return false;
    try {
      const a = hiddenAnchorRef.current;
      if (!a) return false;
      a.href = url;
      a.click();            // Synchronous, in-gesture navigation
      return true;
    } catch {
      return false;
    }
  };

  // --- Open-once guards (prevents double opens across pointer/click sequences)
  const openedByPointerRef = useRef(false);
  const lastOpenAtRef = useRef(0);
  const openOnce = (url) => {
    if (!url) return;
    const now = Date.now();
    if (now - lastOpenAtRef.current < 350) return; // de-dupe within 350ms
    lastOpenAtRef.current = now;
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch {}
  };

  // Treat stylus as touch-like when the primary pointer is coarse (e.g., Surface)
  const isCoarseRef = useRef(false);
  useEffect(() => {
    try {
      const any = window.matchMedia?.("(any-pointer: coarse)")?.matches;
      const prim = window.matchMedia?.("(pointer: coarse)")?.matches;
      isCoarseRef.current = !!(any || prim);
    } catch {}
  }, []);

  // [ADDED] DOM anchor ref + camera/viewport for pixel sizing
  const domAnchorRef = useRef(null);
  const { camera, size: viewport } = useThree(); // [ADDED]

  // [ADDED] helper to force new-tab even on iOS
  const ensureBlankTarget = (el) => {
    try {
      if (!el) return;
      if (el.target !== "_blank") {
        el.setAttribute("target", "_blank");
        el.target = "_blank";
      }
      // keep security flags
      const rel = (el.getAttribute("rel") || "").toLowerCase();
      const need = ["noopener", "noreferrer"];
      for (const t of need) if (!rel.includes(t)) el.setAttribute("rel", `${rel} ${t}`.trim());
    } catch {}
  };

  // [ADDED] also force at mount/update so the default attribute is correct
  useEffect(() => {
    if (!domAnchorRef.current) return;
    if (isCoarse || isIOS) ensureBlankTarget(domAnchorRef.current);
  }, [isCoarse, isIOS, link]);

  // parallax
  const parTarget = useRef(new THREE.Vector2(0, 0));
  const parCurrent = useRef(new THREE.Vector2(0, 0));

  // to dispose what we create
  const createdMats = useRef(new Set());
  const planeGeoRef = useRef(null);

  // Load + deep clone so we’re free to mutate materials
  const { scene } = useGLTF(glbUrl);
  const logo = useMemo(() => scene.clone(true), [scene]);

  // --- helpers ---------------------------------------------------------------
  const setSRGB = (tex) => {
    if (!tex) return tex;
    if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace; // modern three
    return tex;
  };

  function avgAbsNormalAlong(geom, axisIndex, range = null) {
    const normals = geom?.attributes?.normal;
    if (!normals || !normals.array || normals.itemSize !== 3) return 0;
    const arr = normals.array;

    const index = geom.index?.array;
    if (index && range) {
      let sum = 0, n = 0;
      const start = range.start;
      const end = start + range.count;
      for (let i = start; i < end; i++) {
        const vi = index[i] * 3;
        sum += Math.abs(arr[vi + axisIndex]);
        n++;
      }
      return n ? sum / n : 0;
    }

    let sum = 0, n = 0;
    for (let i = axisIndex; i < arr.length; i += 3) {
      sum += Math.abs(arr[i]);
      n++;
    }
    return n ? sum / n : 0;
  }

  // Build unlit cap material (front faces), prefer emissive color/map if present
  function toCapMaterial(mat) {
    const baseColor =
      (mat?.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0)
        ? mat.emissive.clone()
        : (mat?.color ? mat.color.clone() : new Color(0xffffff));

    const params = {
      color: baseColor,
      side: DoubleSide,
      toneMapped: false,
      transparent: !!mat?.transparent,
      opacity: mat?.opacity ?? 1
    };

    if (mat?.emissiveMap) params.map = setSRGB(mat.emissiveMap);
    else if (mat?.map)    params.map = setSRGB(mat.map);
    if (mat?.alphaMap)    params.alphaMap = mat.alphaMap;

    const m = new MeshBasicMaterial(params);
    createdMats.current.add(m);
    return m;
  }

  // Lit side material; honor sideBrightness strongly
  function toSideMaterial(mat) {
    const baseColor = (mat?.color && mat.color.clone()) || new Color(0xffffff);
    const m = mat && mat.isMeshStandardMaterial ? mat.clone() : new MeshStandardMaterial({ color: baseColor });

    const sb = Math.max(0, Math.min(1, sideBrightness));
    const intensity = 0.20 + sb * 1.20; // 0.20 .. 1.40
    m.emissive = baseColor.clone();
    m.emissiveIntensity = intensity;
    m.roughness = 0.5;
    m.metalness = 0.05;
    m.side = DoubleSide;
    m.toneMapped = false;

    if (m.map) setSRGB(m.map);

    createdMats.current.add(m);
    return m;
  }

  // Per-mesh material classification using geometry.groups
  useLayoutEffect(() => {
    const bbox = new Box3().setFromObject(logo);
    const s = new Vector3();
    bbox.getSize(s);
    const axisSizes = [s.x, s.y, s.z];
    let capAxis = 2; // default Z
    if (axisSizes[0] <= axisSizes[1] && axisSizes[0] <= axisSizes[2]) capAxis = 0;
    else if (axisSizes[1] <= axisSizes[0] && axisSizes[1] <= axisSizes[2]) capAxis = 1;

    DEBUG_CONSOLE && console.log(`[IO][ExpGLBLogo] material pass, thickness axis = ${["X","Y","Z"][capAxis]} size=`, axisSizes);

    logo.traverse((obj) => {
      if (!obj.isMesh || !obj.geometry) return;

      const geom = obj.geometry;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      const groups = geom.groups && geom.groups.length ? geom.groups : null;

      const roleByIndex = new Map();

      if (groups && mats.length > 1 && geom.attributes?.normal) {
        const accum = new Map(); // idx → {sum, count}
        groups.forEach(g => {
          const mIdx = g.materialIndex ?? 0;
          const val = avgAbsNormalAlong(geom, capAxis, g);
          const cur = accum.get(mIdx) || { sum: 0, count: 0 };
          cur.sum += val;
          cur.count += 1;
          accum.set(mIdx, cur);
        });
        mats.forEach((_, i) => {
          const rec = accum.get(i);
          const mean = rec ? (rec.sum / Math.max(1, rec.count)) : avgAbsNormalAlong(geom, capAxis);
          roleByIndex.set(i, mean > 0.55 ? "cap" : "side");
        });
      } else {
        const mean = avgAbsNormalAlong(geom, capAxis);
        roleByIndex.set(0, mean > 0.55 ? "cap" : "side");
      }

      const newMats = mats.map((mat, i) => {
        const role = roleByIndex.get(i) || "side";
        return role === "cap" ? toCapMaterial(mat) : toSideMaterial(mat);
      });

      obj.material = Array.isArray(obj.material) ? newMats : newMats[0];
      obj.castShadow = true;
      obj.receiveShadow = false;

      if (DEBUG_CONSOLE) {
        const caps = [...roleByIndex.values()].filter(v => v === "cap").length;
        const sides = [...roleByIndex.values()].filter(v => v === "side").length;
        console.log(`[IO][ExpGLBLogo] mesh "${obj.name || "(anon)"}": caps=${caps}, sides=${sides}`);
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logo, sideBrightness]);

  // --- center + fit ----------------------------------------------------------
  const { size, center, thicknessAxis } = useMemo(() => {
    const box = new Box3().setFromObject(logo);
    const size = new Vector3();
    const center = new Vector3();
    box.getSize(size);
    box.getCenter(center);
    let axis = 2;
    if (size.x <= size.y && size.x <= size.z) axis = 0;
    else if (size.y <= size.x && size.y <= size.z) axis = 1;
    return { size, center, thicknessAxis: axis };
  }, [logo]);

  // recenter pivot to bbox center
  useLayoutEffect(() => {
    logo.position.set(-center.x, -center.y, -center.z);
    if (groupRef.current) groupRef.current.add(logo);
  }, [logo, center]);

  // Fit uniformly to grid cell (XY). Apply depthBoost only on the thickness axis.
  useLayoutEffect(() => {
    if (!groupRef.current || !cellW || !cellH) return;

    const fitFraction = Math.max(0.5, Math.min(1, sizePct ?? DEFAULT_SIZE_PCT));
    const targetW = cellW * fitFraction;
    const targetH = cellH * fitFraction;
    const fit = Math.min(
      targetW / Math.max(1e-6, size.x),
      targetH / Math.max(1e-6, size.y)
    );

    const extra = scale >= 0.9 ? scale : 1.0;
    const s = fit * extra;

    let sx = s, sy = s, sz = s;
    if (thicknessAxis === 0) sx = s * (depthBoost ?? 1);
    else if (thicknessAxis === 1) sy = s * (depthBoost ?? 1);
    else sz = s * (depthBoost ?? 1);

    groupRef.current.scale.set(sx, sy, sz);
    groupRef.current.rotation.x = tiltX ?? 0.1;

    if (DEBUG_CONSOLE) {
      console.log(
        `[IO][ExpGLBLogo] scale fit s=${s.toFixed(3)} boost=${depthBoost} axis=${["X","Y","Z"][thicknessAxis]} →`,
        { sx, sy, sz }
      );
    }
  }, [cellW, cellH, size, sizePct, scale, tiltX, depthBoost, thicknessAxis]);

  // Idle/parallax motion (unchanged feel) — but SKIP while the whole grid is sliding
  useFrame(({ clock }) => {
    if (motionDisabled) return;

    const t = clock.getElapsedTime();
    if (hovered) {
      parCurrent.current.x += (parTarget.current.x - parCurrent.current.x) * 0.12;
      parCurrent.current.y += (parTarget.current.y - parCurrent.current.y) * 0.12;
      groupRef.current.rotation.y = parCurrent.current.x * 0.35;
      groupRef.current.rotation.x = (tiltX ?? 0.1) + parCurrent.current.y * 0.35;
      groupRef.current.position.y = Math.sin(t * 0.6) * 0.05;
    } else if (!clicked) {
      groupRef.current.rotation.y = Math.sin(t * 0.3) * 0.18;
      groupRef.current.position.y = Math.sin(t * 0.6) * 0.12;
      groupRef.current.rotation.x = (tiltX ?? 0.1);
      parCurrent.current.x *= 0.9;
      parCurrent.current.y *= 0.9;
    }
  });

  useEffect(() => {
    document.body.style.cursor = hovered ? "pointer" : "auto";
    return () => { document.body.style.cursor = "auto"; };
  }, [hovered]);

  // hit plane (for hover/click UX) — aligned with camera (XY)
  const planeGeo = useMemo(() => {
    const g = new PlaneGeometry(Math.max(1e-6, size.x) * 1.1, Math.max(1e-6, size.y) * 1.1);
    planeGeoRef.current = g;
    return g;
  }, [size]);

  // [ADDED] Per-frame: size the DOM <a> to the projected bounds of the plane (mobile/tablet only)
  useFrame(() => {
    if (!isCoarse || !link) return;
    if (!domAnchorRef.current || !hitRef.current) return;
    if (!planeGeoRef.current) return;

    const hw = (planeGeoRef.current.parameters?.width  ?? 0) * 0.5;
    const hh = (planeGeoRef.current.parameters?.height ?? 0) * 0.5;

    const corners = [
      new THREE.Vector3(-hw, -hh, 0),
      new THREE.Vector3( hw, -hh, 0),
      new THREE.Vector3( hw,  hh, 0),
      new THREE.Vector3(-hw,  hh, 0),
    ];

    let minX =  +Infinity, minY =  +Infinity;
    let maxX =  -Infinity, maxY =  -Infinity;

    for (const c of corners) {
      const w = c.clone();
      hitRef.current.localToWorld(w);
      w.project(camera);
      const x = ( w.x * 0.5 + 0.5) * viewport.width;
      const y = (-w.y * 0.5 + 0.5) * viewport.height;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }

    const pxW = Math.max(8, Math.round(maxX - minX));
    const pxH = Math.max(8, Math.round(maxY - minY));

    const el = domAnchorRef.current;
    if (el.style.width  !== `${pxW}px`) el.style.width  = `${pxW}px`;
    if (el.style.height !== `${pxH}px`) el.style.height = `${pxH}px`;
  });

  // cleanup: dispose the materials we created and the hit plane geometry
  useEffect(() => {
    return () => {
      createdMats.current.forEach((m) => {
        try { m.dispose(); } catch {}
      });
      createdMats.current.clear();
      if (planeGeoRef.current) {
        try { planeGeoRef.current.dispose(); } catch {}
        planeGeoRef.current = null;
      }
    };
  }, []);

  return (
    <group ref={groupRef}>
      <mesh
        ref={hitRef}
        geometry={planeGeo}
        position={[0, 0, Math.max(0.01, size.z)]}
        material={new MeshBasicMaterial({ transparent: true, opacity: 0 })}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          parTarget.current.set(0, 0);
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          const p = e.object.worldToLocal(e.point.clone());
          const hw = planeGeo.parameters.width  * 0.5;
          const hh = planeGeo.parameters.height * 0.5;
          const nx = THREE.MathUtils.clamp(p.x / Math.max(1e-6, hw), -1, 1);
          const ny = THREE.MathUtils.clamp(p.y / Math.max(1e-6, hh), -1, 1);
          parTarget.current.set(nx, ny);
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (isCoarse) return; // let the DOM <a> handle mobile/tablet taps
          try { e.target.releasePointerCapture?.(e.pointerId); } catch {}
          setClicked(true);
          const isTouchLike =
            e.pointerType === "touch" || (e.pointerType === "pen" && isCoarseRef.current);
          if (link && isTouchLike) {
            openedByPointerRef.current = true;
            openOnce(link);
          }
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          setClicked(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          if (isCoarse) return; // let the DOM <a> handle mobile/tablet taps
          if (!link) return;
          if (openedByPointerRef.current) {
            openedByPointerRef.current = false;
            return;
          }
          openOnce(link);
        }}
      />

      {link && isCoarse && (
        <Html
          center
          position={[0, 0, Math.max(0.01, size.z)]}
          zIndexRange={[1000, 2000]}
        >
          <a
            ref={domAnchorRef} // [ADDED]
            href={link}
            target={isIOS ? '_self' : '_blank'}
            rel="noopener noreferrer"
            onPointerDown={(e) => { ensureBlankTarget(e.currentTarget); }}  // [ADDED]
            onTouchStart={(e) => { ensureBlankTarget(e.currentTarget); }}   // [ADDED]
            onClick={(e) => { ensureBlankTarget(e.currentTarget); }}        // [ADDED]
            style={{
              display: 'block',
              width: '84px',
              height: '84px',
              pointerEvents: 'auto',
              background: 'transparent',
              touchAction: 'manipulation',
            }}
            aria-label="Open link"
          />
        </Html>
      )}

    </group>
  );
}
