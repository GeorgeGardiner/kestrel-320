#!/usr/bin/env python3
"""
Side-by-side Monochrome Quantization & Cel-Shading Style Explorer for KESTREL // 320.
Generates a 3x nearest-neighbor upscaled comparison sheet comparing:
  1. bayer5       - Current 5-tone BAYER4 ordered dither
  2. cel4         - Clean hard-banded 4-tone cel shading + crisp ink contour (no dither)
  3. cel_rim      - High-contrast 3-tone graphic-novel cel + crisp rim light
  4. cel_halftone - Solid cel bands with narrow 2x2 screen-tone transitions at edges
"""

import math
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from build_sprites import (
    BAYER4,
    FG_PALETTE,
    crop_bounds,
    key_and_despill,
    load_bmp_via_sips,
    write_rgba_png,
)

# Minimal 3x5 pixel font for clean sheet headers
FONT3X5 = {
    "A": ["010", "101", "111", "101", "101"],
    "B": ["110", "101", "110", "101", "110"],
    "C": ["011", "100", "100", "100", "011"],
    "E": ["111", "100", "110", "100", "111"],
    "F": ["111", "100", "110", "100", "100"],
    "G": ["011", "100", "101", "101", "011"],
    "H": ["101", "101", "111", "101", "101"],
    "I": ["111", "010", "010", "010", "111"],
    "L": ["100", "100", "100", "100", "111"],
    "M": ["101", "111", "111", "101", "101"],
    "N": ["101", "111", "111", "111", "101"],
    "O": ["010", "101", "101", "101", "010"],
    "P": ["110", "101", "110", "100", "100"],
    "R": ["110", "101", "110", "101", "101"],
    "S": ["011", "100", "010", "001", "110"],
    "T": ["111", "010", "010", "010", "010"],
    "U": ["101", "101", "101", "101", "111"],
    "Y": ["101", "101", "010", "010", "010"],
    "3": ["110", "001", "010", "001", "110"],
    "4": ["101", "101", "111", "001", "001"],
    "5": ["111", "100", "110", "001", "110"],
    "-": ["000", "000", "111", "000", "000"],
    "_": ["000", "000", "000", "000", "111"],
    " ": ["000", "000", "000", "000", "000"],
}


def sample_plate_scalar(src_path, target_h, keep_glow=True, gamma=1.0, trim_sides=0):
    w, h, pixels = load_bmp_via_sips(src_path, work_width=480)
    alpha, luma = key_and_despill(w, h, pixels, keep_glow=keep_glow)
    x0, y0, x1, y1 = crop_bounds(w, h, alpha, pad=1)
    if trim_sides > 0:
        x0 = min(x1 - 2, x0 + trim_sides)
        x1 = max(x0 + 2, x1 - trim_sides)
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
            is_thin_cord = max_a >= 0.45 and min_ink < 115
            if not is_thin_cord:
                if avg_a < 0.28 and max_a < 0.85:
                    continue
                if avg_a < 0.21:
                    continue
            avg_l = (min_ink if (is_thin_cord and avg_a < 0.22) else sum_l / max(1e-5, sum_a))
            if max_hi > 230 and avg_l > 175:
                avg_l = max(avg_l, 238.0)
            norm = max(0.0, min(1.0, avg_l / 255.0))
            if gamma != 1.0:
                norm = norm ** gamma
            grid[ty][tx] = norm
    return target_w, target_h, grid


def sample_planet_scalar():
    w, h = 98, 56
    cx, cy, R = 49.0, 28.0, 20.5
    tilt, pitch = -0.23, 0.25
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

            val = -1.0
            if hit_ring and hit_sphere:
                val = ring_val if ring_in_front else sphere_val
            elif hit_ring:
                val = ring_val
            elif hit_sphere:
                val = sphere_val
            if val >= 0.0:
                grid[py][px] = val
    return w, h, grid


