"""Convert desktop C++/OpenGL campus.bin + textures into compact WebGL2 assets in client/desktop/."""
import json, math, os, shutil, struct, zlib
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

SRC_DIR = Path(r"C:\Users\wushuang\.gemini\antigravity\brain\ba26fd39-077a-4891-81c9-670d7dce47f0\scratch\desktop_src\source")
OUT_DIR = Path(r"C:\Users\wushuang\.gemini\antigravity\scratch\nenu-world\client\desktop")
OUT_DIR.mkdir(parents=True, exist_ok=True)


class LCG:
    def __init__(self, state=271828):
        self.state = state & 0xFFFFFFFF

    def rand(self):
        self.state = (self.state * 1664525 + 1013904223) & 0xFFFFFFFF
        return (self.state >> 8) / 16777216.0


def cross3(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def norm3(v):
    return math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2])


def unit3(v):
    l = norm3(v)
    return (v[0] / l, v[1] / l, v[2] / l) if l > 1e-8 else (0.0, 0.0, 1.0)


def build_foliage_mask():
    """Exact port of Garden::makeMasks() -> 512x512 RGBA PNG."""
    side = 512
    rng = LCG(271828)
    pixels = np.zeros((side, side, 4), dtype=np.uint8)

    def stroke(x, y, dx, dy, width, value, channel, shape):
        length = math.hypot(dx, dy)
        if length < 1e-6:
            return
        xlo = max(0, int((min(x, x + dx) - width) * side))
        xhi = min(side, int((max(x, x + dx) + width) * side) + 1)
        ylo = max(0, int((min(y, y + dy) - width) * side))
        yhi = min(side, int((max(y, y + dy) + width) * side) + 1)
        if xlo >= xhi or ylo >= yhi:
            return
        ii = (np.arange(xlo, xhi, dtype=np.float32) + 0.5) / side - x
        jj = (np.arange(ylo, yhi, dtype=np.float32) + 0.5) / side - y
        a, b = np.meshgrid(ii, jj)
        t = (a * dx + b * dy) / (length * length)
        valid = (t > 0.0) & (t < 1.0)
        if not np.any(valid):
            return
        s = (a * dy - b * dx) / (length * width)
        scale = 1.0 - t * 0.53
        lum = np.full_like(t, value)
        if shape == 1:
            t_c = np.clip(t, 0.0, 1.0)
            scale = np.power(4.0 * t_c * (1.0 - t_c), 0.82) * (1.13 - 0.34 * t_c)
            s = s + 0.15 * scale
            scale = scale * (0.97 + 0.03 * np.sin(93.0 * t_c))
            lum = lum * (0.78 + 0.22 * t_c + np.where(s > 0.0, 0.11, 0.0) + 0.20 * np.exp(-np.abs(s) * 30.0))
            lum = lum * (0.97 + 0.03 * np.cos((t_c - np.abs(s) * 0.077) * 56.0))
        elif shape == 2:
            t_c = np.clip(t, 0.0, 1.0)
            scale = np.power(1.0 - t_c, 0.68)
            s = s - dx * 4.0 * t_c * (1.0 - t_c) * 1.8
            lum = lum * (0.25 + 0.72 * t_c + np.where(s > 0.0, 0.10, 0.0))
        hit = valid & (np.abs(s) <= scale)
        sub = pixels[ylo:yhi, xlo:xhi]
        sub[hit, channel] = 255
        sub[hit, channel + 1] = np.clip(lum[hit] * 255.0, 0, 255).astype(np.uint8)

    stroke(0.5, 0.002, -0.035, 0.79, 0.009, 0.24, 0, 0)
    for k in range(6):
        for s_dir in (-1, 1):
            y = 0.065 + k * 0.126 + rng.rand() * 0.056
            x = 0.5 - 0.044 * y
            dx = s_dir * (0.37 - 0.031 * k + rng.rand() * 0.063)
            dy = 0.078 + 0.125 * rng.rand()
            stroke(x, y, dx * 0.81, dy * 0.81, 0.005, 0.29, 0, 0)
            stroke(x + dx * 0.17, y + dy * 0.17, dx * 0.88, dy * 0.88, 0.056 + rng.rand() * 0.032, 0.54 + 0.46 * rng.rand(), 0, 1)
            if k < 4:
                stroke(x + dx * 0.34, y + dy * 0.34, dx * 0.59, -0.097 + rng.rand() * 0.052, 0.053, 0.44 + 0.42 * rng.rand(), 0, 1)
    stroke(0.467, 0.709, 0.072, 0.275, 0.067, 0.92, 0, 1)
    for _ in range(40):
        x = 0.26 + 0.48 * rng.rand()
        dx = (x - 0.5) * 0.36 + rng.rand() * 0.31 - 0.155
        stroke(x, -0.03, dx, 0.4 + rng.rand() * 0.61, 0.008 + 0.013 * rng.rand(), 0.52 + 0.48 * rng.rand(), 2, 2)

    img = Image.fromarray(pixels, mode="RGBA")
    img.save(OUT_DIR / "foliage_mask.png", optimize=True)
    return rng


