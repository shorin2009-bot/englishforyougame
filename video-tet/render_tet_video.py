"""Render the 16:9 "Tet is coming" video.

Takes the voice track of the original clip, replaces its visuals with the
seven illustrations (one per sentence), adds gentle Ken Burns motion,
cross-fades, falling peach petals and karaoke-style English subtitles.

Usage:
    python3 render_tet_video.py <original.mp4> <images_dir> <font.woff> <out_dir>
"""
import math
import random
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC_VIDEO, IMG_DIR, FONT_PATH, OUT_DIR = sys.argv[1:5]
OUT_DIR = Path(OUT_DIR)
W, H, FPS = 1920, 1080, 30
DURATION = 18.112
NFRAMES = math.ceil(DURATION * FPS)
XFADE = 0.5  # seconds of cross-fade between scenes

# ---------------------------------------------------------------- script ---
# Word timings measured from the voice track (seconds).
SENTENCES = [
    [("Spring", 0.81), ("is", 1.32), ("coming.", 1.50), (None, 2.28)],
    [("Tet", 2.85), ("is", 3.27), ("coming.", 3.48), (None, 4.17)],
    [("She", 5.07), ("sells", 5.28), ("peach", 5.70), ("flowers.", 6.09), (None, 6.81)],
    [("Her", 7.29), ("cheeks", 7.47), ("shine.", 7.98), (None, 8.58)],
    [("Her", 9.30), ("eyes", 9.51), ("smile.", 9.85), (None, 10.47)],
    [("Her", 11.46), ("smile", 11.61), ("is", 12.21), ("shy.", 12.39), (None, 13.02)],
    [("She", 14.22), ("sells", 14.43), ("peach", 14.88), ("flowers.", 15.27), (None, 15.99)],
]

# Scene: image, start, end, motion (zoom, cx, cy) -> (zoom, cx, cy)
SCENES = [
    ("1.webp", 0.00, 2.55, (1.32, 0.33, 0.33), (1.04, 0.50, 0.50)),   # Spring is coming
    ("5.webp", 2.55, 4.60, (1.04, 0.50, 0.50), (1.22, 0.60, 0.38)),   # Tet is coming
    ("4.webp", 4.60, 7.05, (1.22, 0.40, 0.50), (1.22, 0.60, 0.48)),   # She sells peach flowers
    ("6.webp", 7.05, 8.95, (1.06, 0.50, 0.50), (1.28, 0.44, 0.42)),   # Her cheeks shine
    ("2.webp", 8.95, 11.00, (1.30, 0.42, 0.40), (1.10, 0.46, 0.48)),  # Her eyes smile
    ("3.webp", 11.00, 13.60, (1.20, 0.56, 0.45), (1.26, 0.44, 0.42)), # Her smile is shy
    ("7.webp", 13.60, DURATION, (1.28, 0.50, 0.42), (1.03, 0.50, 0.50)),  # She sells peach flowers
]


def ease(p):
    p = min(max(p, 0.0), 1.0)
    return 0.6 * p + 0.4 * (0.5 - 0.5 * math.cos(math.pi * p))


def smooth(p):
    p = min(max(p, 0.0), 1.0)
    return p * p * (3 - 2 * p)


# ---------------------------------------------------------------- images ---
images = {}
for name, *_ in SCENES:
    if name not in images:
        im = Image.open(Path(IMG_DIR) / name).convert("RGB")
        images[name] = im.resize((W, H), Image.LANCZOS)


def render_scene(idx, t):
    name, start, end, a, b = SCENES[idx]
    p = ease((t - (start - XFADE / 2)) / ((end + XFADE / 2) - (start - XFADE / 2)))
    z = a[0] + (b[0] - a[0]) * p
    cx = a[1] + (b[1] - a[1]) * p
    cy = a[2] + (b[2] - a[2]) * p
    vw, vh = W / z, H / z
    left = min(max(cx * W - vw / 2, 0), W - vw)
    top = min(max(cy * H - vh / 2, 0), H - vh)
    s = 1 / z
    return images[name].transform((W, H), Image.AFFINE, (s, 0, left, 0, s, top),
                                  resample=Image.BICUBIC)


