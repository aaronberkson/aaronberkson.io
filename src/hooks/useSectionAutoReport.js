// src/hooks/useSectionAutoReport.js
import { useEffect } from "react";
import { usePageHeight } from "../contexts/PageHeightContext";

/**
 * useSectionAutoReport
 * Observes ref.current and reports its size through PageHeightContext.report.
 *
 * opts:
 *  - onlyWhenActive: boolean (default false)
 *  - measure: "scrollHeight" | "clientHeight" (default "scrollHeight")
 *  - label: string for debug logs
 *  - deferMs: number (default 0) delay measurement to allow transitions to settle
 *  - includeChromeOffset: boolean (default true) add chromeOffset to raw measurement
 */
export default function useSectionAutoReport(ref, section, opts = {}) {
  const {
    report,
    activeSection,
    chromeOffset,
  } = usePageHeight();

  const {
    onlyWhenActive = false,
    measure = "scrollHeight",
    label,
    deferMs = 0,
    includeChromeOffset = true,
  } = opts;

  useEffect(() => {
    const el = ref?.current;
    if (!el) return;

    let raf = 0;
    let timer = 0;

    const readNow = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const base =
          measure === "clientHeight" ? el.clientHeight : el.scrollHeight;
        const raw = base + (includeChromeOffset ? Math.max(0, chromeOffset || 0) : 0);

        if (window.__PH_DEBUG__) {
          const css = getComputedStyle(document.documentElement).getPropertyValue("--page-min-height").trim();
          const docEl = document.documentElement;
          const body  = document.body;
          // eslint-disable-next-line no-console
          // console.log(
          //   `[PH][${section}${label ? ":" + label : ""}]`,
          //   {
          //     baseMeasured: base,
          //     chromeOffset,
          //     rawReported: raw,
          //     activeSection,
          //     cssVar: css || "(unset)",
          //     viewport: window.innerHeight,
          //     htmlScrollH: docEl.scrollHeight,
          //     bodyScrollH: body.scrollHeight,
          //   }
          // );
        }

        report(section, Math.max(0, Math.ceil(raw)));
      });
    };

    const read = () => {
      if (deferMs > 0) {
        clearTimeout(timer);
        timer = setTimeout(readNow, deferMs);
      } else {
        readNow();
      }
    };

    // Seed a value
    read();

    // Observe size mutations
    const ro = new ResizeObserver(read);
    try { ro.observe(el); } catch {}

    // Observe subtree changes (images, async mounts, etc.)
    const mo = new MutationObserver(read);
    try { mo.observe(el, { childList: true, subtree: true, attributes: false }); } catch {}

    // Also watch <img> loads explicitly (helps when observer batches)
    const imgs = Array.from(el.querySelectorAll("img"));
    const handlers = [];
    imgs.forEach((img) => {
      const h = () => read();
      handlers.push([img, h]);
      img.addEventListener("load", h, { once: true });
    });

    // Kick once on window 'load'
    const onLoad = () => read();
    window.addEventListener("load", onLoad);

    // Optional: if onlyWhenActive, periodically re-measure while active
    let tick = 0;
    if (onlyWhenActive) {
      tick = window.setInterval(() => {
        if (activeSection === section) read();
      }, 250);
    }

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      try { ro.disconnect(); } catch {}
      try { mo.disconnect(); } catch {}
      handlers.forEach(([img, h]) => img.removeEventListener("load", h));
      window.removeEventListener("load", onLoad);
      if (tick) clearInterval(tick);
    };
  }, [ref, section, report, onlyWhenActive, measure, activeSection, label, deferMs, chromeOffset, includeChromeOffset]);
}
