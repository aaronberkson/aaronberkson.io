// src/components/SkillsCoin.jsx
/* eslint-disable react/prop-types */
import * as React from 'react';
import * as THREE from 'three';
import { useGLTF, useCursor, Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';

/**
 * GLB-based SkillsCoin
 * - Caps: unlit; controllable glow for logos vs text
 * - Logo sides: dim reflective, spill scaled from the same per-kind knob
 * - Coin body: metallic IBL with specular damping + subtle view-space key
 * - Fit/UX/z-order: unchanged from your best working version
 */

const LOG_PREFIX = '[IO][SkillsCoin]';
const COIN_SCALE = 0.9;

/** ------------------- size & hover area (unchanged) ------------------- */
const COIN_FIT_TWEAK  = 1.35;
const HOVER_HEX_TWEAK = 0.76;

/** ---------------------- coin-body lighting (same) --------------------- */
const COIN_DIRECT_SPECULAR_SCALE = 0.4;
const COIN_BODY_ROUGHNESS        = 0.34;
const COIN_BODY_METALNESS        = 0.95;
const COIN_BODY_ENV_INTENSITY    = 1.6;

/** subtle key from upper-left (view space) */
const KEYLIGHT_ENABLED   = true;
const KEYLIGHT_INTENSITY = 0.18;
const KEYLIGHT_COLOR_HEX = '#ffffff';
const KEYLIGHT_DIR_VIEW  = new THREE.Vector3(-0.45, 0.80, 0.35).normalize();

/** ----------------------------------------------------------------------
 *  GLOW KNOBS (these actually change the caps now)
 *  - 0.0 → very crisp edges (almost no bloom)
 *  - 1.0 → baseline (similar to current)
 *  - 2.0 → heavy bloom
 * -------------------------------------------------------------------- */
const LOGO_CAP_GLOW_SCALE = 1.0;
const TEXT_CAP_GLOW_SCALE = 0.9;

/** ---- sidewall look (dim metallic) + spill factor from glow knobs ---- */
const LOGO_SIDE_METALNESS     = 0.60;
const LOGO_SIDE_ROUGHNESS     = 0.45;
const LOGO_SIDE_ENV_BASE      = 0.65;  // will be multiplied by per-kind spill
const LOGO_SIDE_DARKEN        = 0.82;
const LOGO_SIDE_EMISSIVE_MAX  = 0.15;

/** z-order: draw coins above hex/glow while hovered */
const COIN_RENDER_ORDER_BASE  = 0;
const COIN_RENDER_ORDER_HOVER = 2000;

/** GLB classification helpers */
const FRONT_MAT_RE  = /(logo_cap|text_front|text_back|cap|front|backcap)/i;
const SIDE_MAT_RE   = /(logo_side|text_side|coin_body|side|rim|edge|body|face)/i;
const FRONT_MESH_RE = /(frontcap|frontcaps|text_front|text_back|cap|front)/i;
const SIDE_MESH_RE  = /(extrude|side|sides|rim|edge|coin|face|body)/i;

/** very rough “is logo vs is text” hints; we keep both name checks */
const IS_LOGO_RE = /(logo|icon|glyph|mark|brand)/i;
const IS_TEXT_RE = /(text|label|letters|word)/i;

const BASE_ROT = [0, 0, 0];

export default function SkillsCoin({
  title, q, r, link, glbUrl,
  hexSize = 44,
  colorHex,
  groupPosition = [0, 0, 0],
  hoverScale = 1.1,
  enableAmbient = true
}) {
  const { scene } = useGLTF(glbUrl);

  const groupRef = React.useRef();
  const modelRef = React.useRef();
  const hitRef   = React.useRef();

  const [hovered, setHovered] = React.useState(false);
  const [clicked, setClicked] = React.useState(false);
  useCursor(hovered, 'pointer', 'auto');

  const [, force] = React.useReducer(v => v + 1, 0);

  const parCurrent = React.useRef([0, 0]);
  const parTarget  = React.useRef([0, 0]);

  const boundsRef = React.useRef({
    size:   new THREE.Vector3(1, 1, 1),
    center: new THREE.Vector3(),
    frontZ: 0
  });

  const [isCoarse, setIsCoarse] = React.useState(false);
  const [isIOS, setIsIOS] = React.useState(false);

  React.useEffect(() => {
    try {
      const any  = window.matchMedia?.('(any-pointer: coarse)')?.matches;
      const prim = window.matchMedia?.('(pointer: coarse)')?.matches;
      setIsCoarse(!!(any || prim));
      const ua = navigator.userAgent || '';
      setIsIOS(/iPad|iPhone|iPod|Macintosh/.test(ua) && 'ontouchend' in window);
    } catch {}
  }, []);

  // [ADDED] keep a ref to the overlay anchor so we can force _blank on mobile
  const domAnchorRef = React.useRef(null);
  const ensureBlankTarget = (el) => {
    try {
      if (!el) return;
      if (el.target !== "_blank") {
        el.setAttribute("target", "_blank");
        el.target = "_blank";
      }
      const rel = (el.getAttribute("rel") || "").toLowerCase();
      const need = ["noopener", "noreferrer"];
      for (const t of need) if (!rel.includes(t)) el.setAttribute("rel", `${rel} ${t}`.trim());
    } catch {}
  };
  React.useEffect(() => {
    if (!domAnchorRef.current) return;
    if (isCoarse || isIOS) ensureBlankTarget(domAnchorRef.current);
  }, [isCoarse, isIOS, link]);

  // -------------------------------- animation --------------------------------
  const t0 = React.useRef(Math.random() * Math.PI * 2);
  useFrame(({ clock }) => {
    const g = groupRef.current; if (!g) return;
    const t = clock.getElapsedTime() + t0.current;

    let target = 1.0;
    if (clicked) target *= 0.95;
    else if (hovered) target *= hoverScale;
    const s = g.scale.x + (target - g.scale.x) * 0.06;
    g.scale.set(s, s, s);

    if (!hovered && !clicked && enableAmbient) {
      g.rotation.x = BASE_ROT[0] + Math.sin(t * 0.25) * 0.05;
      g.rotation.y = BASE_ROT[1] + Math.sin(t * 0.30) * 0.20;
      g.position.x = groupPosition[0] + Math.sin(t * 0.60) * 0.10;
      g.position.y = groupPosition[1] + Math.cos(t * 0.60) * 0.05 + Math.sin(t * 1.20) * 0.15;
      g.position.z = groupPosition[2] + Math.sin(t * 1.50) * 0.20;
    } else {
      let [tx, ty] = parTarget.current;
      let [cx, cy] = parCurrent.current;
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      parCurrent.current = [cx, cy];
      g.rotation.y = BASE_ROT[1] + cx * 0.3;
      g.rotation.x = BASE_ROT[0] + cy * 0.3;
      g.position.x = groupPosition[0];
      g.position.y = groupPosition[1] + Math.sin(t * 1.2) * 0.05;
      g.position.z = groupPosition[2];
    }
  });

  // --------------------- sizing + material normalization ---------------------
  function removePunctualLights(root) {
    root.traverse(o => { if (o.isLight) o.parent?.remove(o); });
  }

  function computeCoinBodyBox(root) {
    const box = new THREE.Box3(); let hadCoin = false;
    root.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const hasCoinMat = mats.some(m => String(m?.name || '').toLowerCase().includes('coin_body'));
      const name = (o.name || '').toLowerCase();
      const looksLikeCoinMesh = /rim|face/.test(name);
      if (hasCoinMat || looksLikeCoinMesh) {
        const obox = new THREE.Box3().setFromObject(o);
        if (!hadCoin) { box.copy(obox); hadCoin = true; } else { box.union(obox); }
      }
    });
    return hadCoin ? box : new THREE.Box3().setFromObject(root);
  }

  function setRenderOrder(root, order) {
    if (!root) return;
    root.traverse((o) => { if (o.isMesh) o.renderOrder = order; });
  }

  React.useLayoutEffect(() => {
    if (modelRef.current && scene.parent !== modelRef.current) {
      modelRef.current.add(scene);
    }
    removePunctualLights(scene);

    // fit across‑flats
    modelRef.current.updateMatrixWorld(true);
    let boxCoin = computeCoinBodyBox(modelRef.current);
    const sizeCoin = new THREE.Vector3(); boxCoin.getSize(sizeCoin);

    const targetOuterR = hexSize * COIN_SCALE;
    const targetAcrossFlats = targetOuterR * Math.sqrt(3);
    const measuredAcrossFlats = Math.min(sizeCoin.x || 1, sizeCoin.y || 1);
    const fit = measuredAcrossFlats > 0 ? (targetAcrossFlats / measuredAcrossFlats) : 1.0;

    modelRef.current.scale.setScalar(fit * COIN_FIT_TWEAK);
    modelRef.current.updateMatrixWorld(true);

    // bounds
    boxCoin = computeCoinBodyBox(modelRef.current);
    const size = new THREE.Vector3(), center = new THREE.Vector3();
    boxCoin.getSize(size); boxCoin.getCenter(center);
    boundsRef.current.size.copy(size);
    boundsRef.current.center.copy(center);
    boundsRef.current.frontZ = boxCoin.max.z + 0.01;

    // materials
    let meshes = 0, frontSlots = 0, sideSlots = 0, coinBodySlots = 0;

    scene.traverse((o) => {
      if (!o.isMesh) return;
      meshes += 1;
      o.castShadow = true; o.receiveShadow = true;

      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const tuned = mats.map((mat) => {
        let base = toStandard(mat);
        const mname = (base.name || '').toLowerCase();
        const oname = (o.name  || '').toLowerCase();

        const isFront    = FRONT_MAT_RE.test(mname) || FRONT_MESH_RE.test(oname);
        const isSideLike = SIDE_MAT_RE.test(mname)  || SIDE_MESH_RE.test(oname);
        const isCoinBody = /coin_body/.test(mname);

        const looksLogo  = IS_LOGO_RE.test(mname) || IS_LOGO_RE.test(oname);
        const looksText  = IS_TEXT_RE.test(mname) || IS_TEXT_RE.test(oname);

        if (isFront) {
          frontSlots += 1;
          const capGlow =
            looksText ? TEXT_CAP_GLOW_SCALE :
            looksLogo ? LOGO_CAP_GLOW_SCALE : LOGO_CAP_GLOW_SCALE;

          base = tuneFrontCapMaterial(base, capGlow);
        } else if (isSideLike) {
          sideSlots += 1;
          if (isCoinBody) {
            coinBodySlots += 1;
            base = tuneCoinBodyMaterial(base, colorHex);
          } else {
            const spill = looksText ? TEXT_CAP_GLOW_SCALE : LOGO_CAP_GLOW_SCALE;
            base = tuneLogoSideMaterial(base, spill);
          }
        } else {
          sideSlots += 1;
          base = tuneLogoSideMaterial(base, LOGO_CAP_GLOW_SCALE);
        }

        base.needsUpdate = true;
        return base;
      });

      o.material = Array.isArray(o.material) ? tuned : tuned[0];
      o.frustumCulled = false;
    });

    setRenderOrder(modelRef.current, COIN_RENDER_ORDER_BASE);

    // console.log(
    //   `${LOG_PREFIX} fit(af)=${fit.toFixed(4)} × tweak=${COIN_FIT_TWEAK.toFixed(3)} | tuned ${meshes} mesh(es) — frontSlots=${frontSlots}, sideSlots=${sideSlots}, coinBodySlots=${coinBodySlots} — "${title}"`
    // );

    force();
  }, [scene, title, hexSize, colorHex]);

  // -------------------------------- pointer UX --------------------------------
  const onPointerOver = (e) => {
    e.stopPropagation();
    setHovered(true);
    setRenderOrder(modelRef.current, COIN_RENDER_ORDER_HOVER);
    try { document.body.style.cursor = 'pointer'; } catch {}
  };
  const onPointerOut = (e) => {
    e.stopPropagation();
    setHovered(false);
    parTarget.current = [0, 0];
    setRenderOrder(modelRef.current, COIN_RENDER_ORDER_BASE);
    try { document.body.style.cursor = 'auto'; } catch {}
  };
  const onPointerMove = (e) => {
    e.stopPropagation();
    const p = e.object.worldToLocal(e.point.clone());
    const halfW = Math.max(0.5 * boundsRef.current.size.x, 1e-6);
    const halfH = Math.max(0.5 * boundsRef.current.size.y, 1e-6);
    const nx = clamp(p.x / halfW, -1, 1);
    const ny = clamp(p.y / halfH, -1, 1);
    parTarget.current = [nx, ny];
  };
  const onPointerDown = (e) => {
    e.stopPropagation();
    if (isCoarse) return; // let the DOM <a> handle mobile/tablet taps
    setClicked(true);
    setTimeout(() => setClicked(false), 100);
    if (link) { try { window.open(link, '_blank', 'noopener,noreferrer'); } catch {} }
  };

  // React.useEffect(() => {
  //   console.log(`${LOG_PREFIX} mount → "${title}" q=${q} r=${r}`);
  //   return () => console.log(`${LOG_PREFIX} unmount → "${title}"`);
  // }, [title, q, r]);

  // --------- Hex-shaped invisible hit mesh (matches actual coin) -----------
  const af = Math.min(boundsRef.current.size.x, boundsRef.current.size.y);
  const hitRadius = (af / Math.sqrt(3)) * HOVER_HEX_TWEAK;
  const hitShape = React.useMemo(() => makeHexShape(hitRadius), [hitRadius]);
  const hitPos = new THREE.Vector3(
    boundsRef.current.center.x,
    boundsRef.current.center.y,
    boundsRef.current.frontZ
  );

  return (
    <group ref={groupRef} position={groupPosition} name={`SkillsCoin:${title}`}>
      <group ref={modelRef}>
        <primitive object={scene} dispose={null} />
      </group>

      {/* Hex‑exact hit area; invisible; no depth participation */}
      <mesh
        ref={hitRef}
        position={hitPos}
        onPointerOver={onPointerOver}
        onPointerOut={onPointerOut}
        onPointerMove={onPointerMove}
        onPointerDown={onPointerDown}
        onClick={(e) => { e.stopPropagation(); if (isCoarse) return; }}
        renderOrder={COIN_RENDER_ORDER_HOVER + 1}
      >
        <shapeGeometry args={[hitShape]} />
        <meshBasicMaterial
          transparent
          opacity={0}
          side={THREE.DoubleSide}
          depthWrite={false}
          depthTest={true}
          depthFunc={THREE.AlwaysDepth}
        />
      </mesh>

      {link && isCoarse && (
        <Html
          center
          position={[hitPos.x, hitPos.y, hitPos.z]}
          zIndexRange={[1000, 2000]}
        >
          <a
            ref={domAnchorRef}                                              // [ADDED]
            href={link}
            target={isIOS ? '_self' : '_blank'}
            rel="noopener noreferrer"
            onPointerDown={(e) => { ensureBlankTarget(e.currentTarget); }}  // [ADDED]
            onTouchStart={(e) => { ensureBlankTarget(e.currentTarget); }}   // [ADDED]
            onClick={(e) => { ensureBlankTarget(e.currentTarget); }}        // [ADDED]
            style={{
              display: 'block',
              width: '80px',
              height: '80px',
              pointerEvents: 'auto',
              background: 'transparent',
              touchAction: 'manipulation',
            }}
            aria-label={title || 'Open link'}
          />
        </Html>
      )}
    </group>
  );
}

