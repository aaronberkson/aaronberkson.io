// src/components/SkillsCoinLogo.jsx
import React, { useRef, useMemo, useLayoutEffect } from "react"
import {
  ExtrudeGeometry,
  ShapeGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  DoubleSide,
  Color,
  CanvasTexture,
  LinearFilter
} from "three"

export default function SkillsCoinLogo({
  paths = [],             // SVGLoader.paths[]
  size = 1,               // max(width,height) in world units
  depth = 1,              // base extrusion depth
  extrudeFactor = 1,      // scale factor for extrusion
  sideBrightness = 0,  // HSL mix for side walls
  gradientDarken = 0      // 0=no change, 1=full black on gradient stops
}) {
  const groupRef = useRef()
  const meshRef  = useRef()

  const { extrudes, flats, bounds } = useMemo(() => {
    let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity

    // 1a) collect all <linearGradient> stops
    const svgRoot     = paths[0]?.userData.node.ownerSVGElement
    const gradientMap = {}
    if (svgRoot) {
      svgRoot.querySelectorAll("linearGradient").forEach((g) => {
        const stops = Array.from(g.querySelectorAll("stop"))
          .map((s) => s.getAttribute("stop-color"))
          .filter(Boolean)
        if (stops.length) gradientMap[g.id] = stops
      })
    }

    // 1b) collect CSS‐class→fill rules
    const classFillMap = {}
    if (svgRoot) {
      const cssText = svgRoot.querySelector("style")?.textContent || ""
      const re = /\.([A-Za-z0-9_-]+)\s*\{\s*fill:\s*(#[0-9A-Fa-f]{3,6})/g
      let m
      while ((m = re.exec(cssText))) {
        classFillMap[m[1]] = m[2]
      }
    }

    // 2) build per-path items
    const items = paths.map((p) => {
      const node       = p.userData.node
      const styleFill  = p.userData.style.fill
      const attrFill   = node.getAttribute("fill")
      const styleMatch = node.getAttribute("style")
        ?.match(/fill\s*:\s*(#[0-9A-Fa-f]{3,6})/i)?.[1] || null

      // inline fill unless it’s a gradient url()
      const inlineFill = styleFill && !styleFill.startsWith("url(")
        ? styleFill
        : null

      // CSS‐class fill lookup
      let cssFill = null, el = node
      while (el?.getAttribute && !cssFill) {
        (el.getAttribute("class") || "")
          .split(/\s+/)
          .forEach((cls) => {
            if (!cssFill && classFillMap[cls]) {
              cssFill = classFillMap[cls]
            }
          })
        el = el.parentElement
      }

      // detect gradient
      const gm         = attrFill?.match(/^url\(#(.+)\)$/)
      const isGradient = Boolean(gm)
      const stops      = isGradient ? gradientMap[gm[1]] || [] : []

      // raw solid‐fill fallback
      const rawSolid = inlineFill && inlineFill !== "none" ? inlineFill
        : attrFill  && attrFill  !== "none"   ? attrFill
        : styleMatch                         ? styleMatch
        : cssFill                            ? cssFill
        : "#ffffff"

      // representative front color for side‐wall HSL
      let frontC
      if (isGradient && stops.length >= 2) {
        const c0 = new Color(stops[0]).lerp(new Color(0,0,0), gradientDarken)
        const c1 = new Color(stops[1]).lerp(new Color(0,0,0), gradientDarken)
        frontC = c0.lerp(c1, 0.5)
      } else {
        frontC = new Color(rawSolid)
      }

      // side‐wall shading via HSL shift
      const hsl   = { h:0, s:0, l:0 }
      frontC.getHSL(hsl)
      const darkL  = Math.max(0, hsl.l - 0.3)
      const lightL = Math.min(1, hsl.l + 0.2)
      const sideL  = darkL + (lightL - darkL) * sideBrightness
      const sideC  = new Color().setHSL(hsl.h, hsl.s, sideL)

      // create materials
      let flatMat, extrudeMat

      if (isGradient && stops.length >= 2) {
        // darken each stop then bake gradient into a 512×1 canvas
        const s0 = new Color(stops[0]).lerp(new Color(0,0,0), gradientDarken).getStyle()
        const s1 = new Color(stops[1]).lerp(new Color(0,0,0), gradientDarken).getStyle()

        const w = 512, h = 1
        const canvas = document.createElement("canvas")
        canvas.width = w; canvas.height = h
        const ctx = canvas.getContext("2d")
        const gtx = ctx.createLinearGradient(0,0,w,0)
        gtx.addColorStop(0, s0)
        gtx.addColorStop(1, s1)
        ctx.fillStyle = gtx
        ctx.fillRect(0,0,w,h)

        const tex = new CanvasTexture(canvas)
        tex.minFilter   = LinearFilter
        tex.magFilter   = LinearFilter
        tex.needsUpdate = true

        flatMat = new MeshBasicMaterial({
          map:        tex,
          side:       DoubleSide,
          depthTest:  false,
          depthWrite: false,
          toneMapped: false
        })
      } else {
        // solid‐color front
        flatMat = new MeshBasicMaterial({
          color:      frontC,
          side:       DoubleSide,
          depthTest:  false,
          depthWrite: false,
          toneMapped: false
        })
      }

      extrudeMat = new MeshStandardMaterial({
        color:             sideC,
        emissive:          sideC,
        emissiveIntensity: sideBrightness,
        roughness:         0.3,
        metalness:         0.6,
        side:              DoubleSide
      })

      // extract shapes & update bounds
      // determine whether to split sub-paths
      const doSplit = node.getAttribute("data-split") === "true"
      let shapes = p.toShapes(doSplit)

      // if using even-odd fill-rule, reverse each hole's points
      if (node.getAttribute("fill-rule") === "evenodd") {
        shapes.forEach((shape) =>
          shape.holes.forEach((hole) => {
            hole.getPoints().reverse()
          })
        )
      }

      // update bounding box
      shapes.forEach((shape) =>
        shape.getPoints().forEach(({ x, y }) => {
          minX = Math.min(minX, x)
          minY = Math.min(minY, y)
          maxX = Math.max(maxX, x)
          maxY = Math.max(maxY, y)
        })
      )


      return { shapes, flatMat, extrudeMat }
    })

    // fallback bounds
    if (!isFinite(minX)) [minX, minY, maxX, maxY] = [0,0,0,0]

    // compute scale & rawDepth
    const rawW     = maxX - minX
    const rawH     = maxY - minY
    const rawMax   = Math.max(rawW, rawH, 1)
    const scale    = size / rawMax
    const rawDepth = (depth * extrudeFactor) / scale

    // build extrudes + flats
    const extrudesArr = [], flatsArr = []
    items.forEach(({ shapes, flatMat, extrudeMat }) => {
      shapes.forEach((shape) => {
        const eg = new ExtrudeGeometry(shape, {
          depth:           rawDepth,
          bevelEnabled:    true,
          bevelSegments:   6,
          bevelSize:       rawDepth * 0.03,
          bevelThickness:  rawDepth * 0.08
        })
        eg.scale(1, -1, 1)
        extrudesArr.push({ geometry: eg, material: extrudeMat.clone() })

        const fg = new ShapeGeometry(shape)
        fg.scale(1, -1, 1)
        fg.translate(0, 0, rawDepth + 0.01)
        flatsArr.push({ geometry: fg, material: flatMat.clone() })
      })
    })

    return {
      extrudes: extrudesArr,
      flats:    flatsArr,
      bounds:   { minX, minY, maxX, maxY }
    }
  }, [
    paths,
    size,
    depth,
    extrudeFactor,
    sideBrightness,
    gradientDarken
  ])

  // center & scale
  useLayoutEffect(() => {
    const { minX, minY, maxX, maxY } = bounds
    meshRef.current.position.set(
      -(minX + maxX) / 2,
      (minY + maxY) / 2,
      0
    )
    const rawMax = Math.max(maxX - minX, maxY - minY, 1)
    const s      = size / rawMax
    groupRef.current.scale.set(s, s, s)
  }, [bounds, size])

  // render
  return (
    <group ref={groupRef}>
      <group ref={meshRef}>
        {flats.map((f, i) => (
          <mesh key={i} geometry={f.geometry} material={f.material} />
        ))}
        {extrudes.map((e, i) => (
          <mesh
            key={i}
            geometry={e.geometry}
            material={e.material}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  )
}