# ---------------------------------------------------------------- petals ---
def make_petal(size, tint):
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((S * 0.18, S * 0.05, S * 0.82, S * 0.95), fill=tint + (235,))
    # notch at the tip of the petal
    d.ellipse((S * 0.42, S * -0.04, S * 0.58, S * 0.12), fill=(0, 0, 0, 0))
    # lighter centre for a soft 3D look
    d.ellipse((S * 0.34, S * 0.25, S * 0.66, S * 0.80), fill=(255, 236, 242, 120))
    im = im.filter(ImageFilter.GaussianBlur(S * 0.03))
    return im.resize((size, int(size * 1.0)), Image.LANCZOS)


rng = random.Random(7)
PETALS = []
for _ in range(16):
    size = rng.randint(20, 38)
    PETALS.append(dict(
        sprite=make_petal(size, rng.choice([(255, 170, 196), (255, 150, 182), (252, 190, 208)])),
        x0=rng.uniform(-100, W + 50),
        y0=rng.uniform(-H, H),
        vy=rng.uniform(55, 110),          # px / s downward
        vx=rng.uniform(15, 45),           # gentle wind to the right
        amp=rng.uniform(20, 60), freq=rng.uniform(0.25, 0.6), ph=rng.uniform(0, 6.28),
        rot0=rng.uniform(0, 360), vrot=rng.uniform(-70, 70),
        flip=rng.uniform(0.6, 1.4), alpha=rng.uniform(0.75, 0.95),
    ))


def draw_petals(frame, t):
    for pt in PETALS:
        span = H + 200
        y = (pt["y0"] + pt["vy"] * t) % span - 100
        x = (pt["x0"] + pt["vx"] * t + pt["amp"] * math.sin(pt["freq"] * 6.283 * t + pt["ph"])) % (W + 200) - 100
        sp = pt["sprite"]
        # fake 3D tumble: squash width with a sine, then rotate
        sq = max(0.25, abs(math.cos(pt["flip"] * t + pt["ph"])))
        sp = sp.resize((max(2, int(sp.width * sq)), sp.height), Image.BILINEAR)
        sp = sp.rotate(pt["rot0"] + pt["vrot"] * t, resample=Image.BICUBIC, expand=True)
        if pt["alpha"] < 1:
            a = sp.getchannel("A").point(lambda v, k=pt["alpha"]: int(v * k))
            sp.putalpha(a)
        frame.alpha_composite(sp, (int(x), int(y)))


# -------------------------------------------------------------- vignette ---
yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2)
VIGNETTE = (1 - 0.22 * np.clip((r - 0.65) / 0.75, 0, 1) ** 1.6)[..., None].astype(np.float32)

# ------------------------------------------------------------- subtitles ---
FONT = ImageFont.truetype(FONT_PATH, 84)
GOLD = (255, 214, 74, 255)
WHITE = (255, 255, 255, 255)


def sub_window(i):
    words = SENTENCES[i]
    start = words[0][1] - 0.20
    if i + 1 < len(SENTENCES):
        end = min(words[-1][1] + 0.70, SENTENCES[i + 1][0][1] - 0.25)
    else:
        end = words[-1][1] + 1.30
    return start, end


_sub_cache = {}