/* ------------------------- material helpers (IDEMPOTENT) ------------------------- */

const TUNE_VERSION = 2;

/** Convert any → MeshStandard, copying emissive color/intensity too. (unchanged) */
function toStandard(src) {
  if (!src) return src;
  if (src.isMeshStandardMaterial && !('clearcoat' in src)) return src;

  const color = src.color ? src.color.clone() : new THREE.Color(0xffffff);
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.5 });

  ['map','alphaMap','emissiveMap','aoMap','normalMap','roughnessMap','metalnessMap']
    .forEach(k => { if (src[k]) mat[k] = src[k]; });

  if ('transparent' in src) mat.transparent = src.transparent;
  if ('opacity'     in src) mat.opacity     = src.opacity;

  if (src.emissive instanceof THREE.Color) mat.emissive = src.emissive.clone();
  if (typeof src.emissiveIntensity === 'number') mat.emissiveIntensity = src.emissiveIntensity;

  mat.name = (src.name || 'm') + '_std';
  return mat;
}

/** Capture a material’s original properties once so later “retuning” is relative, not cumulative. */
function ensureBase(m) {
  if (!m.userData) m.userData = {};
  if (!m.userData.__ioBase) {
    m.userData.__ioBase = {
      color:               m.color?.clone()               ?? new THREE.Color(1,1,1),
      emissive:            m.emissive?.clone()            ?? new THREE.Color(0,0,0),
      emissiveIntensity:   typeof m.emissiveIntensity === 'number' ? m.emissiveIntensity : 0.0,
      envMapIntensity:     typeof m.envMapIntensity   === 'number' ? m.envMapIntensity   : 0.0,
      metalness:           typeof m.metalness         === 'number' ? m.metalness         : 0.0,
      roughness:           typeof m.roughness         === 'number' ? m.roughness         : 1.0,
      toneMapped:          !!m.toneMapped
    };
  }
  return m.userData.__ioBase;
}

