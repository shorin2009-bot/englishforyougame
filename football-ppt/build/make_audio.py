"""Tong hop am thanh cho game Football Challenge (WAV 44.1kHz, 16-bit, mono).

Tat ca am thanh duoc tao bang toan hoc (khong lay tu nguon ngoai), co fade
dau/cuoi de khong bi tieng "lup bup", va chuan hoa am luong de khong bi re.
"""
import os
import subprocess
import wave

import numpy as np
from scipy import signal

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "audio")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


# ---------------------------------------------------------------- helpers
def t_axis(dur):
    return np.arange(int(SR * dur)) / SR


def fade(x, fin=0.005, fout=0.02):
    x = x.copy()
    n_in, n_out = int(SR * fin), int(SR * fout)
    if n_in:
        x[:n_in] *= np.linspace(0, 1, n_in) ** 2
    if n_out:
        x[-n_out:] *= np.linspace(1, 0, n_out) ** 2
    return x


def mix(length, *parts):
    """parts = (start_seconds, signal, gain)"""
    out = np.zeros(int(SR * length))
    for start, sig, gain in parts:
        s = int(SR * start)
        e = min(len(out), s + len(sig))
        out[s:e] += fade(sig[: e - s], 0.001, 0.012) * gain
    return out


def bandpass(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lowpass(x, f, order=2):
    sos = signal.butter(order, f, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def highpass(x, f, order=2):
    sos = signal.butter(order, f, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def reverb(x, decay=0.6, mix_amt=0.18):
    """Hall reverb nhe bang nhieu tia echo co suy giam (sach, khong tao tap am)."""
    x = np.concatenate([x, np.zeros(int(SR * 0.35))])  # chua cho duoi vang
    out = x.copy()
    for d, g in [(0.029, 0.5), (0.037, 0.45), (0.041, 0.4), (0.053, 0.35),
                 (0.067, 0.3), (0.079, 0.25), (0.097, 0.2), (0.113, 0.16)]:
        n = int(SR * d)
        y = np.zeros_like(x)
        y[n:] = x[:-n] * g * decay
        out += y * mix_amt * 2
    out = lowpass(out, 9000)
    return fade(out, 0.0, 0.25)


def save(name, x, peak_db=-2.0):
    x = np.asarray(x, dtype=np.float64)
    x = x - np.mean(x)  # bo DC
    x = highpass(x, 25, order=2)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * (10 ** (peak_db / 20))
    x = fade(x, 0.002, 0.03)
    pcm = np.clip(x * 32767, -32768, 32767).astype("<i2")
    path = os.path.join(OUT, name)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f"{name:18s} {len(x)/SR:5.2f}s  {os.path.getsize(path)//1024} KB")


# ---------------------------------------------------------------- instruments
def brass(freq, dur, bright=1.0, vib=True):
    """Ken dong (trumpet) bang tong hop cong hai bac, 2 giong lech nhe cho day."""
    t = t_axis(dur)
    att, rel = 0.035, min(0.12, dur * 0.3)
    env = np.ones_like(t)
    a = int(SR * att)
    env[:a] = np.linspace(0, 1, a) ** 1.5
    r = int(SR * rel)
    env[-r:] *= np.linspace(1, 0, r) ** 1.5
    env *= 0.85 + 0.15 * np.exp(-t / 0.08)
    vibr = np.where(t > 0.15, 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) * 4, 0, 1), 0) if vib else 0
    brightness = np.clip(t / att, 0, 1) * bright
    out = np.zeros_like(t)
    for det in (1.0, 1.0035):
        ph = 2 * np.pi * freq * det * np.cumsum(1 + vibr) / SR
        for n in range(1, 14):
            if freq * n > 12000:
                break
            amp = (1 / n ** 1.1) * np.clip(brightness * 1.4 - (n - 1) * 0.09, 0.02, 1)
            out += amp * np.sin(n * ph)
    return out * env * 0.5


def chime(freq, dur=1.2):
    t = t_axis(dur)
    out = np.zeros_like(t)
    for k, (m, a, d) in enumerate([(1, 1, 0.9), (2.01, 0.5, 0.5), (3.0, 0.25, 0.3), (4.2, 0.12, 0.2)]):
        out += a * np.sin(2 * np.pi * freq * m * t) * np.exp(-t / d)
    a = int(SR * 0.003)
    out[:a] *= np.linspace(0, 1, a)
    return out * 0.4


def clap(level=1.0):
    n = int(SR * 0.06)
    x = rng.standard_normal(n)
    x = bandpass(x, rng.uniform(700, 1300), rng.uniform(2400, 4200))
    env = np.exp(-np.arange(n) / (SR * rng.uniform(0.006, 0.012)))
    return x * env * level


