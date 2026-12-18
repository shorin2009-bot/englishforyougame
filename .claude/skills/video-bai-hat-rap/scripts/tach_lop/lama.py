import numpy as np, cv2, onnxruntime as ort, os
_S = None
def sess():
    global _S
    if _S is None:
        o = ort.SessionOptions(); o.log_severity_level = 3
        _S = ort.InferenceSession(os.environ.get('LAMA_ONNX', os.path.join(os.path.dirname(__file__), 'lama.onnx')), o)
    return _S
def lama_crop(img, mask):
    """img HxWx3 uint8 RGB, mask HxW uint8 (255 = fill). returns filled crop at same size."""
    h, w = mask.shape
    a = cv2.resize(img, (512, 512), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    m = cv2.resize(mask, (512, 512), interpolation=cv2.INTER_NEAREST)
    m = (cv2.dilate(m, np.ones((3, 3), np.uint8)) > 127).astype(np.float32)
    a = a * (1 - m[..., None])
    out = sess().run(None, {'image': a.transpose(2, 0, 1)[None], 'mask': m[None, None]})[0][0].transpose(1, 2, 0)
    if out.max() <= 1.5: out = out * 255
    out = np.clip(out, 0, 255).astype(np.uint8)
    return cv2.resize(out, (w, h), interpolation=cv2.INTER_CUBIC)
def inpaint(img, mask, margin=1.0, minside=320, feather=3):
    """fill mask regions (each connected blob group) with LaMa on a square-ish crop."""
    res = img.copy()
    n, lab, st, _ = cv2.connectedComponentsWithStats((mask > 127).astype(np.uint8), 8)
    H, W = mask.shape
    # merge boxes that overlap after expansion -> just process each component, largest first
    order = sorted(range(1, n), key=lambda i: -st[i, 4])
    done = np.zeros_like(mask)
    for i in order:
        x, y, w, h = st[i, :4]
        comp = (lab == i)
        if done[comp].all(): continue
        side = int(max(w, h) * (1 + 2 * margin)); side = max(side, minside)
        cx, cy = x + w / 2, y + h / 2
        side = min(side, W, H) if side > min(W, H) else side
        x0 = int(np.clip(cx - side / 2, 0, max(0, W - side))); y0 = int(np.clip(cy - side / 2, 0, max(0, H - side)))
        x1 = min(W, x0 + side); y1 = min(H, y0 + side)
        mcrop = mask[y0:y1, x0:x1].copy()  # include all mask pixels in crop window
        filled = lama_crop(res[y0:y1, x0:x1], mcrop)
        mm = cv2.GaussianBlur((cv2.dilate(mcrop, np.ones((5, 5), np.uint8))).astype(np.float32) / 255, (0, 0), feather)
        mm = np.maximum(mm, (mcrop > 127).astype(np.float32))[..., None]
        res[y0:y1, x0:x1] = (filled * mm + res[y0:y1, x0:x1] * (1 - mm)).astype(np.uint8)
        done[y0:y1, x0:x1][mcrop > 127] = 255
    return res

def pushpull(img, hole, exclude=None):
    """smooth membrane-like fill of hole from known pixels (exclude = pixels not used as source)."""
    known = (hole == 0)
    if exclude is not None: known &= (exclude == 0)
    W = known.astype(np.float32); I = img.astype(np.float32) * W[..., None]
    Is, Ws = [I], [W]
    while min(Is[-1].shape[:2]) > 8:
        Is.append(cv2.pyrDown(Is[-1])); Ws.append(cv2.pyrDown(Ws[-1]))
    C = Is[-1] / np.maximum(Ws[-1], 1e-6)[..., None]
    for l in range(len(Is) - 2, -1, -1):
        up = cv2.pyrUp(C, dstsize=(Is[l].shape[1], Is[l].shape[0]))
        w = np.clip(Ws[l], 0, 1)[..., None]
        C = Is[l] + (1 - w) * up if l > 0 else up
        if l > 0:
            # normalise partially-known
            C = np.where(w > 1e-3, Is[l] / np.maximum(w, 1e-6) * w + (1 - w) * up, up)
    out = img.astype(np.float32).copy()
    out[hole > 0] = C[hole > 0]
    # relax a bit inside the hole
    hm = (hole > 0)
    for _ in range(30):
        b = cv2.GaussianBlur(out, (0, 0), 3)
        out[hm] = b[hm]
    return np.clip(out, 0, 255).astype(np.uint8)

def inpaint_h(img, mask, exclude=None, d0=22, d1=70):
    """LaMa near the hole border, smooth push-pull fill deep inside big holes."""
    a = inpaint(img, mask)
    hole = (mask > 127).astype(np.uint8)
    d = cv2.distanceTransform(hole, cv2.DIST_L2, 5)
    if d.max() < d0 + 4: return a
    b = pushpull(img, hole * 255, exclude)
    w = np.clip((d - d0) / (d1 - d0), 0, 1)
    w = cv2.GaussianBlur(w, (0, 0), 6) * (hole > 0)
    return (a * (1 - w[..., None]) + b * w[..., None]).astype(np.uint8)

def inpaint_onion(img, mask, band=36, feather=3):
    res = img.copy(); hole = (mask > 127).astype(np.uint8)
    while hole.any():
        d = cv2.distanceTransform(hole, cv2.DIST_L2, 5)
        f = inpaint(res, hole * 255)
        acc = (d <= band) & (hole > 0)
        if d.max() <= band: acc = hole > 0
        res[acc] = f[acc]
        hole[acc] = 0
    return res

def harmonic(img, hole, exclude=None, iters=(600, 400, 250, 150, 80, 40)):
    """Laplace fill of `hole`; pixels in `exclude` (outside the hole) are ignored (no-flux), not used as sources."""
    H, W = hole.shape
    dom = (hole > 0).astype(np.float32)
    src = ((hole == 0) & ((exclude == 0) if exclude is not None else True)).astype(np.float32)
    act = np.maximum(dom, src)
    imf = img.astype(np.float32)
    k = np.array([[0, 1, 0], [1, 0, 1], [0, 1, 0]], np.float32)
    cur = None
    for L in range(len(iters) - 1, -1, -1):
        sc = 2 ** L
        w, h = max(1, W // sc), max(1, H // sc)
        sw = cv2.resize(src, (w, h), interpolation=cv2.INTER_AREA)
        dw = cv2.resize(dom, (w, h), interpolation=cv2.INTER_AREA)
        aw = cv2.resize(act, (w, h), interpolation=cv2.INTER_AREA)
        im = cv2.resize(imf * src[..., None], (w, h), interpolation=cv2.INTER_AREA) / np.maximum(sw, 1e-6)[..., None]
        d = dw > 0.001
        isrc = (~d) & (sw > 0.25)
        V = (d | isrc).astype(np.float32)
        if cur is None:
            x = im.copy(); x[~isrc] = im[isrc].mean(0)
        else:
            x = cv2.resize(cur, (w, h), interpolation=cv2.INTER_LINEAR)
        x[isrc] = im[isrc]
        den = np.maximum(cv2.filter2D(V, -1, k, borderType=cv2.BORDER_CONSTANT), 1e-6)
        for _ in range(iters[L]):
            y = cv2.filter2D(x * V[..., None], -1, k, borderType=cv2.BORDER_CONSTANT) / den[..., None]
            x[d] = y[d]
        cur = x
    out = img.copy()
    out[hole > 0] = np.clip(cur[hole > 0], 0, 255).astype(np.uint8)
    return out
