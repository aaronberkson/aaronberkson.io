# aaronberkson.io

Portfolio and demo site built as a single-page React application with 3D rendering, custom shader animation, and responsive multi-section navigation.

**Live site:** [aaronberkson.io](https://aaronberkson.io)

---

## Technical Overview

### Architecture
- **React 19** single-page application with Vite 6 build tooling
- **Section-based navigation** with Framer Motion spring transitions, leaving-state tracking for smooth crossfades, and per-section height management via a custom `PageHeightContext` provider
- **Context API** for global state: app readiness gating, wave animation pause/resume, navbar hover state, and dynamic page height calculation
- **Custom hooks** for responsive breakpoints (`useBreakpoints`), grid layout computation (`useGridDimensions`), and section lifecycle reporting (`useSectionAutoReport`)
- **Asset preloading system** with separate preloaders for Experience GLBs, Skills GLBs, and static assets — ensuring smooth transitions between sections

### 3D & Animation
- **Three.js** via React Three Fiber + Drei for all 3D rendering
- **Hero wave animation:** ~7,600 instanced hexagonal particles on a procedurally generated axial-coordinate grid, animated with four layered sine/cosine wave functions. Custom GLSL vertex + fragment shaders injected via `onBeforeCompile` for per-instance color, brightness pulsing, and emissive glow. Bloom post-processing via `@react-three/postprocessing`
- **Experience section:** 20+ company logos rendered as interactive 3D GLB models on a computed responsive grid, with per-model scale, tilt, and depth tuning. Animated filter transitions between tag categories
- **Skills section:** 28 technology skill coins as 3D GLB models arranged in a hexagonal honeycomb layout with glow effects
- **PixiJS** particle system for decorative smoke effects
- **GSAP** and **Framer Motion** for UI transitions, spring physics, and layout animations

### Responsive Design
- Six breakpoint tiers (phoneS through desktop) with dedicated mobile/desktop component variants for navbar, navigation icons, and filter bars
- `ResizeObserver`-based grid recalculation for the Experience section
- Responsive 1/2/3-column layouts computed dynamically based on viewport width
- Mobile-optimized 3D canvas quality scaling via `CanvasQuality` wrapper

### Content Sections
- **Demos** — Three deployed MERN-stack applications (banking, shopping cart, ecommerce) with live demos, GitHub repos, and video walkthroughs
- **Experience** — Filterable 3D logo grid representing 20+ professional engagements across fintech, legal, AI, media, pharma, and enterprise SaaS
- **Skills** — Interactive hexagonal grid of technology competencies rendered as 3D coins

### Additional Features
- Voice recording feedback system (`react-media-recorder` + WaveSurfer.js)
- Theater mode for embedded video content (YouTube / React Player)
- Contact modal with form submission
- Feature flags for section toggling (`featureFlags.js`)
- Debug instrumentation throughout (conditional logging, `__PH_dump` console utility for page height diagnostics)

---

## Stack

| Layer | Technologies |
|-------|-------------|
| Framework | React 19, Vite 6 |
| 3D | Three.js, React Three Fiber, Drei, GLSL shaders |
| Animation | Framer Motion, GSAP, PixiJS |
| Styling | CSS modules, Bootstrap 5, custom fonts (Focal, Lyon Display, Doto) |
| Post-processing | @react-three/postprocessing (Bloom) |
| Audio | WaveSurfer.js, react-media-recorder |
| Deployment | AWS S3 static site |

---

## Development

```bash
npm install
npm run dev          # local dev server
npm run dev:lan      # expose to LAN (mobile testing)
npm run build        # production build
npm run preview      # preview production build
```

---

## Author

**Aaron Berkson** — AI Product Design Engineer
- [LinkedIn](https://www.linkedin.com/in/aaronberkson/)
- [Email](mailto:hello@aaronberkson.io)