def applause(dur, rate=90, swell=0.4):
    out = np.zeros(int(SR * (dur + 0.1)))
    nclaps = int(dur * rate)
    times = np.sort(rng.uniform(0, dur, nclaps))
    for tm in times:
        c = clap(rng.uniform(0.3, 1.0))
        s = int(tm * SR)
        out[s:s + len(c)] += c[: len(out) - s]
    t = t_axis(len(out) / SR)
    env = np.clip(t / swell, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
    out = out * env
    return reverb(out, 0.7, 0.25)


def whistle(dur=0.5, freq=2850):
    """Coi trong tai: tan so cao co rung (trill) cua hat banh ben trong."""
    t = t_axis(dur)
    trill = np.sin(2 * np.pi * 31 * t)
    f = freq + 90 * trill
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    tone *= 0.78 + 0.22 * (0.5 + 0.5 * trill)
    breath = bandpass(rng.standard_normal(len(t)), 2400, 3600) * 0.12
    x = tone + breath
    env = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    return x * env


def kick():
    t = t_axis(0.35)
    f = 55 + 140 * np.exp(-t / 0.03)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.09)
    click = lowpass(rng.standard_normal(len(t)), 3500) * np.exp(-t / 0.006) * 0.6
    leather = bandpass(rng.standard_normal(len(t)), 500, 1600) * np.exp(-t / 0.02) * 0.5
    return body + click + leather


def svf(x, fc, q=0.7, mode="bp"):
    """Bo loc state-variable thay doi tan so tung mau (muot, khong gay tieng click)."""
    fc = np.broadcast_to(np.asarray(fc, dtype=float), x.shape)
    f = 2 * np.sin(np.pi * np.clip(fc, 20, SR / 6) / SR)
    damp = 1.0 / q
    low = band = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        high = x[i] - low - damp * band
        band += f[i] * high
        low += f[i] * band
        out[i] = band if mode == "bp" else low
    return out


def whoosh(dur=0.6, f0=350, f1=1800):
    n = int(SR * dur)
    x = rng.standard_normal(n)
    p = np.arange(n) / n
    fc = f0 + (f1 - f0) * np.sin(np.pi * p * 0.9)
    out = lowpass(svf(x, fc, q=2.5, mode="bp"), 3500)
    env = np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5
    return lowpass(out * env, 6000)


def thud():
    t = t_axis(0.3)
    f = 60 + 90 * np.exp(-t / 0.025)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.07)
    slap = bandpass(rng.standard_normal(len(t)), 600, 2500) * np.exp(-t / 0.012) * 0.7
    return body + slap


def pop():
    t = t_axis(0.12)
    f = 500 + 700 * (1 - np.exp(-t / 0.02))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035)


def sad_note(freq, dur, wobble=False):
    """Ken trombone 'wah' (am mem, co bo loc dong-mo)."""
    t = t_axis(dur)
    vibr = 0.018 * np.sin(2 * np.pi * 6 * t) * np.clip((t - 0.25) * 3, 0, 1) if wobble else 0.003 * np.sin(2 * np.pi * 5 * t)
    ph = 2 * np.pi * freq * np.cumsum(1 + vibr) / SR
    saw = np.zeros_like(t)
    for n in range(1, 16):
        saw += np.sin(n * ph) / n
    # "wah": bo loc mo dan roi dong
    wah = 400 + 1500 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    out = svf(svf(saw, wah, q=0.9, mode="lp"), wah, q=0.9, mode="lp")
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.1, 0, 1)
    return out * env


def crowd_ooh(dur=1.6):
    """Tieng khan gia 'oooh' tiec nuoi: nhieu giong ha dan, loc formant nguyen am O."""
    t = t_axis(dur)
    out = np.zeros_like(t)
    for _ in range(40):
        f0 = rng.uniform(140, 320)
        start = rng.uniform(0, 0.15)
        glide = f0 * (1 - 0.22 * np.clip((t - start) / dur, 0, 1))
        ph = 2 * np.pi * np.cumsum(glide * (1 + 0.01 * np.sin(2 * np.pi * rng.uniform(4, 7) * t))) / SR
        v = np.zeros_like(t)
        for n in range(1, 10):
            v += np.sin(n * ph + rng.uniform(0, 6)) / n
        env = np.clip((t - start) / 0.15, 0, 1) * np.clip((dur - t) / 0.5, 0, 1)
        out += v * env * rng.uniform(0.5, 1)
    o = bandpass(out, 380, 650) * 1.0 + bandpass(out, 750, 1100) * 0.45
    return reverb(o, 0.8, 0.3)


NOTE = {"G3": 196.0, "A3": 220.0, "Bb3": 233.08, "B3": 246.94, "C4": 261.63, "D4": 293.66,
        "Eb4": 311.13, "E4": 329.63, "F4": 349.23, "G4": 392.0, "A4": 440.0, "Bb4": 466.16,
        "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "C6": 1046.5,
        "Ab3": 207.65}


def melody(notes, bright=1.0):
    """notes = [(note, start, dur)] ; tra ve tin hieu."""
    length = max(s + d for _, s, d in notes) + 0.3
    parts = []
    for nm, s, d in notes:
        if isinstance(nm, (list, tuple)):
            for k in nm:
                parts.append((s, brass(NOTE[k], d, bright), 0.55))
        else:
            parts.append((s, brass(NOTE[nm], d, bright), 1.0))
    return mix(length, *parts)


SRCDIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets", "source")


