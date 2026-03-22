# scripts/bake_exp_logo.py
# Blender 3.6+ / 4.x
#
# One-off Experience logo baker:
#   - Import one SVG
#   - Curve.extrude → Mesh
#   - Anchor back cap at Z=0, front at Z=depth
#   - Material slots per mesh: [0]=front-cap (emissive), [1]=sides+back (PBR)
#   - Optional front micro-layering (by color) to avoid z-fighting
#   - Clean normals (caps flat, sides smooth + Weighted Normals)
#   - Export GLB

import os, re, sys, math, importlib, json, colorsys
from typing import Any, Iterable, List, Tuple, Dict

# -------- Blender shims --------
bpy: Any = None
bmesh: Any = None
Vector: Any = None
try:
    bpy = importlib.import_module("bpy")
    bmesh = importlib.import_module("bmesh")
    _mu = importlib.import_module("mathutils")
    Vector = getattr(_mu, "Vector")
except Exception:
    pass

def require_blender():
    if bpy is None or bmesh is None or Vector is None:
        raise RuntimeError("Run this script from Blender: blender -b -P scripts/bake_exp_logo.py -- ...")

# -------- CLI --------
argv = sys.argv
argv = argv[argv.index("--")+1:] if "--" in argv else []

def arg(flag, default=None, cast=str):
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv):
            try: return cast(argv[i+1])
            except Exception: pass
    return default

SVG_PATH        = arg("--svg", None, str)
OUT_PATH        = arg("--out", None, str)
FIT_XY          = arg("--fit-xy", 1.0, float)
DEPTH           = arg("--depth", 0.08, float)
SIDE_BRIGHTNESS = arg("--side-brightness", 0.33, float)
LAYERING        = arg("--layering", "by-color", str)
LAYER_SPAN_MAX  = arg("--layer-span", 0.004, float)

# --- Orientation controls (baked into geometry) ---
PRE_ROT_X       = arg("--pre-rot-x", 90.0, float)   # CHANGED default back to 90°
PRE_ROT_Y       = arg("--pre-rot-y", 0.0,  float)
PRE_ROT_Z       = arg("--pre-rot-z", 0.0,  float)

# --- NEW: optional hard override for cap color (exact SVG front color) ---
CAP_HEX         = arg("--cap-hex", None, str)       # NEW e.g. "#00b7ce"

# --- robust relative-path handling ---
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT  = os.path.normpath(os.path.join(SCRIPT_DIR, ".."))
def _abs(p):
    if not p: return p
    return p if os.path.isabs(p) else os.path.normpath(os.path.join(REPO_ROOT, p))
SVG_PATH = _abs(SVG_PATH)
OUT_PATH = _abs(OUT_PATH)

# -------- Scene utils --------
def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try:
        engine_prop = bpy.context.scene.render.bl_rna.properties['engine']
        engines = {item.identifier for item in engine_prop.enum_items}
    except Exception:
        engines = set()
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "CYCLES", "BLENDER_WORKBENCH"):
        if eng in engines:
            bpy.context.scene.render.engine = eng
            break
    try:
        if "io_curve_svg" not in bpy.context.preferences.addons:
            bpy.ops.preferences.addon_enable(module="io_curve_svg")
    except Exception:
        pass

def new_collection(name="ExpLogo"):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def select_only(objs: Iterable[Any]):
    bpy.ops.object.select_all(action='DESELECT')
    lst = [o for o in objs if o]
    for o in lst: o.select_set(True)
    if lst: bpy.context.view_layer.objects.active = lst[-1]

def triangulate(obj):
    if obj and obj.type == "MESH":
        select_only([obj])
        m = obj.modifiers.new(name="Triangulate", type='TRIANGULATE')
        bpy.ops.object.modifier_apply(modifier=m.name)

def set_auto_smooth(obj, angle_deg=180.0):
    if not obj or obj.type != "MESH": return
    ang = math.radians(angle_deg)
    me = obj.data
    if hasattr(me, "use_auto_smooth"):
        me.use_auto_smooth = True
        if hasattr(me, "auto_smooth_angle"): me.auto_smooth_angle = ang
        return
    select_only([obj])
    try: bpy.ops.object.shade_auto_smooth(angle=ang)
    except Exception: pass

