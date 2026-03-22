// src/data/skillsGLBs.js
// ONE file: GLB urls, title normalization, color tokens+hex,
// viewport-specific coin data (desktop/tablet/mobile), and exports used by preloader.

// ---------- Import all pre-baked GLB assets (Vite resolves to URLs)
import coinAlgorithms from "../assets/skills-glbs/coin-algorithms.glb";
import coinAws        from "../assets/skills-glbs/coin-aws.glb";
import coinBackEnd    from "../assets/skills-glbs/coin-back-end.glb";
import coinBootstrap  from "../assets/skills-glbs/coin-bootstrap.glb";
import coinC          from "../assets/skills-glbs/coin-c.glb";
import coinCertMgr    from "../assets/skills-glbs/coin-cert--mgr.glb"; // note: double hyphen in file name
import coinCloudfront from "../assets/skills-glbs/coin-cloudfront.glb";
import coinDesign     from "../assets/skills-glbs/coin-design.glb";
import coinEc2        from "../assets/skills-glbs/coin-ec2.glb";
import coinExpress    from "../assets/skills-glbs/coin-express.glb";
import coinFirebase   from "../assets/skills-glbs/coin-firebase.glb";
import coinFrontEnd   from "../assets/skills-glbs/coin-front-end.glb";
import coinIx         from "../assets/skills-glbs/coin-ix.glb";
import coinJava       from "../assets/skills-glbs/coin-java.glb";
import coinMern       from "../assets/skills-glbs/coin-mern.glb";
import coinMongodb    from "../assets/skills-glbs/coin-mongodb.glb";
import coinMotion     from "../assets/skills-glbs/coin-motion.glb";
import coinNodeJs     from "../assets/skills-glbs/coin-node-js.glb";
import coinPixiJs     from "../assets/skills-glbs/coin-pixi-js.glb";
import coinReact      from "../assets/skills-glbs/coin-react.glb";
import coinResearch   from "../assets/skills-glbs/coin-research.glb";
import coinS3         from "../assets/skills-glbs/coin-s3.glb";
import coinSes        from "../assets/skills-glbs/coin-ses.glb";
import coinStripe     from "../assets/skills-glbs/coin-stripe.glb";
import coinThreeJs    from "../assets/skills-glbs/coin-three-js.glb";
import coinUi         from "../assets/skills-glbs/coin-ui.glb";
import coinUx         from "../assets/skills-glbs/coin-ux.glb";
import coinVite       from "../assets/skills-glbs/coin-vite.glb";

// ---------- Canonical keys → GLB file URLs
export const skillsGLBByKey = {
  "algorithms": coinAlgorithms,
  "aws":        coinAws,
  "back-end":   coinBackEnd,
  "bootstrap":  coinBootstrap,
  "c":          coinC,
  "cert--mgr":  coinCertMgr,      // asset file is coined with a double hyphen
  "cloudfront": coinCloudfront,
  "design":     coinDesign,
  "ec2":        coinEc2,
  "express":    coinExpress,
  "firebase":   coinFirebase,
  "front-end":  coinFrontEnd,
  "ix":         coinIx,
  "java":       coinJava,
  "mern":       coinMern,
  "mongodb":    coinMongodb,
  "motion":     coinMotion,
  "node-js":    coinNodeJs,
  "pixi-js":    coinPixiJs,
  "react":      coinReact,
  "research":   coinResearch,
  "s3":         coinS3,
  "ses":        coinSes,
  "stripe":     coinStripe,
  "three-js":   coinThreeJs,
  "ui":         coinUi,
  "ux":         coinUx,
  "vite":       coinVite
};

// ---------- Color tokens → hex (kept here to avoid JSX hex literals)
export const SKILL_COLOR_HEX = {
  magenta: "#FF3BBF",
  azure:   "#17B1FF",
  cobalt:  "#385CFF",
  blue:    "#2E8BFF",
  silver:  "#C0C3CC",
  white:   "#FFFFFF",
  black:   "#000000",
};

