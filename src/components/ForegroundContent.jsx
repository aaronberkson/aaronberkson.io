// src/components/ForegroundContent.jsx
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { motion, animate, useMotionValue, useTransform } from "framer-motion";

import DemoCards           from "./DemoCards";
import Experience          from "./Experience";
import Skills              from "./Skills";
import About               from "./About";
import NavLogoText         from "./NavLogoText";
import NavIconsDesktop     from "./NavIconsDesktop";
import NavIconsMobile      from "./NavIconsMobile";
import FeedbackBubble      from "./FeedbackBubble";
import ExpFilterBarEmbed   from "./ExpFilterBarEmbed";

import { useAppReady }     from "../contexts/AppReadyContext";
import { usePageHeight }   from "../contexts/PageHeightContext";

import { ABOUT_SECTION_ACTIVE } from "../config/featureFlags";
import "./ForegroundContent.css";

const DEBUG = false;
const log = (...a) => DEBUG && console.log("[IO][FC]", ...a);

const MOBILE_BREAKPOINT = 768;
const SECTION_ORDER = ABOUT_SECTION_ACTIVE
  ? ["demos", "experience", "skills", "about"]
  : ["demos", "experience", "skills"];

// keep the same feel everywhere
const slideSpring = {
  type: "spring",
  stiffness: 220,
  damping: 25,
  mass: 1.2,
  bounce: 0.1,
  restSpeedThreshold: 0.3,
  restDelta: 2
};

function parsePx(v) {
  if (!v) return 0;
  const n = parseFloat(String(v).replace("px", "").trim());
  return Number.isFinite(n) ? n : 0;
}