def build_root_shade(tree_list):
    """Port of Garden::makeShade() -> 1024x1024 L PNG (half res of 2048 for crisp soft shadow & 4x smaller)."""
    side = 1024
    scale = side / 2048.0
    arr = np.full((side, side), 255.0, dtype=np.float32)
    for _, sx, sy, sz, h, _ in tree_list:
        x = (1024.0 + 4.0 * sx) * scale
        y = (4.0 * (sy + 480.0)) * scale
        hs = h * scale
        r = int(2.2 * hs + 3)
        j0, j1 = max(0, int(y) - r), min(side, int(y) + r)
        i0, i1 = max(0, int(x) - r), min(side, int(x) + r)
        if i0 >= i1 or j0 >= j1:
            continue
        ii = np.arange(i0, i1, dtype=np.float32) + 0.5 - x
        jj = np.arange(j0, j1, dtype=np.float32) + 0.5 - y
        dx, dy = np.meshgrid(ii, jj)
        d = dx * dx + dy * dy
        denom1 = max(1e-4, hs * hs * 0.88)
        denom2 = 3.2 * scale * scale
        ao = 0.44 * np.exp(-d / denom1) + 0.44 * np.exp(-d / denom2)
        arr[j0:j1, i0:i1] *= (1.0 - ao)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="L")
    img.save(OUT_DIR / "root_shade.png", optimize=True)


def make_canopy(pos_arr, rng):
    """Port of Garden::canopy()."""
    verts = []
    uvs = []
    n = len(pos_arr)
    for k in range(0, n - 5, 6):
        t0, t1, t2, _, _, t5 = pos_arr[k:k+6]
        d = t2 - t0
        axis = (t1 - t5) * 0.5
        mid_err = t0 + d * 0.48 - (t1 + t5) * 0.5
        if float(np.dot(mid_err, mid_err)) > 0.00035 * 0.00035:
            continue
        p = t0 - d * 0.60
        d1 = d * (1.78 + 0.35 * rng.rand())
        s1 = axis * 1.83
        for a, b, c, e in ((p - s1, p + s1, p + d1 + s1, p + d1 - s1),):
            verts.extend([a, b, c, a, c, e])
            uvs.extend([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)])
        if rng.rand() < 0.52:
            ac = np.cross(d, axis)
            al = float(np.linalg.norm(ac))
            if al > 1e-8:
                across = ac / al * 0.021
                p2 = p - d * 0.74
                d2 = d * 1.8 + axis * 0.43
                verts.extend([p2 - across, p2 + across, p2 + d2 + across, p2 - across, p2 + d2 + across, p2 + d2 - across])
                uvs.extend([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)])
    return np.asarray(verts, dtype=np.float32), np.asarray(uvs, dtype=np.float32)


def make_spruce(rng):
    """Port of Garden::spruce()."""
    verts = []
    uvs = []
    for k in range(56):
        a = k * 2.4
        z = 0.23 + k * 0.0134
        radius = (0.037 + 0.139 * (1.0 - z)) * (0.83 + rng.rand() * 0.37)
        out = np.array([math.cos(a), math.sin(a), 0.0], dtype=np.float32)
        side = np.array([-out[1], out[0], 0.0], dtype=np.float32)
        for j in range(32):
            f = 0.07 + rng.rand() * 0.93
            sgn = 1.0 if (j % 2) else -1.0
            p = np.array([0.0, 0.0, z], dtype=np.float32) + (out * radius + np.array([0.0, 0.0, -0.04], dtype=np.float32)) * f
            tip = (
                out * (0.024 + rng.rand() * 0.036)
                + side * ((0.066 - 0.051 * f) * sgn)
                + np.array([0.0, 0.0, 0.022 - 0.081 * rng.rand() + 0.015 * f], dtype=np.float32)
            )
            nrm = np.cross(tip, side + np.array([0.0, 0.0, rng.rand() * 2.0 - 1.0], dtype=np.float32))
            nl = float(np.linalg.norm(nrm))
            if nl > 1e-8:
                nrm /= nl
            s_vec = nrm * (0.014 + rng.rand() * 0.012)
            verts.extend([p - s_vec, p + s_vec, p + tip + s_vec, p - s_vec, p + tip + s_vec, p + tip - s_vec])
            uvs.extend([(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 0.0), (1.0, 1.0), (0.0, 1.0)])
    return np.asarray(verts, dtype=np.float32), np.asarray(uvs, dtype=np.float32)


