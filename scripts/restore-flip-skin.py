"""Restore warm skin highlights lost in the dark flip frames.

Run from the project root with Python, NumPy and OpenCV installed.
The original baked frames remain unchanged.
"""
from pathlib import Path
import cv2
import numpy as np

ROOT = Path("public/baked")
OUT = ROOT / "dark/skin"
OUT.mkdir(exist_ok=True)
W, H = 1152, 648

# Frame, index finger left x/y, tip x/y, lower left y.
INDEX = [
    (1, 0, 256, 182, 290, 365),
    (16, 0, 253, 184, 286, 365),
    (24, 0, 236, 199, 274, 337),
    (28, 0, 183, 221, 217, 280),
    (32, 0, 131, 249, 160, 242),
    (35, 0, 180, 302, 186, 278),
    (38, 0, 245, 378, 263, 326),
    (42, 0, 253, 412, 275, 329),
    (45, 260, 255, 428, 275, 340),
    (48, 260, 252, 441, 278, 342),
    (50, 270, 257, 445, 285, 347),
    (52, 265, 264, 435, 290, 350),
    (54, 0, 270, 315, 300, 405),
    (56, 0, 259, 315, 286, 400),
    (60, 0, 258, 335, 282, 397),
    (63, 0, 258, 340, 280, 397),
]

# Frame, left edge y, thumb crest x/y, right edge x/y, bottom x.
THUMB = [
    (1, 366, 294, 332, 344, 403, 164),
    (16, 366, 294, 332, 344, 403, 164),
    (24, 410, 293, 335, 345, 405, 165),
    (28, 425, 294, 333, 349, 398, 151),
    (32, 442, 290, 338, 348, 400, 163),
    (35, 442, 306, 337, 355, 404, 170),
    (38, 420, 300, 326, 358, 395, 153),
    (42, 400, 285, 325, 336, 392, 145),
    (45, 304, 170, 300, 249, 370, 135),
    (48, 285, 168, 299, 264, 380, 135),
    (50, 300, 185, 352, 273, 421, 140),
    (52, 410, 300, 375, 390, 423, 240),
    (54, 408, 320, 363, 405, 410, 242),
    (56, 400, 332, 335, 408, 397, 228),
    (60, 390, 345, 331, 418, 398, 222),
    (63, 386, 350, 330, 420, 398, 220),
]

def values(keys, frame):
    a = np.array(keys, dtype=float)
    return [np.interp(frame, a[:, 0], a[:, j]) for j in range(1, a.shape[1])]

def curve(p0, p1, p2, p3):
    t = np.linspace(0, 1, 45)[:, None]
    a, b, c, d = map(lambda p: np.array(p, dtype=float), (p0, p1, p2, p3))
    return (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d

def polygon(parts):
    return np.rint(np.concatenate(parts)).astype(np.int32)

def mask_for(frame):
    lx, ty, rx, ry, by = values(INDEX, frame)
    span = rx-lx
    # Index finger extends off the left edge in most frames.
    ix = lx if lx > 1 else -12
    top_left = (ix + 25, ty + 5) if lx > 1 else (ix, ty)
    bottom_left = (ix - 10, by + 15) if lx > 1 else (ix, by + 12)
    index = polygon([
        curve(top_left,(ix+span*.38,ty-12),(rx-12,ty-15),(rx-7,ry-15)),
        curve((rx-7,ry-15),(rx+9,by+12),(rx-45,by+16),bottom_left),
        curve(bottom_left,(ix+5,by-20),(ix+18,ty+25),top_left),
    ])
    ly, cx, cy, ex, ey, bx = values(THUMB, frame)
    thumb = polygon([
        curve((-12,ly),(cx*.38,ly+8),(cx*.72,cy+4),(cx,cy)),
        curve((cx,cy),(ex-13,cy-4),(ex+8,ey-32),(ex,ey)),
        curve((ex,ey),(ex+8,ey+85),(bx+60,610),(bx,660)),
        np.array([(-12,660),(-12,ly)]),
    ])
    mask = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mask, [index, thumb], 255)
    thumb_mask = np.zeros_like(mask)
    cv2.fillPoly(thumb_mask, [thumb], 255)
    index_mask = np.zeros_like(mask)
    cv2.fillPoly(index_mask, [index], 255)
    return mask, thumb_mask, index_mask

