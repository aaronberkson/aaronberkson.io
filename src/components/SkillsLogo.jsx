// src/components/SkillsLogo.jsx
import React, { useState, useMemo, useRef, useCallback } from "react";
import { Html } from "@react-three/drei";
import { motion } from "framer-motion";

function axialToXY([q, r], size) {
  return [
    size * 1.5 * q,
    size * Math.sqrt(3) * (r + q / 2)
  ];
}

export default function SkillsLogo({
  q,
  r,
  svg,
  label,
  link,
  size,
  scale = 1
}) {
  const [hovered, setHovered] = useState(false);
  const [x, y] = useMemo(() => axialToXY([q, r], size), [q, r, size]);
  const cs = 80 * scale, isz = 32 * scale;

  // Dedupe touch/click open
  const tappedRef = useRef(false);
  const lastOpenAtRef = useRef(0);
  const openOnce = useCallback((url) => {
    if (!url) return;
    const now = Date.now();
    if (now - lastOpenAtRef.current < 350) return;
    lastOpenAtRef.current = now;
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch {}
  }, []);

  const onTouchStartAnchor = useCallback((e) => {
    if (!link) return;
    tappedRef.current = true;
    openOnce(link);
    e.preventDefault();
    e.stopPropagation();
  }, [link, openOnce]);

  const onClickAnchor = useCallback((e) => {
    if (tappedRef.current) {
      tappedRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    // desktop/keyboard: allow normal anchor behavior (no JS open needed)
  }, []);

  return (
    <group position={[x, y, 0]}>
      <mesh
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <circleGeometry args={[size * 1.15, 6]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
      <Html center>
        <motion.a
          href={link || undefined}
          target={link ? "_blank" : undefined}
          rel={link ? "noopener noreferrer" : undefined}
          style={{
            display:        "flex",
            flexDirection:  "column",
            alignItems:     "center",
            justifyContent: "center",
            width:          cs,
            height:         cs,
            fontFamily:     "var(--font-focal-medium)",
            fontSize:       12 * scale,
            color:          "#fff",
            textDecoration: "none",
            pointerEvents:  "auto",
            touchAction:    "manipulation",
            WebkitTapHighlightColor: "transparent"
          }}
          animate={{ scale: hovered ? 1.3 : 1 }}
          transition={{ type: "spring", stiffness: 200 }}
          onTouchStart={onTouchStartAnchor}
          onClick={onClickAnchor}
        >
          <img
            src={svg}
            alt={label}
            style={{ width: isz, height: isz, marginBottom: 4 }}
          />
          {label && <span>{label}</span>}
        </motion.a>
      </Html>
    </group>
  );
}
