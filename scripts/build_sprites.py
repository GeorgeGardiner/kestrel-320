#!/usr/bin/env python3
"""
Retro Monochrome Sprite Pipeline for KESTREL // 320.
Reads high-res chroma-keyed plates, despills green fringe, crops tightly,
box-downscales to target pixel dimensions, and quantizes using cel-shaded /
halftone / ordered-dither styles (default: cel_halftone) -> PNG output.
"""

import argparse
import math
import os
import struct
import subprocess
import tempfile
import zlib

BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
]

# Full-contrast foreground 5-shade monochrome palette (matching src/sprites.js)
FG_PALETTE = [
    (5, 5, 6),       # 0: deep black outline
    (61, 61, 66),    # 1: dark shadow
    (130, 130, 138), # 2: mid gray
    (203, 203, 210), # 3: bright silver
    (255, 255, 255), # 4: phosphor white
]

# Muted deep-background monochrome palette (well below WebGL bloom threshold 0.56)
BG_PALETTE = [
    (9, 9, 12),      # 0: deep silhouette shadow
    (18, 18, 23),    # 1: dim background mass
    (30, 30, 38),    # 2: muted mid slate
    (46, 46, 57),    # 3: soft lit edge
    (68, 68, 82),    # 4: faint highlight
]


def load_bmp_via_sips(src_path, work_width=480):
    with tempfile.NamedTemporaryFile(suffix=".bmp", delete=False) as tf:
        tmp_bmp = tf.name
    try:
        subprocess.run(
            ["sips", "-s", "format", "bmp", "--resampleWidth", str(work_width), src_path, "--out", tmp_bmp],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        data = open(tmp_bmp, "rb").read()
    finally:
        if os.path.exists(tmp_bmp):
            os.unlink(tmp_bmp)

    pixel_offset = struct.unpack_from("<I", data, 10)[0]
    w, raw_h = struct.unpack_from("<ii", data, 18)
    bpp = struct.unpack_from("<H", data, 28)[0]
    top_down = raw_h < 0
    h = abs(raw_h)
    bytes_pp = bpp // 8
    row_stride = ((w * bytes_pp + 3) // 4) * 4

    pixels = [[None] * w for _ in range(h)]
    for y in range(h):
        src_y = y if top_down else (h - 1 - y)
        row_start = pixel_offset + src_y * row_stride
        for x in range(w):
            off = row_start + x * bytes_pp
            b = data[off]
            g = data[off + 1]
            r = data[off + 2]
            pixels[y][x] = (r, g, b)
    return w, h, pixels


def write_rgba_png(out_path, w, h, rgba_rows):
    def chunk(tag, payload):
        return (
            struct.pack(">I", len(payload))
            + tag
            + payload
            + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)
        )

    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            r, g, b, a = rgba_rows[y][x]
            raw.extend((r, g, b, a))

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "wb") as f:
        f.write(png_bytes)


def key_and_despill(w, h, pixels, keep_glow=True):
    alpha = [[0.0] * w for _ in range(h)]
    luma = [[0.0] * w for _ in range(h)]

    for y in range(h):
        for x in range(w):
            r, g, b = pixels[y][x]
            max_rb = max(r, b)
            min_rb = min(r, b)
            greenness = g - max_rb

            if keep_glow and min_rb > 210 and greenness < 68:
                alpha[y][x] = 1.0
                luma[y][x] = 255.0
                continue

            if greenness > 28:
                alpha[y][x] = 0.0
            elif greenness > 14:
                if max_rb < 92:
                    alpha[y][x] = (28 - greenness) / 14.0
                else:
                    alpha[y][x] = 0.0
            else:
                alpha[y][x] = 1.0

            g_clean = min(g, max_rb)
            luma[y][x] = 0.35 * r + 0.30 * g_clean + 0.35 * b
    return alpha, luma


