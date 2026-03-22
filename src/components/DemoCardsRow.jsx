// src/components/DemoCardsRow.jsx
import React, { useState, useEffect, useMemo } from "react";
import { Card, Button } from "react-bootstrap";
import Tilt from "react-parallax-tilt";
import { FaYoutube, FaShoppingCart, FaUniversity, FaGithub } from "react-icons/fa";
import { BsRocketTakeoffFill } from "react-icons/bs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoneyBillTransfer } from "@fortawesome/free-solid-svg-icons";
import demo1 from "../assets/demo1.png";
import demo2 from "../assets/demo2.png";
import demo3 from "../assets/demo3-nosmoke-square.svg";
import DemoLogoAnim2Harvest from "./DemoLogoAnim2Harvest";
import DemoLogoAnim1BB from "./DemoLogoAnim1BB";
import CapstoneBadge from "./CapstoneBadge";
import TechPill from "./TechPill";
import TheaterMode from "./TheaterMode";
import TrainSmoke from "../pixi/TrainSmoke";
import "./DemoCards.css";
import "./DemoCards.intro.css";          // <-- NEW
import { useAppReady } from "../contexts/AppReadyContext";

/* ------------------ CONSTANTS & HELPERS (unchanged visually) ------------------ */
const DEBUG_CONSOLE = false;
const DEBUG_BORDER = false;

const debugOuterStyle = DEBUG_BORDER ? { outline: "3px dashed red" } : {};
const debugContainerStyle = DEBUG_BORDER ? { outline: "3px dashed blue" } : {};
const debugHeaderStyle = DEBUG_BORDER ? { outline: "3px dashed green" } : {};
const debugTechPillStyle = DEBUG_BORDER ? { outline: "3px dashed orange" } : {};
const debugImageContainerStyle = DEBUG_BORDER ? { outline: "3px dashed purple" } : {};
const debugBottomStyle = DEBUG_BORDER ? { outline: "3px dashed magenta" } : {};
const debugButtonContainerStyle = DEBUG_BORDER ? { outline: "3px dashed cyan" } : {};

const MAX_CONTENT_WIDTH =
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--desktop-max-width")) || 1280;
const MIN_VIEWPORT_WIDTH =
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--mobile-breakpoint")) || 768;
const CONTAINER_PADDING =
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--container-padding-x")) || 16;

const CARD_COUNT = 3;
const STATIC_CARD_GAP = 41;
const TOP_MARGIN = 79;

const MAX_CARD_HEIGHT = 570;
const MIN_CARD_HEIGHT = 420;
const HEADER_HEIGHT = 30;
const BOTTOM_AREA = 290;
const IMAGE_HEIGHT_MAX = 260;
const BTN_MAX_WIDTH = 260;
const BTN_HEIGHT = 40;

const CAPSTONE_BADGE_OFFSET_X = 3;
const CAPSTONE_BADGE_OFFSET_Y = -3;

const SHORT_THRESHOLD = 300;
const subtitleVariants = {
  1: { full: "MERN stack mock banking app",           short: "MERN stack" },
  2: { full: "Apollo GraphQL Shopping Cart",          short: "Apollo GraphQL" },
  3: { full: "Stripe Payments Ecommerce",             short: "Stripe Payments" }
};
const buttonLabels = {
  launch:  { full: "Launch Demo",  short: "Launch"  },
  youtube: { full: "YouTube Tour", short: "YouTube" },
  github:  { full: "GitHub Repo",  short: "GitHub"  }
};

const DESKTOP_SUBTITLE_TOP_OFFSET = 10;
const DESKTOP_SUBTITLE_GAP = 10;
const DESKTOP_BUTTON_GAP = 8;

const OUTER_BORDER_THICKNESS = 1;
const EDGE_THICKNESS = 2;
const reversedBoxShadow =
  `2px 2px 3px 0px rgba(0,0,0,0.35), ` +
  `inset ${EDGE_THICKNESS}px ${EDGE_THICKNESS}px ${EDGE_THICKNESS * 2.5}px rgba(255,255,255,0.45), ` +
  `inset -${EDGE_THICKNESS}px -${EDGE_THICKNESS}px ${EDGE_THICKNESS * 2}px rgba(0,0,0,0.50)`;