/**
 * FRONT CAPS: unlit output; apply glow relative to original values (idempotent).
 * No cumulative multiply/lerp anymore.
 */
function tuneFrontCapMaterial(m, glowScale = 1.0) {
  const base = ensureBase(m);
  const safe = Math.max(0.0, glowScale);

  // Unlit base
  m.envMapIntensity = 0.0;
  m.toneMapped      = false;

  // Ensure emissive exists
  if (!(m.emissive instanceof THREE.Color)) m.emissive = base.emissive.clone() || new THREE.Color(1,1,1);

  // Reapply relative to the ORIGINAL values
  const baseEI = base.emissiveIntensity || 0.6;
  m.emissiveIntensity = baseEI * safe;

  if (m.color instanceof THREE.Color) {
    const gray = new THREE.Color(0.5, 0.5, 0.5);
    const col  = base.color.clone();                   // ← from base
    col.lerp(gray, 1.0 - Math.min(1.0, safe));
    m.color.copy(col);
  }

  // Shader patch + uniform (constant per material)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCapGlow = { value: safe };
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `#include <lights_fragment_begin>
       reflectedLight.directDiffuse    = vec3(0.0);
       reflectedLight.indirectDiffuse  = vec3(0.0);
       reflectedLight.directSpecular   = vec3(0.0);
       reflectedLight.indirectSpecular = vec3(0.0);`
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <output_fragment>',
      `
        vec3 capBase = diffuseColor.rgb + totalEmissiveRadiance;
        gl_FragColor = vec4( capBase * uCapGlow, diffuseColor.a );
      `
    );
  };

  m.customProgramCacheKey = () => 'cap_unlit_glow_v4_' + safe.toFixed(3);
  m.userData.__ioCapGlow  = safe;
  m.userData.__ioTuneVer  = TUNE_VERSION;
  m.needsUpdate           = true;
  return m;
}