def shade_smooth(obj):
    if obj and obj.type == "MESH":
        select_only([obj])
        bpy.ops.object.shade_smooth()
        set_auto_smooth(obj, 180.0)

def objects_world_bbox(objs):
    mins = Vector((1e9,1e9,1e9)); maxs = Vector((-1e9,-1e9,-1e9))
    for o in objs:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            mins.x=min(mins.x,wc.x); mins.y=min(mins.y,wc.y); mins.z=min(mins.z,wc.z)
            maxs.x=max(maxs.x,wc.x); maxs.y=max(maxs.y,wc.y); maxs.z=max(maxs.z,wc.z)
    return mins, maxs, maxs - mins

def recenter_to_origin(objs):
    mins, maxs, _ = objects_world_bbox(objs)
    center = (mins + maxs) * 0.5
    for o in objs:
        o.location = (o.location.x - center.x, o.location.y - center.y, o.location.z - center.z)

def world_z_bounds(objs)->Tuple[float,float]:
    zmin, zmax = 1e9, -1e9
    for ob in objs:
        me = ob.to_mesh()
        mw = ob.matrix_world
        for v in me.vertices:
            z = (mw @ v.co).z
            zmin = min(zmin, z); zmax = max(zmax, z)
        ob.to_mesh_clear()
    if zmin == 1e9: return 0.0, 0.0
    return float(zmin), float(zmax)

# NEW: bake a rotation directly into geometry (keeps runtime happy)
def bake_rotation(objs: Iterable[Any], rx_deg: float, ry_deg: float, rz_deg: float):  # NEW
    rx = math.radians(rx_deg); ry = math.radians(ry_deg); rz = math.radians(rz_deg)
    for o in objs:
        if not o or o.type != "MESH": continue
        select_only([o])
        o.rotation_euler = (rx, ry, rz)
        try:
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        except Exception:
            pass
    bpy.context.view_layer.update()

# -------- Import & build --------
def import_svg_as_curves(svg_path: str)->List[Any]:
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=svg_path)
    imported = [o for o in bpy.data.objects if o not in before]
    for o in imported:
        o.location=(0,0,0); o.rotation_euler=(0,0,0); o.scale=(1,1,1)
        if o.type == 'CURVE':
            o.data.dimensions='2D'
            o.data.fill_mode='BOTH'
    return imported

def curves_to_mesh(o, extrude_depth: float)->Any:
    if o.type == 'CURVE':
        o.data.dimensions='2D'; o.data.fill_mode='BOTH'
        try: o.data.extrude = extrude_depth
        except Exception: pass
        select_only([o]); bpy.ops.object.convert(target='MESH')
        m = bpy.context.active_object
    else:
        select_only([o]); bpy.ops.object.convert(target='MESH')
        m = bpy.context.active_object
    select_only([m]); bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    return m

# -------- Colors --------
HEX_RE  = re.compile(r"#([0-9a-fA-F]{3,8})")
RGB_RE  = re.compile(r"rgb\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)")
RGBA_RE = re.compile(r"rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)")

def _hex_to_rgb01(h: str)->Tuple[float,float,float]:
    h = h.strip().lstrip("#")
    if len(h)==3:
        r,g,b = (int(h[i]*2,16) for i in range(3))
    elif len(h) in (6,8):
        r=int(h[0:2],16); g=int(h[2:4],16); b=int(h[4:6],16)
    else:
        return (1,1,1)
    return (r/255.0, g/255.0, b/255.0)

def css_to_rgb01(s: str):
    if not s: return None
    s = s.strip()
    if s.lower() in ("none","transparent"): return None
    m = HEX_RE.search(s)
    if m: return _hex_to_rgb01(m.group(1))
    m = RGB_RE.search(s)
    if m: return (float(m.group(1))/255.0, float(m.group(2))/255.0, float(m.group(3))/255.0)
    m = RGBA_RE.search(s)
    if m: return (float(m.group(1))/255.0, float(m.group(2))/255.0, float(m.group(3))/255.0)
    NAMED = {"black":(0,0,0), "white":(1,1,1), "silver":(0.75,0.75,0.75)}
    return NAMED.get(s.lower(), None)

