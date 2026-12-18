"""Tao vbaProject.bin (macro VBA) cho ban .pptm cua game - viet theo dac ta [MS-OVBA] va [MS-CFB].

Macro chi lam 2 viec:
  - StartGame      : an het dau tick o slide chon bong roi sang slide 2   (nut START)
  - GoalHome1..5   : hien dau tick cho bong 1..5 roi quay ve slide 2      (nut HOME o slide GOAL!)

Ma nguon de o dang chu (khong co p-code), PowerPoint se tu bien dich khi mo file.
"""
import os
import struct

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "assets", "vbaProject.bin")

MODULE = "GameMacros"
PROJECT_ID = "{9E3B7C21-5A4D-4F1E-8C6B-2D7A1F0E4B93}"
CODEPAGE = 1252

SOURCE = """Attribute VB_Name = "GameMacros"
Option Explicit

' Football Challenge - English For You 9X
' Slide 2 la man hinh chon bong. Dau tick ten "Played mark 1".."Played mark 5".

Private Const MENU_SLIDE As Long = 2

Private Sub SetMark(ByVal n As Long, ByVal showIt As Boolean)
    On Error Resume Next
    ActivePresentation.Slides(MENU_SLIDE).Shapes("Played mark " & n).Visible = showIt
End Sub

Private Sub GoMenu()
    On Error Resume Next
    SlideShowWindows(1).View.GotoSlide MENU_SLIDE
End Sub

Public Sub StartGame()
    Dim i As Long
    For i = 1 To 5
        SetMark i, False
    Next i
    GoMenu
End Sub

Public Sub GoalHome1()
    SetMark 1, True
    GoMenu
End Sub

Public Sub GoalHome2()
    SetMark 2, True
    GoMenu
End Sub

Public Sub GoalHome3()
    SetMark 3, True
    GoMenu
End Sub

Public Sub GoalHome4()
    SetMark 4, True
    GoMenu
End Sub

Public Sub GoalHome5()
    SetMark 5, True
    GoMenu
End Sub
""".replace("\n", "\r\n")


# ------------------------------------------------------------------ [MS-OVBA] 2.4.1 nen du lieu
def compress(data: bytes) -> bytes:
    """Container nen gom cac chunk chi chua 'literal token' (hop le theo dac ta, don gian)."""
    out = bytearray([0x01])
    for i in range(0, len(data), 4096):
        chunk = data[i:i + 4096]
        body = bytearray()
        for j in range(0, len(chunk), 8):
            body.append(0x00)              # FlagByte: 8 token deu la literal
            body += chunk[j:j + 8]
        if len(body) + 2 <= 4098:
            header = (len(body) + 2 - 3) | (0b011 << 12) | (1 << 15)
            out += struct.pack("<H", header) + body
        else:                             # chunk khong nen: dung 4096 byte
            assert len(chunk) == 4096
            header = (4096 + 2 - 3) | (0b011 << 12)
            out += struct.pack("<H", header) + chunk
    return bytes(out)


def decompress(data: bytes) -> bytes:
    """Giai nen day du (de tu kiem tra)."""
    assert data[0] == 1
    pos, out = 1, bytearray()
    while pos < len(data):
        header = struct.unpack_from("<H", data, pos)[0]
        size = (header & 0x0FFF) + 3
        flag = header >> 15
        assert (header >> 12) & 0b111 == 0b011
        chunk_end = pos + size
        pos += 2
        dstart = len(out)
        if not flag:
            out += data[pos:pos + 4096]
            pos += 4096
            continue
        while pos < chunk_end:
            fb = data[pos]
            pos += 1
            for bit in range(8):
                if pos >= chunk_end:
                    break
                if not (fb >> bit) & 1:
                    out.append(data[pos])
                    pos += 1
                else:
                    tok = struct.unpack_from("<H", data, pos)[0]
                    pos += 2
                    diff = len(out) - dstart
                    bc = max((diff - 1).bit_length(), 4)
                    lmask = 0xFFFF >> bc
                    length = (tok & lmask) + 3
                    offset = (tok >> (16 - bc)) + 1
                    for _ in range(length):
                        out.append(out[-offset])
        pos = chunk_end
    return bytes(out)