def crop_bounds(w, h, alpha, pad=1):
    min_x, min_y = w, h
    max_x, max_y = -1, -1
    for y in range(h):
        for x in range(w):
            if alpha[y][x] > 0.25:
                if x < min_x: min_x = x
                if y < min_y: min_y = y
                if x > max_x: max_x = x
                if y > max_y: max_y = y
    if max_x < min_x:
        return 0, 0, w, h
    return (
        max(0, min_x - pad),
        max(0, min_y - pad),
        min(w, max_x + 1 + pad),
        min(h, max_y + 1 + pad),
    )


def sample_plate_scalar(
    src_path,
    target_h,
    trim_sides=0,
    trim_top=0,
    keep_glow=True,
    preserve_thin_ink=True,
    gamma=1.0,
    work_width=480,
):
    w, h, pixels = load_bmp_via_sips(src_path, work_width=work_width)
    alpha, luma = key_and_despill(w, h, pixels, keep_glow=keep_glow)
    x0, y0, x1, y1 = crop_bounds(w, h, alpha, pad=1)
    if trim_sides > 0:
        x0 = min(x1 - 2, x0 + trim_sides)
        x1 = max(x0 + 2, x1 - trim_sides)
    if trim_top > 0:
        y0 = min(y1 - 2, y0 + trim_top)

    cw = max(1, x1 - x0)
    ch = max(1, y1 - y0)
    target_w = max(8, round(target_h * (cw / ch)))

    grid = [[None] * target_w for _ in range(target_h)]
    for ty in range(target_h):
        sy0 = y0 + (ty * ch) / target_h
        sy1 = y0 + ((ty + 1) * ch) / target_h
        iy0 = int(sy0)
        iy1 = min(y1, int(sy1) + 1)
        for tx in range(target_w):
            sx0 = x0 + (tx * cw) / target_w
            sx1 = x0 + ((tx + 1) * cw) / target_w
            ix0 = int(sx0)
            ix1 = min(x1, int(sx1) + 1)

            sum_a = 0.0
            sum_l = 0.0
            cnt = 0
            min_ink = 255.0
            max_hi = 0.0
            max_a = 0.0
            for yy in range(iy0, iy1):
                for xx in range(ix0, ix1):
                    a = alpha[yy][xx]
                    lv = luma[yy][xx]
                    sum_a += a
                    if a > 0.1:
                        sum_l += lv * a
                        if lv < min_ink: min_ink = lv
                        if lv > max_hi: max_hi = lv
                    if a > max_a: max_a = a
                    cnt += 1

            avg_a = sum_a / max(1, cnt)
            is_thin_cord = preserve_thin_ink and max_a >= 0.45 and min_ink < 115
            if not is_thin_cord:
                if avg_a < 0.28 and max_a < 0.85:
                    continue
                if avg_a < 0.21:
                    continue

            avg_l = min_ink if (is_thin_cord and avg_a < 0.22) else sum_l / max(1e-5, sum_a)
            if max_hi > 230 and avg_l > 175:
                avg_l = max(avg_l, 238.0)

            norm = max(0.0, min(1.0, avg_l / 255.0))
            if gamma != 1.0:
                norm = norm ** gamma
            grid[ty][tx] = norm
    return target_w, target_h, grid


