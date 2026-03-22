# pyright: reportMissingImports=false, reportMissingModuleSource=false
# scripts/bake_skills_coins.py
# Blender 3.6+ / 4.x

# ---------------------------------------------------------------
#  Skills Coin Baker (geometry-anchored, normal-based caps, curve extrude)
# ---------------------------------------------------------------
# Guarantees:
# - Logo parts are built from CURVES using Curve.Extrude (clean caps),
#   then GEOMETRY-anchored: local back-cap == Z=0, local front == Z=D (exact)
# - Text follows the same path (curve → mesh → anchored) for consistency
# - Both groups are snapped in WORLD space so their back-caps kiss the coin face
# - Clean normals: caps flat, sides smooth (Weighted Normals)
# - Normal-based cap detection (robust to tiny Z drift)
# - Anti z-fighting with **bounded, color-group** front micro-layering
# - Safe glTF export on 4.x (option synonyms handled)
# ---------------------------------------------------------------

import json, math, os, re, sys, importlib
from typing import Any, Iterable, Tuple, List, Dict

# ---- Lazy Blender imports so editors don’t complain ----
bpy: Any = None
bmesh: Any = None
Vector: Any = None
try:
    bpy = importlib.import_module("bpy")
    bmesh = importlib.import_module("bmesh")
    _mathutils = importlib.import_module("mathutils")
    Vector = getattr(_mathutils, "Vector")
except Exception:
    pass  # Running outside Blender; runtime guard will stop execution.

# ---------------- paths ----------------
SCRIPT_DIR   = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.normpath(os.path.join(SCRIPT_DIR, ".."))

DEF_JSON = os.path.join(PROJECT_ROOT, "build/skills_desktop.json")
DEF_OUT  = os.path.join(PROJECT_ROOT, "src/assets/skills-glbs")
DEF_TTF  = os.path.join(PROJECT_ROOT, "src/assets/fonts/Focal-Medium-Web.ttf")

# ---------------- CLI ----------------
argv = sys.argv
argv = argv[argv.index("--")+1:] if "--" in argv else []

def arg(flag, default=None, cast=str):
    if flag in argv:
        i = argv.index(flag)
        if i + 1 < len(argv):
            try:
                return cast(argv[i+1])
            except Exception:
                pass
    return default

JSON_PATH = arg("--data", DEF_JSON, str)
OUT_DIR   = arg("--out",  DEF_OUT,  str)
HEX_SIZE  = arg("--hex-size", 59.0, float)
FONT_PATH = arg("--font", DEF_TTF, str)

# ---------------- Constants (keep in sync with SkillsCoin.jsx) ----------------
COIN_SCALE          = 0.9
BORDER_THICKNESS    = 0.1
RIM_DEPTH_FACTOR    = 0.15
FACE_DEPTH_FACTOR   = 0.04
BEVEL_SEGMENTS      = 2
BEVEL_SIZE_FACTOR   = 0.02
TEXT_BEVEL_SEGMENTS = 0     # crisp text (avoid marshmallow)
TEXT_BEVEL_DEPTH_K  = 0.0

# Master depth constant (applies to BOTH logo and text)
EXTRUDE_DEPTH_K = 1.0

# Shim between face and back-caps (keep 0.0 for truly flush)
SHIM_FACE_Z   = 0.0
EPS_FACE      = 1e-5

AUTO_SMOOTH_ANGLE_DEG = 180.0

# ------------- Anti z-fighting (logo only) -------------
# Keep back plane at 0. Nudge ONLY the front by a tiny amount.
# New approach: bounded total span across entire logo (not accumulating per path),
# and layers are assigned **by color group** so same-colored parts stay flush.
ENABLE_FRONT_LAYERING        = True
LAYER_GROUP_BY_COLOR         = True
LAYER_MAX_SPAN_FRAC_OF_D     = 0.005   # ≤0.5% of D across all layers
LAYER_MAX_SPAN_ABS           = 0.05    # and never exceed 0.05 world units in total