const TECH_PILL_GAP = 2;
const TECH_PILL_TOTAL_BREAKPOINTS = [
  { viewport: 768,  totalWidth: 135 },
  { viewport: 1024, totalWidth: 213 },
  { viewport: 1280, totalWidth: 298 }
];
function getDesiredTechPillTotalWidth(vw, multiplier = 102) {
  const factor = multiplier / 100;
  if (vw <= TECH_PILL_TOTAL_BREAKPOINTS[0].viewport)
    return TECH_PILL_TOTAL_BREAKPOINTS[0].totalWidth * factor;
  if (vw >= TECH_PILL_TOTAL_BREAKPOINTS.at(-1).viewport)
    return TECH_PILL_TOTAL_BREAKPOINTS.at(-1).totalWidth * factor;
  for (let i = 0; i < TECH_PILL_TOTAL_BREAKPOINTS.length - 1; i++) {
    const a = TECH_PILL_TOTAL_BREAKPOINTS[i];
    const b = TECH_PILL_TOTAL_BREAKPOINTS[i + 1];
    if (vw >= a.viewport && vw <= b.viewport) {
      const t = (vw - a.viewport) / (b.viewport - a.viewport);
      return (a.totalWidth + t * (b.totalWidth - a.totalWidth)) * factor;
    }
  }
  return TECH_PILL_TOTAL_BREAKPOINTS.at(-1).totalWidth * factor;
}

function calcOverallCardHeight(viewWidth) {
  if (viewWidth >= MAX_CONTENT_WIDTH) return MAX_CARD_HEIGHT;
  if (viewWidth <= MIN_VIEWPORT_WIDTH) return MIN_CARD_HEIGHT;
  return Math.floor(
    MIN_CARD_HEIGHT +
      ((viewWidth - MIN_VIEWPORT_WIDTH) * (MAX_CARD_HEIGHT - MIN_CARD_HEIGHT)) /
        (MAX_CONTENT_WIDTH - MIN_VIEWPORT_WIDTH)
  );
}
function calcImageScale(viewWidth) {
  if (viewWidth >= MAX_CONTENT_WIDTH) return 1;
  if (viewWidth <= MIN_VIEWPORT_WIDTH) return (IMAGE_HEIGHT_MAX - 180) / IMAGE_HEIGHT_MAX;
  return (
    ((viewWidth - MIN_VIEWPORT_WIDTH) *
      (1 - (IMAGE_HEIGHT_MAX - 180) / IMAGE_HEIGHT_MAX)) /
      (MAX_CONTENT_WIDTH - MIN_VIEWPORT_WIDTH) +
    (IMAGE_HEIGHT_MAX - 180) / IMAGE_HEIGHT_MAX
  );
}

const TRAIN_SMOKE_SETTINGS = [
  { viewport: 769,  size: 80,  x: -33, y: -15 },
  { viewport: 810,  size: 85,  x: -21, y: -10 },
  { viewport: 900,  size: 90,  x:  1,  y:  -2 },
  { viewport: 1024, size: 120, x:  3,  y:   0 },
  { viewport: 1280, size: 163, x: 11,  y:   3 }
];
function getInterpolatedTrainSmokeSettings(viewWidth) {
  if (viewWidth <= TRAIN_SMOKE_SETTINGS[0].viewport) return TRAIN_SMOKE_SETTINGS[0];
  if (viewWidth >= TRAIN_SMOKE_SETTINGS.at(-1).viewport) return TRAIN_SMOKE_SETTINGS.at(-1);
  for (let i = 0; i < TRAIN_SMOKE_SETTINGS.length - 1; i++) {
    const a = TRAIN_SMOKE_SETTINGS[i];
    const b = TRAIN_SMOKE_SETTINGS[i + 1];
    if (viewWidth >= a.viewport && viewWidth <= b.viewport) {
      const t = (viewWidth - a.viewport) / (b.viewport - a.viewport);
      return {
        size: Math.round(a.size + t * (b.size - a.size)),
        x:    Math.round(a.x    + t * (b.x    - a.x)),
        y:    Math.round(a.y    + t * (b.y    - a.y))
      };
    }
  }
  return TRAIN_SMOKE_SETTINGS.at(-1);
}