def quantize_scalar_grid(w, h, grid, style="cel_halftone", is_bg=False, is_planet=False):
    if is_bg:
        pal_bayer = [(7, 7, 10), (16, 16, 22), (30, 30, 40), (48, 48, 61), (72, 72, 88), (106, 106, 124)] if is_planet else BG_PALETTE
        pal_cel4 = [(7, 7, 10), (22, 22, 29), (48, 48, 60), (90, 90, 106)] if is_planet else [(9, 9, 12), (20, 20, 26), (38, 38, 48), (68, 68, 82)]
        pal_rim = [(8, 8, 12), (34, 34, 44), (96, 96, 114)]
    else:
        pal_bayer = FG_PALETTE
        pal_cel4 = [(5, 5, 6), (62, 62, 72), (144, 144, 156), (255, 255, 255)]
        pal_rim = [(5, 5, 6), (78, 78, 92), (255, 255, 255)]

    out_rgba = [[(0, 0, 0, 0)] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            v = grid[y][x]
            if v is None:
                continue

            is_edge = False
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = y + dy, x + dx
                if ny < 0 or ny >= h or nx < 0 or nx >= w or grid[ny][nx] is None:
                    is_edge = True
                    break

            if style == "bayer5":
                b = (BAYER4[y & 3][x & 3] / 16.0) - 0.46875
                idx = max(0, min(len(pal_bayer) - 1, int(round(v * (len(pal_bayer) - 1) + b * 0.85))))
                rgb = pal_bayer[idx]
            elif style == "cel4":
                if is_edge and not is_bg and v < 0.72:
                    rgb = pal_cel4[0]
                elif v < 0.22:
                    rgb = pal_cel4[0]
                elif v < 0.46:
                    rgb = pal_cel4[1]
                elif v < 0.74:
                    rgb = pal_cel4[2]
                else:
                    rgb = pal_cel4[3]
            elif style == "cel_rim":
                if is_edge and not is_bg and v < 0.65:
                    rgb = pal_rim[0]
                elif v < 0.28:
                    rgb = pal_rim[0]
                elif v < 0.76:
                    rgb = pal_rim[1]
                else:
                    rgb = pal_rim[2]
            else:  # "cel_halftone": clean solid cel planes + narrow 2x2 screen-tone at transitions
                checker = ((x + y) & 1) == 0
                if is_edge and not is_bg and v < 0.70:
                    rgb = pal_cel4[0]
                elif v < 0.20:
                    rgb = pal_cel4[0]
                elif v < 0.27:
                    rgb = pal_cel4[1] if checker else pal_cel4[0]
                elif v < 0.44:
                    rgb = pal_cel4[1]
                elif v < 0.52:
                    rgb = pal_cel4[2] if checker else pal_cel4[1]
                elif v < 0.72:
                    rgb = pal_cel4[2]
                elif v < 0.79:
                    rgb = pal_cel4[3] if checker else pal_cel4[2]
                else:
                    rgb = pal_cel4[3]

            out_rgba[y][x] = (*rgb, 255)
    return out_rgba


def convert_plate(
    src_path,
    out_path,
    target_h,
    is_bg=False,
    style="cel_halftone",
    trim_sides=0,
    trim_top=0,
    keep_glow=True,
    preserve_thin_ink=True,
    gamma=1.0,
    work_width=480,
):
    w, h, grid = sample_plate_scalar(
        src_path,
        target_h,
        trim_sides=trim_sides,
        trim_top=trim_top,
        keep_glow=keep_glow,
        preserve_thin_ink=preserve_thin_ink,
        gamma=gamma,
        work_width=work_width,
    )
    out_rgba = quantize_scalar_grid(w, h, grid, style=style, is_bg=is_bg)
    write_rgba_png(out_path, w, h, out_rgba)
    print(f"Wrote {out_path} ({w}x{h}, style={style})")


def build_ringed_planet(out_path, style="cel_halftone"):
    w, h = 98, 56
    cx, cy = 49.0, 28.0
    R = 20.5
    tilt = -0.23
    pitch = 0.25
    cos_t, sin_t = math.cos(tilt), math.sin(tilt)
    sin_p = math.sin(pitch)

    lx, ly, lz = -0.62, -0.56, 0.55
    llen = math.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / llen, ly / llen, lz / llen

    grid = [[None] * w for _ in range(h)]
    for py in range(h):
        for px in range(w):
            dx, dy = px - cx, py - cy
            hit_sphere = (dx * dx + dy * dy) <= R * R
            sphere_val = -1.0
            if hit_sphere:
                nx, ny = dx / R, dy / R
                nz = math.sqrt(max(0.0, 1.0 - nx * nx - ny * ny))
                tx = nx * cos_t + ny * sin_t
                ty = -nx * sin_t + ny * cos_t
                band = 0.5 + 0.5 * math.sin(ty * 15.0 + math.sin(tx * 4.5 + nz * 3.0) * 0.7)
                storm_d = math.hypot((tx - 0.18) * 1.4, (ty - 0.22) * 2.8)
                storm = max(0.0, 1.0 - storm_d * 2.6) * 0.25
                albedo = 0.68 + 0.26 * band + storm
                diff = max(0.04, nx * lx + ny * ly + nz * lz)
                rim = (1.0 - nz) ** 2.4 * 0.16 * max(0.2, diff + 0.25)
                ring_sh = 0.68 if (abs(ty + 0.08) < 0.09 and diff > 0.15) else 1.0
                sphere_val = min(1.0, (0.08 + diff * 0.92 * ring_sh) * albedo + rim)

            rx = dx * cos_t + dy * sin_t
            ry = -dx * sin_t + dy * cos_t
            ring_z = ry / max(0.08, sin_p)
            ring_r = math.hypot(rx, ring_z) / R
            ring_in_front = ry >= 0.0
            hit_ring, ring_val = False, 0.0
            if 1.24 <= ring_r <= 2.24 and not (1.72 <= ring_r <= 1.82) and not (1.40 <= ring_r <= 1.44):
                hit_ring = True
                band_r = 0.5 + 0.5 * math.sin(ring_r * 28.0)
                fade = 1.0 - abs(ring_r - 1.70) * 0.45
                ring_val = 0.42 + 0.34 * band_r * fade
                if not ring_in_front and ring_z < 0 and -R * 0.35 < rx < R * 1.15:
                    ring_val *= 0.22

            final_val = -1.0
            if hit_ring and hit_sphere:
                final_val = ring_val if ring_in_front else sphere_val
            elif hit_ring:
                final_val = ring_val
            elif hit_sphere:
                final_val = sphere_val

            if final_val >= 0.0:
                grid[py][px] = final_val

    out_rgba = quantize_scalar_grid(w, h, grid, style=style, is_bg=True, is_planet=True)
    write_rgba_png(out_path, w, h, out_rgba)
    print(f"Wrote {out_path} ({w}x{h}, style={style})")


def build_earth_sprite(out_path, style="cel_halftone"):
    w, h = 240, 82
    cx, cy = 120.0, 146.0
    R = 142.0

    lx, ly, lz = -0.45, -0.72, 0.53
    llen = math.sqrt(lx * lx + ly * ly + lz * lz)
    lx, ly, lz = lx / llen, ly / llen, lz / llen

    grid = [[None] * w for _ in range(h)]
    for py in range(h):
        for px in range(w):
            dx = px - cx
            dy = py - cy
            dist2 = dx * dx + dy * dy
            if dist2 > R * R:
                continue

            nx = dx / R
            ny = dy / R
            nz = math.sqrt(max(0.0, 1.0 - nx * nx - ny * ny))

            lon = math.atan2(nx, nz)
            lat = math.asin(max(-1.0, min(1.0, ny)))

            # Organic multi-scale continents & archipelagos
            cont = (
                math.sin(lon * 4.5 + 0.7) * math.cos(lat * 4.0 - 0.3) * 0.45
                + math.sin(lon * 9.8 - 1.3) * math.sin(lat * 8.4 + 0.5) * 0.30
                + math.cos(lon * 17.5 + lat * 13.0) * 0.18
                + math.sin(lon * 26.0 - lat * 19.0) * 0.10
            )
            is_land = cont > 0.04

            # Elongated sweeping atmospheric cloud bands & cyclone swirls
            shear_lon = lon + lat * 0.85
            clouds = (
                math.sin(shear_lon * 6.5 + math.sin(lat * 10.0) * 0.9) * 0.48
                + math.cos(lon * 13.0 - lat * 11.0) * 0.32
                + math.sin(lat * 22.0 + lon * 8.0) * 0.22
            )
            is_cloud = clouds > 0.48

            albedo = 0.94 if is_cloud else (0.72 if is_land else 0.34)
            diff = max(0.04, nx * lx + ny * ly + nz * lz)
            horizon_glow = (1.0 - nz) ** 2.4 * 0.40 * max(0.25, diff + 0.3)
            val = min(1.0, (0.08 + diff * 0.92) * albedo + horizon_glow)
            grid[py][px] = val

    out_rgba = quantize_scalar_grid(w, h, grid, style=style, is_bg=False)
    # Replace dark outer silhouette edge on upper limb with a crisp silver atmospheric horizon
    for py in range(1, h):
        for px in range(w):
            if out_rgba[py][px][3] == 255 and out_rgba[py - 1][px][3] == 0:
                if grid[py][px] is not None and grid[py][px] > 0.28:
                    out_rgba[py][px] = (203, 203, 214, 255)
    write_rgba_png(out_path, w, h, out_rgba)
    print(f"Wrote {out_path} ({w}x{h}, style={style})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--style",
        choices=["bayer5", "cel4", "cel_rim", "cel_halftone"],
        default="cel_halftone",
    )
    args = parser.parse_args()
    st = args.style

    base = "/Users/george/.gemini/antigravity"
    art = f"{base}/brain/e54ff9f9-c213-4efe-bdef-712b5fd87d38"
    out_dir = f"{base}/scratch/kestrel-320/assets/sprites"

    # Foreground high-contrast sprites (320x200 plane)
    convert_plate(f"{art}/flora_tree_1795881531778.jpg", f"{out_dir}/flora_tree.png", target_h=92, style=st)
    convert_plate(f"{art}/flora_orchid_final_1795881576055.jpg", f"{out_dir}/flora_orchid.png", target_h=60, style=st)
    convert_plate(f"{art}/flora_hanging_v2_1795881555796.jpg", f"{out_dir}/flora_hanging.png", target_h=68, style=st)

    convert_plate(
        f"{art}/alien_quartz_crystal_cluster_1795881946696.jpg",
        f"{out_dir}/cavern_crystal.png",
        target_h=82,
        style=st,
        keep_glow=False,
        gamma=0.82,
    )
    convert_plate(
        f"{art}/stalactite_crystal_spire_1795881947461.jpg",
        f"{out_dir}/cavern_spire.png",
        target_h=58,
        style=st,
        keep_glow=False,
        gamma=0.76,
    )
    convert_plate(
        f"{art}/space_station_crane_truss_boom_1795881947882.jpg",
        f"{out_dir}/space_rigging.png",
        target_h=92,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/sci_fi_anchor_chain_hook_1795881954852.jpg",
        f"{out_dir}/space_chain.png",
        target_h=78,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/sci_fi_power_cables_catenary_1795881947858.jpg",
        f"{out_dir}/space_cable.png",
        target_h=38,
        style=st,
        trim_sides=14,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/bunting_garland_chroma_1795881949855.jpg",
        f"{out_dir}/bedroom_bunting.png",
        target_h=34,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/vintage_ceiling_mobile_1795881953912.jpg",
        f"{out_dir}/bedroom_mobile.png",
        target_h=62,
        style=st,
        keep_glow=False,
        work_width=640,
    )

    # Muted deep-background sprites (320x200 plane scaled 3x)
    convert_plate(f"{art}/flora_tree_1795881531778.jpg", f"{out_dir}/bg_flora_tree.png", target_h=66, is_bg=True, style=st)
    convert_plate(
        f"{art}/alien_quartz_crystal_cluster_1795881946696.jpg",
        f"{out_dir}/bg_cavern_crystal.png",
        target_h=62,
        is_bg=True,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/stalactite_crystal_spire_1795881947461.jpg",
        f"{out_dir}/bg_cavern_spire.png",
        target_h=46,
        is_bg=True,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/space_station_crane_truss_boom_1795881947882.jpg",
        f"{out_dir}/bg_space_crane.png",
        target_h=72,
        is_bg=True,
        style=st,
        keep_glow=False,
    )
    convert_plate(
        f"{art}/vintage_ceiling_mobile_1795881953912.jpg",
        f"{out_dir}/bg_bedroom_mobile.png",
        target_h=44,
        is_bg=True,
        style=st,
        keep_glow=False,
    )
    build_ringed_planet(f"{out_dir}/bg_flora_planet.png", style=st)
    build_earth_sprite(f"{out_dir}/bg_victory_earth.png", style=st)
