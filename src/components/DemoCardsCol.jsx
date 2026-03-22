// src/components/DemoCardsCol.jsx
import React, { useState, useEffect } from "react";
import { Card, Button } from "react-bootstrap";
import { FaYoutube, FaShoppingCart, FaUniversity, FaGithub } from "react-icons/fa";
import { BsRocketTakeoffFill } from "react-icons/bs";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoneyBillTransfer } from "@fortawesome/free-solid-svg-icons";
import demo1 from "../assets/demo1.png";
import demo2 from "../assets/demo3-nosmoke-square.svg";
import DemoLogoAnim2Harvest from "./DemoLogoAnim2Harvest";
import CapstoneBadge from "./CapstoneBadge";
import TechPill from "./TechPill";
import TrainSmoke from "../pixi/TrainSmoke";
import "./DemoCards.css";
import "./DemoCards.intro.css";
import { useAppReady } from "../contexts/AppReadyContext";

/* --- constants copied from your file (unchanged visually) --- */
const PILL_ROW_IMAGE_SPACING = 10;
const HEADER_PADDING = "0px";
const TECH_PILL_GAP = 2;
const SUBTITLE_BUTTON_GAP = 10;
const desktopBadgeOffsetX = 0;
const desktopBadgeOffsetY = 0;
const TOP_MARGIN = 79;
const CONTAINER_MAX_WIDTH = 1280;
const DEFAULT_HORIZONTAL_PADDING = 16;
const BOTTOM_MARGIN = 40;
const TITLE_MAX_WIDTH = 280;
const PILLROW_MAX_WIDTH = 280;
const DIMS = { titleHeight: 30, imageHeight: 300, subtitleHeight: 30, buttonHeight: 40, bottomSpacer: 30, maxImageWidth: 400 };

const IMAGE_HEIGHT_BREAKPOINTS = [
  { viewport: 320, imageHeight: 210 },
  { viewport: 438, imageHeight: 245 },
  { viewport: 480, imageHeight: 260 },
  { viewport: 640, imageHeight: 265 },
  { viewport: 768, imageHeight: 280 }
];
function getImageHeight(viewWidth) {
  if (viewWidth <= IMAGE_HEIGHT_BREAKPOINTS[0].viewport) return IMAGE_HEIGHT_BREAKPOINTS[0].imageHeight;
  if (viewWidth >= IMAGE_HEIGHT_BREAKPOINTS.at(-1).viewport) return IMAGE_HEIGHT_BREAKPOINTS.at(-1).imageHeight;
  for (let i = 0; i < IMAGE_HEIGHT_BREAKPOINTS.length - 1; i++) {
    const a = IMAGE_HEIGHT_BREAKPOINTS[i], b = IMAGE_HEIGHT_BREAKPOINTS[i + 1];
    if (viewWidth >= a.viewport && viewWidth <= b.viewport) {
      const t = (viewWidth - a.viewport) / (b.viewport - a.viewport);
      return a.imageHeight + t * (b.imageHeight - a.imageHeight);
    }
  }
  return IMAGE_HEIGHT_BREAKPOINTS.at(-1).imageHeight;
}

const CARD_HEIGHTS = [
  { viewport: 320, height: 515 },
  { viewport: 438, height: 555 },
  { viewport: 480, height: 570 },
  { viewport: 640, height: 575 },
  { viewport: 768, height: 590 }
];
function getCardHeight(viewWidth) {
  if (viewWidth <= CARD_HEIGHTS[0].viewport) return CARD_HEIGHTS[0].height;
  if (viewWidth >= CARD_HEIGHTS.at(-1).viewport) return CARD_HEIGHTS.at(-1).height;
  for (let i = 0; i < CARD_HEIGHTS.length - 1; i++) {
    const a = CARD_HEIGHTS[i], b = CARD_HEIGHTS[i + 1];
    if (viewWidth >= a.viewport && viewWidth <= b.viewport) {
      const t = (viewWidth - a.viewport) / (b.viewport - a.viewport);
      return a.height + t * (b.height - a.height);
    }
  }
  return CARD_HEIGHTS.at(-1).height;
}