# NEW: sniff any hex colors anywhere in the SVG text as a fallback
def sniff_hex_color(svg_path: str):  # NEW
    try:
        with open(svg_path, "r", encoding="utf8") as f:
            txt = f.read()
    except Exception:
        return None
    hexes = re.findall(r"#([0-9a-fA-F]{6})\b", txt)
    if not hexes: return None
    # prefer non-white/non-black if present
    for h in hexes:
        if h.lower() not in ("000000", "ffffff"):
            return _hex_to_rgb01(h)
    return _hex_to_rgb01(hexes[0])

def parse_svg_fills(svg_path: str)->Tuple[List[Tuple[float,float,float]], Tuple[float,float,float]]:
    import xml.etree.ElementTree as ET
    try:
        tree = ET.parse(svg_path)
    except Exception:
        return [], (1.0,1.0,1.0)

    root = tree.getroot()

    css_texts = []
    for node in root.iter():
        if node.tag.split('}')[-1].lower() == "style" and node.text:
            css_texts.append(node.text)

    CSS_CLASS_FILL_RE = re.compile(r"\.([A-Za-z0-9_-]+)\s*\{[^}]*?fill\s*:\s*([^;}]*)", re.I|re.S)
    CSS_ID_FILL_RE    = re.compile(r"#([A-Za-z0-9_-]+)\s*\{[^}]*?fill\s*:\s*([^;}]*)", re.I|re.S)
    class_fill_map, id_fill_map = {}, {}
    for css in (re.sub(r"/\*.*?\*/", "", c, flags=re.S) for c in css_texts):
        for m in CSS_CLASS_FILL_RE.finditer(css):
            cls = m.group(1); col = css_to_rgb01(m.group(2))
            if col is not None: class_fill_map[cls] = col
        for m in CSS_ID_FILL_RE.finditer(css):
            cid = m.group(1); col = css_to_rgb01(m.group(2))
            if col is not None: id_fill_map[cid] = col

    parent = {}
    for p in root.iter():
        for c in p: parent[c] = p

    grad_map: Dict[str, List[Tuple[float,float,float]]] = {}
    for g in root.iter():
        if g.tag.split('}')[-1].lower() != "lineargradient": continue
        gid = g.get("id")
        if not gid: continue
        stops = []
        for s in g.iter():
            if s.tag.split('}')[-1].lower() != "stop": continue
            col = s.get("stop-color") or ""
            if not col and s.get("style"):
                m = re.search(r"stop-color\s*:\s*([^;]+)", s.get("style"), flags=re.I)
                if m: col = m.group(1)
            rgb = css_to_rgb01(col)
            if rgb: stops.append(rgb)
        if stops:
            grad_map[gid] = stops

    def gradient_avg(id_):
        lst = grad_map.get(id_, [])
        if not lst: return None
        r = sum(c[0] for c in lst)/len(lst)
        g = sum(c[1] for c in lst)/len(lst)
        b = sum(c[2] for c in lst)/len(lst)
        return (r,g,b)

    def pick_fill(el):
        inline_fill, inline_stroke = None, None
        st = el.get("style")
        if st:
            for part in st.split(";"):
                if ":" not in part: continue
                k,v = part.split(":",1)
                k = k.strip().lower(); v = v.strip()
                if k == "fill":   inline_fill = v
                if k == "stroke": inline_stroke = v
        attr_fill = el.get("fill"); attr_stroke = el.get("stroke")

        for cand in (inline_fill, attr_fill):
            if isinstance(cand,str) and cand.startswith("url("):
                m = re.search(r"url\(#([^)]+)\)", cand)
                if m:
                    avg = gradient_avg(m.group(1))
                    if avg: return avg

        cls_fill = None
        for cls in (el.get("class") or "").strip().split():
            if cls in class_fill_map: cls_fill = class_fill_map[cls]; break
        id_fill = id_fill_map.get(el.get("id") or "", None)

        fill = css_to_rgb01(inline_fill) or css_to_rgb01(attr_fill) or cls_fill or id_fill

        cur = el
        while fill is None and cur in parent:
            cur = parent[cur]
            st = cur.get("style")
            inherited = None
            if st:
                for part in st.split(";"):
                    if ":" not in part: continue
                    k,v = part.split(":",1)
                    if k.strip().lower()=="fill": inherited = v.strip(); break
            fill = css_to_rgb01(inherited) or css_to_rgb01(cur.get("fill"))
        if fill is None:
            fill = css_to_rgb01(inline_stroke) or css_to_rgb01(attr_stroke)
        return fill

    SHAPE_TAGS = {"path","rect","circle","ellipse","polygon","polyline"}
    fills, counts = [], {}
    for el in root.iter():
        tag = el.tag.split('}')[-1].lower()
        if tag not in SHAPE_TAGS: continue
        c = pick_fill(el) or (1.0,1.0,1.0)
        fills.append(c)
        counts[c] = counts.get(c,0)+1

    dominant = max(counts.items(), key=lambda kv: kv[1])[0] if counts else (1,1,1)
    return fills, dominant

