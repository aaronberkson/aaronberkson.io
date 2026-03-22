// shared util to parse & extrude an SVG once, then cache it
import { SVGLoader }                   from "three/examples/jsm/loaders/SVGLoader";
import { ExtrudeGeometry, ShapeGeometry } from "three";

export const logoCache = new Map();

export async function prepareLogo(url, depth = 50) {
  if (logoCache.has(url)) return logoCache.get(url);

  // 1) fetch + strip out url(#…) fills
  const raw = await fetch(url).then((r) => r.text());
  const clean = raw.replace(/url\([^)]*\)/g, "");

  // 2) parse SVG into paths
  const loader = new SVGLoader();
  const { paths } = loader.parse(clean);

  // 3) build extrude & flat geometries, track bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const extrudes = [], flats = [];

  for (const path of paths) {
    path.toShapes(false).forEach((shape) => {
      shape.getPoints().forEach(({ x, y }) => {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      });
      extrudes.push(
        new ExtrudeGeometry(shape, {
          depth,
          bevelEnabled:   true,
          bevelThickness: depth * 0.08,
          bevelSize:      depth * 0.03,
          bevelSegments:  6
        })
      );
      flats.push(new ShapeGeometry(shape));
    });
  }

  const result = {
    extrudes,
    flats,
    bounds: { minX, minY, maxX, maxY }
  };
  logoCache.set(url, result);
  return result;
}