def real_applause(start, dur, fin=0.4, fout=1.2):
    """Tieng vo tay THAT (ban ghi Public Domain tren Wikimedia Commons: 'Slow starting applause.ogg')."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-t", str(dur), "-i",
                          os.path.join(SRCDIR, "applause_public_domain.ogg"), "-ac", "1", "-ar", str(SR),
                          "-af", "acompressor=threshold=-30dB:ratio=8:attack=2:release=50:makeup=8dB,"
                                 "alimiter=limit=0.5:attack=1:release=30",
                          "-f", "f32le", "-"], check=True, capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).astype(np.float64)
    x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 0.18  # can bang am luong
    return fade(x, fin, fout)


def make_bgm():
    """Nhac nen FIFA Anthem (file co gui): bo 20 giay dao dau, giam am luong de khong at tieng hieu ung."""
    src = os.path.join(SRCDIR, "fifa_anthem_user.m4a")
    if not os.path.exists(src):
        print("bgm: khong co file nhac nguon, bo qua")
        return
    dst = os.path.join(OUT, "bgm.m4a")
    start, total = 20.05, 206.12
    dur = total - start - 0.3
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-t", f"{dur:.2f}", "-i", src,
                    "-af", f"afade=t=in:d=0.25,afade=t=out:st={dur-3:.2f}:d=3,volume=-7dB",
                    "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", dst], check=True)
    print(f"bgm.m4a            {dur:5.1f}s  {os.path.getsize(dst)//1024} KB")


# ---------------------------------------------------------------- build sounds
def build():
    make_bgm()
    # 1. Intro: tieng vo tay hoan ho THAT
    save("intro.wav", real_applause(8.0, 7.5, fin=0.25, fout=1.8), peak_db=-1)

    # 2. Chon bong: tieng coi ngan + pop
    save("whistle.wav", mix(0.6, (0, whistle(0.5), 1.0)), peak_db=-4)

    # 3. Cau hoi hien ra: whoosh nhe + pop
    save("question.wav", mix(0.8, (0, whoosh(0.45, 500, 2200), 0.6), (0.35, pop(), 0.8)), peak_db=-5)
    save("pop.wav", pop(), peak_db=-7)

    # 4. Cu sut: tieng sut + bong bay
    save("shot.wav", mix(0.9, (0, kick(), 1.0), (0.04, whoosh(0.6, 300, 1400), 0.3)), peak_db=-2)

    # 5. GOAL: luoi rung + ken chien thang + vo tay
    net = bandpass(rng.standard_normal(int(SR * 0.4)), 1500, 6000) * np.exp(-t_axis(0.4) / 0.08)
    win = melody([("C5", 0.0, 0.12), ("E5", 0.13, 0.12), ("G5", 0.26, 0.12),
                  (["C5", "E5", "G5", "C6"], 0.40, 1.2)], bright=1.1)
    goal_chime = mix(2.0, (0.40, chime(1046.5, 1.4), 0.35), (0.48, chime(1568, 1.2), 0.25))
    save("goal.wav", mix(4.6, (0, net, 0.35), (0.05, win, 1.0), (0.05, goal_chime, 1.0),
                         (0.2, real_applause(29.6, 4.4, fin=0.15, fout=1.2), 2.6)))

    # 6. Thu mon bat bong
    save("catch.wav", thud(), peak_db=-3)

    # 7. OH NO: khan gia tiec + ken trombone buon "wah wah wah waaah"
    sad = mix(3.4, (0.0, sad_note(NOTE["D4"], 0.42), 1), (0.48, sad_note(NOTE["C4"] * 1.0595, 0.42), 1),
              (0.96, sad_note(NOTE["C4"], 0.42), 1), (1.44, sad_note(NOTE["B3"], 1.6, wobble=True), 1))
    save("ohno.wav", mix(3.6, (0, crowd_ooh(1.6), 0.5), (0.25, sad, 0.9)))

    # 8. Nut HOME / chuyen trang
    save("click.wav", mix(0.2, (0, pop(), 1.0)), peak_db=-8)

    # 9. Chuc mung cuoi game: 3 hoi coi + ken + vo tay dai
    vic = melody([("C5", 0.0, 0.14), ("C5", 0.16, 0.14), ("C5", 0.32, 0.14), ("C5", 0.48, 0.45),
                  ("A4", 0.96, 0.4), ("Bb4", 1.40, 0.4), ("C5", 1.84, 0.2), ("Bb4", 2.06, 0.16),
                  (["C5", "E5", "G5"], 2.24, 1.6)], bright=1.05)
    whistles = mix(1.6, (0, whistle(0.25), 1), (0.35, whistle(0.25), 1), (0.7, whistle(0.7), 1))
    save("victory.wav", mix(7.0, (0, whistles, 0.35), (1.0, vic, 1.0),
                            (0.9, real_applause(8.5, 6.0, fin=0.3, fout=1.5), 2.6),
                            (3.24, chime(1046.5, 1.6), 0.3), (3.34, chime(1568, 1.4), 0.25)))


if __name__ == "__main__":
    build()