def side_color_from_front(rgb: Tuple[float,float,float], side_brightness: float)->Tuple[float,float,float]:
    r,g,b = rgb
    h,l,s = colorsys.rgb_to_hls(r,g,b)
    darkL  = max(0.0, l - 0.30)
    lightL = min(1.0, l + 0.20)
    sideL  = darkL + (lightL - darkL) * max(0.0, min(1.0, side_brightness))
    rr,gg,bb = colorsys.hls_to_rgb(h, sideL, s)
    return (rr,gg,bb)

# -------- Materials --------
def mat_emissive(name, rgb)->Any:
    """
    CHANGED: Build the cap as NON‑emissive Principled carrying ONLY Base Color.
    This guarantees ExpGLBLogo.jsx will pick the correct color via mat.color,
    because mat.emissive will be black/zero.
    """
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)

    out  = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")

    # True cap color lives in Base Color
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)

    # Keep it visually dull in Blender; we replace it with MeshBasic in R3F anyway
    bsdf.inputs["Metallic"].default_value   = 0.0
    bsdf.inputs["Roughness"].default_value  = 0.9

    # CRUCIAL: force emission to black, so loader's material.emissive === (0,0,0)
    if "Emission" in bsdf.inputs:
        bsdf.inputs["Emission"].default_value = (0.0, 0.0, 0.0, 1.0)  # CHANGED
    if "Emission Strength" in bsdf.inputs:
        bsdf.inputs["Emission Strength"].default_value = 0.0          # CHANGED

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    try:
        m.blend_method = 'OPAQUE'
        m.shadow_method = 'OPAQUE'
    except Exception:
        pass
    return m

def mat_principled(name, rgb)->Any:
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out  = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Metallic"].default_value   = 0.2
    bsdf.inputs["Roughness"].default_value  = 0.45
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return m

def assign_slots(obj, mats: List[Any]):
    obj.data.materials.clear()
    for m in mats: obj.data.materials.append(m)

# -------- Geometry ops --------
def anchor_back_to_zero_and_set_thickness(obj, target_depth: float, label: str):
    if not obj or obj.type != 'MESH': return
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    if not bm.verts: bm.free(); return
    zvals = [v.co.z for v in bm.verts]
    zmin = min(zvals); zmax = max(zvals)
    curD = max(zmax - zmin, 1e-9)
    if abs(zmin) > 1e-9:
        dz = -zmin
        for v in bm.verts: v.co.z += dz
        zmax += dz; zmin = 0.0
    if abs(curD - target_depth) > 1e-6:
        s = target_depth / curD
        for v in bm.verts: v.co.z *= s
        print(f"  [{label}] thickness {curD:.6f} → {target_depth:.6f} (Z×={s:.6f})")
    bm.to_mesh(me); bm.free(); me.update()
    obj.location.z = 0.0

def classify_cap_vs_side(obj, cap_slot_idx=0, side_slot_idx=1, tol_cos=0.9):
    if not obj or obj.type != 'MESH': return
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    z_plus = Vector((0,0,1))
    for f in bm.faces:
        if f.normal.dot(z_plus) >= tol_cos:
            f.material_index = cap_slot_idx
        else:
            f.material_index = side_slot_idx
    bm.to_mesh(me); bm.free(); me.update()