def render_style(w, h, grid, style, is_bg=False):
    # Distinct monochrome palettes per style
    if is_bg:
        pal_bayer = [(7, 7, 10), (16, 16, 22), (30, 30, 40), (48, 48, 61), (72, 72, 88), (106, 106, 124)]
        pal_cel4 = [(7, 7, 10), (22, 22, 29), (48, 48, 60), (90, 90, 106)]
        pal_rim = [(8, 8, 12), (34, 34, 44), (96, 96, 114)]
    else:
        pal_bayer = FG_PALETTE
        pal_cel4 = [(5, 5, 6), (62, 62, 72), (144, 144, 156), (255, 255, 255)]
        pal_rim = [(5, 5, 6), (78, 78, 92), (255, 255, 255)]

    out = [[None] * w for _ in range(h)]
    for y in range(h):
        for x in range(w):
            v = grid[y][x]
            if v is None:
                continue

            # Detect outer silhouette edge pixel (any 4-neighbor transparent)
            is_edge = False
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = y + dy, x + dx
                if ny < 0 or ny >= h or nx < 0 or nx >= w or grid[ny][nx] is None:
                    is_edge = True
                    break

            if style == "bayer5":
                pal = pal_bayer
                b = (BAYER4[y & 3][x & 3] / 16.0) - 0.46875
                idx = max(0, min(len(pal) - 1, int(round(v * (len(pal) - 1) + b * 0.85))))
                out[y][x] = pal[idx]

            elif style == "cel4":
                # Crisp ink contour + clean 4-step flat cel shading (zero dither noise!)
                if is_edge and not is_bg and v < 0.72:
                    out[y][x] = pal_cel4[0]
                elif v < 0.22:
                    out[y][x] = pal_cel4[0]
                elif v < 0.46:
                    out[y][x] = pal_cel4[1]
                elif v < 0.74:
                    out[y][x] = pal_cel4[2]
                else:
                    out[y][x] = pal_cel4[3]

            elif style == "cel_rim":
                # Bold 3-tone comic/noir cel: crisp dark ink outline, broad midtone plate, sharp rim highlight
                if is_edge and not is_bg and v < 0.65:
                    out[y][x] = pal_rim[0]
                elif v < 0.28:
                    out[y][x] = pal_rim[0]
                elif v < 0.76:
                    out[y][x] = pal_rim[1]
                else:
                    out[y][x] = pal_rim[2]

            elif style == "cel_halftone":
                # Solid cel bands with narrow 2x2 screen-tone ONLY right along shade transitions
                checker = ((x + y) & 1) == 0
                if is_edge and not is_bg and v < 0.70:
                    out[y][x] = pal_cel4[0]
                elif v < 0.20:
                    out[y][x] = pal_cel4[0]
                elif v < 0.27:
                    out[y][x] = pal_cel4[1] if checker else pal_cel4[0]
                elif v < 0.44:
                    out[y][x] = pal_cel4[1]
                elif v < 0.52:
                    out[y][x] = pal_cel4[2] if checker else pal_cel4[1]
                elif v < 0.72:
                    out[y][x] = pal_cel4[2]
                elif v < 0.79:
                    out[y][x] = pal_cel4[3] if checker else pal_cel4[2]
                else:
                    out[y][x] = pal_cel4[3]
    return out


def draw_text(canvas, text, x0, y0, color=(235, 235, 245), scale=2):
    cx = x0
    for ch in text.upper():
        glyph = FONT3X5.get(ch, FONT3X5[" "])
        for ry, row in enumerate(glyph):
            for rx, bit in enumerate(row):
                if bit == "1":
                    for sy in range(scale):
                        for sx in range(scale):
                            py, px = y0 + ry * scale + sy, cx + rx * scale + sx
                            if 0 <= py < len(canvas) and 0 <= px < len(canvas[0]):
                                canvas[py][px] = (color[0], color[1], color[2], 255)
        cx += 4 * scale


def main():
    base = "/Users/george/.gemini/antigravity"
    art = f"{base}/brain/e54ff9f9-c213-4efe-bdef-712b5fd87d38"
    out_path = f"{art}/cel_styles_comparison.png"

    samples = [
        ("TREE", *sample_plate_scalar(f"{art}/flora_tree_1795881531778.jpg", 92), False),
        ("ORCHID", *sample_plate_scalar(f"{art}/flora_orchid_final_1795881576055.jpg", 60), False),
        ("CRYSTAL", *sample_plate_scalar(f"{art}/alien_quartz_crystal_cluster_1795881946696.jpg", 82, keep_glow=False, gamma=0.82), False),
        ("PLANET", *sample_planet_scalar(), True),
    ]
    styles = ["bayer5", "cel4", "cel_rim", "cel_halftone"]

    scale = 2
    col_w = 240
    row_hs = [210, 148, 190, 140]
    header_h = 34
    sheet_w = len(styles) * col_w
    sheet_h = header_h + sum(row_hs) + 12

    canvas = [[(11, 11, 15, 255) for _ in range(sheet_w)] for _ in range(sheet_h)]

    # Draw subtle grid dividers & style titles
    for ci, st in enumerate(styles):
        x_left = ci * col_w
        draw_text(canvas, st, x_left + 14, 12, (255, 255, 255), scale=2)
        if ci > 0:
            for y in range(sheet_h):
                canvas[y][x_left] = (34, 34, 44, 255)

    cur_y = header_h
    for ri, (label, w, h, grid, is_bg) in enumerate(samples):
        rh = row_hs[ri]
        for x in range(sheet_w):
            canvas[cur_y][x] = (34, 34, 44, 255)
        for ci, st in enumerate(styles):
            styled = render_style(w, h, grid, st, is_bg=is_bg)
            x_off = ci * col_w + (col_w - w * scale) // 2
            y_off = cur_y + (rh - h * scale) // 2
            for py in range(h):
                for px in range(w):
                    rgb = styled[py][px]
                    if rgb is None:
                        continue
                    for sy in range(scale):
                        for sx in range(scale):
                            canvas[y_off + py * scale + sy][x_off + px * scale + sx] = (*rgb, 255)
        cur_y += rh

    write_rgba_png(out_path, sheet_w, sheet_h, canvas)
    print(f"Wrote {out_path} ({sheet_w}x{sheet_h})")


if __name__ == "__main__":
    main()
