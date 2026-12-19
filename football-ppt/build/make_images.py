"""Chuan bi hinh anh cho game: doi webp -> png/jpg, cat sat vien, ve chu tieu de va nut bam."""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.dirname(HERE)  # thu muc football-ppt (chua anh-luot-1..3)
OUT = os.path.join(HERE, "assets", "img")
os.makedirs(OUT, exist_ok=True)
FONT = os.path.join(HERE, "fonts", "LuckiestGuy.ttf")


def out(name):
    return os.path.join(OUT, name)


# ------------------------------------------------------------ anh nguon
def backgrounds():
    names = {
        "1.webp": "bg_choose.jpg",      # san co 5 qua bong
        "2.webp": "bg_stadium.jpg",     # san trong, co co
        "3.webp": "bg_goalcam.jpg",     # khung thanh can canh
        "4.webp": "bg_confetti.jpg",    # san co phao giay
        "5.webp": "kick_red7.jpg",
        "6.webp": "kick_green11.jpg",
        "7.webp": "kick_blue10.jpg",
        "8.webp": "kick_yellow9.jpg",
        "9.webp": "kick_purple8.jpg",
    }
    logo = logo_mark()
    for src, dst in names.items():
        im = Image.open(os.path.join(SRC, "anh-luot-1", src)).convert("RGB")
        im = im.resize((1920, 1080), Image.LANCZOS).convert("RGBA")
        # logo dinh vao goc phai tren cua anh (khong dung Slide Master)
        im.alpha_composite(logo, (1920 - logo.width - 12, 12))
        im.convert("RGB").save(out(dst), quality=90, optimize=True)