def weighted_normals_caps_flat(obj):
    if not obj or obj.type != 'MESH': return
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    zs = [v.co.z for v in bm.verts] or [0.0, 0.0]
    zmin, zmax = (min(zs), max(zs))
    eps = max((zmax - zmin)*0.2, 1e-6)
    low, high = zmin + eps, zmax - eps
    for f in bm.faces:
        zc = sum(v.co.z for v in f.verts)/len(f.verts)
        f.smooth = not (zc <= low or zc >= high)
    bm.to_mesh(me); bm.free()
    set_auto_smooth(obj, 180.0)

    select_only([obj])
    try:
        wn = obj.modifiers.new(name="WeightedNormals", type='WEIGHTED_NORMAL')
        try: wn.keep_sharp = True
        except: pass
        try: wn.mode = 'FACE_AREA'
        except: pass
        bpy.ops.object.modifier_apply(modifier=wn.name)
    except Exception:
        pass

# -------- NEW: read color from each imported curve's material ----------------
def read_curve_fill_color(curve_obj) -> Tuple[float, float, float] | None:  # NEW
    """Try to read the imported SVG fill color from the curve's material."""
    if not curve_obj or curve_obj.type != 'CURVE':
        return None
    mat = None
    try:
        if curve_obj.active_material:
            mat = curve_obj.active_material
        elif getattr(curve_obj.data, "materials", None) and len(curve_obj.data.materials) > 0:
            mat = curve_obj.data.materials[0]
    except Exception:
        mat = None

    if mat:
        # Nodes first
        try:
            if getattr(mat, "use_nodes", False) and mat.node_tree:
                bsdf = next((n for n in mat.node_tree.nodes
                             if getattr(n, "type", "") == "BSDF_PRINCIPLED"), None)
                if bsdf and "Base Color" in bsdf.inputs:
                    v = bsdf.inputs["Base Color"].default_value  # RGBA
                    return (float(v[0]), float(v[1]), float(v[2]))
        except Exception:
            pass
        # Fallback diffuse
        try:
            dc = mat.diffuse_color
            return (float(dc[0]), float(dc[1]), float(dc[2]))
        except Exception:
            pass

    # Very last resort: color encoded in name like "...#RRGGBB"
    try:
        m = re.search(r'(?:#|0x)([0-9a-fA-F]{6})', curve_obj.name or "")
        if m:
            return _hex_to_rgb01(m.group(1))
    except Exception:
        pass
    return None
# -----------------------------------------------------------------------------