# ---------------- Color fallback (only if JSON lacks colorHex) ----------------
COLOR_MAP_FALLBACK = {
    "cyan":        (0.027, 0.776, 0.980),
    "cyanLight":   (0.0,   0.898, 1.0  ),
    "cyanDeep":    (0.0,   0.720, 0.831),
    "cyanMint":    (0.369, 0.918, 0.831),
    "cyanShade":   (0.0,   0.427, 0.502),
    "cyanRich":    (0.0,   0.592, 0.655),
    "cyanMidnight":(0.0,   0.306, 0.408),
    "cyanPeacock": (0.0,   0.294, 0.431),
    "cyanLagoon":  (0.0,   0.486, 0.569),
    "cyanElectric":(0.0,   0.788, 1.0  ),
    "blue":        (0.0,   0.0,   1.0  ),
    "royalBlue":   (0.255, 0.412, 0.882),
    "cornflowerBlue": (0.392, 0.584, 0.925),
    "sapphire":    (0.059, 0.322, 0.729),
    "ultramarine": (0.247, 0.0,   1.0  ),
    "cerulean":    (0.0,   0.482, 0.655),
    "cobalt":      (0.0,   0.278, 0.671),
    "azure":       (0.0,   0.498, 1.0  ),
    "persianBlue": (0.110, 0.224, 0.733),
    "denim":       (0.082, 0.376, 0.741),
    "midnightBlue":(0.098, 0.098, 0.439),
    "electricBlue":(0.024, 0.322, 1.0  ),
    "purple":      (0.6,   0.2,   1.0  ),
    "indigo":      (0.294, 0.0,   0.510),
    "slateBlue":   (0.416, 0.353, 0.804),
    "mediumSlateBlue": (0.482, 0.408, 0.933),
    "amethyst":    (0.6,   0.4,   0.8  ),
    "periwinkle":  (0.8,   0.8,   1.0  ),
    "lavender":    (0.902, 0.902, 0.980),
    "magenta":     (1.0,   0.082, 0.576),
    "plum":        (0.607, 0.125, 0.341),
    "gold":        (1.0,   0.667, 0.020),
    "orange":      (1.0,   0.647, 0.0  ),
    "coral":       (1.0,   0.325, 0.0  ),
    "red":         (1.0,   0.0,   0.0  ),
    "teal":        (0.0,   0.502, 0.502),
    "mintCream":   (0.961, 1.0,   0.980),
    "peach":       (1.0,   0.820, 0.702),
    "slateGray":   (0.439, 0.502, 0.565),
}

def require_blender():
    if bpy is None or bmesh is None or Vector is None:
        raise RuntimeError("This script must be run from Blender's Python (bpy).")

# ---------------- Util helpers ----------------
def ensure_dir(p): os.makedirs(p, exist_ok=True)

def clean_scene():
    require_blender()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # pick any available engine
    try:
        engine_prop = bpy.context.scene.render.bl_rna.properties['engine']
        engines = {item.identifier for item in engine_prop.enum_items}
    except Exception:
        engines = set()
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT", "CYCLES", "BLENDER_WORKBENCH"):
        if eng in engines:
            bpy.context.scene.render.engine = eng
            break
    # Ensure SVG importer is enabled (works in headless)
    try:
        if "io_curve_svg" not in bpy.context.preferences.addons:
            bpy.ops.preferences.addon_enable(module="io_curve_svg")
    except Exception as e:
        print("[warn] Could not enable io_curve_svg add-on:", e)

def new_collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col

def select_only(objs: Iterable[Any]):
    bpy.ops.object.select_all(action='DESELECT')
    lst = [o for o in objs if o]
    for o in lst:
        o.select_set(True)
    bpy.context.view_layer.objects.active = lst[-1] if lst else None

def triangulate(obj):
    if not obj or obj.type != "MESH": return
    select_only([obj])
    m = obj.modifiers.new(name="Triangulate", type="TRIANGULATE")
    bpy.ops.object.modifier_apply(modifier=m.name)

def set_auto_smooth(obj, angle_deg: float):
    """Enable Auto Smooth regardless of Blender version."""
    if not obj or obj.type != "MESH":
        return
    ang = math.radians(angle_deg)
    me = obj.data
    if hasattr(me, "use_auto_smooth"):  # ≤3.6
        me.use_auto_smooth = True
        if hasattr(me, "auto_smooth_angle"):
            me.auto_smooth_angle = ang
        return
    # 4.x operator
    select_only([obj])
    try:
        bpy.ops.object.shade_auto_smooth(angle=ang)
    except Exception as e:
        print("[warn] shade_auto_smooth unavailable:", e)

def shade_smooth(obj):
    if not obj or obj.type != "MESH": return
    select_only([obj])
    bpy.ops.object.shade_smooth()
    set_auto_smooth(obj, AUTO_SMOOTH_ANGLE_DEG)

def enum_set(obj, prop, preferred_values):
    try:
        pr = obj.bl_rna.properties[prop]
        allowed = {item.identifier for item in pr.enum_items}
    except Exception:
        return False
    for val in preferred_values:
        if val in allowed:
            setattr(obj, prop, val); return True
    return False

def bool_set(obj, prop, value):
    try:
        if hasattr(obj, prop):
            setattr(obj, prop, bool(value)); return True
    except Exception:
        pass
    return False

