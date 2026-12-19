"""Render a crisp card face onto the front-facing dark flip frames.

Run after restore-flip-skin.py. Requires Pillow, fontTools, NumPy and OpenCV.
The panel is projected onto its position in each frame.
"""
from pathlib import Path
from io import BytesIO
import shutil
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps
from fontTools.ttLib import TTFont

ROOT = Path("public/baked/dark")
OUT = ROOT / "clean"
OUT.mkdir(exist_ok=True)
S = 4
font_path = Path("scripts/assets/patrick-hand.ttf")
font_data = None
if font_path.exists():
    font_data = font_path.read_bytes()
else:
    for path in Path(".next/static/media").glob("*.woff2"):
        font = TTFont(path)
        if font["name"].getDebugName(1) == "Patrick Hand" and ord("A") in font.getBestCmap():
            font.flavor = None
            buf = BytesIO()
            font.save(buf)
            font_data = buf.getvalue()
            font_path.parent.mkdir(parents=True, exist_ok=True)
            font_path.write_bytes(font_data)
            break
if font_data is None:
    font_data = Path("C:/Windows/Fonts/comic.ttf").read_bytes()

def font(size):
    return ImageFont.truetype(BytesIO(font_data), round(size*S))

def box(coords):
    return tuple(round(v*S) for v in coords)

ink = "#f2eae0"
face = Image.new("RGB", (350*S, 386*S), "#1f1b18")
d = ImageDraw.Draw(face)
def label(x, y, value, size, color=ink):
    d.text((round(x*S), round(y*S)), value, font=font(size), fill=color, anchor="lt")

label(14, 17, "Fullstack Engineer / Developer", 17)
label(14, 43, "Mayank Mishra", 37)
label(14, 82, "Software Engineer", 19)
label(14, 120, "about me", 21)
bio = ("Full-stack developer building smart web apps with MERN, Next.js, "
       "Socket.io, Django & FastAPI, plus RAG with LangChain, Hugging Face, "
       "MongoDB Atlas & PyTorch LLMs.")
lines, line = [], ""
for word in bio.split():
    candidate = (line + " " + word).strip()
    if d.textlength(candidate, font=font(13)) > 316*S and line:
        lines.append(line)
        line = word
    else:
        line = candidate
lines.append(line)
for i, line in enumerate(lines):
    label(14, 147+i*15, line, 13)
label(14, 207, "technical skills", 21)
d.line(box((14, 231, 137, 229)), fill="#e7c53a", width=2*S)

skills = [
    ("next.js", None, "#111111"),
    ("mongodb", "skills/mongodb.png", "#dcead2"),
    ("langchain", "skills/langchain.jpg", "#f5e5b8"),
    ("electron.js", "skills/electron.png", "#d9e9ee"),
    ("node.js", "nodejs.png", "#e6eed8"),
    ("google colab", "googlecollab.png", "#fce8d5"),
    ("postgresql", "sql.png", "#dce5ee"),
    ("fastapi", "fastapi.png", "#d5ece9"),
]
for i, (name, asset, color) in enumerate(skills):
    x, y = 14 + (i % 4)*82, 242 + (i//4)*70
    d.rounded_rectangle(box((x, y, x+51, y+48)), radius=4*S,
                        fill=color, outline=ink, width=2*S)
    if asset:
        path = Path("public") / asset
        with Image.open(path) as im:
            im = im.convert("RGBA")
            pixels = np.asarray(im)
            content = (pixels[..., 3] > 32) & (pixels[..., :3].min(axis=2) < 225)
            yy, xx = np.where(content)
            if len(xx):
                im = im.crop((int(xx.min()), int(yy.min()), int(xx.max())+1, int(yy.max())+1))
            pixels = np.array(im)
            white = pixels[..., :3].min(axis=2) > 242
            pixels[white, 3] = 0
            im = Image.fromarray(pixels)
            im = ImageOps.contain(im, (34*S, 34*S), Image.Resampling.LANCZOS)
            face.paste(im, (round((x+25.5)*S-im.width/2),
                            round((y+24)*S-im.height/2)), im)
    else:
        d.ellipse(box((x+10, y+8, x+41, y+39)), outline=ink, width=2*S)
        label(x+18, y+10, "N", 23)
    width = d.textlength(name, font=font(12))
    label(x+25.5-width/(2*S), y+51, name, 12)

# Keep the ink border attached to the card as it turns.
d.line(box((211, 1, 348, 1, 348, 80)), fill="#81766a", width=round(1.4*S))

texture = np.asarray(face)[:, :, ::-1].copy()
src = np.float32([[0, 0], [face.width-1, 0],
                  [face.width-1, face.height-1], [0, face.height-1]])

def find_panel(image):
    delta = np.max(np.abs(image.astype(np.int16) - [24, 27, 31]), axis=2)
    mask = (delta < 6).astype(np.uint8)*255
    mask[:90] = 0
    mask[550:] = 0
    mask[:, :620] = 0
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((21, 21), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None
    contour = max(contours, key=cv2.contourArea)
    x, y, w, h = cv2.boundingRect(contour)
    if w < 220 or h < 100 or cv2.contourArea(contour) < w*h*.68:
        return None
    return np.float32([[x, y], [x+w-1, y], [x+w-1, y+h-1], [x, y+h-1]])

# The panel is nearly rectangular. These frames have broken ink at an edge
# or a narrow perspective angle that makes the color bounds incomplete.
EDGE_QUADS = {
    23: [[639, 155], [943, 155], [943, 516], [639, 516]],
    30: [[639, 155], [943, 155], [943, 516], [639, 516]],
    45: [[664, 237], [964, 237], [964, 455], [664, 455]],
    46: [[667, 245], [988, 242], [990, 432], [667, 442]],
    47: [[670, 256], [985, 254], [990, 424], [670, 431]],
    48: [[673, 265], [984, 257], [987, 390], [673, 394]],
    49: [[674, 284], [984, 285], [985, 391], [674, 394]],
    50: [[687, 308], [986, 295], [990, 353], [686, 365]],
}

for n in range(1, 64):
    name = f"flip_the_card_{n:06}.webp"
    source = ROOT / "skin" / name
    image = cv2.imread(str(source))
    quad = np.float32(EDGE_QUADS[n]) if n in EDGE_QUADS else find_panel(image) if n <= 49 else None
    if quad is None:
        shutil.copyfile(source, OUT / name)
        continue
    # Supersample the projection for smooth letters and icon edges.
    transform = cv2.getPerspectiveTransform(src, quad*2)
    warped = cv2.warpPerspective(texture, transform, (2304, 1296),
                                flags=cv2.INTER_LINEAR)
    warped = cv2.resize(warped, (1152, 648), interpolation=cv2.INTER_AREA)
    mask = np.zeros((648, 1152), np.uint8)
    cv2.fillConvexPoly(mask, np.rint(quad).astype(np.int32), 255)
    if n <= 50:
        # Remove detached fragments of the traced border around the panel.
        x, y, w, h = cv2.boundingRect(quad.astype(np.int32))
        surrounding = np.zeros_like(mask, dtype=bool)
        surrounding[max(0, y-35):min(648, y+h+30),
                    x:min(1152, x+w+75)] = True
        image[surrounding & (mask == 0)] = (17, 18, 20)
    alpha = cv2.GaussianBlur(mask, (3, 3), 0).astype(np.float32)[..., None]/255
    result = (warped*alpha + image*(1-alpha)).astype(np.uint8)
    cv2.imwrite(str(OUT / name), result, [cv2.IMWRITE_WEBP_QUALITY, 96])