def make_border_lanterns():
    """Port of Garden::border() lakeside lanterns (kind=52)."""
    verts = []
    uvs = []

    def prism(p, w, h, number):
        px, py, pz = p
        def side(a, b, c, d):
            verts.extend([a, b, c, a, c, d])
            uvs.extend([(number, 0.0), (number, 0.0), (number, 1.0), (number, 0.0), (number, 1.0), (number, 1.0)])
        for s in (-1.0, 1.0):
            ux = px + w * s
            side((ux, py - w, pz), (ux, py + w, pz), (ux, py + w, pz + h), (ux, py - w, pz + h))
            vy = py + w * s
            side((px - w, vy, pz), (px + w, vy, pz), (px + w, vy, pz + h), (px - w, vy, pz + h))
        side((px - w, py - w, pz + h), (px + w, py - w, pz + h), (px + w, py + w, pz + h), (px - w, py + w, pz + h))

    for s in (-1.0, 1.0):
        for j in range(10):
            p = (2.0 + 9.74 * s, -104.5 - j * 10.24, -1.21)
            if j == 9:
                p = (5.94 if s < 0 else 11.64, -190.92, -1.388)
            prism(p, 0.144, 0.075, 0.0)
            prism(p, 0.093, 0.532, 0.0)
            prism((p[0], p[1], p[2] + 0.51), 0.123, 0.04, 0.0)
            prism((p[0], p[1], p[2] + 0.55), 0.088, 0.185, 1.0)
            for n_i in range(2):
                prism((p[0], p[1], p[2] + 0.602 + 0.067 * n_i), 0.106, 0.011, 0.0)
            for ox in (-0.089, 0.089):
                for oy in (-0.089, 0.089):
                    prism((p[0] + ox, p[1] + oy, p[2] + 0.55), 0.011, 0.185, 0.0)
            prism((p[0], p[1], p[2] + 0.735), 0.137, 0.038, 0.0)
            prism((p[0], p[1], p[2] + 0.773), 0.113, 0.019, 0.0)

    return np.asarray(verts, dtype=np.float32), np.asarray(uvs, dtype=np.float32)


