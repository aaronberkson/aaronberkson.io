// src/components/SkillsHexMultiGlow.jsx
import React, { useState, useEffect, useMemo } from "react"
import SkillsHexGlow,
       { DEFAULT_PALETTE, SPEED_FACTOR_MIN, SPEED_FACTOR_MAX }
  from "./SkillsHexGlow"

// ADD: tier-aware throttling (fewer concurrent glows on phones)
import { CanvasQualityTier } from "../three/CanvasQuality"

// ─────────────── CONFIGURATION ───────────────
// how many glows to create (inclusive)
const COUNT_MIN    = 8
const COUNT_MAX    = 16

// how many seconds between each spawn (inclusive)
const STAGGER_MIN  = 1   // seconds
const STAGGER_MAX  = 3   // seconds

function randomBetween(min, max) {
  return Math.random() * (max - min) + min
}

// helper to mount a glow after a delay
function DelayedGlow({ delay, color, speedFactor, ...props }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const handle = setTimeout(() => setReady(true), delay * 1000)
    return () => clearTimeout(handle)
  }, [delay])

  return ready
    ? <SkillsHexGlow color={color} speedFactor={speedFactor} {...props} />
    : null
}

export default function SkillsHexMultiGlow(props) {
  const isPhone = CanvasQualityTier === "phone"

  // On phones, gently reduce total concurrent trails and slow the spawn rate a touch
  const COUNT_MIN_EFF   = isPhone ? Math.max(5, Math.floor(COUNT_MIN * 0.7)) : COUNT_MIN
  const COUNT_MAX_EFF   = isPhone ? Math.max(COUNT_MIN_EFF, Math.floor(COUNT_MAX * 0.7)) : COUNT_MAX
  const STAGGER_MIN_EFF = isPhone ? STAGGER_MIN + 0.5 : STAGGER_MIN
  const STAGGER_MAX_EFF = isPhone ? STAGGER_MAX + 1.0 : STAGGER_MAX

  // decide once how many glows we'll have
  const count = useMemo(
    () => Math.floor(randomBetween(COUNT_MIN_EFF, COUNT_MAX_EFF + 1)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )

  // build an array of { delay, color, speedFactor }, ensuring no two in a row match
  const glows = useMemo(() => {
    let sum = 0
    let lastColor = null
    let lastSpeed = null
    const arr = []

    for (let i = 0; i < count; i++) {
      // staggered delay
      sum += randomBetween(STAGGER_MIN_EFF, STAGGER_MAX_EFF)

      // pick a color different from the last
      let color
      do {
        color = DEFAULT_PALETTE[
          Math.floor(Math.random() * DEFAULT_PALETTE.length)
        ]
      } while (color === lastColor)
      lastColor = color

      // pick a speedFactor different from the last
      let speed
      do {
        speed = randomBetween(SPEED_FACTOR_MIN, SPEED_FACTOR_MAX)
      } while (speed === lastSpeed)
      lastSpeed = speed

      arr.push({ delay: sum, color, speedFactor: speed })
    }

    return arr
  }, [count, STAGGER_MIN_EFF, STAGGER_MAX_EFF])

  return (
    <>
      {glows.map(({ delay, color, speedFactor }, i) => (
        <DelayedGlow
          key={i}
          delay={delay}
          color={color}
          speedFactor={speedFactor}
          {...props}
        />
      ))}
    </>
  )
}