export default function ForegroundContent() {
  const { appReady } = useAppReady();

  // Page-height API
  const {
    setActive,                       // (section) -> active for provider
    computeAndSetChromeOffsetFrom,   // (el) -> compute sticky chrome offset
  } = usePageHeight();

  const [nav, setNav] = useState({ section: "demos", dir: 0 });

  // Track the section animating out so we can fade it
  const [leaving, setLeaving] = useState(null);

  const [selectedTag, setSelectedTag] = useState("All");

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth <= MOBILE_BREAKPOINT : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= MOBILE_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // ---- refs for measurement/instrumentation ----
  const rootRef   = useRef(null);
  const clampRef  = useRef(null);
  const demosRef  = useRef(null);
  const expRef    = useRef(null);
  const skillsRef = useRef(null);
  const aboutRef  = useRef(null);

  // compute chrome offset on mount + resize
  useEffect(() => {
    const applyOffset = () => {
      if (!clampRef.current) return;
      computeAndSetChromeOffsetFrom(clampRef.current);
      const t = Math.round(clampRef.current.getBoundingClientRect().top);
      DEBUG && console.log("[IO][FC] chrome-offset from Clamp (raw top) =", t);
    };
    applyOffset();
    const onResize = () => applyOffset();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [computeAndSetChromeOffsetFrom]);

  // Initialize provider active section once
  useEffect(() => {
    setActive("demos");
  }, [setActive]);

  // navigation (local)
  const handleNav = (to) => {
    setNav((prev) => {
      if (to === prev.section) return prev;
      // mark current section as leaving so it can fade/slide out
      setLeaving(prev.section);

      const fromIdx = SECTION_ORDER.indexOf(prev.section);
      const toIdx   = SECTION_ORDER.indexOf(to);
      const dir     = toIdx > fromIdx ? 1 : -1;
      const next    = { section: to, dir };
      log("nav", { from: SECTION_ORDER[fromIdx], to, dir });
      return next;
    });
  };

  // helper: dump layout numbers so we can see what's actually making the page tall
  const dumpLayout = useCallback((label) => {
    if (typeof window === "undefined") return;
    const cssVarRaw = getComputedStyle(document.documentElement).getPropertyValue("--page-min-height");
    const cssVarPx  = parsePx(cssVarRaw);

    const html = document.documentElement;
    const body = document.body;

    const htmlClientH = html?.clientHeight ?? 0;
    const htmlScrollH = html?.scrollHeight ?? 0;
    const bodyClientH = body?.clientHeight ?? 0;
    const bodyScrollH = body?.scrollHeight ?? 0;

    const clampTop = clampRef.current ? Math.round(clampRef.current.getBoundingClientRect().top) : NaN;

    const sizes = {
      active: nav.section,
      label,
      cssVar: cssVarRaw.trim(),
      cssVarPx,
      rootOffsetH: rootRef.current?.offsetHeight ?? 0,
      clampTop,
      // each panel
      demosH:  demosRef.current  ? Math.max(demosRef.current.scrollHeight  || 0, demosRef.current.offsetHeight  || 0) : 0,
      expH:    expRef.current    ? Math.max(expRef.current.scrollHeight    || 0, expRef.current.offsetHeight    || 0) : 0,
      skillsH: skillsRef.current ? Math.max(skillsRef.current.scrollHeight || 0, skillsRef.current.offsetHeight || 0) : 0,
      aboutH:  aboutRef.current  ? Math.max(aboutRef.current.scrollHeight  || 0, aboutRef.current.offsetHeight  || 0) : 0,
      winInnerH: window.innerHeight,
      scrollY: window.scrollY,
      htmlClientH,
      htmlScrollH,
      bodyClientH,
      bodyScrollH,
    };

    // eslint-disable-next-line no-console
    // console.log("[PH][FC dump]", sizes);
  }, [nav.section]);

  // After nav.section flips:
  //  - set active section for the provider (HEIGHT SOURCE OF TRUTH)
  //  - clamp to top
  //  - recompute chrome offset AFTER we’re at top
  //  - dump layout numbers
  useEffect(() => {
    setActive(nav.section);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    // recompute chrome offset after layout settles
    requestAnimationFrame(() => {
      if (clampRef.current) {
        computeAndSetChromeOffsetFrom(clampRef.current);
      }
      // read back applied CSS var
      const applied = getComputedStyle(document.documentElement).getPropertyValue("--page-min-height");
      DEBUG && console.log("[IO][FC] applied --page-min-height =", applied.trim(), "for section:", nav.section);

      // instrument
      dumpLayout("after nav → " + nav.section);

      // also measure again a moment later (post animations)
      setTimeout(() => dumpLayout("post-anim → " + nav.section), 300);
    });
  }, [nav.section, setActive, computeAndSetChromeOffsetFrom, dumpLayout]);

  if (!appReady) return null;

  // ---- shared animation for Experience layer + fixed filter bar ----
  const activeIdx = SECTION_ORDER.indexOf(nav.section);
  const xForIndex = (idx) => (idx === activeIdx ? 0 : idx < activeIdx ? -100 : 100); // vw

  const isActive = useMemo(() => ({
    demos:       nav.section === "demos",
    experience:  nav.section === "experience",
    skills:      nav.section === "skills",
    about:       nav.section === "about",
  }), [nav.section]);

  // which section is currently leaving?
  const isLeaving = useMemo(() => ({
    demos:       leaving === "demos",
    experience:  leaving === "experience",
    skills:      leaving === "skills",
    about:       leaving === "about",
  }), [leaving]);

  // A section is shown if active OR leaving (so it can fade out)
  const isShown = {
    demos:       isActive.demos      || isLeaving.demos,
    experience:  isActive.experience || isLeaving.experience,
    skills:      isActive.skills     || isLeaving.skills,
    about:       isActive.about      || isLeaving.about,
  };

  // Motion values for Experience so the embedded filter bar can sync to it
  const expXNum    = useMotionValue(100);
  const expX       = useTransform(expXNum, v => `${v}vw`);
  const expOpacity = useMotionValue(0);

  useEffect(() => {
    const targetX = xForIndex(SECTION_ORDER.indexOf("experience"));
    const targetO = isActive.experience ? 1 : 0;

    const a1 = animate(expXNum,    targetX, slideSpring);
    const a2 = animate(expOpacity, targetO, slideSpring);

    // When Experience finishes its animate-out, clear its leaving flag
    Promise.all([a1.finished, a2.finished]).then(() => {
      if (!isActive.experience && isLeaving.experience) {
        setLeaving((curr) => (curr === "experience" ? null : curr));
      }
    });

    return () => {
      a1.stop();
      a2.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.section, isActive.experience, isLeaving.experience]);

  // helper to make inactive layers *not* affect page height
  const layerCommon = {
    // absolutely stack all layers; only the active or leaving ones are visible
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    // NOTE: height is controlled below per layer (active/leaving vs hidden)
    willChange: "transform, opacity",
  };

  return (
    <motion.div
      ref={rootRef}
      className="fc-root"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45 }}
      style={{
        minHeight: "var(--page-min-height, 100vh)",  // Provider owns this var
        height: "auto",
        overflow: "visible",
        position: "relative"
      }}
    >
      <div className="fc-topnav">
        <NavLogoText section={nav.section} setSection={handleNav} />
        {isMobile ? <NavIconsMobile /> : <NavIconsDesktop />}
      </div>

      {/* Fixed filter bar bound to Experience motion values */}
      <ExpFilterBarEmbed
        selectedTag={selectedTag}
        setSelectedTag={setSelectedTag}
        // keep visible while leaving so it fades out too
        isActive={isShown.experience}
        xMV={expX}
        opacityMV={expOpacity}
      />

      {/* Clamp – we measure its top() as the chrome offset */}
      <div ref={clampRef} className="fc-page-container" style={{ position: "relative", overflow: "visible", minHeight: 0 }}>
        <div className="app-container" style={{ position: "relative", minHeight: 0 }}>
          {/* Demos */}
          <motion.div
            ref={demosRef}
            className="fc-layer"
            data-section="demos"
            initial={false}
            animate={{
              x: `${xForIndex(SECTION_ORDER.indexOf("demos"))}vw`,
              // fade in when active, fade out when not
              opacity: isActive.demos ? 1 : 0
            }}
            transition={slideSpring}
            style={{
              ...layerCommon,
              pointerEvents: isActive.demos ? "auto" : "none",
              // keep visible while leaving so opacity 1→0 is seen
              visibility: isShown.demos ? "visible" : "hidden",
              height:    isShown.demos ? "auto" : 0,
              overflow:  isShown.demos ? "visible" : "clip",
            }}
            aria-hidden={!isActive.demos}
            onAnimationComplete={() => {
              // when fade-out finishes, hide it fully
              if (!isActive.demos && isLeaving.demos) setLeaving((curr) => (curr === "demos" ? null : curr));
            }}
          >
            <DemoCards />
          </motion.div>

          {/* Experience */}
          <motion.div
            ref={expRef}
            className="fc-layer"
            data-section="experience"
            initial={false}
            style={{
              ...layerCommon,
              x: expX,
              opacity: expOpacity,
              pointerEvents: isActive.experience ? "auto" : "none",
              visibility: isShown.experience ? "visible" : "hidden",
              height:    isShown.experience ? "auto" : 0,
              overflow:  isShown.experience ? "visible" : "clip",
            }}
            aria-hidden={!isActive.experience}
          >
            <Experience
              direction={nav.dir}
              isActive={isActive.experience}
              selectedTag={selectedTag}
              setSelectedTag={setSelectedTag}
            />
          </motion.div>

          {/* Skills */}
          <motion.div
            ref={skillsRef}
            className="fc-layer"
            data-section="skills"
            initial={false}
            animate={{
              x: `${xForIndex(SECTION_ORDER.indexOf("skills"))}vw`,
              opacity: isActive.skills ? 1 : 0
            }}
            transition={slideSpring}
            style={{
              ...layerCommon,
              pointerEvents: isActive.skills ? "auto" : "none",
              visibility: isShown.skills ? "visible" : "hidden",
              height:    isShown.skills ? "auto" : 0,
              overflow:  isShown.skills ? "visible" : "clip",
            }}
            aria-hidden={!isActive.skills}
            onAnimationComplete={() => {
              if (!isActive.skills && isLeaving.skills) setLeaving((curr) => (curr === "skills" ? null : curr));
            }}
          >
            <Skills />
          </motion.div>

          {/* About */}
          {ABOUT_SECTION_ACTIVE && (
            <motion.div
              ref={aboutRef}
              className="fc-layer"
              data-section="about"
              initial={false}
              animate={{
                x: `${xForIndex(SECTION_ORDER.indexOf("about"))}vw`,
                opacity: isActive.about ? 1 : 0
              }}
              transition={slideSpring}
              style={{
                ...layerCommon,
                pointerEvents: isActive.about ? "auto" : "none",
                visibility: isShown.about ? "visible" : "hidden",
                height:    isShown.about ? "auto" : 0,
                overflow:  isShown.about ? "visible" : "clip",
              }}
              aria-hidden={!isActive.about}
              onAnimationComplete={() => {
                if (!isActive.about && isLeaving.about) setLeaving((curr) => (curr === "about" ? null : curr));
              }}
            >
              <div className="fc-center">
                <About />
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <FeedbackBubble />
    </motion.div>
  );
}