/* Intro timing used by CSS (keep in sync with DemoCards.intro.css) */
const CARD_ANIMATION_DURATION_MS = 350;
const CASCADE_DELAY_MS = 150;
const INTRO_TOTAL_MS = CARD_ANIMATION_DURATION_MS + CASCADE_DELAY_MS * (CARD_COUNT - 1) + 80;

/* ------------------- Component ------------------- */
const DemoCardsRow = () => {
  const { appReady } = useAppReady();

  /* Drive the CSS intro via data attribute */
  const [introRunning, setIntroRunning] = useState(false);
  useEffect(() => {
    if (!appReady) return;
    // Kick on next frame so layout is measured before anim starts
    const raf = requestAnimationFrame(() => setIntroRunning(true));
    const t = setTimeout(() => setIntroRunning(false), INTRO_TOTAL_MS);
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [appReady]);

  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isTouchDevice = useMemo(() => {
    const hasTouch = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);
    if (DEBUG_CONSOLE) console.log("[IO][DemoCardsRow] isTouchDevice:", hasTouch);
    return hasTouch;
  }, []);

  const availableWidth = Math.min(viewportWidth, MAX_CONTENT_WIDTH);
  const totalHorizontalGutter = CONTAINER_PADDING * 2 + (CARD_COUNT - 1) * STATIC_CARD_GAP;
  const contentWidth = availableWidth - totalHorizontalGutter;
  const CARD_WIDTH = Math.floor(contentWidth / CARD_COUNT);
  const useShort = CARD_WIDTH < SHORT_THRESHOLD;
  const overallCardHeight = calcOverallCardHeight(viewportWidth);
  const imageScale = calcImageScale(viewportWidth);
  const scaledImageHeight = Math.floor(IMAGE_HEIGHT_MAX * imageScale);
  const availableImageWidth = CARD_WIDTH - 20;
  const squareSide = Math.min(scaledImageHeight, availableImageWidth);
  const CARD_HEIGHT = HEADER_HEIGHT + scaledImageHeight + BOTTOM_AREA;

  const cards = [
    {
      id: 1,
      title: "Bad Bank",
      subtitleFull: subtitleVariants[1].full,
      subtitleShort: subtitleVariants[1].short,
      img: demo1,
      className: "card-thin-3d-primary",
      walkthroughLink: "https://www.youtube.com/watch?v=zu0ZuGPph1o&list=PLbja35MJw1IRXh4uw8WBAfWLk44KOiFAa",
      demoLink: "https://mit-xpro-badbank.aaronberkson.io/",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-bad-bank",
      techStack: ["mongo", "express", "react", "node"]
    },
    {
      id: 2,
      title: "High-End Harvest",
      subtitleFull: subtitleVariants[2].full,
      subtitleShort: subtitleVariants[2].short,
      img: demo2,
      className: "card-thin-3d-secondary",
      walkthroughLink: "https://www.youtube.com/watch?v=highendharvest",
      demoLink: "https://mit-xpro-cart.aaronberkson.io/",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-cart",
      techStack: ["apollo", "express", "react", "node"]
    },
    {
      id: 3,
      title: "GravyTrain",
      subtitleFull: subtitleVariants[3].full,
      subtitleShort: subtitleVariants[3].short,
      img: demo3,
      className: "card-thin-3d-tertiary",
      walkthroughLink: "https://www.youtube.com/watch?v=gravytrain",
      demoLink: "https://mit-xpro-restaurant.aaronberkson.io/",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-restaurant",
      techStack: ["stripe", "express", "react", "node"]
    }
  ];

  const desiredTechPillTotalWidth = getDesiredTechPillTotalWidth(viewportWidth);
  const totalPillGap = (4 - 1) * TECH_PILL_GAP;
  const allocatedPillWidth = Math.round((desiredTechPillTotalWidth - totalPillGap) / 4);

  const containerStyle = {
    marginTop: TOP_MARGIN,
    width: availableWidth,
    marginLeft: "auto",
    marginRight: "auto",
    paddingLeft: "var(--container-padding-x)",
    paddingRight: "var(--container-padding-x)",
    display: "flex",
    gap: STATIC_CARD_GAP,
    justifyContent: "center",
    flexWrap: "nowrap",
    overflow: "visible", // <- critical
    ...debugOuterStyle
  };

  /* ------------------- render helpers ------------------- */

  const renderCard1 = () => {
    const card = cards[0];
    const [cardHovered, setCardHovered] = useState(false);
    const [theaterModeOpen, setTheaterModeOpen] = useState(false);

    const handleYouTubeClick = (e) => {
      e.preventDefault();
      setCardHovered(false);
      setTheaterModeOpen(true);
    };

    return (
      <div
        onMouseEnter={() => setCardHovered(true)}
        onMouseLeave={() => setCardHovered(false)}
      >
        <Tilt
          key={card.id}
          className="tilt-root"
          tiltMaxAngleX={9}
          tiltMaxAngleY={9}
          perspective={1000}
          scale={1.02}
          transitionSpeed={600}
          transitionEasing="cubic-bezier(0.25,0.46,0.45,0.94)"
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT, overflow: "visible", ...debugContainerStyle }}
        >
          {/* CSS intro target */}
          <div
            className="card-intro demo-card-outer"
            style={{
              width: "100%",
              height: "100%",
              overflow: "visible", // important: don’t let the wrapper clip
              transformStyle: "preserve-3d",
              perspective: "1000px",
              ...debugContainerStyle
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "visible",
                ...debugContainerStyle,
              }}
            >
              {/* Capstone badge (let it spill past edges) */}
              <div
                className="capstone-badge-layer"
                style={{
                  transform: `translate(${CAPSTONE_BADGE_OFFSET_X}px, ${CAPSTONE_BADGE_OFFSET_Y}px)`
                }}
              >
                <CapstoneBadge />
              </div>

              <Card
                className={`card ${card.className} inverted`}
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  margin: 0,
                  border: `${OUTER_BORDER_THICKNESS}px solid rgba(0,0,0,0.15)`,
                  boxShadow: reversedBoxShadow,
                  borderRadius: "8px",
                  overflow: "visible",
                  ...debugContainerStyle,
                }}
              >
                <div
                  style={{
                    height: HEADER_HEIGHT,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    fontFamily: "Focal Medium, sans-serif",
                    fontVariant: "small-caps",
                    fontSize: "1em",
                    padding: "0px 7px",
                    ...debugHeaderStyle,
                  }}
                >
                  <FaUniversity style={{ marginRight: "8px", verticalAlign: "middle" }} />
                  <span>{useShort ? "Banking" : "Banking Demo"}</span>
                </div>

                <div className="tech-pill-row" style={{ padding: "3px 7px 10px 7px", ...debugContainerStyle }}>
                  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: `${TECH_PILL_GAP}px`, ...debugTechPillStyle }}>
                    {card.techStack.map((tech) => (
                      <TechPill key={tech} tech={tech} allocatedWidth={allocatedPillWidth} />
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    width: squareSide,
                    height: squareSide,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    margin: "0 auto 10px auto",
                    boxSizing: "border-box",
                    position: "relative",
                    ...debugImageContainerStyle,
                  }}
                >
                  <DemoLogoAnim1BB size={squareSide} hovered={!theaterModeOpen && cardHovered} />
                </div>

                <Card.Body
                  className="desktop-bottom"
                  style={{
                    padding: "0 10px 10px",
                    textAlign: "center",
                    marginTop: DESKTOP_SUBTITLE_TOP_OFFSET,
                    ...debugBottomStyle,
                  }}
                >
                  <Card.Subtitle className="desktop-subtitle" style={{ textAlign: "center", margin: "0 auto", marginBottom: DESKTOP_SUBTITLE_GAP, ...debugBottomStyle }}>
                    {useShort ? card.subtitleShort : card.subtitleFull}
                  </Card.Subtitle>

                  <div
                    className="card-buttons"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: DESKTOP_BUTTON_GAP,
                      margin: "0 auto",
                      ...debugButtonContainerStyle,
                    }}
                  >
                    <Button
                      href={card.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-launch"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%" }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <BsRocketTakeoffFill className={`icon-launch-size ${useShort ? "shiftX-launch-icon-short" : "shiftX-launch-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-launch-text-short" : "shiftX-launch-text-long"}>
                            {useShort ? buttonLabels.launch.short : buttonLabels.launch.full}
                          </span>
                        </div>
                      </div>
                    </Button>

                    <Button
                      onClick={handleYouTubeClick}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-youtube"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%", ...debugButtonContainerStyle }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <FaYoutube className={`icon-youtube-size ${useShort ? "shiftX-youtube-icon-short" : "shiftX-youtube-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-youtube-text-short" : "shiftX-youtube-text-long"}>
                            {useShort ? buttonLabels.youtube.short : buttonLabels.youtube.full}
                          </span>
                        </div>
                      </div>
                    </Button>

                    <Button
                      href={card.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-github"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%" }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <FaGithub className={`icon-github-size ${useShort ? "shiftX-github-icon-short" : "shiftX-github-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-github-text-short" : "shiftX-github-text-long"}>
                            {useShort ? buttonLabels.github.short : buttonLabels.github.full}
                          </span>
                        </div>
                      </div>
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </div>
          </div>
        </Tilt>

        <TheaterMode
          isOpen={theaterModeOpen}
          playlistKey="card1"
          onClose={() => setTheaterModeOpen(false)}
        />
      </div>
    );
  };

  const renderCard2 = () => {
    const card = cards[1];
    const [harvestKey, setHarvestKey] = useState(Date.now());
    const [harvestPaused, setHarvestPaused] = useState(true);

    const [theaterModeOpen, setTheaterModeOpen] = useState(false);
    const [cardType, setCardType] = useState("");

    const handleYouTubeClickCard2 = (e) => {
      e.preventDefault();
      setCardType("card2");
      setTheaterModeOpen(true);
    };

    return (
      <div
        onMouseEnter={() => { setHarvestKey(Date.now()); setHarvestPaused(false); }}
        onMouseLeave={() => setHarvestPaused(true)}
      >
        <Tilt
          key={card.id}
          className="tilt-root"
          tiltMaxAngleX={9}
          tiltMaxAngleY={9}
          perspective={1000}
          scale={1.02}
          transitionSpeed={600}
          transitionEasing="cubic-bezier(0.25,0.46,0.45,0.94)"
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT, overflow: "visible", ...debugContainerStyle }}
        >
          <div
            className="card-intro demo-card-outer"
            style={{
              width: "100%",
              height: "100%",
              overflow: "visible",
              transformStyle: "preserve-3d",
              perspective: "1000px",
              ...debugContainerStyle,
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "visible",
                ...debugContainerStyle,
              }}
            >
              <Card
                className={`card ${card.className} inverted`}
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  margin: 0,
                  border: `${OUTER_BORDER_THICKNESS}px solid rgba(0,0,0,0.15)`,
                  boxShadow: reversedBoxShadow,
                  borderRadius: "8px",
                  overflow: "visible",
                  ...debugContainerStyle,
                }}
              >
                <div
                  style={{
                    height: HEADER_HEIGHT,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    fontFamily: "var(--font-focal-medium)",
                    fontVariant: "small-caps",
                    fontSize: "1em",
                    padding: "4px 7px",
                    ...debugHeaderStyle,
                  }}
                >
                  <FaShoppingCart style={{ marginRight: "8px", verticalAlign: "middle" }} />
                  <span>{useShort ? "Shopping Cart" : "Shopping Cart Demo"}</span>
                </div>

                <div className="tech-pill-row" style={{ padding: "3px 7px 10px 7px", ...debugContainerStyle }}>
                  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: `${TECH_PILL_GAP}px`, ...debugTechPillStyle }}>
                    {card.techStack.map((tech) => (
                      <TechPill key={tech} tech={tech} allocatedWidth={allocatedPillWidth} />
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    width: squareSide,
                    height: squareSide,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    margin: "0 auto 10px auto",
                    boxSizing: "border-box",
                    position: "relative",
                    ...debugImageContainerStyle,
                  }}
                >
                  <DemoLogoAnim2Harvest key={harvestKey} size={squareSide} paused={harvestPaused} />
                </div>

                <Card.Body
                  className="desktop-bottom"
                  style={{ width: "100%", padding: "0 10px 10px", textAlign: "center", marginTop: DESKTOP_SUBTITLE_TOP_OFFSET, ...debugBottomStyle }}
                >
                  <Card.Subtitle className="desktop-subtitle" style={{ textAlign: "center", margin: "0 auto", marginBottom: DESKTOP_SUBTITLE_GAP, ...debugBottomStyle }}>
                    {useShort ? card.subtitleShort : card.subtitleFull}
                  </Card.Subtitle>

                  <div
                    className="card-buttons"
                    style={{
                      width: "100%",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: DESKTOP_BUTTON_GAP,
                      margin: "0 auto",
                      textAlign: "center",
                      ...debugButtonContainerStyle,
                    }}
                  >
                    <Button
                      href={card.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-launch"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%", ...debugButtonContainerStyle }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <BsRocketTakeoffFill className={`icon-launch-size ${useShort ? "shiftX-launch-icon-short" : "shiftX-launch-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-launch-text-short" : "shiftX-launch-text-long"}>
                            {useShort ? buttonLabels.launch.short : buttonLabels.launch.full}
                          </span>
                        </div>
                      </div>
                    </Button>

                    {/* Keep YouTube disabled by default as in your current file
                    <Button ... onClick={handleYouTubeClickCard2}>...</Button> */}

                    <Button
                      href={card.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-github"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%", ...debugButtonContainerStyle }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <FaGithub className={`icon-github-size ${useShort ? "shiftX-github-icon-short" : "shiftX-github-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-github-text-short" : "shiftX-github-text-long"}>
                            {useShort ? buttonLabels.github.short : buttonLabels.github.full}
                          </span>
                        </div>
                      </div>
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </div>
          </div>
        </Tilt>

        {theaterModeOpen && (
          <TheaterMode isOpen={theaterModeOpen} cardType={cardType} onClose={() => setTheaterModeOpen(false)} />
        )}
      </div>
    );
  };

  const renderCard3 = () => {
    const card3 = cards[2];
    const [theaterModeOpen, setTheaterModeOpen] = useState(false);
    const [cardType, setCardType] = useState("");
    const [trainSmokePaused, setTrainSmokePaused] = useState(false);
    const [resetKey, setResetKey] = useState(null);

    useEffect(() => {
      if (!isTouchDevice && appReady) {
        const totalMs = ((CARD_COUNT - 1) * (CASCADE_DELAY_MS / 1000) + (CARD_ANIMATION_DURATION_MS / 1000)) * 1000;
        const timer = setTimeout(() => setTrainSmokePaused(true), totalMs - 20);
        return () => clearTimeout(timer);
      }
    }, [appReady, isTouchDevice]);

    return (
      <div
        onMouseEnter={() => { if (!isTouchDevice && !theaterModeOpen) setTrainSmokePaused(false); }}
        onMouseLeave={() => { if (!isTouchDevice) setTrainSmokePaused(true); }}
        style={{ display: "inline-block" }}
      >
        <Tilt
          className="tilt-root"
          tiltMaxAngleX={9}
          tiltMaxAngleY={9}
          perspective={1000}
          scale={1.02}
          transitionSpeed={600}
          transitionEasing="cubic-bezier(0.25, 0.46, 0.45, 0.94)"
          style={{ width: CARD_WIDTH, height: CARD_HEIGHT, overflow: "visible", ...debugContainerStyle }}
        >
          <div
            className="card-intro demo-card-outer"
            style={{
              width: "100%",
              height: "100%",
              overflow: "visible",
              transformStyle: "preserve-3d",
              perspective: "1000px",
              ...debugContainerStyle,
            }}
          >
            <div
              style={{
                position: "relative",
                width: "100%",
                height: "100%",
                overflow: "visible",
                ...debugContainerStyle,
              }}
            >
              <Card
                className={`card ${card3.className} inverted`}
                style={{
                  position: "relative",
                  width: "100%",
                  height: "100%",
                  margin: 0,
                  border: `${OUTER_BORDER_THICKNESS}px solid rgba(0,0,0,0.15)`,
                  boxShadow: reversedBoxShadow,
                  borderRadius: "8px",
                  overflow: "visible",
                  ...debugContainerStyle,
                }}
              >
                <div
                  style={{
                    height: HEADER_HEIGHT,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    fontFamily: "var(--font-focal-medium)",
                    fontVariant: "small-caps",
                    fontSize: "1em",
                    padding: "0px 7px",
                    ...debugHeaderStyle,
                  }}
                >
                  <FontAwesomeIcon icon={faMoneyBillTransfer} style={{ marginRight: "8px", verticalAlign: "middle" }} />
                  <span>{useShort ? "Ecommerce" : "Ecommerce Demo"}</span>
                </div>

                <div className="tech-pill-row" style={{ padding: "3px 7px 6px 7px", ...debugContainerStyle }}>
                  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: `${TECH_PILL_GAP}px`, zIndex: 1000, ...debugTechPillStyle }}>
                    {card3.techStack.map((tech) => (
                      <TechPill key={tech} tech={tech} allocatedWidth={allocatedPillWidth} />
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    width: squareSide,
                    height: squareSide,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    margin: "0 auto 10px auto",
                    boxSizing: "border-box",
                    position: "relative",
                    ...debugImageContainerStyle,
                  }}
                >
                  <Card.Img
                    variant="top"
                    src={demo3}
                    alt="GravyTrain"
                    style={{ width: "100%", height: "auto", objectFit: "cover", ...debugImageContainerStyle }}
                  />
                  <div style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0 }}>
                    {(() => {
                      const s = getInterpolatedTrainSmokeSettings(viewportWidth);
                      return (
                        <div
                          style={{
                            position: "absolute",
                            left: `${s.x}%`,
                            top: `${s.y}%`,
                            transform: `scale(${s.size / 100})`,
                            transformOrigin: "0 0",
                            zIndex: 1,
                          }}
                        >
                          <TrainSmoke paused={theaterModeOpen || trainSmokePaused} />
                        </div>
                      );
                    })()}
                  </div>
                </div>

                <Card.Body className="desktop-bottom" style={{ padding: "0 10px 10px", textAlign: "center", marginTop: DESKTOP_SUBTITLE_TOP_OFFSET, ...debugBottomStyle }}>
                  <Card.Subtitle className="desktop-subtitle" style={{ textAlign: "center", margin: "0 auto", marginBottom: DESKTOP_SUBTITLE_GAP, ...debugBottomStyle }}>
                    {useShort ? card3.subtitleShort : card3.subtitleFull}
                  </Card.Subtitle>

                  <div className="card-buttons" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: DESKTOP_BUTTON_GAP, margin: "0 auto", ...debugButtonContainerStyle }}>
                    <Button
                      href={card3.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-launch"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%" }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <BsRocketTakeoffFill className={`icon-launch-size ${useShort ? "shiftX-launch-icon-short" : "shiftX-launch-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-launch-text-short" : "shiftX-launch-text-long"}>
                            {useShort ? buttonLabels.launch.short : buttonLabels.launch.full}
                          </span>
                        </div>
                      </div>
                    </Button>

                    {/* YouTube temporarily disabled in your source
                    <Button ... onClick={handleYouTubeClickCard3}>...</Button> */}

                    <Button
                      href={card3.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="demo-btn btn-github"
                      style={{ maxWidth: BTN_MAX_WIDTH, height: BTN_HEIGHT, width: "100%" }}
                    >
                      <div className="button-content">
                        <div className="icon-cell">
                          <FaGithub className={`icon-github-size ${useShort ? "shiftX-github-icon-short" : "shiftX-github-icon-long"}`} />
                        </div>
                        <div className="text-cell">
                          <span className={useShort ? "shiftX-github-text-short" : "shiftX-github-text-long"}>
                            {useShort ? buttonLabels.github.short : buttonLabels.github.full}
                          </span>
                        </div>
                      </div>
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </div>
          </div>
        </Tilt>

        {theaterModeOpen && (
          <TheaterMode
            isOpen={theaterModeOpen}
            resetKey={resetKey}
            cardType={cardType}
            onClose={() => {
              setTheaterModeOpen(false);
              if (!isTouchDevice) setTrainSmokePaused(true);
            }}
            customContainerStyle={{ maxHeight: "100vh", overflowY: "auto" }}
          />
        )}
      </div>
    );
  };

  return (
    <div
      className="cards-container"
      style={containerStyle}
      data-intro={introRunning ? "running" : "done"}
    >
      {/* neutral shells prevent clipping while the child slides in from -x */}
      <div className="card-shell">{renderCard1()}</div>
      <div className="card-shell">{renderCard2()}</div>
      <div className="card-shell">{renderCard3()}</div>
    </div>
  );
};

export default DemoCardsRow;