// Resolve a token like "magenta" to hex, or pass through raw hex.
export function resolveSkillColor(tokenOrHex, fallback = "#FFFFFF") {
  if (!tokenOrHex) return fallback;
  const key = String(tokenOrHex).trim().toLowerCase();
  return SKILL_COLOR_HEX[key] || tokenOrHex;
}

// ---------- Breakpoints (copied so everything lives here)
export const VIEWPORT_BREAKPOINTS = {
  DESKTOP: 1024,  // ≥1024px
  TABLET:  768,   // ≥768px and <1024px
  MOBILE:  0      // <768px
};

// ---------- Normalize a display title to a canonical key
export function normalizeTitleToKey(title = "") {
  let t = String(title).toLowerCase().trim();

  // friendly rewrites for known patterns
  t = t.replace(/node\.?\s*js/g, "node-js")
       .replace(/three\s*js/g, "three-js")
       .replace(/pixi\s*js/g, "pixi-js")
       .replace(/front[\s-]?end/g, "front-end")
       .replace(/back[\s-]?end/g, "back-end")
       .replace(/cert\.?\s*mgr\.?/g, "cert-mgr")
       .replace(/\+\+/g, "")          // "C++" → "c"
       .replace(/\./g, " ");          // strip dots before general cleanup

  // general cleanup → kebab
  t = t.replace(/[^\w]+/g, "-")
       .replace(/-+/g, "-")
       .replace(/(^-|-$)/g, "");

  // special fallbacks
  const fallbacks = {
    "c": "c",
    "cert-mgr": "cert--mgr" // our asset key uses the double hyphen
  };
  return fallbacks[t] || t;
}

// ---------- Lookup helpers
export function glbForTitle(title) {
  const key = normalizeTitleToKey(title);
  return skillsGLBByKey[key];
}

// ---------- VIEWPORT DATA (UNABRIDGED) --------------------------------------
// These keep ALL of the original props (q,r,title,link,logo* factors, etc.).
// We layer in glbUrl + colorHex below so callers can render GLBs directly.