def sub_image(i, active):
    key = (i, active)
    if key in _sub_cache:
        return _sub_cache[key]
    words = [w for w, _ in SENTENCES[i] if w]
    space = FONT.getlength(" ")
    widths = [FONT.getlength(w) for w in words]
    text_w = sum(widths) + space * (len(words) - 1)
    pad_x, pad_y = 56, 22
    asc, desc = FONT.getmetrics()
    box_w, box_h = int(text_w + 2 * pad_x), int(asc + desc + 2 * pad_y - 18)
    im = Image.new("RGBA", (box_w + 40, box_h + 40), (0, 0, 0, 0))
    # soft drop shadow
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((20, 26, 20 + box_w, 26 + box_h), radius=box_h // 2, fill=(0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((20, 20, 20 + box_w, 20 + box_h), radius=box_h // 2,
                        fill=(150, 18, 30, 200), outline=(255, 205, 90, 255), width=4)
    x = 20 + pad_x
    y = 20 + pad_y - 10
    for k, (w, ww) in enumerate(zip(words, widths)):
        col = GOLD if k == active else WHITE
        d.text((x, y), w, font=FONT, fill=col, stroke_width=3, stroke_fill=(90, 8, 18, 255))
        x += ww + space
    _sub_cache[key] = im
    return im


def draw_subtitle(frame, t):
    for i, words in enumerate(SENTENCES):
        s, e = sub_window(i)
        if not (s <= t <= e):
            continue
        active = -1
        for k in range(len(words) - 1):
            if words[k][1] <= t < words[k + 1][1] + (0.35 if k == len(words) - 2 else 0):
                active = k
        img = sub_image(i, active)
        fade = min(smooth((t - s) / 0.18), smooth((e - t) / 0.18))
        dy = int((1 - fade) * 14)
        if fade < 1:
            img = img.copy()
            img.putalpha(img.getchannel("A").point(lambda v: int(v * fade)))
        frame.alpha_composite(img, ((W - img.width) // 2, H - img.height - 40 + dy))


# ----------------------------------------------------------------- render ---
OUT_DIR.mkdir(parents=True, exist_ok=True)
out_mp4 = OUT_DIR / "Tet_is_coming_16x9.mp4"
ff = subprocess.Popen([
    "ffmpeg", "-v", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
    "-i", SRC_VIDEO,
    "-map", "0:v", "-map", "1:a",
    "-af", f"afade=t=out:st={DURATION - 0.6:.3f}:d=0.6",
    "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
    str(out_mp4),
], stdin=subprocess.PIPE)

for f in range(NFRAMES):
    t = f / FPS
    # which scene(s) are visible
    idx = max(i for i, sc in enumerate(SCENES) if t >= sc[1] - XFADE / 2) if t >= 0 else 0
    base = np.asarray(render_scene(idx, t), dtype=np.float32)
    nxt = idx + 1
    if nxt < len(SCENES) and t > SCENES[nxt][1] - XFADE / 2:
        idx = nxt
        base = np.asarray(render_scene(idx, t), dtype=np.float32)
    if idx > 0:
        cut = SCENES[idx][1]
        a = smooth((t - (cut - XFADE / 2)) / XFADE)
        if a < 1:
            prev = np.asarray(render_scene(idx - 1, t), dtype=np.float32)
            base = prev * (1 - a) + base * a
    base *= VIGNETTE
    # fade in from black / out to black
    base *= min(smooth(t / 0.4), smooth((DURATION - t) / 0.7))
    frame = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).convert("RGBA")
    draw_petals(frame, t)
    draw_subtitle(frame, t)
    ff.stdin.write(frame.convert("RGB").tobytes())
    if f % 60 == 0:
        print(f"frame {f}/{NFRAMES}", flush=True)

ff.stdin.close()
ff.wait()


# -------------------------------------------------------------------- srt ---
def ts(x):
    ms = int(round(x * 1000))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


with open(OUT_DIR / "Tet_is_coming_subtitles.srt", "w", encoding="utf-8") as fh:
    for i, words in enumerate(SENTENCES):
        s, e = sub_window(i)
        fh.write(f"{i + 1}\n{ts(s)} --> {ts(e)}\n{' '.join(w for w, _ in words if w)}\n\n")

print("done:", out_mp4)