def add_material_principled(name, base_color, metallic=0.8, rough=0.25, alpha=1.0,
                            emissive=(0,0,0), emissive_strength=0.0, blend=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    princ = nt.nodes.new("ShaderNodeBsdfPrincipled")
    princ.inputs["Base Color"].default_value = (*base_color, alpha)
    princ.inputs["Metallic"].default_value   = metallic
    princ.inputs["Roughness"].default_value  = rough
    if "Emission" in princ.inputs:
        princ.inputs["Emission"].default_value = (*emissive, 1.0)
    if "Emission Strength" in princ.inputs:
        princ.inputs["Emission Strength"].default_value = emissive_strength
    nt.links.new(princ.outputs["BSDF"], out.inputs["Surface"])
    if blend and alpha < 1.0:
        enum_set(mat, "blend_method", ("BLEND", "HASHED", "CLIP", "OPAQUE"))
        enum_set(mat, "shadow_method", ("HASHED", "CLIP", "OPAQUE", "NONE"))
        enum_set(mat, "shadow_mode",   ("HASHED", "CLIP", "OPAQUE", "NONE"))
        bool_set(mat, "use_backface_culling", False)
        bool_set(mat, "show_transparent_back", True)
    return mat

def add_material_unlit_emission(name, color_rgb=(1,1,1), alpha=1.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    out  = nt.nodes.new("ShaderNodeOutputMaterial")
    emis = nt.nodes.new("ShaderNodeEmission")
    emis.inputs["Color"].default_value    = (*color_rgb, 1.0)
    emis.inputs["Strength"].default_value = 1.0
    nt.links.new(emis.outputs["Emission"], out.inputs["Surface"])
    if alpha < 1.0:
        enum_set(mat, "blend_method", ("BLEND", "HASHED", "CLIP", "OPAQUE"))
        enum_set(mat, "shadow_method", ("HASHED", "CLIP", "OPAQUE", "NONE"))
        enum_set(mat, "shadow_mode",   ("HASHED", "CLIP", "OPAQUE", "NONE"))
        bool_set(mat, "use_backface_culling", False)
        bool_set(mat, "show_transparent_back", True)
    return mat

def add_ngon_cylinder(name, sides, radius, depth):
    bpy.ops.mesh.primitive_circle_add(vertices=sides, radius=radius, fill_type='NGON', location=(0,0,0))
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.extrude_region_shrink_fatten(TRANSFORM_OT_shrink_fatten={"value":0})
    bpy.ops.transform.translate(value=(0,0,depth))
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.location.z -= depth/2.0  # center on Z
    return obj

def boolean_difference(target, cutter):
    mod = target.modifiers.new(name="Boolean", type='BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver    = 'FAST'
    mod.object    = cutter
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)

def assign_material_slots(obj, materials: Iterable[Any]):
    obj.data.materials.clear()
    for m in materials:
        obj.data.materials.append(m)

def objects_world_bbox(objs: Iterable[Any]) -> Tuple[Any, Any, Any]:
    mins = Vector((1e10,1e10,1e10))
    maxs = Vector((-1e10,-1e10,-1e10))
    for o in objs:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            mins.x = min(mins.x, wc.x); mins.y = min(mins.y, wc.y); mins.z = min(mins.z, wc.z)
            maxs.x = max(maxs.x, wc.x); maxs.y = max(maxs.y, wc.y); maxs.z = max(maxs.z, wc.z)
    size = maxs - mins
    return mins, maxs, size

def recenter_to_origin(objs: Iterable[Any]):
    mins, maxs, _ = objects_world_bbox(objs)
    center = (mins + maxs) * 0.5
    for o in objs:
        o.location = (o.location.x - center.x, o.location.y - center.y, o.location.z - center.z)

def world_z_extents(objs: Iterable[Any]) -> Tuple[float, float]:
    zmin = 1e10; zmax = -1e10
    for o in objs:
        for c in o.bound_box:
            wc = o.matrix_world @ Vector(c)
            zmin = min(zmin, wc.z); zmax = max(zmax, wc.z)
    return float(zmin), float(zmax)

# ----------------------------
# Z-placement helpers (world)
# ----------------------------
def world_z_bounds_by_vertices(objs: Iterable[Any]) -> Tuple[float, float]:
    """Robust world Z extents (uses evaluated mesh vertices)."""
    import math
    z_min = math.inf
    z_max = -math.inf
    for ob in objs:
        me = ob.to_mesh()
        mw = ob.matrix_world
        for v in me.vertices:
            z = (mw @ v.co).z
            if z < z_min: z_min = z
            if z > z_max: z_max = z
        ob.to_mesh_clear()
    if z_min is math.inf:
        z_min, z_max = 0.0, 0.0
    return float(z_min), float(z_max)

def snap_group_back_to_z(objs: Iterable[Any], target_back_z: float) -> Tuple[float,float,float]:
    """
    Translate all objs along +Z so the union's BACK (min Z) == target_back_z.
    Returns (back_before, front_before, delta).
    """
    back, front = world_z_bounds_by_vertices(objs)
    delta = target_back_z - back
    if abs(delta) > EPS_FACE:
        for ob in objs:
            ob.location.z += delta
    return back, front, delta

def apply_xforms(objs: Iterable[Any], *, apply_location=False, apply_rotation=True, apply_scale=True):
    """Apply transforms to selection. Location is False by default to keep local Z=0 back plane."""
    objs = [o for o in objs if o]
    if not objs: return
    for ob in objs: ob.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    try:
        bpy.ops.object.transform_apply(location=bool(apply_location),
                                       rotation=bool(apply_rotation),
                                       scale=bool(apply_scale))
    finally:
        for ob in objs: ob.select_set(False)

# ---------- Geometry helpers ----------
def mesh_normals_face_up(obj: Any):
    """Make all faces consistent and overall +Z; run BEFORE extrude/convert when object is still 2D."""
    if not obj: return
    if obj.type == 'MESH':
        select_only([obj]); bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.normals_make_consistent(inside=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        return
    if obj.type == 'CURVE':
        obj.data.dimensions = '2D'
        obj.data.fill_mode  = 'BOTH'

def apply_weighted_normals(obj: Any):
    """Caps flat, sides smooth; apply Weighted Normals. Works in 3.6 and 4.x."""
    if not obj or obj.type != "MESH":
        return

    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    zs = [v.co.z for v in bm.verts] or [0.0, 0.0]
    zmin, zmax = (min(zs), max(zs))
    eps = max((zmax - zmin) * 0.2, 1e-6)
    low, high = zmin + eps, zmax - eps

    for f in bm.faces:
        zc = sum(v.co.z for v in f.verts) / len(f.verts)
        f.smooth = not (zc <= low or zc >= high)
    bm.to_mesh(me); bm.free()

    set_auto_smooth(obj, AUTO_SMOOTH_ANGLE_DEG)

    select_only([obj])
    try:
        wn = obj.modifiers.new(name="WeightedNormals", type='WEIGHTED_NORMAL')
        try: wn.keep_sharp = True
        except: pass
        try: wn.mode = 'FACE_AREA'
        except: pass
        try: wn.weight = 50
        except: pass
        bpy.ops.object.modifier_apply(modifier=wn.name)
    except Exception as e:
        print("[warn] Weighted Normal modifier not applied:", e)

def geom_anchor_and_force_thickness(obj: Any, target_thickness: float, label: str):
    """
    Geometry-level fix:
    - Move all vertices so the mesh's back cap is at local Z=0
    - Scale vertex Z so thickness equals target_thickness
    - Zero object.location.z (we'll place via snapper)
    """
    if not obj or obj.type != "MESH":
        return
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    if not bm.verts:
        bm.free(); return

    # Measure current Z span in LOCAL space
    zvals = [v.co.z for v in bm.verts]
    zmin = min(zvals); zmax = max(zvals)
    current = max(zmax - zmin, 1e-12)

    # Translate verts so back cap = 0
    if abs(zmin) > 1e-9:
        dz = -zmin
        for v in bm.verts: v.co.z += dz
        zmax += dz; zmin = 0.0

    # Scale front to match target thickness
    if abs(current - target_thickness) > 1e-6:
        s = target_thickness / current
        for v in bm.verts: v.co.z *= s
        print(f"  [fix] {label}: thickness {current:.6f} → {target_thickness:.6f} (geom Z×={s:.6f})")

    bm.to_mesh(me); bm.free()
    me.update()
    obj.location.z = 0.0  # local Z offset cleared

# --------- Cap assignment (normal-based, robust) ----------
def assign_caps_sides_by_normal(obj: Any, mat_front_idx: int, mat_side_idx: int, mat_back_idx: int=None,
                                tol_cos: float = 0.9):
    """
    Classify faces by the angle of their *face normal*:
      - dot(n, +Z) >= tol_cos  → front cap
      - dot(n, -Z) >= tol_cos  → back cap
      - else                   → side
    """
    if not obj or obj.type != 'MESH': return
    me = obj.data
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    z_plus  = Vector((0.0, 0.0, 1.0))
    z_minus = Vector((0.0, 0.0, -1.0))
    for f in bm.faces:
        n = f.normal
        if n.dot(z_plus) >= tol_cos:
            f.material_index = mat_front_idx
        elif n.dot(z_minus) >= tol_cos:
            f.material_index = (mat_back_idx if mat_back_idx is not None else mat_side_idx)
        else:
            f.material_index = mat_side_idx
    bm.to_mesh(me); bm.free()

# ------------- Color parsing helpers -------------
HEX_SVG_RE = re.compile(r"#([0-9a-fA-F]{3,8})")
RGB_RE     = re.compile(r"rgb\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)")
RGBA_RE    = re.compile(r"rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)")

def _hex_to_rgb01(h: str):
    h = h.strip()
    if len(h) == 3:
        r, g, b = (int(h[i]*2, 16) for i in range(3))
    elif len(h) in (6, 8):
        r = int(h[0:2], 16); g = int(h[2:4], 16); b = int(h[4:6], 16)
    else:
        return (1.0, 1.0, 1.0)
    return (r/255.0, g/255.0, b/255.0)

def css_color_to_rgb01(s: str):
    if not s:
        return None
    s = s.strip()
    if s.lower() in ("none", "transparent"):
        return None

    m = HEX_SVG_RE.search(s)
    if m:
        return _hex_to_rgb01(m.group(1))

    m = RGB_RE.search(s)
    if m:
        return (
            float(m.group(1)) / 255.0,
            float(m.group(2)) / 255.0,
            float(m.group(3)) / 255.0,
        )

    m = RGBA_RE.search(s)
    if m:
        return (
            float(m.group(1)) / 255.0,
            float(m.group(2)) / 255.0,
            float(m.group(3)) / 255.0,
        )

    NAMED = {"black": (0, 0, 0), "white": (1, 1, 1), "silver": (0.75, 0.75, 0.75)}
    return NAMED.get(s.lower(), (1.0, 1.0, 1.0))

SVG_SHAPE_TAGS = ("path","rect","circle","ellipse","polygon","polyline")

def parse_svg_fills_with_css(svg_path: str):
    """Returns (fills_list_in_doc_order, dominant_rgb_or_white)."""
    try:
        import xml.etree.ElementTree as ET
        tree = ET.parse(svg_path)
    except Exception:
        return [], (1.0,1.0,1.0)

    root = tree.getroot()
    css_texts: List[str] = []
    for node in root.iter():
        if node.tag.split('}')[-1].lower() == "style" and node.text:
            css_texts.append(node.text)

    CSS_CLASS_FILL_RE = re.compile(r"\.([A-Za-z0-9_-]+)\s*\{[^}]*?fill\s*:\s*([^;}]*)", re.IGNORECASE|re.S)
    CSS_ID_FILL_RE    = re.compile(r"#([A-Za-z0-9_-]+)\s*\{[^}]*?fill\s*:\s*([^;}]*)", re.IGNORECASE|re.S)

    class_fill_map, id_fill_map = {}, {}
    for css in (re.sub(r"/\*.*?\*/", "", c, flags=re.S) for c in css_texts):
        for m in CSS_CLASS_FILL_RE.finditer(css):
            cls = m.group(1)
            col = css_color_to_rgb01(m.group(2))
            if col is not None: class_fill_map[cls] = col
        for m in CSS_ID_FILL_RE.finditer(css):
            cid = m.group(1)
            col = css_color_to_rgb01(m.group(2))
            if col is not None: id_fill_map[cid] = col

    parent: Dict[Any, Any] = {}
    for p in root.iter():
        for c in p:
            parent[c] = p

    def pick(cand):
        if not cand: return None
        if isinstance(cand, tuple): return cand
        s = str(cand)
        if s.startswith("url("): return None
        return css_color_to_rgb01(s)

    def resolve_fill(el):
        style = el.get("style")
        inline_fill, inline_stroke = None, None
        if style:
            for part in style.split(";"):
                if ":" not in part: continue
                k, v = part.split(":", 1)
                k = k.strip().lower(); v = v.strip()
                if k == "fill":   inline_fill = v
                if k == "stroke": inline_stroke = v
        attr_fill = el.get("fill"); attr_stroke = el.get("stroke")

        cls_fill = None
        classes = (el.get("class") or "").strip().split()
        for cls in classes:
            if cls in class_fill_map: cls_fill = class_fill_map[cls]; break
        id_fill = id_fill_map.get(el.get("id") or "", None)

        fill = pick(inline_fill) or pick(attr_fill) or pick(cls_fill) or pick(id_fill)

        cur = el
        while fill is None and cur in parent:
            cur = parent[cur]
            inherited = None
            st = cur.get("style")
            if st:
                for part in st.split(";"):
                    if ":" not in part: continue
                    k, v = part.split(":", 1)
                    if k.strip().lower() == "fill": inherited = v.strip(); break
            fill = pick(inherited) or pick(cur.get("fill"))
        if fill is None:
            fill = pick(inline_stroke) or pick(attr_stroke)
        return fill

    SHAPE_TAGS = {"path","rect","circle","ellipse","polygon","polyline"}
    fills, counts = [], {}
    for el in root.iter():
        tag = el.tag.split('}')[-1].lower()
        if tag not in SHAPE_TAGS: continue
        c = resolve_fill(el)
        fills.append(c)
        if c is not None: counts[c] = counts.get(c, 0) + 1

    dominant = max(counts.items(), key=lambda kv: kv[1])[0] if counts else (1.0,1.0,1.0)
    return fills, dominant

# ------------- SVG import helpers -------------
def import_svg_as_curves(svg_path: str) -> List[Any]:
    """Return imported objects (mostly CURVE), preserving creation order."""
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=svg_path)
    imported = [o for o in bpy.data.objects if o not in before]
    # Normalize transforms but keep curve properties (stroke width already mapped to bevel)
    for o in imported:
        o.location = (0,0,0); o.rotation_euler = (0,0,0); o.scale = (1,1,1)
        if o.type == 'CURVE':
            o.data.dimensions = '2D'
            o.data.fill_mode  = 'BOTH'
    return imported

def curves_to_meshes_with_extrude(objs: List[Any], thickness: float) -> List[Any]:
    """
    For each CURVE: set data.extrude to 'thickness' (Blender extrudes symmetrically),
    convert to MESH, and ensure normals are consistent.
    Non-curve objects are converted directly if needed.
    """
    meshes: List[Any] = []
    for o in objs:
        if o.type == 'CURVE':
            o.data.dimensions = '2D'
            o.data.fill_mode  = 'BOTH'
            try:
                # Curve.extrude is symmetric about the curve plane.
                o.data.extrude = thickness
            except Exception:
                pass
            select_only([o]); bpy.ops.object.convert(target='MESH')
            om = bpy.context.active_object
        else:
            select_only([o]); bpy.ops.object.convert(target='MESH')
            om = bpy.context.active_object

        if om and om.type == 'MESH':
            # Consistent normals for the planar caps
            select_only([om]); bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode='OBJECT')
            meshes.append(om)
    return meshes

# ------------- Convenience -------------
def hex_to_slug(s: str): return "".join(ch.lower() if ch.isalnum() else "-" for ch in s).strip("-")

def export_gltf_safe(**kw):
    kw.pop("export_colors", None)
    try:
        return bpy.ops.export_scene.gltf(**kw)
    except TypeError as e:
        s = str(e)
        if 'keyword "export_apply"' in s:
            val = kw.pop("export_apply", None)
            if val is not None:
                kw["export_apply_modifiers"] = bool(val)
            return bpy.ops.export_scene.gltf(**kw)
        m = re.search(r'keyword "([^"]+)" unrecognized', s)
        if m:
            bad = m.group(1)
            print(f"[warn] Removing unsupported glTF option: {bad}")
            kw.pop(bad, None)
            return bpy.ops.export_scene.gltf(**kw)
        raise

# ---------------- Build one coin ----------------
def build_coin(coin, col):
    """
    coin dict contains:
      title, logoPath, logoSideBrightness, logoSizeFactor,
      logoYFactor, logoZOffset, extrudeFactor, textSize?, colorHex?/color?
    """
    title = coin["title"]
    svg = coin["logoPath"] if os.path.isabs(coin["logoPath"]) else os.path.join(PROJECT_ROOT, coin["logoPath"])

    side_bright = float(coin["logoSideBrightness"])
    size_factor = float(coin["logoSizeFactor"])
    y_factor    = float(coin["logoYFactor"])
    z_offset    = float(coin["logoZOffset"])
    extrude_k   = float(coin["extrudeFactor"])
    text_size   = coin.get("textSize", None)

    # Coin color
    base_rgb = None
    if "colorHex" in coin and coin["colorHex"]:
        s = coin["colorHex"].strip().lstrip("#")
        r = int(s[0:2],16)/255.0; g = int(s[2:4],16)/255.0; b = int(s[4:6],16)/255.0
        base_rgb = (r,g,b)
    if base_rgb is None and "color" in coin and coin["color"]:
        base_rgb = COLOR_MAP_FALLBACK.get(coin["color"], COLOR_MAP_FALLBACK.get("purple"))
    if base_rgb is None:
        base_rgb = COLOR_MAP_FALLBACK.get("purple")

    # Dimensions
    outerR    = HEX_SIZE * COIN_SCALE
    innerR    = outerR * (1 - BORDER_THICKNESS)
    rimDepth  = HEX_SIZE * RIM_DEPTH_FACTOR
    faceDepth = HEX_SIZE * FACE_DEPTH_FACTOR
    bevelSize = HEX_SIZE * BEVEL_SIZE_FACTOR

    # Master thickness used by BOTH logo and text
    depth_D = faceDepth * extrude_k * EXTRUDE_DEPTH_K

    # --- Materials
    mat_coin = add_material_principled(
        "coin_body",
        base_color=base_rgb, metallic=0.8, rough=0.25,
        alpha=0.66, emissive=(0.27,0.13,0.0), emissive_strength=0.3, blend=True
    )
    side_emissive_strength = 0.20 + side_bright * 1.20
    mat_logo_side = add_material_principled(
        "logo_side",
        base_color=(1,1,1), metallic=0.5, rough=0.2,
        alpha=1.0, emissive=(1,1,1), emissive_strength=side_emissive_strength
    )

    # --- Rim (outer minus inner)
    outer = add_ngon_cylinder("rim_outer", 6, outerR, rimDepth)
    inner = add_ngon_cylinder("rim_inner", 6, innerR, rimDepth + 0.001)
    if col not in outer.users_collection: col.objects.link(outer)
    if col not in inner.users_collection: col.objects.link(inner)
    boolean_difference(outer, inner)
    bpy.data.objects.remove(inner, do_unlink=True)
    bev = outer.modifiers.new(name="Bevel", type='BEVEL')
    bev.width = bevelSize; bev.segments = BEVEL_SEGMENTS
    bpy.context.view_layer.objects.active = outer
    bpy.ops.object.modifier_apply(modifier=bev.name)
    outer.data.materials.append(mat_coin)

    # --- Face slab
    face = add_ngon_cylinder("face", 6, innerR, faceDepth)
    face.location.z = face.location.z - rimDepth/2 + (rimDepth - faceDepth)
    if col not in face.users_collection: col.objects.link(face)
    face.data.materials.append(mat_coin)

    # Rotate to flat‑topped hex
    rot30 = math.radians(30.0)
    outer.rotation_euler.z += rot30
    face.rotation_euler.z  += rot30

    # Coin face front Z (world)
    fz0, fz1 = world_z_extents([face])
    face_top_z = fz1

    # --- Import SVG → CURVES (doc order) ---
    if not os.path.exists(svg):
        raise FileNotFoundError(f"Logo SVG not found: {svg}")

    imported = import_svg_as_curves(svg)

    # Extract fills (CSS-aware) for cap colors
    fills_list, dominant_color = parse_svg_fills_with_css(svg)

    # --- Convert curves → MESHES via Curve.Extrude (clean caps) ---
    meshes = curves_to_meshes_with_extrude(imported, thickness=depth_D)

    # --- Scale/center in XY to fit coin ---
    _, _, size = objects_world_bbox(meshes)
    max_xy = max(size.x, size.y)
    target = outerR * size_factor
    if max_xy > 1e-6:
        s = target / max_xy
        for o in meshes:
            o.scale = (s, s, 1.0)
        bpy.context.view_layer.update()
    recenter_to_origin(meshes)

    # ---- Prepare color list in doc order (for grouping + materials) ----
    doc_colors: List[Tuple[float,float,float]] = []
    for i in range(len(meshes)):
        c = fills_list[i] if i < len(fills_list) else dominant_color
        doc_colors.append(c or (1.0,1.0,1.0))

    # --- Compute bounded front-layering plan ---
    if ENABLE_FRONT_LAYERING and len(meshes) > 1:
        total_span = min(LAYER_MAX_SPAN_ABS, depth_D * LAYER_MAX_SPAN_FRAC_OF_D)
        if LAYER_GROUP_BY_COLOR:
            # unique colors by first appearance
            color_to_layer: Dict[Tuple[float,float,float], int] = {}
            ordered_colors: List[Tuple[float,float,float]] = []
            for rgb in doc_colors:
                key = (round(float(rgb[0]),5), round(float(rgb[1]),5), round(float(rgb[2]),5))
                if key not in color_to_layer:
                    color_to_layer[key] = len(ordered_colors)
                    ordered_colors.append(key)
            layers_count = max(1, len(ordered_colors))
            step = (total_span / max(1, layers_count - 1)) if layers_count > 1 else 0.0
            per_obj_extra_front: List[float] = []
            for rgb in doc_colors:
                key = (round(float(rgb[0]),5), round(float(rgb[1]),5), round(float(rgb[2]),5))
                per_obj_extra_front.append(step * color_to_layer[key])
        else:
            step = total_span / max(1, len(meshes)-1)
            per_obj_extra_front = [i * step for i in range(len(meshes))]
    else:
        per_obj_extra_front = [0.0 for _ in meshes]

    # --- Anchor geometry, set materials, shade ---
    logo_meshes: List[Any] = []
    cap_mat_cache: Dict[Tuple[float,float,float], Any] = {}

    for idx, o in enumerate(meshes):
        # Anchor + set bounded micro front offset (keeps back at Z=0)
        per_thickness = depth_D + per_obj_extra_front[idx]
        geom_anchor_and_force_thickness(o, per_thickness, f"logo[{idx}]")

        # Materials from SVG (fallback to dominant)
        col_rgb = doc_colors[idx]
        col_key = (round(col_rgb[0],5), round(col_rgb[1],5), round(col_rgb[2],5))
        cap_mat = cap_mat_cache.get(col_key)
        if cap_mat is None:
            cap_mat = add_material_unlit_emission(f"logo_cap_{len(cap_mat_cache)}", color_rgb=col_rgb, alpha=1.0)
            cap_mat_cache[col_key] = cap_mat

        assign_material_slots(o, [cap_mat, mat_logo_side, cap_mat])
        assign_caps_sides_by_normal(o, mat_front_idx=0, mat_side_idx=1, mat_back_idx=2)

        triangulate(o)
        apply_weighted_normals(o)

        logo_meshes.append(o)

    # Group & initial placement (Y only)
    logo_root = bpy.data.objects.new("LogoRoot", None)
    logo_root.empty_display_type = 'PLAIN_AXES'
    col.objects.link(logo_root)
    for o in logo_meshes:
        o.parent = logo_root
        o.location.z = 0.0
    logo_root.location = (0.0, outerR * y_factor, 0.0)

    # Apply rot/scale first (so snapping uses final geometry extents)
    apply_xforms(logo_meshes, apply_location=False, apply_rotation=True, apply_scale=True)

    # ---- SNAP LOGO BACK TO FACE FRONT (WORLD) ----
    lb, lf, ldz = snap_group_back_to_z(logo_meshes, face_top_z + z_offset + SHIM_FACE_Z)

    # --- Text: curve → mesh → fit XY → anchored (same robust path) ---
    def load_font_or_default(path_like):
        if path_like and os.path.exists(path_like):
            ext = os.path.splitext(path_like)[1].lower()
            if ext in (".ttf", ".otf"):
                return bpy.data.fonts.load(path_like)
            if ext == ".json":
                raise RuntimeError("Three.js JSON font passed; Blender needs a .ttf/.otf.")
        return bpy.data.fonts.get("Bfont")

    f = load_font_or_default(FONT_PATH)
    if not f:
        raise RuntimeError("No valid font available; pass a .ttf/.otf with --font")

    text_curve = bpy.data.curves.new(name="coin_text_curve", type='FONT')
    text_curve.body = title
    text_curve.font = f
    text_curve.align_x = 'CENTER'
    text_curve.align_y = 'CENTER'
    text_curve.extrude = 0.0
    text_curve.bevel_depth = HEX_SIZE * (BEVEL_SIZE_FACTOR * TEXT_BEVEL_DEPTH_K)
    text_curve.bevel_resolution = TEXT_BEVEL_SEGMENTS

    text_obj_curve = bpy.data.objects.new("TextCurve", text_curve)
    col.objects.link(text_obj_curve)

    # Convert FONT→CURVE (2D)→MESH and fit height (X/Y only)
    select_only([text_obj_curve]); bpy.ops.object.convert(target='CURVE')
    curve2d = bpy.context.active_object
    curve2d.data.dimensions = '2D'; curve2d.data.fill_mode = 'BOTH'
    try:
        curve2d.data.extrude = depth_D
    except Exception:
        pass
    select_only([curve2d]); bpy.ops.object.convert(target='MESH')
    text_obj = bpy.context.active_object

    # Fit target height
    default_text_size = outerR * 0.16
    tsize_target = float(text_size) if (text_size is not None) else default_text_size
    bb = text_obj.bound_box
    min_y = min(co[1] for co in bb); max_y = max(co[1] for co in bb)
    measured_h = max(max_y - min_y, 1e-6)
    fit = tsize_target / measured_h
    text_obj.scale[0] *= fit; text_obj.scale[1] *= fit
    bpy.context.view_layer.update()

    # Anchor thickness exactly D (no layering on text)
    geom_anchor_and_force_thickness(text_obj, depth_D, "text")

    mat_text_front = add_material_unlit_emission("text_front", (1,1,1), 1.0)
    mat_text_back  = add_material_unlit_emission("text_back",  (1,1,1), 1.0)
    mat_text_side  = add_material_principled("text_side", base_color=(0.6,0.6,0.6), metallic=0.2, rough=0.7)
    assign_material_slots(text_obj, [mat_text_front, mat_text_side, mat_text_back])
    assign_caps_sides_by_normal(text_obj, mat_front_idx=0, mat_side_idx=1, mat_back_idx=2)

    triangulate(text_obj)
    apply_weighted_normals(text_obj)

    # XY placement; Z will be snapped precisely
    text_obj.location = (0.0, -outerR * 0.45, 0.0)

    # Apply transforms before snapping text
    apply_xforms([text_obj], apply_location=False, apply_rotation=True, apply_scale=True)

    # ---- SNAP TEXT BACK TO FACE FRONT (WORLD) ----
    tb, tf, tdz = snap_group_back_to_z([text_obj], face_top_z + SHIM_FACE_Z)

    # --- Diagnostics (post-snap) ---
    part_back_z, part_front_z = [], []
    for _, o in enumerate(logo_meshes):
        pz0, pz1 = world_z_extents([o])
        part_back_z.append(pz0); part_front_z.append(pz1)
    lz0, lz1 = (min(part_back_z) if part_back_z else 0.0,
                max(part_front_z) if part_front_z else 0.0)
    tz0, tz1 = world_z_extents([text_obj])
    fz0, fz1 = world_z_extents([face])

    print(f"[{title}] depth_D={depth_D:.4f}  face_back={fz0:.4f}  face_front={fz1:.4f}")
    print(f"[{title}] logo_back={lz0:.4f}  logo_front={lz1:.4f}  (front-back={lz1-lz0:.4f})")
    print(f"[{title}] text_back={tz0:.4f}  text_front={tz1:.4f}  (front-back={tz1-tz0:.4f})")
    if part_back_z:
        back_min, back_max = min(part_back_z), max(part_back_z)
        print(f"[{title}] logo per-path back-cap Z: min={back_min:.6f} max={back_max:.6f} span={back_max-back_min:.6f}")
    print(f"[{title}] Δlogo_back_to_face_front={lz0 - fz1:.6f}  Δtext_back_to_face_front={tz0 - fz1:.6f}")

    # --- Final polish on coin shells (rim + face)
    for obj in [outer, face]:
        shade_smooth(obj)
        triangulate(obj)

    # Parent everything under a single root and pre-rotate for glTF Y-up
    root = bpy.data.objects.new(f"Coin_{title}", None)
    root.empty_display_type = 'PLAIN_AXES'
    col.objects.link(root)
    for obj in [outer, face, logo_root, text_obj]:
        obj.parent = root
    root.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    root.location = (0,0,0)
    return root

# ---------------- Main ----------------
def main():
    print(f"[config] data={JSON_PATH}")
    print(f"[config] out ={OUT_DIR}")
    print(f"[config] hex ={HEX_SIZE}")
    print(f"[config] font={FONT_PATH}")
    print(f"[config] master_depth_k={EXTRUDE_DEPTH_K} (applies to text + logo)")
    print(f"[config] anti_zfight_layering={'on' if ENABLE_FRONT_LAYERING else 'off'} "
          f"(bounded span ≤ {LAYER_MAX_SPAN_ABS:.3f} or {LAYER_MAX_SPAN_FRAC_OF_D*100:.2f}% of D, by color)")

    require_blender()
    if not os.path.exists(JSON_PATH):
        raise FileNotFoundError(f"JSON not found: {JSON_PATH}")
    ensure_dir(OUT_DIR)

    with open(JSON_PATH, "r") as f:
        data = json.load(f)
    coins = data.get("desktop") or data.get("coins") or []
    if not coins:
        raise RuntimeError("No coins found in JSON (expected a 'desktop' array).")

    for coin in coins:
        clean_scene()
        col = new_collection("Coin")
        root = build_coin(coin, col)
        slug = hex_to_slug(coin["title"])
        out_path = os.path.join(OUT_DIR, f"coin-{slug}.glb")

        # Select whole hierarchy (root + all children)
        select_only([root] + [c for c in root.children_recursive])
        export_gltf_safe(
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
        print("Wrote", out_path)

if __name__ == "__main__":
    main()
