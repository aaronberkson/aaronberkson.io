import React, { useMemo, useRef } from "react";
import * as THREE                 from "three";
import { useFrame }               from "@react-three/fiber";

// ─── PULSE CONFIG ─────────────────────────────────────────────────────────
// total loop ≈ heartbeat length
const DURATION     = 1.0;     // seconds for full pass 
const PEAK_TIME    = 0.20;    // how long each hex glows

// ring timing: each ring delayed by this fraction of PEAK_TIME
const RING_DELAY   = 0.10;    // fraction of DURATION per ring

// glow strength
const GLOW_COLOR   = 0x00ffff;
const MAX_EMISSIVE = 2.0;     // identical brightness on every hex
// fade settings
const ENABLE_FADE  = true;
const FADE_MARGIN  = 100;
const FADE_CURVE   = 1;
// ──────────────────────────────────────────────────────────────────────────

export default function SkillsPulseGlow({ width, height, hexSize = 44 }) {
  // 1) grid math
  const H_SP = hexSize * 1.5;
  const V_SP = hexSize * Math.sqrt(3);

  // 2) compute hex centers + ring index (0 = center, 1 = neighbors, etc.)
  const hexes = useMemo(() => {
    const out      = [];
    const axials   = [];
    const cMin     = Math.floor((-width/2-hexSize*2)/H_SP);
    const cMax     = Math.ceil( ( width/2+hexSize*2)/H_SP);
    const rMin     = Math.floor((-height/2-hexSize*2)/V_SP);
    const rMax     = Math.ceil( ( height/2+hexSize*2)/V_SP);

    for (let q=cMin; q<=cMax; q++) {
      const x     = q*H_SP;
      const yOff  = (q%2)*(V_SP/2);
      for (let r=rMin; r<=rMax; r++) {
        const y = r*V_SP + yOff;
        // axial coords
        const aq = q;
        const ar = r - (q>>1);
        const ring = (Math.abs(aq)+Math.abs(ar)+Math.abs(aq+ar))/2;
        out.push({ x, y, ring });
      }
    }
    return out;
  }, [width, height, hexSize, H_SP, V_SP]);

  // sort so center (ring=0) first
  hexes.sort((a,b)=>a.ring - b.ring);

  // 3) build common cylinder geometry
  const cylGeom = useMemo(
    () => new THREE.CylinderGeometry(1,1,1,8,1,false),
    []
  );
  const glowThick = hexSize * 0.1;  // same thickness as bronze

  // 4) one glow material per hex
  const glowMats = useRef([]);
  if (glowMats.current.length !== hexes.length) {
    glowMats.current = hexes.map(() =>
      new THREE.MeshStandardMaterial({
        color:             GLOW_COLOR,
        emissive:          GLOW_COLOR,
        emissiveIntensity: 0,
        roughness:         0,
        metalness:         0,
        transparent:       true
      })
    );
  }

  // 5) fade helper
  function getFade(x,y) {
    if (!ENABLE_FADE) return 1;
    const mx = width/2  - FADE_MARGIN;
    const my = height/2 - FADE_MARGIN;
    const tX = Math.max(0, Math.abs(x)-mx)/FADE_MARGIN;
    const tY = Math.max(0, Math.abs(y)-my)/FADE_MARGIN;
    const t  = Math.min(1, Math.max(tX,tY));
    return 1 - Math.pow(t, FADE_CURVE);
  }

  // 6) animate emissive pulsing
  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() % DURATION);

    // for each hex, compute its localT = t - ring*delay
    hexes.forEach((h,i) => {
      const delay  = (h.ring * RING_DELAY);
      let  localT = t - delay;
      if (localT < 0) localT += DURATION;
      localT = localT >= DURATION ? localT - DURATION : localT;

      // if within peak window, full glow; else off
      const glow = localT < PEAK_TIME ? 1 : 0;

      // apply
      const fade = getFade(h.x, h.y);
      glowMats.current[i].emissiveIntensity = glow * MAX_EMISSIVE * fade;
    });
  });

  // 7) precompute corner verts
  const localVerts = useMemo(() => 
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI/3)*i;
      return new THREE.Vector3(
        Math.cos(a)*hexSize,
        Math.sin(a)*hexSize,
        0
      );
    }), [hexSize]
  );

  // 8) render glow tubes @ z=-0.1 behind bronze
  return (
    <>
      {hexes.map((h, idx) => (
        <group key={idx} position={[h.x, h.y, 0]}>
          {localVerts.map((v,i) => {
            const v2   = localVerts[(i+1)%6];
            const dir  = v2.clone().sub(v).normalize();
            const len  = v2.distanceTo(v);
            const mid  = v.clone().add(v2).multiplyScalar(0.5);
            const quat = new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0,1,0),
              dir
            );
            return (
              <mesh
                key={i}
                geometry={cylGeom}
                material={glowMats.current[idx]}
                position={[mid.x, mid.y, -0.1]}
                quaternion={quat}
                scale={[glowThick, len, glowThick]}
              />
            );
          })}
        </group>
      ))}
    </>
  );
}
