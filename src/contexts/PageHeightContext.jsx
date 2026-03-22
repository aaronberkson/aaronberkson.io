// src/contexts/PageHeightContext.jsx
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/**
 * PageHeightContext
 * -----------------
 * - Tracks raw heights per section, subtracts a measured chrome offset.
 * - Applies CSS var --page-min-height so the page content (below chrome) can size itself.
 * - Only the *active* section’s height is applied.
 * - Heavy instrumentation to correlate reported heights vs. real scrollable size.
 */

const DEBUG = false;
const ctx = createContext(null);
const sections = ["demos", "experience", "skills", "about"];

// rAF-throttled writer to avoid style thrash
function useRafSetter() {
  const raf = useRef(0);
  const setVar = useCallback((name, value) => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      document.documentElement.style.setProperty(name, value);
    });
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  return setVar;
}

function dlog(...a) { if (DEBUG) console.log("[PageHeight]", ...a); }

function snapshotDom(label) {
  const docEl = document.documentElement;
  const body  = document.body;
  const css   = getComputedStyle(docEl).getPropertyValue("--page-min-height").trim();
  const dom = {
    label,
    cssVar: css || "(unset)",
    winInnerH: window.innerHeight,
    scrollY: window.scrollY,
    htmlClientH: docEl.clientHeight,
    htmlScrollH: docEl.scrollHeight,
    bodyClientH: body.clientHeight,
    bodyScrollH: body.scrollHeight,
  };
  return dom;
}

export function PageHeightProvider({ children }) {
  const setCssVar = useRafSetter();

  // public debug state
  const initialVH = typeof window !== "undefined" ? window.innerHeight : 0;
  const [activeSection, _setActiveSection] = useState("demos");
  const [chromeOffset, _setChromeOffset]   = useState(0);
  const [pageMinHeight, _setPageMinHeight] = useState(initialVH);

  // refs used in tight loops without state churn
  const heightsRef      = useRef(Object.create(null)); // {section: rawPx}
  const chromeOffsetRef = useRef(0);
  const activeRef       = useRef("demos");

  const setActive = useCallback((s) => {
    if (s === activeRef.current) return;
    if (!sections.includes(s)) return;
    activeRef.current = s;
    _setActiveSection(s);
  }, []);

  const setChromeOffset = useCallback((px) => {
    const v = Math.max(0, Math.round(Number(px) || 0));
    if (v === chromeOffsetRef.current) return;
    chromeOffsetRef.current = v;
    _setChromeOffset(v);
  }, []);

  const computeAndSetChromeOffsetFrom = useCallback((el) => {
    if (!el) return;
    const rectTop = Math.round(el.getBoundingClientRect().top);
    const top = Math.max(0, rectTop); // clamp to 0 (ignore negative when transformed)
    dlog("compute offset from el →", top, "(raw:", rectTop, ")");
    setChromeOffset(top);
  }, [setChromeOffset]);

  const applyForActive = useCallback(() => {
    const s   = activeRef.current;
    const raw = Number(heightsRef.current[s] || 0);
    const off = chromeOffsetRef.current;
    const adjusted = Math.max(0, Math.ceil(raw - off));
    const viewport = typeof window !== "undefined" ? window.innerHeight : 0;

    // We apply the *content* height (below chrome) here, not including chrome.
    // ForegroundContent will put this var on the *content* container below the topnav.
    const nextMin = Math.max(viewport, adjusted);

    _setPageMinHeight(nextMin);
    setCssVar("--page-min-height", `${nextMin}px`);

    if (DEBUG) {
      const dom = snapshotDom("apply");
      dlog("apply", { active: s, raw, off, adjusted, nextMin, dom });
    }
  }, [setCssVar]);

  const report = useCallback((section, heightPx) => {
    if (!Number.isFinite(heightPx)) return;
    const safe = Math.max(0, Math.ceil(heightPx));
    heightsRef.current[section] = safe;

    if (DEBUG) {
      const dom = snapshotDom(`report: ${section}`);
      dlog(`report: ${section} = ${safe}`, dom);
    }

    // Apply immediately only if the reported section is active
    if (activeRef.current === section) {
      applyForActive();
    }
  }, [applyForActive]);

  // Keep CSS var up to date on resize and when active/offset change.
  useEffect(() => {
    const onResize = () => applyForActive();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [applyForActive]);

  useLayoutEffect(() => {
    applyForActive();
  }, [activeSection, chromeOffset, applyForActive]);

  // Expose a manual probe for deep dumps in the console
  useEffect(() => {
    window.__PH_DEBUG__ = true;
    window.__PH_dump = (from = "manual") => {
      const dom = snapshotDom(from);
      const active = activeRef.current;
      const off = chromeOffsetRef.current;
      const raw = heightsRef.current[active] || 0;
      const adj = Math.max(0, raw - off);
      // eslint-disable-next-line no-console
      console.group("[PageHeight] __PH_dump:", from);
      console.table({
        active,
        rawReportedForActive: raw,
        chromeOffset: off,
        adjusted: adj,
        cssVar: dom.cssVar,
        viewport: dom.winInnerH,
        htmlScrollH: dom.htmlScrollH,
        bodyScrollH: dom.bodyScrollH,
      });
      // eslint-disable-next-line no-console
      console.log("all reported heights per section:", { ...heightsRef.current });
      console.groupEnd();
    };
  }, []);

  const value = useMemo(() => ({
    // state (debug-friendly)
    activeSection,
    chromeOffset,
    pageMinHeight,

    // api
    setActive,                      // (section) => void
    report,                         // (section, rawPx) => void
    setChromeOffset,                // (px) => void
    computeAndSetChromeOffsetFrom,  // (el) => void

    // debug access to raw heights
    _heights: heightsRef.current,
  }), [activeSection, chromeOffset, pageMinHeight, setActive, report, setChromeOffset, computeAndSetChromeOffsetFrom]);

  return <ctx.Provider value={value}>{children}</ctx.Provider>;
}

export function usePageHeight() {
  const c = useContext(ctx);
  if (!c) throw new Error("usePageHeight must be used within <PageHeightProvider>");
  return c;
}