/* TrainSmoke settings for mobile */
const TRAIN_SMOKE_SETTINGS = [
  { viewport: 320, size: 140, x: 6,  y: 1 },
  { viewport: 438, size: 150, x: 13, y: 3 },
  { viewport: 480, size: 160, x: 12, y: 3 },
  { viewport: 640, size: 170, x: 10, y: 2 },
  { viewport: 768, size: 175, x: 12, y: 3 }
];
function getInterpolatedTrainSmokeSettings(viewWidth) {
  if (viewWidth <= TRAIN_SMOKE_SETTINGS[0].viewport) return TRAIN_SMOKE_SETTINGS[0];
  if (viewWidth >= TRAIN_SMOKE_SETTINGS.at(-1).viewport) return TRAIN_SMOKE_SETTINGS.at(-1);
  for (let i = 0; i < TRAIN_SMOKE_SETTINGS.length - 1; i++) {
    const a = TRAIN_SMOKE_SETTINGS[i], b = TRAIN_SMOKE_SETTINGS[i + 1];
    if (viewWidth >= a.viewport && viewWidth <= b.viewport) {
      const t = (viewWidth - a.viewport) / (b.viewport - a.viewport);
      return { size: a.size + t * (b.size - a.size), x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    }
  }
  return TRAIN_SMOKE_SETTINGS.at(-1);
}

/* Debug toggles */
const DEBUG_BORDER = false;
const DEBUG_CONSOLE = false;
const debugOuterStyle = DEBUG_BORDER ? { border: "2px dashed red" } : {};
const debugCardStyle = DEBUG_BORDER ? { outline: "2px dashed blue" } : {};
const debugHeaderStyle = DEBUG_BORDER ? { outline: "2px dashed green" } : {};
const debugPillRowStyle = DEBUG_BORDER ? { outline: "2px dashed purple" } : {};
const debugImageStyle = DEBUG_BORDER ? { outline: "2px dashed orange" } : {};
const debugBottomStyle = DEBUG_BORDER ? { outline: "2px dashed magenta" } : {};

function getButtonBottomSpacing(vw) {
  const BREAKS = [
    { viewport: 320, spacing: 10 },
    { viewport: 438, spacing: 12 },
    { viewport: 480, spacing: 14 },
    { viewport: 640, spacing: 16 },
    { viewport: 768, spacing: 18 }
  ];
  if (vw <= BREAKS[0].viewport) return BREAKS[0].spacing;
  if (vw >= BREAKS.at(-1).viewport) return BREAKS.at(-1).spacing;
  for (let i = 0; i < BREAKS.length - 1; i++) {
    const a = BREAKS[i], b = BREAKS[i + 1];
    if (vw >= a.viewport && vw <= b.viewport) {
      const t = (vw - a.viewport) / (b.viewport - a.viewport);
      return a.spacing + t * (b.spacing - a.spacing);
    }
  }
  return BREAKS.at(-1).spacing;
}

const getContainerPadding = () => {
  const s = getComputedStyle(document.documentElement).getPropertyValue("--container-padding-x");
  return parseFloat(s) || DEFAULT_HORIZONTAL_PADDING;
};

const DemoCardsCol = () => {
  const { appReady } = useAppReady();

  /* Drive the CSS intro via data attribute */
  const [introRunning, setIntroRunning] = useState(false);
  useEffect(() => {
    if (!appReady) return;
    const raf = requestAnimationFrame(() => setIntroRunning(true));
    const t = setTimeout(() => setIntroRunning(false), 350 + 2 * 150 + 80); // match CSS
    return () => { cancelAnimationFrame(raf); clearTimeout(t); };
  }, [appReady]);

  const containerPadding = getContainerPadding();
  const [viewWidth, setViewWidth] = useState(window.innerWidth);
  const [imgDimensions, setImgDimensions] = useState({});

  useEffect(() => {
    const handleResize = () => setViewWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const CARD_WIDTH = viewWidth - 2 * containerPadding;
  const availableImageWidth = CARD_WIDTH - 20;
  const maxAllowedHeight = getImageHeight(viewWidth);
  const overallCardHeight = getCardHeight(viewWidth);

  const containerStyle = {
    marginTop: TOP_MARGIN,
    padding: `0 ${containerPadding}px ${BOTTOM_MARGIN}px`,
    width: "100%",
    maxWidth: CONTAINER_MAX_WIDTH,
    marginLeft: "auto",
    marginRight: "auto",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "30px",
    overflow: "visible",
    ...debugOuterStyle,
    /* [ADDED] Critical fix: include padding in width so 100% + padding doesn’t overflow */
    boxSizing: "border-box",
    /* [ADDED] Extra guard for iOS Safari – prevent any horizontal spill from rare children */
    overflowX: "clip"
  };

  const handleImageLoad = (e, cardId) => {
    const { naturalWidth, naturalHeight } = e.target;
    setImgDimensions(prev => ({ ...prev, [cardId]: { naturalWidth, naturalHeight } }));
  };

  const cards = [
    {
      id: 1,
      img: demo1,
      demoLink: "https://mit-xpro-badbank.aaronberkson.io/",
      walkthroughLink: "https://www.youtube.com/watch?v=zu0ZuGPph1o&list=PLbja35MJw1IRXh4uw8WBAfWLk44KOiFAa",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-bad-bank",
      className: "card-primary",
      techStack: ["mongo", "express", "react", "node"],
      subtitle: "MERN stack mock banking app"
    },
    {
      id: 2,
      demoLink: "https://mit-xpro-cart.aaronberkson.io/",
      walkthroughLink: "https://youtu.be/2-8KBByCbwE?si=qX0GudWrAnAfSq8j",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-cart",
      className: "card-secondary",
      techStack: ["apollo", "express", "react", "node"],
      subtitle: "Apollo DB based Shopping Cart"
    },
    {
      id: 3,
      img: demo2,
      demoLink: "https://mit-xpro-restaurant.aaronberkson.io/",
      walkthroughLink: "https://youtu.be/sN2oWELKsrA?si=ORHvMrK2yOCWN7x5",
      githubLink: "https://github.com/aaronberkson/mit-x-pro-restaurant",
      className: "card-tertiary",
      techStack: ["stripe", "express", "react", "node"],
      subtitle: "Strapi DB & Stripe Ecommerce"
    }
  ];

  const getHeaderContent = card => {
    switch (card.id) {
      case 1: return { icon: <FaUniversity style={{ marginRight: "8px", verticalAlign: "middle" }} />, text: "Banking Demo" };
      case 2: return { icon: <FaShoppingCart style={{ marginRight: "8px", verticalAlign: "middle" }} />, text: "Shopping Cart Demo" };
      case 3: return { icon: <FontAwesomeIcon icon={faMoneyBillTransfer} style={{ marginRight: "8px", verticalAlign: "middle" }} />, text: "Ecommerce Demo" };
      default: return { icon: null, text: "" };
    }
  };

  const calculateImageDimensions = (cardId, availableImageWidth, maxAllowedHeight, images) => {
    if (images[cardId]) {
      const { naturalWidth, naturalHeight } = images[cardId];
      const scale = Math.min(availableImageWidth / naturalWidth, maxAllowedHeight / naturalHeight);
      return { width: naturalWidth * scale, height: naturalHeight * scale };
    }
    const size = Math.min(maxAllowedHeight, availableImageWidth);
    return { width: size, height: size };
  };

  return (
    <div
      className="cards-container"
      style={containerStyle}
      data-intro={introRunning ? "running" : "done"}
    >
      {cards.map(card => {
        const headerContent = getHeaderContent(card);
        const { width: finalImgWidth, height: finalImgHeight } =
          calculateImageDimensions(card.id, availableImageWidth, maxAllowedHeight, imgDimensions);

        const trainSmokeSettings = card.id === 3 ? getInterpolatedTrainSmokeSettings(viewWidth) : null;

        return (
          <div key={card.id} className="card-shell" style={{ width: CARD_WIDTH, height: overallCardHeight }}>
            {/* intro target */}
            <div className="card-intro" style={{ width: "100%", height: "100%" }}>
              <Card className={card.className} style={{ width: "100%", height: "100%", padding: 0, margin: 0 }}>
                <div style={{ position: "relative", padding: "25px", boxSizing: "border-box" }}>
                  {/* Title */}
                  <div
                    style={{
                      height: DIMS.titleHeight,
                      padding: HEADER_PADDING,
                      boxSizing: "border-box",
                      display: "flex",
                      alignItems: "center",
                      fontFamily: "var(--font-focal-medium)",
                      fontVariant: "small-caps",
                      fontSize: "1em",
                      ...debugHeaderStyle
                    }}
                  >
                    {headerContent.icon}
                    <span>{headerContent.text}</span>
                  </div>

                  {/* Tech pills */}
                  {card.techStack && card.techStack.length > 0 && (
                    <div style={{ position: "relative", zIndex: 0, width: CARD_WIDTH - 50, margin: "0 auto", marginBottom: `${PILL_ROW_IMAGE_SPACING}px` }}>
                      <div style={{ display: "flex", gap: `${TECH_PILL_GAP}px`, alignItems: "center" }}>
                        {card.techStack.map(tech => (
                          <TechPill
                            key={tech}
                            tech={tech}
                            allocatedWidth={Math.floor((CARD_WIDTH - 50 - 3 * TECH_PILL_GAP) / 4)}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Image */}
                  <div style={{ position: "relative", width: finalImgWidth, height: finalImgHeight, margin: "0 auto 10px", boxSizing: "border-box", ...debugImageStyle }}>
                    {card.id === 2 ? (
                      <DemoLogoAnim2Harvest size={finalImgWidth} />
                    ) : (
                      <Card.Img
                        variant="top"
                        src={card.img}
                        alt={card.title}
                        style={{ width: "100%", height: "100%", objectFit: "contain", maxWidth: DIMS.maxImageWidth, ...debugImageStyle }}
                        onLoad={e => handleImageLoad(e, card.id)}
                      />
                    )}

                    {card.id === 3 && (
                      <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 10 }}>
                        <div
                          style={{
                            position: "absolute",
                            left: `${trainSmokeSettings.x}%`,
                            top: `${trainSmokeSettings.y}%`,
                            transform: `scale(${trainSmokeSettings.size / 100})`,
                            transformOrigin: "0 0"
                          }}
                        >
                          <TrainSmoke />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <Card.Body style={{ padding: `0 10px ${getButtonBottomSpacing(viewWidth)}px`, textAlign: "center", ...debugBottomStyle }}>
                    <Card.Subtitle style={{ margin: "0 auto", marginBottom: SUBTITLE_BUTTON_GAP, fontSize: "0.9em", ...debugBottomStyle }}>
                      {card.subtitle}
                    </Card.Subtitle>
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px", alignItems: "center", ...debugBottomStyle }}>
                      <Button
                        href={card.demoLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="demo-btn btn-launch"
                        style={{ height: "40px", maxWidth: "280px", width: "100%", borderRadius: "8px", fontFamily: "var(--font-focal-medium)", fontSize: "1em", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", ...debugBottomStyle }}
                      >
                        <BsRocketTakeoffFill style={{ marginRight: "8px", verticalAlign: "middle" }} />
                        Launch Demo
                      </Button>
                      {card.id === 1 && (
                        <Button
                          href={card.walkthroughLink || cards[0].walkthroughLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="demo-btn btn-youtube"
                          style={{ height: "40px", maxWidth: "280px", width: "100%", borderRadius: "8px", fontFamily: "var(--font-focal-medium)", fontSize: "1em", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", ...debugBottomStyle }}
                        >
                          <FaYoutube style={{ marginRight: "8px", fontSize: "1.5em", verticalAlign: "middle", ...debugBottomStyle }} />
                          YouTube Tour
                        </Button>
                      )}
                      <Button
                        href={card.githubLink || cards[0].githubLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="demo-btn btn-github"
                        style={{ height: "40px", maxWidth: "280px", width: "100%", borderRadius: "8px", fontFamily: "var(--font-focal-medium)", fontSize: "1em", display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none", ...debugBottomStyle }}
                      >
                        <FaGithub style={{ marginRight: "8px", ...debugBottomStyle }} />
                        GitHub Repo
                      </Button>
                    </div>
                  </Card.Body>
                </div>
              </Card>

              {/* Capstone Badge for Card 1 */}
              {card.id === 1 && (
                <div
                  className="capstone-badge-layer"
                  style={{
                    right: 0, top: 0,
                    transform: `translate(${desktopBadgeOffsetX}px, ${desktopBadgeOffsetY}px)`
                  }}
                >
                  <CapstoneBadge style={{ width: "35px", height: "35px" }} />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default DemoCardsCol;