def main():
    print("1. Converting textures...")
    for name in ("sky.jpg", "library.jpg", "street.jpg", "alley.jpg"):
        shutil.copy2(SRC_DIR / "assets" / name, OUT_DIR / name)
    ir = Image.open(SRC_DIR / "assets" / "irradiance.png")
    ir.resize((2048, 2048), Image.Resampling.LANCZOS).save(OUT_DIR / "irradiance.webp", quality=88, method=4)
    ir.resize((1024, 1024), Image.Resampling.LANCZOS).save(OUT_DIR / "irradiance_m.webp", quality=84, method=4)
    print(f"   irradiance.webp: {(OUT_DIR/'irradiance.webp').stat().st_size/1e3:.1f} KB, mobile: {(OUT_DIR/'irradiance_m.webp').stat().st_size/1e3:.1f} KB")

    print("2. Parsing campus.bin...")
    cb = (SRC_DIR / "assets" / "campus.bin").read_bytes()
    magic, raw_sz, count, trees = struct.unpack_from("<4I", cb, 0)
    assert magic == 0x4C47594A
    off = 16
    batches = [struct.unpack_from("<4I4f", cb, off + i * 32) for i in range(count)]
    off += count * 32
    tree_list = [struct.unpack_from("<I5f", cb, off + i * 24) for i in range(trees)]
    off += trees * 24
    raw = zlib.decompress(cb[off:])
    assert len(raw) == raw_sz

    print("3. Generating foliage mask & tree root AO...")
    rng = build_foliage_mask()
    build_root_shade(tree_list)
    print(f"   foliage_mask.png: {(OUT_DIR/'foliage_mask.png').stat().st_size/1e3:.1f} KB, root_shade.png: {(OUT_DIR/'root_shade.png').stat().st_size/1e3:.1f} KB")

    print("4. Quantizing geometry batches + extracting collision & 2D map...")
    # Group trees by type (0..31)
    tree_groups = [[] for _ in range(32)]
    # Collision arrays: faces (ax,ay,az, ux,uy,uz, vx,vy,vz, inv, flags) and walls (ax,ay, dx,dy, inv, low, high, reach)
    col_faces = []
    col_walls = []
    RADIUS = 0.32
    for t_type, tx, ty, tz, th, tyaw in tree_list:
        tree_groups[t_type].append((tx, ty, tz, th, tyaw))
        extra = max(0.07, min(0.28, th * 0.022))
        r = RADIUS + extra
        col_walls.append((tx, ty, 0.0, 0.0, 1e6, tz, tz + th, r * r))

    # 2D map canvas in Web coords: wx = -dy - 336, wz = -dx
    # Let's determine exact bounds after scanning or use fixed campus bounds
    map_polys_ground = []
    map_polys_road = []
    map_polys_water = []
    map_polys_bldg = []

    out_batches = []
    bin_chunks = bytearray()
    cursor = 0
    for idx, (vcnt, reg, kind, has_uv, tr, tg, tb, op) in enumerate(batches):
        pos_bytes = vcnt * 12
        pos = np.frombuffer(raw, dtype=np.float32, count=vcnt * 3, offset=cursor).reshape(vcnt, 3)
        start_cursor = cursor
        cursor += pos_bytes
        uv_arr = None
        if has_uv:
            uv_arr = np.frombuffer(raw, dtype=np.uint16, count=vcnt * 2, offset=cursor).reshape(vcnt, 2)
            cursor += vcnt * 4

        # Extract collision (exact port of Ground::collect)
        if reg < 20 and kind not in (32, 34, 40, 49, 3, 23):
            is_water = kind in (35, 29)
            is_terrain = kind in (26, 27, 10, 37, 44)
            tris = pos[: (vcnt // 3) * 3].reshape(-1, 3, 3)
            a = tris[:, 0]
            b = tris[:, 1]
            c = tris[:, 2]
            lo = np.minimum(np.minimum(a[:, 2], b[:, 2]), c[:, 2])
            hi = np.maximum(np.maximum(a[:, 2], b[:, 2]), c[:, 2])
            in_z = (lo <= 7.0) & (hi >= -7.0)
            if np.any(in_z):
                a = a[in_z]; b = b[in_z]; c = c[in_z]; lo = lo[in_z]; hi = hi[in_z]
                u = b - a; v = c - a
                n = np.cross(u, v)
                nz = n[:, 2]
                nxy2 = n[:, 0] ** 2 + n[:, 1] ** 2
                is_floor = (np.abs(nz) > 1e-5) & (nz * nz >= 1.8 * nxy2)
                if not is_terrain and not is_water:
                    is_floor &= (nz >= 0.015)
                if np.any(is_floor):
                    fa = a[is_floor]; fu = u[is_floor]; fv = v[is_floor]; fnz = nz[is_floor]
                    fl = (1 if is_water else 0) | (2 if is_terrain else 0)
                    for k_i in range(len(fa)):
                        col_faces.append((
                            float(fa[k_i, 0]), float(fa[k_i, 1]), float(fa[k_i, 2]),
                            float(fu[k_i, 0]), float(fu[k_i, 1]), float(fu[k_i, 2]),
                            float(fv[k_i, 0]), float(fv[k_i, 1]), float(fv[k_i, 2]),
                            float(1.0 / fnz[k_i]), fl,
                        ))
                if not is_water:
                    is_wall = (~is_floor) & ((hi - lo) > 0.14) & (nxy2 > 1e-6)
                    if np.any(is_wall):
                        wa = a[is_wall]; wb = b[is_wall]; wc = c[is_wall]
                        wlo = lo[is_wall]; whi = hi[is_wall]
                        wu = u[is_wall]; wv = v[is_wall]; wcb = wc - wb
                        su = wu[:, 0] ** 2 + wu[:, 1] ** 2
                        sv = wv[:, 0] ** 2 + wv[:, 1] ** 2
                        sc = wcb[:, 0] ** 2 + wcb[:, 1] ** 2
                        r2 = RADIUS * RADIUS
                        for k_i in range(len(wa)):
                            if su[k_i] >= sv[k_i] and su[k_i] >= sc[k_i]:
                                p0, dd, sp = wa[k_i], wu[k_i], su[k_i]
                            elif sv[k_i] >= sc[k_i]:
                                p0, dd, sp = wa[k_i], wv[k_i], sv[k_i]
                            else:
                                p0, dd, sp = wb[k_i], wcb[k_i], sc[k_i]
                            col_walls.append((
                                float(p0[0]), float(p0[1]), float(dd[0]), float(dd[1]),
                                float(1.0 / max(1e-6, sp)), float(wlo[k_i]), float(whi[k_i]), r2,
                            ))

        # Collect 2D map triangles (downsampled for large building roofs)
        if reg < 20 and vcnt >= 3:
            tris_2d = pos[: (vcnt // 3) * 3].reshape(-1, 3, 3)
            if kind in (35, 29):
                map_polys_water.append(tris_2d[:, :, :2])
            elif kind in (27, 10, 44, 28, 37):
                map_polys_road.append(tris_2d[:, :, :2])
            elif kind == 26:
                map_polys_ground.append(tris_2d[:, :, :2])
            elif kind in (0, 1, 20, 21, 25, 30, 31, 33, 41) and np.max(pos[:, 2]) > 2.5:
                # Only upward-facing roof triangles for crisp 2D building footprints
                n2 = np.cross(tris_2d[:, 1] - tris_2d[:, 0], tris_2d[:, 2] - tris_2d[:, 0])
                up_mask = n2[:, 2] > 0.25
                if np.any(up_mask):
                    map_polys_bldg.append(tris_2d[up_mask][:, :, :2])

        # Replace canopy / spruce with Garden twig geometry
        sprig_arr = None
        if kind == 47:
            pos, sprig_f = make_canopy(pos, rng)
            sprig_arr = np.clip(np.round(sprig_f * 65535.0), 0, 65535).astype(np.uint16)
            uv_arr = None
            has_uv = 0
        elif kind == 48:
            pos, sprig_f = make_spruce(rng)
            sprig_arr = np.clip(np.round(sprig_f * 65535.0), 0, 65535).astype(np.uint16)
            uv_arr = None
            has_uv = 0

        # Quantize positions to uint16 per batch
        mn = pos.min(axis=0)
        mx = pos.max(axis=0)
        sp = np.maximum(mx - mn, 1e-5)
        qpos = np.clip(np.round((pos - mn) / sp * 65535.0), 0, 65535).astype(np.uint16)

        while len(bin_chunks) % 4:
            bin_chunks.append(0)
        pos_off = len(bin_chunks)
        bin_chunks.extend(qpos.tobytes())

        uv_off = 0
        if has_uv and uv_arr is not None:
            while len(bin_chunks) % 4:
                bin_chunks.append(0)
            uv_off = len(bin_chunks)
            bin_chunks.extend(uv_arr.tobytes())

        sprig_off = 0
        if sprig_arr is not None:
            while len(bin_chunks) % 4:
                bin_chunks.append(0)
            sprig_off = len(bin_chunks)
            bin_chunks.extend(sprig_arr.tobytes())

        out_batches.append({
            "cnt": int(len(pos)),
            "reg": int(reg),
            "kind": int(kind),
            "uv": int(has_uv),
            "sprig": 1 if sprig_arr is not None else 0,
            "tint": [round(float(tr), 4), round(float(tg), 4), round(float(tb), 4)],
            "op": round(float(op), 3),
            "min": [round(float(mn[0]), 4), round(float(mn[1]), 4), round(float(mn[2]), 4)],
            "span": [round(float(sp[0]), 4), round(float(sp[1]), 4), round(float(sp[2]), 4)],
            "posOff": pos_off,
            "uvOff": uv_off,
            "sprigOff": sprig_off,
        })

    # Append lakeside lanterns (kind=52)
    l_pos, l_uv = make_border_lanterns()
    mn = l_pos.min(axis=0); mx = l_pos.max(axis=0); sp = np.maximum(mx - mn, 1e-5)
    qpos = np.clip(np.round((l_pos - mn) / sp * 65535.0), 0, 65535).astype(np.uint16)
    sprig_arr = np.clip(np.round(l_uv * 65535.0), 0, 65535).astype(np.uint16)
    while len(bin_chunks) % 4:
        bin_chunks.append(0)
    pos_off = len(bin_chunks); bin_chunks.extend(qpos.tobytes())
    while len(bin_chunks) % 4:
        bin_chunks.append(0)
    sprig_off = len(bin_chunks); bin_chunks.extend(sprig_arr.tobytes())
    out_batches.append({
        "cnt": int(len(l_pos)), "reg": 11, "kind": 52, "uv": 0, "sprig": 1,
        "tint": [1.0, 1.0, 1.0], "op": 1.0,
        "min": [round(float(mn[0]), 4), round(float(mn[1]), 4), round(float(mn[2]), 4)],
        "span": [round(float(sp[0]), 4), round(float(sp[1]), 4), round(float(sp[2]), 4)],
        "posOff": pos_off, "uvOff": 0, "sprigOff": sprig_off,
    })

    # Sort opaque before transparent
    out_batches.sort(key=lambda b: (0 if b["op"] >= 0.999 else 1))

    meta = {
        "batches": out_batches,
        "trees": [
            [[round(x, 3), round(y, 3), round(z, 3), round(h, 3), round(yaw, 4)] for (x, y, z, h, yaw) in grp]
            for grp in tree_groups
        ],
    }
    meta_bytes = json.dumps(meta, separators=(",", ":")).encode("utf-8")
    # Pack format: 'JYW1' + u32 meta_len + meta_json + padded binary vertex/uv/sprig data
    header = struct.pack("<4sI", b"JYW1", len(meta_bytes))
    pad = (4 - (len(meta_bytes) % 4)) % 4
    hd_blob = header + meta_bytes + (b" " * pad) + bytes(bin_chunks)
    import gzip
    hd_gz = gzip.compress(hd_blob, compresslevel=6, mtime=0)
    (OUT_DIR / "campus_hd.bin.gz").write_bytes(hd_gz)
    if (OUT_DIR / "campus_hd.bin").exists():
        (OUT_DIR / "campus_hd.bin").unlink()
    if (OUT_DIR / "collision_hd.bin").exists():
        (OUT_DIR / "collision_hd.bin").unlink()
    print(f"   campus_hd.bin.gz: {len(hd_gz)/1e6:.2f} MB gz ({len(hd_blob)/1e6:.2f} MB raw, {len(out_batches)} batches, {trees} trees)")

    # Render crisp 2D campus map in Web coords: wx = -dy - 336, wz = -dx
    # Bounds: wx in [-780, 420] (1200m), wz in [-310, 530] (840m)
    print("6. Rendering 2D campus_map.webp...")
    W_IMG, H_IMG = 1600, 1120
    WX0, WX1 = -780.0, 420.0
    WZ0, WZ1 = -310.0, 530.0
    img = Image.new("RGB", (W_IMG, H_IMG), (235, 230, 218))
    draw = ImageDraw.Draw(img)

    def draw_tris(poly_list, fill, outline=None):
        sx = W_IMG / (WX1 - WX0)
        sz = H_IMG / (WZ1 - WZ0)
        for arr in poly_list:
            # arr is (N, 3, 2) of Desktop (dx, dy) -> Web (wx=-dy-336, wz=-dx)
            wx = (-arr[:, :, 1] - 336.0 - WX0) * sx
            wz = (-arr[:, :, 0] - WZ0) * sz
            for i in range(len(arr)):
                pts = [(float(wx[i, 0]), float(wz[i, 0])), (float(wx[i, 1]), float(wz[i, 1])), (float(wx[i, 2]), float(wz[i, 2]))]
                draw.polygon(pts, fill=fill, outline=outline)

    draw_tris(map_polys_ground, (212, 224, 198))
    draw_tris(map_polys_road, (250, 248, 242))
    draw_tris(map_polys_water, (162, 206, 224))
    draw_tris(map_polys_bldg, (206, 174, 152))
    img.save(OUT_DIR / "campus_map.webp", quality=90, method=4)
    print(f"   campus_map.webp: {(OUT_DIR/'campus_map.webp').stat().st_size/1e3:.1f} KB")
    print("DONE!")


if __name__ == "__main__":
    main()