def logo_mark(size=110, opacity=0.70):
    """Logo English For You 9X, do mo 30% (hien thi 70%), co nen trang tron nhe cho de doc."""
    lg = Image.open(os.path.join(SRC, "logo_english_for_you_9x.png")).convert("RGBA")
    lg = lg.crop(lg.getbbox())
    side = max(lg.size)
    sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    sq.paste(lg, ((side - lg.width) // 2, (side - lg.height) // 2), lg)
    S = size * 3
    disc = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(disc).ellipse([0, 0, S - 1, S - 1], fill=(255, 255, 255, 205))
    inner = sq.resize((int(S * 0.9), int(S * 0.9)), Image.LANCZOS)
    disc.alpha_composite(inner, ((S - inner.width) // 2, (S - inner.height) // 2))
    disc = disc.resize((size, size), Image.LANCZOS)
    a = np.array(disc)
    a[:, :, 3] = (a[:, :, 3] * opacity).astype(np.uint8)
    return Image.fromarray(a)


def cutout(src, dst, max_h=820, strict=False):
    im = Image.open(src).convert("RGBA")
    arr = np.array(im)
    a = arr[:, :, 3].copy()
    a[a < 12] = 0
    # xoa lop "suong trang" ban trong suot con sot lai quanh nhan vat
    haze = (a < 230) & (arr[:, :, :3].min(axis=2) > 205)
    a[haze] = 0
    if strict:  # anh co nen trang mo day hon
        a[a < 170] = 0
    im.putalpha(Image.fromarray(a))
    im = im.crop(im.getbbox())
    if strict:  # to den logo tren bang do (tranh logo thuong hieu)
        arr = np.array(im)
        h, w = arr.shape[:2]
        y0, y1, x0, x1 = int(h * 0.095), int(h * 0.145), int(w * 0.38), int(w * 0.52)
        reg = arr[y0:y1, x0:x1]
        light = reg[:, :, :3].min(axis=2) > 62
        reg[light, :3] = (38, 36, 40)
        im = Image.fromarray(arr)
    if im.height > max_h:
        im = im.resize((round(im.width * max_h / im.height), max_h), Image.LANCZOS)
    im.save(out(dst), optimize=True)
    return im.size


def characters():
    m2 = {
        "06-do-7-vui": "happy_red7", "09-do-7-buon": "sad_red7",
        "08-xanhduong-10-vui": "happy_blue10", "05-xanhduong-10-buon": "sad_blue10",
        "02-vang-9-vui": "happy_yellow9", "03-vang-9-buon": "sad_yellow9",
        "04-xanhla-11-vui": "happy_green11", "01-xanhla-11-buon": "sad_green11",
        "07-tim-8-vui": "happy_purple8", "10-tim-8-buon": "sad_purple8",
    }
    sizes = {}
    for s, d in m2.items():
        sizes[d] = cutout(os.path.join(SRC, "anh-luot-2", s + ".webp"), d + ".png")
    m3 = {
        "01-thumon-dung-cho-a": "keeper_stand", "09-thumon-bay-truot": "keeper_dive_miss",
        "10-thumon-bay-bat-bong": "keeper_dive_catch", "11-thumon-om-bong-vui": "keeper_happy",
    }
    for s, d in m3.items():
        sizes[d] = cutout(os.path.join(SRC, "anh-luot-3", s + ".webp"), d + ".png", max_h=900,
                          strict=(d == "keeper_happy"))
    return sizes


def classic_ball():
    """Doi qua bong do thanh bong trang-den co dien (giong bong trong anh cau thu)."""
    im = Image.open(os.path.join(SRC, "anh-luot-3", "02-bong-do.webp")).convert("RGBA")
    im = im.crop(im.getbbox())
    hsv = np.array(im.convert("RGB").convert("HSV")).astype(float)
    rgba = np.array(im).astype(float)
    sat = hsv[:, :, 1] / 255
    val = hsv[:, :, 2] / 255
    gray = val * 255
    dark = 25 + val * 60
    w = np.clip((sat - 0.25) / 0.3, 0, 1)
    for c in range(3):
        rgba[:, :, c] = gray * (1 - w) + dark * w
    res = Image.fromarray(rgba.astype(np.uint8)).resize((400, round(400 * im.height / im.width)), Image.LANCZOS)
    res.save(out("ball_classic.png"))


# ------------------------------------------------------------ chu nghe thuat
def gradient(size, top, bottom):
    w, h = size
    t = np.linspace(0, 1, h)[:, None]
    arr = np.zeros((h, w, 4), np.uint8)
    for c in range(3):
        arr[:, :, c] = (top[c] * (1 - t) + bottom[c] * t).astype(np.uint8)
    arr[:, :, 3] = 255
    return Image.fromarray(arr)


def art_text(text, size, top, bottom, outline, name, inner=(255, 255, 255), s_in=None, s_out=None, tilt=0):
    font = ImageFont.truetype(FONT, size)
    s_in = s_in or max(4, size // 16)
    s_out = s_out or max(8, size // 9)
    pad = s_in + s_out + size // 4
    bbox = font.getbbox(text)
    W, H = bbox[2] - bbox[0] + 2 * pad, bbox[3] - bbox[1] + 2 * pad + size // 8
    org = (pad - bbox[0], pad - bbox[1])

    def mask(stroke):
        m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).text(org, text, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
        return m

    m_fill, m_in, m_out = mask(0), mask(s_in), mask(s_in + s_out)
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 120))
    sh_mask = m_out.filter(ImageFilter.GaussianBlur(size // 30 + 2))
    img.paste(shadow, (0, size // 14), Image.eval(sh_mask, lambda v: v * 0.55))
    img.paste(Image.new("RGBA", (W, H), outline + (255,)), (0, 0), m_out)
    img.paste(Image.new("RGBA", (W, H), inner + (255,)), (0, 0), m_in)
    img.paste(gradient((W, H), top, bottom), (0, 0), m_fill)
    # vet bong sang phia tren
    hl = Image.new("L", (W, H), 0)
    ImageDraw.Draw(hl).rectangle([0, 0, W, org[1] + int(size * 0.32)], fill=90)
    hl = Image.composite(hl, Image.new("L", (W, H), 0), m_fill).filter(ImageFilter.GaussianBlur(2))
    img.paste(Image.new("RGBA", (W, H), (255, 255, 255, 255)), (0, 0), hl)
    if tilt:
        img = img.rotate(tilt, resample=Image.BICUBIC, expand=True)
    img = img.crop(img.getbbox())
    img.save(out(name + ".png"))
    return img.size


def button(text, name, c_top, c_bottom, border, w=760, h=230, icon=None, fsize=120):
    S = 3  # ve phong to roi thu nho cho min
    W, H = w * S, h * S
    img = Image.new("RGBA", (W, H + 14 * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = H // 2
    d.rounded_rectangle([4 * S, 14 * S, W - 4 * S, H + 10 * S], r, fill=(0, 0, 0, 90))  # bong do
    d.rounded_rectangle([0, 0, W - 1, H - 1], r, fill=border + (255,))
    inset = 12 * S
    body = gradient((W - 2 * inset, H - 2 * inset), c_top, c_bottom)
    m = Image.new("L", body.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, body.width - 1, body.height - 1], r - inset, fill=255)
    img.paste(body, (inset, inset), m)
    gl = Image.new("L", (W, H + 14 * S), 0)
    ImageDraw.Draw(gl).rounded_rectangle([inset + 20 * S, inset + 6 * S, W - inset - 20 * S, H // 2 - 4 * S],
                                         r // 2, fill=95)
    img.paste(Image.new("RGBA", img.size, (255, 255, 255, 255)), (0, 0), gl)
    font = ImageFont.truetype(FONT, fsize * S)
    tb = font.getbbox(text)
    tw = tb[2] - tb[0]
    icon_w = int(H * 0.5) if icon else 0
    gap = 26 * S if icon else 0
    x0 = (W - tw - icon_w - gap) // 2
    cy = H // 2
    if icon == "home":
        s = icon_w
        x, y = x0, cy - s // 2
        pts_roof = [(x, y + s * 0.5), (x + s * 0.5, y + s * 0.02), (x + s, y + s * 0.5)]
        d.line(pts_roof, fill=(255, 255, 255), width=int(s * 0.16), joint="curve")
        d.rectangle([x + s * 0.18, y + s * 0.48, x + s * 0.82, y + s * 0.98], fill=(255, 255, 255))
        d.rectangle([x + s * 0.42, y + s * 0.66, x + s * 0.58, y + s * 0.98], fill=border)
    elif icon == "star":
        s = icon_w
        import math
        cx, cyy = x0 + s / 2, cy
        pts = []
        for k in range(10):
            ang = -math.pi / 2 + k * math.pi / 5
            rr = s / 2 if k % 2 == 0 else s / 4.6
            pts.append((cx + rr * math.cos(ang), cyy + rr * math.sin(ang)))
        d.polygon(pts, fill=(255, 236, 120), outline=border)
    elif icon == "back":
        s = icon_w
        d.polygon([(x0 + s * 0.85, cy - s * 0.45), (x0 + s * 0.85, cy + s * 0.45), (x0 + s * 0.05, cy)],
                  fill=(255, 255, 255))
    elif icon == "play":
        s = icon_w
        d.polygon([(x0 + s * 0.15, cy - s * 0.45), (x0 + s * 0.15, cy + s * 0.45), (x0 + s * 0.95, cy)],
                  fill=(255, 255, 255))
    tx = x0 + icon_w + gap - tb[0]
    ty = cy - (tb[1] + tb[3]) // 2
    d.text((tx, ty), text, font=font, fill=(255, 255, 255), stroke_width=7 * S, stroke_fill=border)
    img = img.resize((W // S, (H + 14 * S) // S), Image.LANCZOS)
    img.save(out(name + ".png"))
    return img.size


def done_overlay():
    """Lop phu lam mo qua bong da tra loi dung (trang mo, vien mem)."""
    S = 600
    a = Image.new("L", (S, S), 0)
    ImageDraw.Draw(a).ellipse([24, 24, S - 24, S - 24], fill=190)
    a = a.filter(ImageFilter.GaussianBlur(9))
    img = Image.new("RGBA", (S, S), (238, 244, 238, 0))
    img.putalpha(a)
    img.resize((300, 300), Image.LANCZOS).save(out("done_overlay.png"))


def played_overlay():
    S = 600
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse([8, 8, S - 8, S - 8], fill=(20, 30, 60, 165), outline=(255, 255, 255, 235), width=16)
    pts = [(S * 0.24, S * 0.52), (S * 0.43, S * 0.70), (S * 0.77, S * 0.32)]
    d.line(pts, fill=(20, 60, 20, 255), width=86, joint="curve")
    d.line(pts, fill=(80, 230, 90, 255), width=62, joint="curve")
    for p in (pts[0], pts[2]):
        d.ellipse([p[0] - 31, p[1] - 31, p[0] + 31, p[1] + 31], fill=(80, 230, 90, 255))
    img = img.resize((300, 300), Image.LANCZOS)
    img.save(out("played_overlay.png"))


def build():
    backgrounds()
    print(characters())
    classic_ball()
    print("FOOTBALL", art_text("FOOTBALL", 230, (255, 245, 140), (255, 168, 0), (120, 30, 0), "t_football"))
    print("CHALLENGE", art_text("CHALLENGE", 200, (190, 255, 120), (40, 190, 40), (10, 70, 20), "t_challenge"))
    print("GOAL", art_text("GOAL!", 300, (255, 250, 150), (255, 150, 0), (190, 20, 20), "t_goal", tilt=4))
    print("OHNO", art_text("OH NO!", 260, (200, 235, 255), (60, 140, 255), (20, 30, 110), "t_ohno", tilt=-4))
    print("CONGRATS", art_text("CONGRATULATIONS!", 170, (255, 250, 160), (255, 150, 30), (150, 20, 80), "t_congrats"))
    print("CHOOSE", art_text("CHOOSE A BALL!", 150, (255, 236, 110), (255, 120, 0), (20, 60, 150), "t_choose"))
    print("CHAMP", art_text("YOU ARE THE CHAMPIONS!", 100, (255, 236, 110), (255, 120, 0), (20, 60, 150), "t_champions"))
    print("SUB", art_text("ENGLISH QUIZ GAME", 90, (150, 235, 255), (0, 120, 255), (10, 30, 100), "t_subtitle"))
    print(button("START", "btn_start", (120, 235, 80), (25, 150, 40), (10, 80, 20), icon="play", w=780, h=240, fsize=140))
    print(button("HOME", "btn_home", (255, 190, 70), (240, 110, 20), (120, 45, 0), icon="home", w=560, h=190, fsize=104))
    print(button("BACK", "btn_back", (120, 200, 255), (30, 110, 230), (10, 40, 120), icon="back", w=560, h=190, fsize=104))
    print(button("FINISH", "btn_finish", (255, 110, 150), (200, 30, 90), (100, 0, 40), icon="star", w=620, h=190, fsize=104))
    print(button("PLAY AGAIN", "btn_again", (120, 200, 255), (30, 110, 230), (10, 40, 120), icon="play", w=820, h=200, fsize=104))
    played_overlay()
    done_overlay()
    music_icon()


def music_icon():
    S = 300
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([0, 0, S - 1, S - 1], fill=(30, 110, 220, 255))
    d.polygon([(70, 120), (110, 120), (160, 75), (160, 225), (110, 180), (70, 180)], fill="white")
    for r in (45, 80):
        d.arc([160 - r, 150 - r, 160 + r, 150 + r], -50, 50, fill="white", width=14)
    im.save(out("icon_music.png"))


if __name__ == "__main__":
    build()