# ------------------------------------------------------------------ [MS-OVBA] 2.4.3 ma hoa CMG/DPB/GC
def encrypt(data: bytes, seed: int) -> str:
    key = sum(PROJECT_ID.encode("ascii")) & 0xFF
    version_enc = seed ^ 2
    key_enc = seed ^ key
    out = [seed, version_enc, key_enc]
    unenc1, enc1, enc2 = key, key_enc, version_enc
    ignored = [0x00] * ((seed & 6) // 2)
    for b in ignored + list(struct.pack("<I", len(data))) + list(data):
        be = b ^ ((enc2 + unenc1) & 0xFF)
        out.append(be)
        enc2, enc1, unenc1 = enc1, be, b
    return "".join(f"{x:02X}" for x in out)


def decrypt(hexstr: str) -> bytes:
    b = bytes.fromhex(hexstr)
    seed, version_enc, key_enc = b[0], b[1], b[2]
    assert seed ^ version_enc == 2
    key = seed ^ key_enc
    unenc1, enc1, enc2 = key, key_enc, version_enc
    pos = 3
    res = []
    for _ in range((seed & 6) // 2):
        be = b[pos]; pos += 1
        d = be ^ ((enc2 + unenc1) & 0xFF)
        enc2, enc1, unenc1 = enc1, be, d
    for be in b[pos:]:
        d = be ^ ((enc2 + unenc1) & 0xFF)
        res.append(d)
        enc2, enc1, unenc1 = enc1, be, d
    length = struct.unpack("<I", bytes(res[:4]))[0]
    assert length == len(res) - 4, (length, len(res))
    return bytes(res[4:])


# ------------------------------------------------------------------ cac stream VBA
def rec(rid, payload: bytes) -> bytes:
    return struct.pack("<HI", rid, len(payload)) + payload


def mbcs(s):
    return s.encode("cp1252")


def utf16(s):
    return s.encode("utf-16-le")


def dir_stream() -> bytes:
    d = bytearray()
    # PROJECTINFORMATION
    d += rec(0x0001, struct.pack("<I", 1))                       # SYSKIND Win32
    d += rec(0x0002, struct.pack("<I", 0x0409))                  # LCID
    d += rec(0x0014, struct.pack("<I", 0x0409))                  # LCIDINVOKE
    d += rec(0x0003, struct.pack("<H", CODEPAGE))                # CODEPAGE
    d += rec(0x0004, mbcs("VBAProject"))                         # NAME
    d += rec(0x0005, b"") + rec(0x0040, b"")                     # DOCSTRING
    d += rec(0x0006, b"") + rec(0x003D, b"")                     # HELPFILEPATH
    d += rec(0x0007, struct.pack("<I", 0))                       # HELPCONTEXT
    d += rec(0x0008, struct.pack("<I", 0))                       # LIBFLAGS
    d += struct.pack("<HIIH", 0x0009, 4, 1, 0)                   # VERSION (Reserved=4, major, minor)
    d += rec(0x000C, b"") + rec(0x003C, b"")                     # CONSTANTS
    # PROJECTREFERENCES: OLE Automation (stdole)
    d += rec(0x0016, mbcs("stdole")) + rec(0x003E, utf16("stdole"))
    libid = mbcs("*\\G{00020430-0000-0000-C000-000000000046}#2.0#0#C:\\Windows\\System32\\stdole2.tlb#OLE Automation")
    d += rec(0x000D, struct.pack("<I", len(libid)) + libid + struct.pack("<IH", 0, 0))
    # PROJECTMODULES
    d += rec(0x000F, struct.pack("<H", 1))                       # so module
    d += rec(0x0013, struct.pack("<H", 0xFFFF))                  # PROJECTCOOKIE
    d += rec(0x0019, mbcs(MODULE))                               # MODULENAME
    d += rec(0x0047, utf16(MODULE))                              # MODULENAMEUNICODE
    d += rec(0x001A, mbcs(MODULE)) + rec(0x0032, utf16(MODULE))  # MODULESTREAMNAME
    d += rec(0x001C, b"") + rec(0x0048, b"")                     # MODULEDOCSTRING
    d += rec(0x0031, struct.pack("<I", 0))                       # MODULEOFFSET (khong co p-code)
    d += rec(0x001E, struct.pack("<I", 0))                       # MODULEHELPCONTEXT
    d += rec(0x002C, struct.pack("<H", 0xFFFF))                  # MODULECOOKIE
    d += rec(0x0021, b"")                                        # MODULETYPE: module thuong
    d += rec(0x002B, b"")                                        # ket thuc module
    d += rec(0x0010, b"")                                        # ket thuc dir
    return bytes(d)


def project_stream() -> bytes:
    lines = [
        f'ID="{PROJECT_ID}"',
        f"Module={MODULE}",
        'Name="VBAProject"',
        'HelpContextID="0"',
        'VersionCompatible32="393222000"',
        f'CMG="{encrypt(struct.pack("<I", 0), 0x08)}"',
        f'DPB="{encrypt(bytes([0x00]), 0x10)}"',
        f'GC="{encrypt(bytes([0xFF]), 0x18)}"',
        "",
        "[Host Extender Info]",
        "&H00000001={3832D640-CF90-11CF-8E43-00A0C911005A};VBE;&H00000000",
        "",
        "[Workspace]",
        f"{MODULE}=0, 0, 0, 0, C",
        "",
    ]
    return "\r\n".join(lines).encode("cp1252")


def projectwm_stream() -> bytes:
    return mbcs(MODULE) + b"\x00" + utf16(MODULE) + b"\x00\x00" + b"\x00\x00"


# ------------------------------------------------------------------ [MS-CFB] file OLE (v3, sector 512)
FREESECT, ENDOFCHAIN, FATSECT, NOSTREAM = 0xFFFFFFFF, 0xFFFFFFFE, 0xFFFFFFFD, 0xFFFFFFFF


def dir_entry(name, typ, left=NOSTREAM, right=NOSTREAM, child=NOSTREAM, start=0, size=0):
    if name is None:
        e = b"\x00" * 64 + struct.pack("<HBB", 0, 0, 0) + struct.pack("<III", NOSTREAM, NOSTREAM, NOSTREAM)
        e += b"\x00" * 16 + struct.pack("<I", 0) + b"\x00" * 16 + struct.pack("<IQ", 0, 0)
        return e
    n = utf16(name) + b"\x00\x00"
    e = n.ljust(64, b"\x00") + struct.pack("<HBB", len(n), typ, 1)    # mau den
    e += struct.pack("<III", left, right, child)
    e += b"\x00" * 16 + struct.pack("<I", 0) + b"\x00" * 16
    e += struct.pack("<IQ", start, size)
    return e


def build_cfb(streams):
    """streams: dict ten -> bytes. Cau truc co dinh:
       Root: PROJECT, PROJECTwm, VBA/{_VBA_PROJECT, dir, MODULE}  (moi stream < 4096 byte -> ministream)"""
    order = ["PROJECT", "PROJECTwm", "_VBA_PROJECT", "dir", MODULE]
    mini = bytearray()
    minifat = []
    pos = {}
    for nm in order:
        data = streams[nm]
        assert len(data) < 4096
        nsec = (len(data) + 63) // 64
        first = len(mini) // 64
        pos[nm] = (first, len(data))
        mini += data.ljust(nsec * 64, b"\x00")
        minifat += [first + k + 1 for k in range(nsec - 1)] + [ENDOFCHAIN]

    # Thu tu cay (sap theo do dai ten, roi chu hoa): moi nhom 3 nut -> cay can bang, toan nut den
    # id: 0 Root, 1 PROJECT, 2 PROJECTwm, 3 VBA, 4 _VBA_PROJECT, 5 dir, 6 MODULE
    # Root con: VBA(3) < PROJECT(7) < PROJECTwm(9)  -> goc PROJECT, trai VBA, phai PROJECTwm
    # VBA con : dir(3) < GameMacros(10) < _VBA_PROJECT(12) -> goc MODULE, trai dir, phai _VBA_PROJECT
    assert len("dir") < len(MODULE) < len("_VBA_PROJECT")

    # Bo tri sector: 0 = FAT, 1-2 = thu muc, 3.. = minifat, roi ministream
    n_dir_sec = 2
    n_minifat_sec = (len(minifat) * 4 + 511) // 512
    mini_bytes = bytes(mini)
    n_mini_sec = (len(mini_bytes) + 511) // 512
    dir_start = 1
    minifat_start = dir_start + n_dir_sec
    ministream_start = minifat_start + n_minifat_sec
    total = ministream_start + n_mini_sec
    assert total <= 128

    fat = [FREESECT] * 128
    fat[0] = FATSECT
    def chain(start, n):
        for k in range(n):
            fat[start + k] = start + k + 1 if k < n - 1 else ENDOFCHAIN
    chain(dir_start, n_dir_sec)
    chain(minifat_start, n_minifat_sec)
    chain(ministream_start, n_mini_sec)

    entries = [
        dir_entry("Root Entry", 5, child=1, start=ministream_start, size=len(mini_bytes)),
        dir_entry("PROJECT", 2, left=3, right=2, start=pos["PROJECT"][0], size=pos["PROJECT"][1]),
        dir_entry("PROJECTwm", 2, start=pos["PROJECTwm"][0], size=pos["PROJECTwm"][1]),
        dir_entry("VBA", 1, child=6),
        dir_entry("_VBA_PROJECT", 2, start=pos["_VBA_PROJECT"][0], size=pos["_VBA_PROJECT"][1]),
        dir_entry("dir", 2, start=pos["dir"][0], size=pos["dir"][1]),
        dir_entry(MODULE, 2, left=5, right=4, start=pos[MODULE][0], size=pos[MODULE][1]),
        dir_entry(None, 0),
    ]
    dir_bytes = b"".join(entries)
    assert len(dir_bytes) == n_dir_sec * 512

    header = bytearray(b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1" + b"\x00" * 16)
    header += struct.pack("<HHHHH", 0x003E, 0x0003, 0xFFFE, 9, 6)
    header += b"\x00" * 6
    header += struct.pack("<IIIIIIIII", 0, 1, dir_start, 0, 4096,
                          minifat_start, n_minifat_sec, ENDOFCHAIN, 0)
    difat = [0] + [FREESECT] * 108
    header += struct.pack("<109I", *difat)
    assert len(header) == 512

    body = bytearray()
    body += struct.pack("<128I", *fat)
    body += dir_bytes
    mf = minifat + [FREESECT] * (n_minifat_sec * 128 - len(minifat))
    body += struct.pack(f"<{len(mf)}I", *mf)
    body += mini_bytes.ljust(n_mini_sec * 512, b"\x00")
    return bytes(header) + bytes(body)


# ------------------------------------------------------------------ doc lai de tu kiem tra
def read_cfb(blob):
    hdr = blob[:512]
    assert hdr[:8] == b"\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1"
    (n_fat, dir_start, _, cutoff, minifat_start, n_minifat, _, _) = struct.unpack_from("<IIIIIIII", hdr, 44)
    difat = struct.unpack_from("<109I", hdr, 76)
    sec = lambda i: blob[512 + i * 512: 512 + (i + 1) * 512]  # noqa: E731
    fat = []
    for k in range(n_fat):
        fat += struct.unpack("<128I", sec(difat[k]))
    def chain(s):
        out = []
        while s != ENDOFCHAIN:
            out.append(s); s = fat[s]
        return out
    dirb = b"".join(sec(s) for s in chain(dir_start))
    ents = []
    for k in range(len(dirb) // 128):
        e = dirb[k * 128:(k + 1) * 128]
        nl = struct.unpack_from("<H", e, 64)[0]
        name = e[:max(nl - 2, 0)].decode("utf-16-le")
        typ = e[66]
        l, r, c = struct.unpack_from("<III", e, 68)
        start, size = struct.unpack_from("<IQ", e, 116)
        ents.append((name, typ, l, r, c, start, size))
    root = ents[0]
    ministream = b"".join(sec(s) for s in chain(root[5]))
    mfat = []
    for s in chain(minifat_start):
        mfat += struct.unpack("<128I", sec(s))
    def read(ent):
        out, s = b"", ent[5]
        while s != ENDOFCHAIN:
            out += ministream[s * 64:(s + 1) * 64]; s = mfat[s]
        return out[:ent[6]]
    def walk(idx, path, res):
        if idx == NOSTREAM:
            return
        e = ents[idx]
        walk(e[2], path, res); walk(e[3], path, res)
        p = path + [e[0]]
        if e[1] == 2:
            res["/".join(p)] = read(e)
        elif e[1] == 1:
            walk(e[4], p, res)
    res = {}
    walk(root[4], [], res)
    return res


def build():
    streams = {
        "PROJECT": project_stream(),
        "PROJECTwm": projectwm_stream(),
        "_VBA_PROJECT": struct.pack("<HHBH", 0x61CC, 0xFFFF, 0x00, 0x0000),
        "dir": compress(dir_stream()),
        MODULE: compress(SOURCE.encode("cp1252")),
    }
    blob = build_cfb(streams)
    with open(OUT, "wb") as f:
        f.write(blob)
    # tu kiem tra
    back = read_cfb(blob)
    assert set(back) == {"PROJECT", "PROJECTwm", "VBA/_VBA_PROJECT", "VBA/dir", f"VBA/{MODULE}"}, back.keys()
    assert decompress(back[f"VBA/{MODULE}"]).decode("cp1252") == SOURCE
    assert decompress(back["VBA/dir"]) == dir_stream()
    proj = back["PROJECT"].decode("cp1252")
    vals = dict(l.split("=", 1) for l in proj.split("\r\n") if l[:3] in ("CMG", "DPB", "GC="))
    assert decrypt(vals["CMG"].strip('"')) == b"\x00\x00\x00\x00"
    assert decrypt(vals["DPB"].strip('"')) == b"\x00"
    assert decrypt(vals["GC"].strip('"')) == b"\xff"
    print("vbaProject.bin", len(blob), "bytes - tu kiem tra OK")


if __name__ == "__main__":
    build()