for frame in range(1, 64):
    name = f"flip_the_card_{frame:06}.webp"
    dark = cv2.imread(str(ROOT / "dark" / name))
    light = cv2.imread(str(ROOT / name))
    mask, thumb_mask, index_mask = mask_for(frame)
    mask, thumb_mask, index_mask = mask > 0, thumb_mask > 0, index_mask > 0
    # Restore only warm pixels inside the hand. Preserve the existing shadows
    # and the card wherever it crosses the outline.
    b, g, r = cv2.split(light.astype(np.int16))
    bg = np.max(np.abs(light.astype(np.int16) - [197, 219, 234]), axis=2) < 6
    dark_bg = np.max(np.abs(dark.astype(np.int16) - [17, 18, 20]), axis=2) < 22
    gray = (np.max(dark, axis=2).astype(int) - np.min(dark, axis=2) < 65)
    peach = (r-g > 12) & (g-b > 15) & (r-b > 35)
    muted_skin = thumb_mask & (r-g > 5) & (g-b > 7) & (r-b > 15)
    restore = mask & ((bg & (dark_bg | gray)) | ((peach | muted_skin) & gray))
    result = dark.copy()
    result[restore] = light[restore]
    result[restore & bg] = (170, 199, 232)
    muted = restore & (peach | muted_skin) & ~bg & ((r-b) < 45)
    result[muted] = (0.65 * light[muted] + 0.35 * np.array([170, 199, 232])).astype(np.uint8)
    # At the turn, the traced card's pale pixels can overlap the fingertip.
    # Restore the interior of the finger even when the light frame contains
    # card-colored pixels there.
    tip = index_mask & dark_bg & (r > 150) & (g > 140) & (b > 120)
    result[tip] = (170, 199, 232)
    if 43 <= frame <= 54:
        # The rear finger crosses the thumb while the card turns edge-on.
        # Its light highlight shares the original background color.
        top_y = np.interp(frame, [43, 45, 48, 50, 52, 54],
                          [288, 280, 281, 283, 275, 270])
        rear = polygon([
            curve((-12,top_y+12),(55,top_y-8),(185,top_y-5),(250,top_y+23)),
            curve((250,top_y+23),(275,top_y+50),(255,395),(200,420)),
            np.array([(-12,435),(-12,top_y+12)]),
        ])
        rear_mask = np.zeros((H, W), np.uint8)
        cv2.fillPoly(rear_mask, [rear], 255)
        rear_fill = (rear_mask > 0) & dark_bg & (r > 150) & (g > 140)
        result[rear_fill] = (170, 199, 232)
        mask |= rear_mask > 0
    # Tracing also leaves thin near-black outlines inside the fingers.
    dark_ink = np.max(dark, axis=2) < 105
    ink_fill = mask & dark_ink & (r > 145) & (g > 130)
    result[ink_fill] = (170, 199, 232)
    # Extend skin slightly into dark seams at the traced finger edges.
    rb, rg, rr = cv2.split(result.astype(np.int16))
    skin_edge = ((rr > 100) & (rr-rg > 14) & (rg-rb > 9)).astype(np.uint8)
    near_skin = cv2.dilate(skin_edge, np.ones((7, 7), np.uint8)) > 0
    near_mask = cv2.dilate(mask.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    seam = near_skin & near_mask & dark_ink & (r > 150) & (g > 140)
    result[seam] = (170, 199, 232)
    # Fill isolated black holes enclosed by skin, including the curled fingers.
    roi = result[100:, :500].copy()
    rb, rg, rr = cv2.split(roi.astype(np.int16))
    skin = ((rr > 90) & (rr-rg > 9) & (rg-rb > 6)).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(1-skin, 8)
    holes = np.zeros_like(skin)
    height, width = skin.shape
    for k in range(1, count):
        x, y, w, h, area = stats[k]
        if x > 0 and y > 0 and x+w < width and y+h < height and area < 900:
            component = labels == k
            holes[component & (np.max(roi, axis=2) < 105)] = 255
    if np.any(holes):
        result[100:, :500] = cv2.inpaint(roi, holes, 4, cv2.INPAINT_TELEA)

    cv2.imwrite(str(OUT / name), result, [cv2.IMWRITE_WEBP_QUALITY, 96])
