"""Tach anh thanh: nen trong (plate) + cac sprite chi tiet (PNG trong suot)."""
import sys, os, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(__file__))
import lama

SRC = sys.argv[1]; OUT = sys.argv[2]; ONLY = sys.argv[3:] 
os.makedirs(OUT, exist_ok=True)

def load(i):
    return cv2.cvtColor(cv2.imread(f'{SRC}/src{i}.jpg'), cv2.COLOR_BGR2RGB)
class Ctx:
    def __init__(s, im):
        s.im = im; s.H, s.W = im.shape[:2]
        s.hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV).astype(np.int32)  # H 0-180, S,V 0-255
    def z(s): return np.zeros((s.H, s.W), np.uint8)
    def poly(s, pts):
        m = s.z(); cv2.fillPoly(m, [np.array(pts, np.int32)], 255); return m
    def ell(s, cx, cy, rx, ry=None):
        m = s.z(); cv2.ellipse(m, (int(cx), int(cy)), (int(rx), int(ry or rx)), 0, 0, 360, 255, -1); return m
    def rect(s, x0, y0, x1, y1, r=0):
        m = s.z()
        if r <= 0: cv2.rectangle(m, (x0, y0), (x1, y1), 255, -1); return m
        cv2.rectangle(m, (x0 + r, y0), (x1 - r, y1), 255, -1); cv2.rectangle(m, (x0, y0 + r), (x1, y1 - r), 255, -1)
        for cx, cy in [(x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)]: cv2.circle(m, (cx, cy), r, 255, -1)
        return m
    def line(s, pts, w):
        m = s.z(); cv2.polylines(m, [np.array(pts, np.int32)], False, 255, int(w)); 
        for p in pts: cv2.circle(m, tuple(map(int, p)), int(w // 2), 255, -1)
        return m
    def annulus(s, cx, cy, r0, r1, ry_scale=1.0):
        a = s.ell(cx, cy, r1, r1 * ry_scale); b = s.ell(cx, cy, r0, r0 * ry_scale); return sub(a, b)
    def hsv_in(s, h0, h1, s0=0, s1=255, v0=0, v1=255):
        H, S, V = s.hsv[..., 0], s.hsv[..., 1], s.hsv[..., 2]
        hm = (H >= h0) & (H <= h1) if h0 <= h1 else (H >= h0) | (H <= h1)
        return (hm & (S >= s0) & (S <= s1) & (V >= v0) & (V <= v1)).astype(np.uint8) * 255
    # colour helpers (OpenCV hue 0-180)
    def yellow(s): return s.hsv_in(15, 38, 110, 255, 150, 255)
    def magenta(s): return s.hsv_in(150, 178, 90, 255, 120, 255)
    def blue_txt(s): return s.hsv_in(100, 125, 120, 255, 40, 230)
    def skin(s): return s.hsv_in(0, 22, 25, 150, 150, 255)
def U(*ms):
    r = ms[0].copy()
    for m in ms[1:]: r = np.maximum(r, m)
    return r
def I(a, b): return np.minimum(a, b)
def sub(a, b): return np.where(b > 0, 0, a).astype(np.uint8)
def dil(m, r): 
    if r <= 0: return m
    return cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
def ero(m, r): return cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
def fill(m):
    c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    r = np.zeros_like(m); cv2.drawContours(r, c, -1, 255, -1); return r
def close(m, r): return ero(dil(m, r), r)
def keep_big(m, mn=60):
    n, lab, st, _ = cv2.connectedComponentsWithStats((m > 0).astype(np.uint8), 8)
    r = np.zeros_like(m)
    for i in range(1, n):
        if st[i, 4] >= mn: r[lab == i] = 255
    return r

# ---------------------------------------------------------------- specs
# element = (name, alpha_mask, hole_mask or None, method)  method: lama | pp | onion
def spec(i, c):
    E = []; P = c.z(); X = c.z()   # P protect (kids in front), X extra pixels never used as fill source
    def add(n, m, hole=None, meth='lama'): E.append((n, m, hole, meth))
    if i == 2:  # circle
        P = dil(c.poly([(677, 521), (684, 528), (680, 536), (640, 566), (650, 580), (650, 600), (636, 620), (605, 640), (520, 672), (515, 600), (560, 578), (597, 555), (620, 546)]), 2)
        kid = U(c.hsv_in(0, 19, 35, 255, 0, 255), c.hsv_in(0, 180, 0, 255, 0, 110))
        P = U(P, dil(close(keep_big(I(I(sub(c.ell(867, 463, 350), c.ell(867, 463, 262)), c.rect(0, 270, 9999, 9999)), kid), 80), 3), 2))
        sky = c.hsv_in(95, 118, 60, 255, 120, 255)
        X = sub(c.rect(0, 0, 9999, 9999), sky)
        chalk = I(c.rect(62, 318, 290, 595), U(c.hsv_in(0, 180, 0, 70, 175, 255), c.yellow()))
        add('chalk', dil(keep_big(chalk, 20), 4))
        add('glow', sub(c.annulus(867, 463, 246, 338), c.rect(0, 755, 9999, 9999)), sub(c.ell(867, 463, 345), c.rect(0, 755, 9999, 9999)), 'pp')
        add('sun', c.ell(867, 464, 254, 256), None, 'pp')
        add('ring', dil(I(c.annulus(867, 463, 236, 306), keep_big(c.magenta(), 30)), 7), None, 'pp')
        for nm, reg in [('ball', c.ell(538, 155, 160, 150)), ('clock', c.ell(1150, 135, 160, 150)), ('donut', c.ell(1450, 258, 172, 140))]:
            m = fill(close(keep_big(sub(reg, sky), 400), 6))
            add(nm, dil(m, 5), dil(U(m, I(reg, dil(m, 30)), c.rect(1000, 0, 1300, 30) if nm == 'clock' else c.z()), 6), 'onion' if nm == 'donut' else 'pp')
        E[4] = ('ball', U(E[4][1], dil(I(c.poly([(570, 230), (640, 230), (625, 302), (580, 270)]), X), 4)), dil(U(E[4][2], c.poly([(565, 225), (645, 225), (630, 310), (575, 275)])), 4), 'pp')
        for nm, box in [('spark1', (680, 45, 780, 155)), ('spark2', (1138, 282, 1238, 382))]:
            add(nm, dil(I(c.rect(*box), c.yellow()), 6), dil(I(c.rect(*box), c.yellow()), 14), 'pp')
    elif i == 7:  # triangle
        add('tri', dil(c.poly([(828, 226), (516, 719), (1140, 719)]), 22), None, 'onion')
        add('burst', dil(I(c.rect(848, 128, 992, 258), c.yellow()), 7))
        add('b1', U(c.ell(605, 332, 70), c.line([(632, 376), (668, 412), (712, 444)], 56)))
        add('b2', U(c.ell(1080, 350, 70), c.line([(1052, 396), (1015, 436), (962, 462)], 56)))
        add('b3', U(c.ell(835, 822, 76), c.line([(862, 776), (895, 750), (908, 694)], 58)))
    elif i == 5:  # square numbered
        add('sq', dil(c.rect(600, 232, 1081, 696, 16), 16), dil(c.rect(600, 232, 1081, 696, 16), 34), 'pp')
        add('eq', U(c.rect(822, 216, 866, 278, 8), c.rect(586, 448, 648, 494, 8), c.rect(1031, 448, 1092, 494, 8), c.rect(822, 650, 866, 714, 8)), None, 'pp')
        add('b1', U(c.ell(840, 104, 70), c.line([(843, 160), (843, 222)], 54)))
        add('b2', U(c.ell(1168, 425, 70), c.line([(1136, 462), (1094, 496)], 52)))
        add('b3', U(c.ell(840, 815, 72), c.line([(843, 696), (843, 760)], 54)))
        add('b4', U(c.ell(532, 425, 68), c.line([(556, 466), (588, 494)], 48)))
    elif i == 3:  # 90 degrees
        P = I(c.poly([(440, 300), (612, 300), (612, 620), (440, 620)]), sub(c.rect(0, 0, 9999, 9999), c.hsv_in(100, 125, 120, 255, 150, 255)))
        for k, (x, y) in enumerate([(612, 262), (1000, 262), (612, 640), (1000, 640)]):
            add(f'c{k+1}', c.rect(x - 2, y - 4, x + 86, y + 80, 6))
        add('deg', c.rect(664, 420, 1036, 566, 20))
        add('burst', dil(I(c.rect(1052, 58, 1228, 224), c.yellow()), 7))
    elif i == 6:  # green parallelogram
        add('para', dil(c.poly([(657, 321), (1216, 321), (1046, 682), (492, 682)]), 18), dil(c.poly([(657, 321), (1216, 321), (1046, 682), (492, 682)]), 32), 'pp')
        for k, (x, y) in enumerate([(897, 262), (1173, 513), (800, 718), (540, 440)]):
            add(f'b{k+1}', c.ell(x, y + 3, 78))
    elif i == 4:  # 6cm / 4cm
        add('top', c.rect(818, 209, 990, 281, 30))
        add('bot', c.rect(731, 547, 904, 620, 30))
        add('left', c.rect(486, 342, 642, 419, 30))
        add('right', c.rect(1093, 369, 1250, 445, 30))
        add('banner', c.rect(426, 642, 1247, 753, 50), c.rect(420, 636, 1253, 759, 54), 'pp')
    elif i == 1:  # parallel
        add('title', c.rect(593, 178, 1150, 270, 42), c.rect(587, 172, 1156, 276, 46), 'pp')
        add('rays', dil(I(U(c.rect(510, 175, 585, 280), c.rect(1160, 175, 1232, 280)), c.yellow()), 6))
        add('arr_t', c.rect(850, 274, 938, 340, 12))
        add('arr_b', c.rect(760, 532, 848, 606, 12))
        add('arr_l', c.rect(570, 402, 642, 465, 12))
        add('arr_r', c.rect(1060, 397, 1130, 460, 12))
        add('banner', c.rect(420, 622, 1260, 770, 70), c.rect(414, 616, 1266, 776, 74), 'pp')
    elif i == 8:  # outro
        P = I(U(c.rect(460, 240, 565, 350), c.rect(1145, 255, 1245, 352)), dil(c.skin(), 1))
        cloud = c.poly([(560, 190), (600, 130), (700, 98), (800, 72), (900, 66), (1000, 76), (1100, 104), (1172, 155), (1203, 240), (1214, 330), (1200, 420), (1186, 500), (1100, 548), (1000, 565), (900, 566), (800, 556), (700, 548), (600, 522), (528, 472), (506, 390), (514, 300), (528, 240)])
        add('cloud', dil(cloud, 12), dil(cloud, 30), 'pp')
        inner = ero(cloud, 10)
        blue = keep_big(I(inner, c.blue_txt()), 40)
        n, lab, st, cen = cv2.connectedComponentsWithStats((blue > 0).astype(np.uint8), 8)
        l1 = c.z(); l2 = c.z()
        for k in range(1, n):
            (l1 if cen[k][1] < 268 else l2)[lab == k] = 255
        add('t1', dil(l1, 4), None, 'pp'); add('t2', dil(l2, 4), None, 'pp')
        add('t3', dil(keep_big(I(inner, c.magenta()), 40), 4), None, 'pp')
        add('deco', dil(keep_big(I(inner, c.yellow()), 30), 5), None, 'pp')
        add('s1', U(dil(c.ell(533, 738, 84), 2), c.rect(458, 790, 610, 846, 20)))
        add('s2', U(dil(c.poly([(712, 642), (612, 818), (814, 818)]), 9), c.rect(610, 800, 818, 846, 20)))
        add('s3', U(c.rect(818, 650, 990, 822, 14), c.rect(818, 800, 990, 846, 20)))
        add('s4', U(dil(c.poly([(1068, 657), (1252, 657), (1187, 816), (1000, 816)]), 9), c.rect(995, 800, 1195, 846, 20)))
        for nm, box in [('k1', (476, 558, 592, 648)), ('k2', (1128, 556, 1242, 648)), ('k3', (1085, 25, 1245, 175)), ('k4', (410, 160, 492, 248))]:
            add(nm, dil(I(c.rect(*box), c.yellow()), 10))
    ALL = c.rect(0, 0, 9999, 9999)
    if i in (5, 6, 8):   # only wall / sky colours may feed the smooth fill
        X = U(X, sub(ALL, U(c.hsv_in(95, 150, 0, 255, 150, 255), c.hsv_in(0, 180, 0, 35, 190, 255))))
    if i in (4, 1):      # whiteboard: only near-white pixels
        X = U(X, sub(ALL, c.hsv_in(0, 180, 0, 40, 200, 255)))
    return E, P, X

MAP = {}
for i in [int(a) for a in ONLY] or [2, 7, 5, 3, 6, 4, 1, 8]:
    im = load(i); c = Ctx(im)
    E, P, X = spec(i, c)
    E = [(n, sub(m, P), sub(h if h is not None else m, P), me) for n, m, h, me in E]
    holes = U(*[h for _, _, h, _ in E])
    plate = im.copy()
    pp = U(c.z(), *[h for _, _, h, me in E if me == 'pp'])
    if pp.any(): plate = lama.harmonic(plate, pp, U(P, X, sub(holes, pp)))
    on = U(c.z(), *[h for _, _, h, me in E if me == 'onion'])
    la = U(c.z(), *[h for _, _, h, me in E if me == 'lama'])
    if on.any(): plate = lama.inpaint_onion(plate, sub(U(on, la), pp))
    else:
        la = sub(la, pp)
        if la.any(): plate = lama.inpaint(plate, la)
    cv2.imwrite(f'{OUT}/plate{i}.jpg', cv2.cvtColor(plate, cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 95])
    info = {}
    for k, (n, m, h, me) in enumerate(E):
        later = c.z()
        for _, m2, _, _ in E[k + 1:]:
            if (I(dil(m, 3), m2) > 0).any(): later = U(later, m2)
        srcim = lama.inpaint_h(im, later, P) if later.any() else im
        a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6) if n != 'glow' else cv2.GaussianBlur(ero(m, 22).astype(np.float32), (0, 0), 12)
        a = np.where(P > 0, 0, a)
        ys, xs = np.where(a > 4)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        rgba = np.dstack([srcim[y0:y1, x0:x1], a[y0:y1, x0:x1].astype(np.uint8)])
        cv2.imwrite(f'{OUT}/{i}_{n}.png', cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
        hy, hx = np.where(h > 0)
        info[n] = [int(x0), int(y0), int(x1 - x0), int(y1 - y0), int(hx.min()), int(hy.min()), int(hx.max() - hx.min()), int(hy.max() - hy.min())]
    MAP[i] = info
    prev = plate.copy().astype(np.float32)
    for n, v in info.items():
        x, y, w, hh = v[:4]
        s_ = cv2.cvtColor(cv2.imread(f'{OUT}/{i}_{n}.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA).astype(np.float32)
        al = s_[..., 3:] / 255; prev[y:y + hh, x:x + w] = s_[..., :3] * al + prev[y:y + hh, x:x + w] * (1 - al)
    diff = np.abs(prev - im.astype(np.float32)).mean()
    print(i, 'recompose diff', round(float(diff), 2), list(info), flush=True)
    both = np.vstack([plate, prev.astype(np.uint8)])
    cv2.imwrite(f'{OUT}/prev{i}.jpg', cv2.cvtColor(cv2.resize(both, (836, 940)), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 88])
old = json.load(open(f'{OUT}/sprites.json')) if os.path.exists(f'{OUT}/sprites.json') else {}
old.update({str(k): v for k, v in MAP.items()})
json.dump(old, open(f'{OUT}/sprites.json', 'w'), indent=1)
