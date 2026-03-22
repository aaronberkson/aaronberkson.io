// A collection of path‐generator functions for hex‐vertex graphs

export function randomWalk(vertices, adjacency, length = 200) {
  const vs   = vertices.map(v => v.key);
  const path = [];
  let curr   = vs[Math.floor(Math.random() * vs.length)];
  for (let i = 0; i < length; i++) {
    path.push(curr);
    const nbrs = Array.from(adjacency.get(curr) || []);
    curr = nbrs.length
      ? nbrs[Math.floor(Math.random() * nbrs.length)]
      : vs[Math.floor(Math.random() * vs.length)];
  }
  return path;
}

export function dfsMaze(vertices, adjacency) {
  const start = vertices[0].key;
  const visited = new Set([start]);
  const stack   = [start];
  const treeE   = [];

  while (stack.length) {
    const v    = stack[stack.length - 1];
    const nbrs = Array.from(adjacency.get(v)).filter(n => !visited.has(n));
    if (nbrs.length) {
      const n = nbrs[Math.floor(Math.random() * nbrs.length)];
      visited.add(n);
      stack.push(n);
      treeE.push([v, n]);
    } else {
      stack.pop();
    }
  }

  const tour = [];
  function walk(u) {
    tour.push(u);
    for (let v of adjacency.get(u)) {
      if (treeE.find(e =>
          (e[0] === u && e[1] === v) || (e[0] === v && e[1] === u))
      ) {
        if (!tour.includes(v)) {
          walk(v);
          tour.push(u);
        }
      }
    }
  }
  walk(start);
  return tour;
}

export function bfsWave(vertices, adjacency) {
  const center = vertices.reduce((a,b) =>
    a.pos.lengthSq() < b.pos.lengthSq() ? a : b
  ).key;
  const visited = new Set([center]);
  const queue   = [center];
  const path    = [center];

  while (queue.length) {
    const u = queue.shift();
    for (let v of adjacency.get(u)) {
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
        path.push(v);
      }
    }
  }
  return path;
}

// src/components/SkillTraversals.js
export function spiralTraverse(vertices, adjacency) {
  // Build a ring‐based spiral out from center
  // Uses axial coords (q,r) with “odd-q” offset used by our grid generator

  // Map key→vertex and key→axial coords
  const vertMap = new Map();
  const axial   = new Map();
  for (let v of vertices) {
    vertMap.set(v.key, v);
    const [x,y] = v.key.split(",").map(Number);
    // convert back to q,r from odd-q cube coords hack
    const q = x / (vertices[1].pos.x - vertices[0].pos.x) || 0;
    const r = y;
    axial.set(v.key, [Math.round(q), Math.round(r)]);
  }

  // Directions in odd-q axial coords
  const dirs = [
    [+1,  0], [0, +1], [-1, +1],
    [-1,  0], [0, -1], [+1, -1]
  ];

  // center key
  const center = vertices.reduce((a,b)=>
    a.pos.lengthSq()<b.pos.lengthSq()?a:b
  ).key;

  const path = [center];
  let layer = 1;

  while (path.length < vertices.length) {
    // start at top-left of ring
    let [q,r] = axial.get(center);
    q -= layer; r += 0;

    for (let side = 0; side < 6; side++) {
      const [dq, dr] = dirs[side];
      const steps      = side === 0 ? layer - 1 : layer;
      for (let i = 0; i < steps; i++) {
        q += dq; r += dr;
        // find key with these axial coords
        const key = Array.from(axial.entries()).find(([k, [x,y]]) =>
          x===q && y===r
        )?.[0];
        if (key) path.push(key);
        if (path.length >= vertices.length) break;
      }
      if (path.length >= vertices.length) break;
    }
    layer++;
  }
  return path;
}


// stub for hex‐flowsnake (Gosper) or other space‐filling curves
export function spaceFillingHex(vertices) {
  return vertices.map(v => v.key);
}

export function noiseFlowField(vertices, adjacency, perlin) {
  const path = [];
  let curr   = vertices.reduce((a,b)=>
    a.pos.lengthSq() < b.pos.lengthSq() ? a : b
  ).key;

  for (let i = 0; i < 500; i++) {
    path.push(curr);
    const { x,y } = vertices.find(v=>v.key===curr).pos;
    const angle   = perlin.noise(x*0.01, y*0.01) * Math.PI * 2;
    const dirV2   = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
    const nbrs    = Array.from(adjacency.get(curr));
    curr = nbrs.reduce((best,n) => {
      const vec = vertices.find(v=>v.key===n).pos.clone()
        .sub(vertices.find(v=>v.key===curr).pos).normalize();
      return vec.dot(dirV2) > best.dot(dirV2) ? n : best;
    }, nbrs[0]);
  }

  return path;
}

export function dlaGrowth(vertices, adjacency) {
  const occupied = new Set([vertices[0].key]);
  const path     = [];

  for (let i = 0; i < 500; i++) {
    let walker = vertices[Math.floor(Math.random()*vertices.length)].key;
    while (!Array.from(adjacency.get(walker))
                .some(n=>occupied.has(n))) {
      const nbrs = Array.from(adjacency.get(walker));
      walker = nbrs[Math.floor(Math.random()*nbrs.length)];
    }
    occupied.add(walker);
    path.push(walker);
  }
  return path;
}

export function langtonsAnt(vertices, adjacency) {
  let curr = vertices.reduce((a,b)=>
    a.pos.lengthSq() < b.pos.lengthSq() ? a : b
  ).key;
  let dir   = 0;    // 0..5
  const state = new Map();
  const path  = [curr];
  const turns = [[1,-1],[0,-1],[-1,0],[-1,1],[0,1],[1,0]];

  for (let i = 0; i < 500; i++) {
    const cellState = state.get(curr) || 0;
    dir = (dir + (cellState ? -1 : 1) + 6) % 6;
    const [dx,dz] = turns[dir];
    const [x,z,y] = curr.split(",").map(Number);
    const nextKey = `${x+dx},${y-dx-dz},${z+dz}`;
    if (!adjacency.has(nextKey)) break;
    curr = nextKey;
    state.set(curr, cellState ^ 1);
    path.push(curr);
  }
  return path;
}