# -------- Main build --------
def build(glb_out: str):
    require_blender()
    if not SVG_PATH or not os.path.exists(SVG_PATH):
        raise FileNotFoundError("--svg is required and must point to an existing SVG")

    clean_scene()
    col = new_collection("ExpLogo")

    # Import curves & read colors
    curves = import_svg_as_curves(SVG_PATH)
    fills, dominant = parse_svg_fills(SVG_PATH)

    raw_meshes = [curves_to_mesh(c, extrude_depth=DEPTH) for c in curves if c]
    if not raw_meshes:
        raise RuntimeError("No usable paths were imported from the SVG.")

    # Normalize XY to FIT_XY
    _, _, size = objects_world_bbox(raw_meshes)
    max_xy = max(size.x, size.y, 1e-6)
    s = (FIT_XY / max_xy) if FIT_XY > 0 else 1.0
    for o in raw_meshes:
        o.scale = (s, s, 1.0)
    bpy.context.view_layer.update()
    recenter_to_origin(raw_meshes)

    # Prepare per-object colors (order‑safe using each curve's material color)
    doc_colors: List[Tuple[float,float,float]] = []
    forced_rgb = _hex_to_rgb01(CAP_HEX) if CAP_HEX else None
    sniffed = sniff_hex_color(SVG_PATH)

    curve_colors = [read_curve_fill_color(c) for c in curves]  # NEW

    for i in range(len(raw_meshes)):
        if forced_rgb is not None:
            c = forced_rgb
        else:
            # Prefer the color Blender attached to the corresponding curve;
            # fall back to parsed XML order; then to any sniffed hex; then dominant.
            c = curve_colors[i] if i < len(curve_colors) and curve_colors[i] else None
            if c is None:
                c = fills[i] if i < len(fills) else None
            if c is None:
                c = sniffed or dominant
        doc_colors.append(c)

    # Micro-layering plan (front-only)
    if LAYERING.lower() == "off" or len(raw_meshes) <= 1:
        per_obj_extra_front = [0.0]*len(raw_meshes)
    else:
        if LAYERING.lower() == "by-color":
            key_map: Dict[Tuple[float,float,float], int] = {}
            ordered: List[Tuple[float,float,float]] = []
            for rgb in doc_colors:
                k = (round(rgb[0],5), round(rgb[1],5), round(rgb[2],5))
                if k not in key_map:
                    key_map[k] = len(ordered); ordered.append(k)
            layers = max(1, len(ordered))
            step = (LAYER_SPAN_MAX / max(1, layers-1)) if layers > 1 else 0.0
            per_obj_extra_front = [step * key_map[(round(c[0],5),round(c[1],5),round(c[2],5))] for c in doc_colors]
        else:
            step = LAYER_SPAN_MAX / max(1, len(raw_meshes)-1)
            per_obj_extra_front = [i*step for i in range(len(raw_meshes))]

    # Materials (dedupe by color)
    cap_cache: Dict[Tuple[int,int,int], Any]  = {}
    side_cache: Dict[Tuple[int,int,int], Any] = {}

    def rgb_to_key(rgb):
        return (int(round(rgb[0]*255)), int(round(rgb[1]*255)), int(round(rgb[2]*255)))

    built = []
    for idx, obj in enumerate(raw_meshes):
        front_rgb = doc_colors[idx]
        side_rgb  = side_color_from_front(front_rgb, SIDE_BRIGHTNESS)

        cap_key  = rgb_to_key(front_rgb)
        side_key = rgb_to_key(side_rgb)

        cap_mat  = cap_cache.get(cap_key)
        if cap_mat is None:
            cap_mat = mat_emissive(f"cap_front_hex_{cap_key}", front_rgb)  # name includes color hint
            cap_cache[cap_key] = cap_mat

        side_mat = side_cache.get(side_key)
        if side_mat is None:
            side_mat = mat_principled(f"side_back_{side_key}", side_rgb)
            side_cache[side_key] = side_mat

        assign_slots(obj, [cap_mat, side_mat])

        anchor_back_to_zero_and_set_thickness(obj, DEPTH + per_obj_extra_front[idx], f"path[{idx}]")
        classify_cap_vs_side(obj, cap_slot_idx=0, side_slot_idx=1, tol_cos=0.92)
        weighted_normals_caps_flat(obj)
        triangulate(obj)

        if col not in obj.users_collection:
            col.objects.link(obj)
        built.append(obj)

    # Group
    root = bpy.data.objects.new("ExpLogoRoot", None)
    root.empty_display_type = 'PLAIN_AXES'
    col.objects.link(root)
    for o in built: o.parent = root

    # Final recenter (before orientation bake)
    recenter_to_origin(built)

    # --- NEW: Bake the pre-rotation into mesh geometry so runtime stays correct ---
    bake_rotation(built, PRE_ROT_X, PRE_ROT_Y, PRE_ROT_Z)   # NEW
    root.rotation_euler = (0.0, 0.0, 0.0)                   # NEW ensure node has no extra rotation
    root.location = (0.0, 0.0, 0.0)

    # Export GLB
    out_path = OUT_PATH or os.path.join(os.getcwd(), f"exp-{os.path.splitext(os.path.basename(SVG_PATH))[0]}.glb")
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    select_only([root] + [c for c in root.children_recursive])
    try:
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format='GLB',
            use_selection=True,
            export_yup=True,
            export_apply=True,
            export_texcoords=True,
            export_normals=True,
            export_materials='EXPORT',
            export_cameras=False,
            export_lights=False,
            export_animations=False,
        )
    except TypeError:
        kw = dict(
            filepath=out_path, export_format='GLB', use_selection=True,
            export_yup=True, export_texcoords=True, export_normals=True,
            export_materials='EXPORT', export_cameras=False,
            export_lights=False, export_animations=False,
        )
        kw["export_apply_modifiers"] = True
        bpy.ops.export_scene.gltf(**kw)

    print("Wrote", out_path)

def main():
    build(OUT_PATH)

if __name__ == "__main__":
    main()
