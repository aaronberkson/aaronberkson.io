// Usage:
//   node scripts/skills_to_json.mjs --src src/data/skillsData.js --out build/skills_desktop.json
//
// What this does:
// - Resolves imported SVG variables to absolute file paths
// - Extracts ONLY the "desktop" array from your skillsData.js
// - Emits Blender-friendly JSON with:
//     title, logoPath, logoSideBrightness, logoSizeFactor,
//     logoYFactor, logoZOffset, extrudeFactor, textSize,
//     colorHex (preferred "#rrggbb") and legacy color name (for reference)
//
// Implementation notes:
// - Robust comment stripping that preserves strings/backticks,
//   so URLs like "https://..." are NOT broken.
// - If a coin uses a color name and your file defines COLOR_MAP,
//   we evaluate it and output colorHex.
// - If a coin uses 0xRRGGBB or "#rrggbb", we pass it through.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const args = process.argv.slice(2);
const get = (flag, def = null) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};

const SRC = get("--src", "src/data/skillsData.js");
const OUT = get("--out", "build/skills_desktop.json");
const repoRoot = process.cwd();

function read(p) {
  return fs.readFileSync(p, "utf8");
}

// ---------------- helpers ----------------
function toHexStringFromNumber(n) {
  const v = Math.max(0, Math.min(0xffffff, Number(n) >>> 0));
  return "#" + v.toString(16).padStart(6, "0");
}

