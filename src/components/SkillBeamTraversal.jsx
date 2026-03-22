import React, { useRef, useEffect } from "react";
import * as THREE                   from "three";
import { useFrame }                 from "@react-three/fiber";

export default function SkillBeamTraversal({
  vertices,       // [{ key, pos: Vector2 }]
  path,           // [ key0, key1, key2, … ]
  speed = 44,     // world‐units per second
  color = 0xffff00,
  radius = 0.2
}) {
  const sphere = useRef();
  const state  = useRef({ idx: 0, t: 0, dur: 0 });

  useEffect(() => {
    if (!path.length) return;
    const first = vertices.find(v => v.key === path[0]);
    sphere.current.position.set(first.pos.x, first.pos.y, 1);
  }, [path, vertices]);

  useFrame((_, delta) => {
    const st = state.current;
    if (path.length < 2) return;

    if (st.dur === 0) {
      const aKey = path[st.idx];
      const bKey = path[(st.idx + 1) % path.length];
      const a    = vertices.find(v => v.key === aKey).pos;
      const b    = vertices.find(v => v.key === bKey).pos;
      const dist = a.distanceTo(b);
      st.dur = dist / speed;
      st.t   = 0;
    }

    st.t += delta;
    const frac = THREE.MathUtils.clamp(st.t / st.dur, 0, 1);
    const aKey = path[st.idx];
    const bKey = path[(st.idx + 1) % path.length];
    const a    = vertices.find(v => v.key === aKey).pos;
    const b    = vertices.find(v => v.key === bKey).pos;

    sphere.current.position.set(
      THREE.MathUtils.lerp(a.x, b.x, frac),
      THREE.MathUtils.lerp(a.y, b.y, frac),
      1
    );

    if (frac === 1) {
      st.idx = (st.idx + 1) % path.length;
      st.dur = 0;
    }
  });

  return (
    <mesh ref={sphere} renderOrder={1}>
      <sphereGeometry args={[radius, 16, 16]} />
      <meshBasicMaterial color={color} depthTest={false} />
    </mesh>
  );
}