/** LOGO/TEXT SIDEWALLS: dim reflective; apply relative to original values (idempotent). */
function tuneLogoSideMaterial(m, spillScale = 1.0) {
  const base  = ensureBase(m);
  const spill = LOGO_SIDE_ENV_BASE * Math.max(0, spillScale);

  m.metalness       = LOGO_SIDE_METALNESS;
  m.roughness       = LOGO_SIDE_ROUGHNESS;
  m.envMapIntensity = spill;

  if (m.color instanceof THREE.Color) {
    const c = base.color.clone().multiplyScalar(LOGO_SIDE_DARKEN); // ← from base
    m.color.copy(c);
  }

  // preserve original emissive but cap it
  const baseEI = base.emissiveIntensity || 0.0;
  m.emissiveIntensity = Math.min(baseEI, LOGO_SIDE_EMISSIVE_MAX);
  if (!(m.emissive instanceof THREE.Color)) m.emissive = base.emissive.clone();

  m.userData.__ioTuneVer = TUNE_VERSION;
  m.needsUpdate = true;
  return m;
}

/** Coin body: metallic IBL + specular damping + key light (idempotent). */
function tuneCoinBodyMaterial(m, colorHex) {
  const base = ensureBase(m);

  if (colorHex) { try { m.color = new THREE.Color(colorHex); } catch {} }
  else if (base.color) { m.color.copy(base.color); }

  m.metalness       = COIN_BODY_METALNESS;
  m.roughness       = COIN_BODY_ROUGHNESS;
  m.envMapIntensity = COIN_BODY_ENV_INTENSITY;
  m.toneMapped      = true;
  m.emissive        = new THREE.Color(0x442200);
  m.emissiveIntensity = 0.3;

  const scale     = THREE.MathUtils.clamp(COIN_DIRECT_SPECULAR_SCALE, 0, 1);
  const enableKey = KEYLIGHT_ENABLED && KEYLIGHT_INTENSITY > 0;

  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_begin>',
      `#include <lights_fragment_begin>
       reflectedLight.directSpecular *= ${scale.toFixed(3)};`
    );
    if (enableKey) {
      shader.uniforms.uKeyDir = { value: KEYLIGHT_DIR_VIEW.clone() };
      shader.uniforms.uKeyCol = { value: new THREE.Color(KEYLIGHT_COLOR_HEX) };
      shader.uniforms.uKeyInt = { value: KEYLIGHT_INTENSITY };
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <output_fragment>',
        `
          vec3 nrm_view = normalize( normal );
          float kLight = max( dot( nrm_view, normalize( uKeyDir ) ), 0.0 ) * uKeyInt;
          vec3 outgoing2 = outgoingLight + (uKeyCol * kLight);
          gl_FragColor = vec4( outgoing2, diffuseColor.a );
        `
      );
    }
  };

  m.customProgramCacheKey = () =>
    'coin_body_v2_' + scale + '_' + (enableKey ? 'key' : 'nokey');

  m.userData.__ioTuneVer = TUNE_VERSION;
  m.needsUpdate = true;
  return m;
}

/* ---------------------------- utilities ---------------------------- */
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

function makeHexShape(R) {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const x = Math.cos(a) * R;
    const y = Math.sin(a) * R;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
  s.closePath();
  return s;
}