function normalizeColorToHexString(value, colorMap) {
  if (value == null) return null;

  // already "#rgb" or "#rrggbb"
  if (typeof value === "string" && value.trim().startsWith("#")) {
    let s = value.trim();
    if (/^#([0-9a-fA-F]{3})$/.test(s)) {
      const r = s[1], g = s[2], b = s[3];
      s = `#${r}${r}${g}${g}${b}${b}`;
    }
    const m6 = s.match(/^#([0-9a-fA-F]{6})$/);
    return m6 ? `#${m6[1].toLowerCase()}` : null;
  }

  // "0xrrggbb" (as number or string)
  if (typeof value === "number") return toHexStringFromNumber(value);
  if (typeof value === "string" && /^0x[0-9a-fA-F]{6}$/.test(value.trim())) {
    return toHexStringFromNumber(parseInt(value, 16));
  }

  // named color => look up from COLOR_MAP (if provided)
  if (typeof value === "string" && colorMap && value in colorMap) {
    const mapped = colorMap[value];
    if (typeof mapped === "number") return toHexStringFromNumber(mapped);
    if (typeof mapped === "string" && /^0x[0-9a-fA-F]{6}$/.test(mapped)) {
      return toHexStringFromNumber(parseInt(mapped, 16));
    }
    if (typeof mapped === "string" && mapped.startsWith("#")) {
      return normalizeColorToHexString(mapped, null);
    }
  }

  return null;
}

/**
 * Strip JS // and /* *\/ comments while preserving string and template literals.
 */
function stripJsCommentsPreserveStrings(src) {
  let out = "";
  let i = 0;
  const N = src.length;
  let inS = false;   // '
  let inD = false;   // "
  let inT = false;   // `
  let inLC = false;  // //
  let inBC = false;  // /* */
  while (i < N) {
    const ch = src[i];
    const nx = i + 1 < N ? src[i + 1] : "";

    if (inLC) {
      if (ch === "\n") { inLC = false; out += ch; }
      i++;
      continue;
    }
    if (inBC) {
      if (ch === "*" && nx === "/") { inBC = false; i += 2; }
      else { i++; }
      continue;
    }

    if (!inS && !inD && !inT) {
      if (ch === "/" && nx === "/") { inLC = true; i += 2; continue; }
      if (ch === "/" && nx === "*") { inBC = true; i += 2; continue; }
      if (ch === "'") { inS = true; out += ch; i++; continue; }
      if (ch === '"') { inD = true; out += ch; i++; continue; }
      if (ch === "`") { inT = true; out += ch; i++; continue; }
      out += ch; i++; continue;
    }

    // inside strings
    if (inS) {
      if (ch === "\\") { out += ch; if (i + 1 < N) out += src[i + 1]; i += 2; continue; }
      if (ch === "'") { inS = false; out += ch; i++; continue; }
      out += ch; i++; continue;
    }
    if (inD) {
      if (ch === "\\") { out += ch; if (i + 1 < N) out += src[i + 1]; i += 2; continue; }
      if (ch === '"') { inD = false; out += ch; i++; continue; }
      out += ch; i++; continue;
    }
    if (inT) {
      if (ch === "\\") { out += ch; if (i + 1 < N) out += src[i + 1]; i += 2; continue; }
      if (ch === "`") { inT = false; out += ch; i++; continue; }
      out += ch; i++; continue;
    }
  }
  return out;
}

// ---------------- load source ----------------
const srcPath = path.resolve(repoRoot, SRC);
let code = read(srcPath);

// Build a quick map of imported SVG variables → absolute paths
const importRE = /import\s+([a-zA-Z0-9_$]+)\s+from\s+["']([^"']+\.svg)["'];?/g;
const importMap = {};
let m;
while ((m = importRE.exec(code))) {
  const varName = m[1];
  const rel = m[2];
  importMap[varName] = path.resolve(path.dirname(srcPath), rel);
}

// Try to extract COLOR_MAP for named colors → hex
let colorMap = null;
const colorRE = /const\s+COLOR_MAP\s*=\s*{([\s\S]*?)}\s*;/m;
const colorMatch = code.match(colorRE);
if (colorMatch) {
  const rawBlock = colorMatch[1];
  const cleaned = stripJsCommentsPreserveStrings(rawBlock);
  const objSrc = "result = {" + cleaned + "}";
  const sandbox = { result: null };
  vm.createContext(sandbox);
  try {
    vm.runInContext(objSrc, sandbox, { timeout: 1000 });
    colorMap = sandbox.result;
  } catch (e) {
    console.warn("[warn] Failed to evaluate COLOR_MAP:", e.message);
    colorMap = null;
  }
}

// Extract the desktop array literal text
const desktopRE = /desktop\s*:\s*\[([\s\S]*?)\],\s*tablet\s*:/m;
const desktopMatch = code.match(desktopRE);
if (!desktopMatch) {
  console.error("Could not find desktop: [...] in", SRC);
  process.exit(1);
}
let desktopArraySrc = "[" + desktopMatch[1] + "]";

// Clean comments safely, then patch trailing commas
desktopArraySrc = stripJsCommentsPreserveStrings(desktopArraySrc)
  .replace(/,\s*]/g, "]")
  .replace(/,\s*}/g, "}");

// Execute the array in a sandbox where imported SVG variables are bound to their absolute paths
const context = Object.fromEntries(Object.entries(importMap));
context.result = null;
vm.createContext(context);
vm.runInContext(`result = ${desktopArraySrc}`, context);

const desktop = context.result || [];

// Shape the output
const filtered = desktop.map((c) => {
  const absSvg =
    context[c.logoUrl] || importMap[c.logoUrl] || c.logoUrl || "";

  const colorHex = normalizeColorToHexString(c.color, colorMap) ?? null;

  return {
    title: c.title,
    logoPath: absSvg,
    logoSideBrightness: c.logoSideBrightness ?? 0.33,
    logoSizeFactor:     c.logoSizeFactor     ?? 0.85,
    logoYFactor:        c.logoYFactor        ?? 0.2,
    logoZOffset:        c.logoZOffset        ?? 0.02,
    extrudeFactor:      c.extrudeFactor      ?? 2,
    textSize:           c.textSize ?? null,
    colorHex,                       // preferred by Python
    color: typeof c.color === "string" ? c.color : undefined, // legacy/debug
  };
});

fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ desktop: filtered }, null, 2));
console.log("Wrote", OUT, "with", filtered.length, "coins.");