const RAW_SKILLS_BY_VIEWPORT = {
  desktop: [
    {
      q: -2,
      r: 2,
      title:             "MERN",
      link:              "https://youtube.com/shorts/WU4Y6V-zOik?si=aa4rSyIo9apJoIL3",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -1,
      r: 1,
      title:             "MongoDB",
      link:              "https://youtu.be/-bt_y4Loofg?si=T84dONNGyLIFdlQ8",
      logoSideBrightness: 0.15,
      logoSizeFactor:     0.9,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75   // default: (60×0.9)×0.16
    },
    {
      q: 0,
      r: 1,
      title:             "Express",
      link:              "https://youtu.be/-MTSQjw5DrM?si=vKE-1nix0HOXA-nw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },
    {
      q: 0,
      r: 2,
      title:             "React",
      link:              "https://youtu.be/Tn6-PIqc4UM?si=XJm4ej5woSu_-WtK",
      logoSideBrightness: 0.33,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           11
    },
    {
      q: 1,
      r: 1,
      title:             "Node.js",
      link:              "https://youtu.be/ENrzD9HAZK4?si=R1Z1oJ3r5c3dF9Pw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },
    {
      q: 3,
      r: 1,
      title:             "AWS",
      link:              "https://youtu.be/a9__D53WsUs?si=ncXvNV9FjN5dOOSZ",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.9,
      logoYFactor:        0.1,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 4,
      r: 1,
      title:             "S3",
      link:              "https://youtu.be/ecv-19sYL3w?si=ay48nrlrpmdk3LI7",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 5,
      r: 1,
      title:             "EC2",
      link:              "https://youtu.be/t48aVpw6kkI?si=DUEzn79PkYH7W63h",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 5,
      r: 0,
      title:             "CloudFront",
      link:              "https://youtu.be/AT-nHW3_SVI?si=3EM1SO8VVkE57-5n",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 5,
      r: -1,
      title:             "Cert. Mgr.",
      link:              "https://youtu.be/Nk77te-cksQ?si=EtZptHMotvwsI9VT",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 4,
      r: 0,
      title:             "SES",
      link:              "https://youtu.be/qePJIXUpiBo?si=TsoTovHB1Y17hD3p",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: -5,
      r: 1,
      title:             "Front-End",
      link:              "https://youtu.be/1mXrxc_sv1o?si=roOrp_k0hlT3GN1F",
      logoSideBrightness: .01,
      logoSizeFactor:     .95,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -5,
      r: -2,
      title:             "Motion",
      link:              "https://motion.dev/",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -5,
      r: -1,
      title:             "Three JS",
      link:              "https://youtu.be/ZHZh6S9b6DY?si=sYEV4goURCg5RKtO",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -5,
      r: 0,
      title:             "Bootstrap",
      link:              "https://getbootstrap.com/",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: 1,
      title:             "Vite",
      link:              "https://youtu.be/KCrXgy8qtjM?si=lVvp-Yc1Fsn0y4Yy",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: -1,
      title:             "Pixi JS",
      link:              "https://pixijs.com/",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: 0,
      title:             "Stripe",
      link:              "https://youtu.be/KH0_HM6e66w?si=Ib4vGcRoclenLGjP",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: -2,
      title:             "Firebase",
      link:              "https://youtu.be/vAoB4VbhRzM?si=T88cUfV2JFZO-wiP",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: 1,
      r: -1,
      title:             "Back-End",
      link:              "https://youtube.com/shorts/MWiShb8p2C0?si=MGB-VDZ2J6LcjxPX",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 2,
      r: 0,
      title:             "C++",
      link:              "https://youtu.be/MNeX4EGtR5Y?si=dQQR7qJ6qTXB47Zy",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           9,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: 2,
      r: -1,
      title:             "Java",
      link:              "https://youtu.be/l9AzO1FMgM8?si=zEzuqzc471XZpq_R",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           9,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: 1,
      r: -2,
      title:             "Algorithms",
      link:              "https://youtu.be/SmyPTnlqhlk?si=V1vhsZF8Z0xiVn6u",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: -2,
      r: 0,
      title:             "Design",
      link:              "https://youtu.be/ZQ3_sq7K3w0?si=oWu7V_CHhBw09W2P",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -1,
      r: -1,
      title:             "UX",
      link:              "https://youtu.be/9BdtGjoIN4E?si=PQjrZFe30Omc5bMu",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.175,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -1,
      r: -2,
      title:             "UI",
      link:              "https://youtu.be/5KUNmgt_pvY?si=Qc6ypQ9jOYyTQ3BS",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -2,
      r: -1,
      title:             "IX",
      link:              "https://youtu.be/U7rS_2ch_Ps?si=ESHRlpDZ1saP4f41",
      logoSideBrightness: .01,
      logoSizeFactor:     .95,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -2,
      r: -2,
      title:             "Research",
      link:              "https://youtu.be/BtKHHIBJnL8?si=fZZhPdTvLws_wZ0y",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           9,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
  ],

  tablet: [
    {
      q: -2,
      r: 2,
      title:             "MERN",
      link:              "https://youtube.com/shorts/WU4Y6V-zOik?si=aa4rSyIo9apJoIL3",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -1,
      r: 1,
      title:             "MongoDB",
      link:              "https://youtu.be/-bt_y4Loofg?si=T84dONNGyLIFdlQ8",
      logoSideBrightness: 0.15,
      logoSizeFactor:     0.9,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75   // default: (60×0.9)×0.16
    },
    {
      q: 0,
      r: 1,
      title:             "Express",
      link:              "https://youtu.be/-MTSQjw5DrM?si=vKE-1nix0HOXA-nw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },
    {
      q: 0,
      r: 2,
      title:             "React",
      link:              "https://youtu.be/Tn6-PIqc4UM?si=XJm4ej5woSu_-WtK",
      logoSideBrightness: 0.33,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           11
    },
    {
      q: 1,
      r: 1,
      title:             "Node.js",
      link:              "https://youtu.be/ENrzD9HAZK4?si=R1Z1oJ3r5c3dF9Pw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },

    {
      q: 1,
      r: -1,
      title:             "Back-End",
      link:              "https://youtube.com/shorts/MWiShb8p2C0?si=MGB-VDZ2J6LcjxPX",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 2,
      r: 0,
      title:             "C++",
      link:              "https://youtu.be/MNeX4EGtR5Y?si=dQQR7qJ6qTXB47Zy",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: 2,
      r: -1,
      title:             "Java",
      link:              "https://youtu.be/l9AzO1FMgM8?si=zEzuqzc471XZpq_R",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: 1,
      r: -2,
      title:             "Algorithms",
      link:              "https://youtu.be/SmyPTnlqhlk?si=V1vhsZF8Z0xiVn6u",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: -2,
      r: 0,
      title:             "Design",
      link:              "https://youtu.be/ZQ3_sq7K3w0?si=oWu7V_CHhBw09W2P",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -1,
      r: -1,
      title:             "UX",
      link:              "https://youtu.be/9BdtGjoIN4E?si=PQjrZFe30Omc5bMu",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.175,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -1,
      r: -2,
      title:             "UI",
      link:              "https://youtu.be/5KUNmgt_pvY?si=Qc6ypQ9jOYyTQ3BS",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -2,
      r: -1,
      title:             "IX",
      link:              "https://youtu.be/U7rS_2ch_Ps?si=ESHRlpDZ1saP4f41",
      logoSideBrightness: .01,
      logoSizeFactor:     .95,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           10,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: -2,
      r: -2,
      title:             "Research",
      link:              "https://youtu.be/BtKHHIBJnL8?si=fZZhPdTvLws_wZ0y",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           9,   // default: (60×0.9)×0.16,
      color:              "azure",
    },
    {
      q: 4,
      r: 2,
      title:             "AWS",
      link:              "https://youtu.be/a9__D53WsUs?si=ncXvNV9FjN5dOOSZ",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.9,
      logoYFactor:        0.1,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 4,
      r: 1,
      title:             "S3",
      link:              "https://youtu.be/ecv-19sYL3w?si=ay48nrlrpmdk3LI7",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 4,
      r: 0,
      title:             "EC2",
      link:              "https://youtu.be/t48aVpw6kkI?si=DUEzn79PkYH7W63h",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 4,
      r: -1,
      title:             "CloudFront",
      link:              "https://youtu.be/AT-nHW3_SVI?si=3EM1SO8VVkE57-5n",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: 4,
      r: -2,
      title:             "Cert. Mgr.",
      link:              "https://youtu.be/Nk77te-cksQ?si=EtZptHMotvwsI9VT",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
    {
      q: -4,
      r: 2,
      title:             "Front-End",
      link:              "https://youtu.be/1mXrxc_sv1o?si=roOrp_k0hlT3GN1F",
      logoSideBrightness: .01,
      logoSizeFactor:     .95,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -4,
      r: 1,
      title:             "Vite",
      link:              "https://youtu.be/KCrXgy8qtjM?si=lVvp-Yc1Fsn0y4Yy",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: 0,
      title:             "Motion",
      link:              "https://motion.dev/",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: -1,
      title:             "Three JS",
      link:              "https://youtu.be/ZHZh6S9b6DY?si=sYEV4goURCg5RKtO",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -4,
      r: -2,
      title:             "Firebase",
      link:              "https://youtu.be/vAoB4VbhRzM?si=T88cUfV2JFZO-wiP",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
  ],

  mobile: [
    {
      q: 0,
      r: 2,
      title:             "MERN",
      link:              "https://youtube.com/shorts/WU4Y6V-zOik?si=aa4rSyIo9apJoIL3",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 0,
      r: 1,
      title:             "MongoDB",
      link:              "https://youtu.be/-bt_y4Loofg?si=T84dONNGyLIFdlQ8",
      logoSideBrightness: 0.15,
      logoSizeFactor:     0.9,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75   // default: (60×0.9)×0.16
    },
    {
      q: 0,
      r: 0,
      title:             "Express",
      link:              "https://youtu.be/-MTSQjw5DrM?si=vKE-1nix0HOXA-nw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },
    {
      q: 0,
      r: -1,
      title:             "React",
      link:              "https://youtu.be/Tn6-PIqc4UM?si=XJm4ej5woSu_-WtK",
      logoSideBrightness: 0.33,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           11
    },
    {
      q: 0,
      r: -2,
      title:             "Node.js",
      link:              "https://youtu.be/ENrzD9HAZK4?si=R1Z1oJ3r5c3dF9Pw",
      logoSideBrightness: 0.0,
      logoSizeFactor:     0.8,
      logoYFactor:        0.2,
      logoZOffset:        0.02,
      extrudeFactor:      2,
      textSize:           10
    },

    {
      q: -1,
      r: 1,
      title:             "Front-End",
      link:              "https://youtu.be/1mXrxc_sv1o?si=roOrp_k0hlT3GN1F",
      logoSideBrightness: .01,
      logoSizeFactor:     .95,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: -1,
      r: 0,
      title:             "Vite",
      link:              "https://youtu.be/KCrXgy8qtjM?si=lVvp-Yc1Fsn0y4Yy",
      logoSideBrightness: .01,
      logoSizeFactor:     .8,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -1,
      r: -1,
      title:             "Motion",
      link:              "https://motion.dev/",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: -1,
      r: -2,
      title:             "Three JS",
      link:              "https://youtu.be/ZHZh6S9b6DY?si=sYEV4goURCg5RKtO",
      logoSideBrightness: .01,
      logoSizeFactor:     .75,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
    },
    {
      q: 1,
      r: 1,
      title:             "Back-End",
      link:              "https://youtube.com/shorts/MWiShb8p2C0?si=MGB-VDZ2J6LcjxPX",
      logoSideBrightness: .01,
      logoSizeFactor:     .9,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 1,
      r: 0,
      title:             "C++",
      link:              "https://youtu.be/MNeX4EGtR5Y?si=dQQR7qJ6qTXB47Zy",
      logoSideBrightness: .01,
      logoSizeFactor:     .85,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "cobalt",
    },
    {
      q: 1,
      r: -1,
      title:             "AWS",
      link:              "https://youtu.be/a9__D53WsUs?si=ncXvNV9FjN5dOOSZ",
      logoSideBrightness: 0.05,
      logoSizeFactor:     0.9,
      logoYFactor:        0.1,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.75,   // default: (60×0.9)×0.16,
      color:              "magenta",
    },
    {
      q: 1,
      r: -2,
      title:             "CloudFront",
      link:              "https://youtu.be/AT-nHW3_SVI?si=3EM1SO8VVkE57-5n",
      logoSideBrightness: .01,
      logoSizeFactor:     0.7,
      logoYFactor:        0.15,
      logoZOffset:        0.02,
      extrudeFactor:      4,
      textSize:           8.5,   // default: (60×0.9)×0.16,
      color:              "blue",
    },
  ]
};

// ---------- Attach GLB url + color hex to each coin (still all in this file)
function decorate(arr) {
  return arr.map((coin) => ({
    ...coin,
    glbUrl: glbForTitle(coin.title),
    colorHex: coin.color ? resolveSkillColor(coin.color) : undefined
  }));
}

export const skillsDataByViewport = {
  desktop: decorate(RAW_SKILLS_BY_VIEWPORT.desktop),
  tablet:  decorate(RAW_SKILLS_BY_VIEWPORT.tablet),
  mobile:  decorate(RAW_SKILLS_BY_VIEWPORT.mobile),
};

// ---------- Preload list (use in your preloader)
export const ALL_SKILL_GLB_URLS = Object.values(skillsGLBByKey);

// Default export matches prior usage pattern if you import by name
export default skillsDataByViewport;
