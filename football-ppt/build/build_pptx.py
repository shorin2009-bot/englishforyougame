"""Dung file PowerPoint 'Football Challenge' (18 slide) co hieu ung + am thanh.

Chay:  python3 make_audio.py && python3 make_images.py && python3 build_pptx.py
"""
import os
from itertools import combinations
import random
import re

from lxml import etree
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.opc.constants import RELATIONSHIP_TYPE as RT
from pptx.opc.package import Part
from pptx.opc.packuri import PackURI
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "assets", "img")
AUD = os.path.join(HERE, "assets", "audio")
OUTDIR = os.path.dirname(HERE)
VBA_BIN = os.path.join(HERE, "assets", "vbaProject.bin")

SW, SH = 13.333, 7.5  # kich thuoc slide (inch)
random.seed(11)

# ============================================================ NOI DUNG CAU HOI
# Co co the sua cau hoi truc tiep trong PowerPoint (o chu va 4 nut dap an).
QUESTIONS = [
    dict(color="red", num=7, kick="kick_red7.jpg", happy="happy_red7", sad="sad_red7",
         q="We need a ball and two goals to play ______.",
         opts=["chess", "football", "swimming", "karate"], ans=1),
    dict(color="blue", num=10, kick="kick_blue10.jpg", happy="happy_blue10", sad="sad_blue10",
         q="My brother ______ swimming every Sunday.",
         opts=["goes", "plays", "does", "play"], ans=0),
    dict(color="yellow", num=9, kick="kick_yellow9.jpg", happy="happy_yellow9", sad="sad_yellow9",
         q="Last week, our team ______ the match 3–1.",
         opts=["win", "wins", "won", "winning"], ans=2),
    dict(color="green", num=11, kick="kick_green11.jpg", happy="happy_green11", sad="sad_green11",
         q="______ touch the ball with your hands! You aren’t the goalkeeper.",
         opts=["Do", "Not", "No", "Don’t"], ans=3),
    dict(color="purple", num=8, kick="kick_purple8.jpg", happy="happy_purple8", sad="sad_purple8",
         q="Which word is NOT a sport?",
         opts=["tennis", "cycling", "stadium", "volleyball"], ans=2),
]
TEAM_RGB = {"red": "E53935", "blue": "1E63D6", "yellow": "F2B705", "green": "2E9E3E", "purple": "8E3FC8"}
ANSWER_RGB = ["1E88E5", "8E24AA", "F4511E", "00897B"]
NAVY = "17306B"

# ============================================================ TIEN ICH HINH
def rgb(h):
    return RGBColor.from_string(h)


def pic(slide, name, x, y, w=None, h=None, label=None):
    path = os.path.join(IMG, name if "." in name else name + ".png")
    p = slide.shapes.add_picture(path, Inches(x), Inches(y),
                                 Inches(w) if w else None, Inches(h) if h else None)
    if label:
        p.name = label
    return p


def set_alpha(fill_fore_color_elm_parent, alpha_pct):
    """Them do trong suot cho mau to (alpha_pct = muc hien thi 0..100)."""
    clr = fill_fore_color_elm_parent.find(".//" + qn("a:srgbClr"))
    a = etree.SubElement(clr, qn("a:alpha"))
    a.set("val", str(int(alpha_pct * 1000)))


def shadow(shape, blur=10, dist=5, alpha=40):
    spPr = shape._element.spPr
    eff = etree.SubElement(spPr, qn("a:effectLst"))
    sh = etree.SubElement(eff, qn("a:outerShdw"), blurRad=str(Pt(blur)), dist=str(Pt(dist)),
                          dir="5400000", algn="t", rotWithShape="0")
    c = etree.SubElement(sh, qn("a:srgbClr"), val="000000")
    etree.SubElement(c, qn("a:alpha"), val=str(alpha * 1000))



# Mau link trong theme (dung de lam mo bong tu dong, khong macro):
LINK_COLOR = ("FFFFFF", 0)          # chua bam: trong suot hoan toan
VISITED_COLOR = ("F2F2F2", 72)      # da toi slide GOAL: lop trang mo 72%
BLOCK_W = 0.706                     # be rong dau █ (Arial/Liberation, theo em)
BLOCK_DY = 0.094                    # tam dau █ thap hon tam hop chu khi can giua (do tren LibreOffice)


def veil_column(slide, cx, top, bottom, width, target_slide, label):
    """Cot mo: dau █ co link (mau theo theme hlink/folHlink) phu tu `top` toi `bottom`, rong `width`.
    Dau █ rat cao nen lech vai mm theo chieu doc van phu kin bong va so."""
    size = width * 72 / BLOCK_W                          # co chu (pt)
    h = size * 1.4 / 72
    cy = (top + bottom) / 2 - BLOCK_DY * size / 72
    w = width * 1.3
    tb = slide.shapes.add_textbox(Inches(cx - w / 2), Inches(cy - h / 2), Inches(w), Inches(h))
    tb.name = label
    tf = tb.text_frame
    tf.word_wrap = False
    tf.auto_size = None
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    for side in ("left", "right", "top", "bottom"):
        setattr(tf, "margin_" + side, 0)
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    p.line_spacing = 1.0
    r = p.add_run()
    r.text = "\u2588"
    r.font.size = Pt(size)
    r.font.name = "Arial"
    text_link(slide, tb, target_slide)
    return tb


def text_link(slide, shape, target_slide):
    """Gan link nhay slide cho chu trong hinh (khong phai cho ca hinh) de PowerPoint doi mau khi da bam."""
    rid = slide.part.relate_to(target_slide.part, RT.SLIDE)
    for para in shape.text_frame.paragraphs:
        for r in para.runs:
            rPr = r._r.get_or_add_rPr()
            for f in rPr.findall(qn("a:solidFill")):
                rPr.remove(f)  # de mau theo theme hlink / folHlink
            rPr.set("u", "none")
            h = etree.SubElement(rPr, qn("a:hlinkClick"))
            h.set(qn("r:id"), rid)
            h.set("action", "ppaction://hlinksldjump")


def set_link_colors(prs):
    """Doi mau hyperlink trong theme: chua bam = trong suot, da bam = trang mo."""
    theme = prs.slide_master.part.part_related_by(RT.THEME)
    xml = theme.blob.decode("utf-8")
    for tag, (val, alpha) in (("hlink", LINK_COLOR), ("folHlink", VISITED_COLOR)):
        clr = f'<a:srgbClr val="{val}"><a:alpha val="{alpha * 1000}"/></a:srgbClr>'
        xml = re.sub(rf"<a:{tag}>.*?</a:{tag}>", f"<a:{tag}>{clr}</a:{tag}>", xml, flags=re.S)
    theme._blob = xml.encode("utf-8")

def box(slide, x, y, w, h, fill=None, line=None, line_w=0, shape=MSO_SHAPE.ROUNDED_RECTANGLE,
        alpha=None, radius=None, label=None):
    s = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill:
        s.fill.solid()
        s.fill.fore_color.rgb = rgb(fill)
        if alpha is not None:
            set_alpha(s._element.spPr, alpha)
    else:
        s.fill.background()
    if line:
        s.line.color.rgb = rgb(line)
        s.line.width = Pt(line_w)
    else:
        s.line.fill.background()
    if radius is not None and shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = radius
    if label:
        s.name = label
    return s


def write(shape, text_runs, size=28, color=NAVY, bold=True, align=PP_ALIGN.CENTER, font="Arial",
          anchor=MSO_ANCHOR.MIDDLE, margins=0.12):
    """text_runs: chuoi, hoac list (text, color)."""
    tf = shape.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    for side in ("left", "right", "top", "bottom"):
        setattr(tf, "margin_" + side, Inches(margins))
    p = tf.paragraphs[0]
    p.alignment = align
    if isinstance(text_runs, str):
        text_runs = [(text_runs, color)]
    for txt, col in text_runs:
        r = p.add_run()
        r.text = txt
        f = r.font
        f.size = Pt(size)
        f.bold = bold
        f.name = font
        f.color.rgb = rgb(col)
    return shape


# ============================================================ AM THANH
class Sounds:
    """Moi file WAV chi nhung 1 lan vao file pptx, cac slide dung chung."""

    def __init__(self, prs):
        self.prs = prs
        self.parts = {}

    def rid(self, slide, name):
        if name not in self.parts:
            with open(os.path.join(AUD, name + ".wav"), "rb") as f:
                blob = f.read()
            self.parts[name] = Part(PackURI(f"/ppt/media/snd_{name}.wav"), "audio/wav",
                                    self.prs.part.package, blob)
        return slide.part.relate_to(self.parts[name], RT.AUDIO)


# ============================================================ HIEU UNG (OOXML)
NS = ('xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" '
      'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" '
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"')


class Timeline:
    """Gom hieu ung cua 1 slide roi xuat ra <p:timing>.

    - add(): hieu ung tu chay khi vao slide (moc thoi gian tinh bang ms).
    - trigger(): hieu ung chay khi bam vao 1 hinh (Trigger).
    """

    def __init__(self, slide, sounds):
        self.slide = slide
        self.sounds = sounds
        self.main = []
        self.trig = {}
        self.grp = {}
        self.bld = []
        self.bgm = None  # (shape, dur_ms)

    def add(self, t, shape, kind, dur=500, sound=None, **kw):
        self.main.append(dict(t=int(t), shape=shape, kind=kind, dur=int(dur), sound=sound, kw=kw))

    def trigger(self, trigger_shape, t, shape, kind, dur=500, sound=None, **kw):
        self.trig.setdefault(trigger_shape.shape_id, []).append(
            dict(t=int(t), shape=shape, kind=kind, dur=int(dur), sound=sound, kw=kw))

    # ---------------------------------------------------- xml
    def _id(self):
        self.n += 1
        return self.n

    def _grp(self, shape):
        """grpId + bldP chi can cho shape (sp); anh (pic) khong can."""
        if shape._element.tag != qn("p:sp"):
            return ""
        sid = shape.shape_id
        g = self.grp.get(sid, -1) + 1
        self.grp[sid] = g
        self.bld.append((sid, g))
        return f' grpId="{g}"'

    def _tgt(self, spid):
        return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'

    def _set_vis(self, spid, val, delay=0):
        return (f'<p:set><p:cBhvr><p:cTn id="{self._id()}" dur="1" fill="hold"><p:stCondLst>'
                f'<p:cond delay="{delay}"/></p:stCondLst></p:cTn>{self._tgt(spid)}<p:attrNameLst>'
                f'<p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:to><p:strVal val="{val}"/></p:to></p:set>')

    def _anim(self, spid, attr, dur, tavs, extra=""):
        tl = "".join(f'<p:tav tm="{tm}"><p:val><p:strVal val="{v}"/></p:val></p:tav>' for tm, v in tavs)
        return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base">'
                f'<p:cTn id="{self._id()}" dur="{dur}" fill="hold"{extra}/>{self._tgt(spid)}'
                f'<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr>'
                f'<p:tavLst>{tl}</p:tavLst></p:anim>')

    def _fade(self, spid, dur, direction="in", delay=0):
        return (f'<p:animEffect transition="{direction}" filter="fade"><p:cBhvr>'
                f'<p:cTn id="{self._id()}" dur="{dur}"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst>'
                f'</p:cTn>{self._tgt(spid)}</p:cBhvr></p:animEffect>')

    def _effect(self, e, node_type):
        shape, spid, dur, kw = e["shape"], e["shape"].shape_id, e["dur"], e["kw"]
        kind = e["kind"]
        eid = self._id()
        extra = ""
        if kw.get("repeat"):
            extra += f' repeatCount="{kw["repeat"]}"'
        if kw.get("autorev"):
            extra += ' autoRev="1"'
        if kind == "appear":
            preset, cls, sub = 1, "entr", 0
            kids = self._set_vis(spid, "visible")
        elif kind == "fade_in":
            preset, cls, sub = 10, "entr", 0
            kids = self._set_vis(spid, "visible") + self._fade(spid, dur)
        elif kind == "zoom_in":
            preset, cls, sub = 53, "entr", 16
            kids = (self._set_vis(spid, "visible")
                    + self._anim(spid, "ppt_w", dur, [(0, "0"), (100000, "#ppt_w")])
                    + self._anim(spid, "ppt_h", dur, [(0, "0"), (100000, "#ppt_h")])
                    + self._fade(spid, dur))
        elif kind == "pop_in":  # phong to nay bat (bounce)
            preset, cls, sub = 53, "entr", 16
            keys = [(0, "0"), (55000, "#ppt_w*1.22"), (78000, "#ppt_w*0.92"), (100000, "#ppt_w")]
            keysh = [(t, v.replace("ppt_w", "ppt_h")) for t, v in keys]
            kids = (self._set_vis(spid, "visible") + self._anim(spid, "ppt_w", dur, keys)
                    + self._anim(spid, "ppt_h", dur, keysh) + self._fade(spid, min(dur, 250)))
        elif kind in ("rise_in", "drop_in"):
            preset, cls = 2, "entr"
            sub = 4 if kind == "rise_in" else 1
            start = "1+#ppt_h/2" if kind == "rise_in" else "0-#ppt_h/2"
            if kw.get("bounce"):
                over = "#ppt_y+0.04" if kind == "drop_in" else "#ppt_y-0.04"
                ys = [(0, start), (70000, over), (85000, "#ppt_y-0.01" if kind == "drop_in" else "#ppt_y+0.01"),
                      (100000, "#ppt_y")]
            else:
                ys = [(0, start), (100000, "#ppt_y")]
            kids = (self._set_vis(spid, "visible")
                    + self._anim(spid, "ppt_x", dur, [(0, "#ppt_x"), (100000, "#ppt_x")])
                    + self._anim(spid, "ppt_y", dur, ys, extra=' decel="60000"' if not kw.get("bounce") else ""))
        elif kind == "disappear":
            preset, cls, sub = 1, "exit", 0
            kids = self._set_vis(spid, "hidden")
        elif kind == "fade_out":
            preset, cls, sub = 10, "exit", 0
            kids = self._fade(spid, dur, "out") + self._set_vis(spid, "hidden", delay=max(dur - 1, 0))
        elif kind == "path":
            preset, cls, sub = 0, "path", 0
            path = kw["path"]
            acc = f' accel="{kw.get("accel", 0)}" decel="{kw.get("decel", 0)}"'
            kids = (f'<p:animMotion origin="layout" path="{path}" pathEditMode="relative" rAng="0">'
                    f'<p:cBhvr><p:cTn id="{self._id()}" dur="{dur}" fill="hold"{acc}/>{self._tgt(spid)}'
                    f'<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName>'
                    f'</p:attrNameLst></p:cBhvr><p:rCtr x="0" y="0"/></p:animMotion>')
        elif kind == "scale":
            preset, cls, sub = 6, "emph", 0
            s = int(kw["by"] * 1000)
            kids = (f'<p:animScale><p:cBhvr><p:cTn id="{self._id()}" dur="{dur}" fill="hold"/>'
                    f'{self._tgt(spid)}</p:cBhvr><p:by x="{s}" y="{s}"/></p:animScale>')
        elif kind == "media_play":
            preset, cls, sub = 1, "mediacall", 0
            kids = (f'<p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="{self._id()}" dur="{dur}" '
                    f'fill="hold"/>{self._tgt(spid)}</p:cBhvr></p:cmd>')
        elif kind == "spin":
            preset, cls, sub = 8, "emph", 0
            kids = (f'<p:animRot by="{int(kw["deg"] * 60000)}"><p:cBhvr><p:cTn id="{self._id()}" '
                    f'dur="{dur}" fill="hold"/>{self._tgt(spid)}<p:attrNameLst><p:attrName>r</p:attrName>'
                    f'</p:attrNameLst></p:cBhvr></p:animRot>')
        else:
            raise ValueError(kind)
        snd = ""
        if e["sound"]:
            rid = self.sounds.rid(self.slide, e["sound"])
            snd = (f'<p:subTnLst><p:audio><p:cMediaNode><p:cTn display="0" masterRel="sameClick">'
                   f'<p:stCondLst><p:cond evt="begin" delay="0"><p:tn val="{eid}"/></p:cond></p:stCondLst>'
                   f'<p:endCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>'
                   f'</p:endCondLst></p:cTn><p:tgtEl><p:sndTgt r:embed="{rid}" name="{e["sound"]}.wav"/>'
                   f'</p:tgtEl></p:cMediaNode></p:audio></p:subTnLst>')
        grp = self._grp(shape)
        return (f'<p:par><p:cTn id="{eid}" presetID="{preset}" presetClass="{cls}" presetSubtype="{sub}"'
                f'{extra} fill="hold"{grp} nodeType="{node_type}"><p:stCondLst><p:cond delay="{e["t"]}"/>'
                f'</p:stCondLst><p:childTnLst>{kids}</p:childTnLst>{snd}</p:cTn></p:par>')

    def xml(self):
        self.n = 2
        seqs = ""
        if self.main:
            outer, inner = self._id(), self._id()
            effects = ""
            for k, e in enumerate(sorted(self.main, key=lambda e: e["t"])):
                effects += self._effect(e, "afterEffect" if k == 0 else "withEffect")
            main = (f'<p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/>'
                    f'<p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
                    f'<p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst>'
                    f'<p:childTnLst>{effects}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
        else:
            main = ""
        main_seq = (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq">'
                    f'<p:childTnLst>{main}</p:childTnLst></p:cTn>'
                    f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond>'
                    f'</p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/>'
                    f'</p:tgtEl></p:cond></p:nextCondLst></p:seq>')
        for spid, effs in self.trig.items():
            sid, outer, inner = self._id(), self._id(), self._id()
            body = "".join(self._effect(e, "clickEffect") for e in sorted(effs, key=lambda e: e["t"]))
            seqs += (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="{sid}" restart="whenNotActive" '
                     f'fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq"><p:stCondLst>'
                     f'<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cond>'
                     f'</p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync>'
                     f'<p:childTnLst><p:par><p:cTn id="{outer}" fill="hold"><p:stCondLst><p:cond delay="0"/>'
                     f'</p:stCondLst><p:childTnLst><p:par><p:cTn id="{inner}" fill="hold"><p:stCondLst>'
                     f'<p:cond delay="0"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>'
                     f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:nextCondLst>'
                     f'<p:cond evt="onClick" delay="0"><p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cond>'
                     f'</p:nextCondLst></p:seq>')
        if self.bgm:
            # nhac nen: tu phat, phat xuyen suot cac slide, lap lai den khi dung, an bieu tuong khi trinh chieu
            seqs += (f'<p:audio><p:cMediaNode vol="100000" numSld="999" showWhenStopped="0">'
                     f'<p:cTn id="{self._id()}" repeatCount="indefinite" fill="hold" display="0"><p:stCondLst>'
                     f'<p:cond delay="indefinite"/></p:stCondLst><p:endCondLst><p:cond evt="onStopAudio" delay="0">'
                     f'<p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst></p:cTn>'
                     f'<p:tgtEl><p:spTgt spid="{self.bgm[0].shape_id}"/></p:tgtEl></p:cMediaNode></p:audio>')
        bld = "".join(f'<p:bldP spid="{s}" grpId="{g}" animBg="1"/>' for s, g in self.bld)
        bld = f"<p:bldLst>{bld}</p:bldLst>" if bld else ""
        return (f'<p:timing {NS}><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" '
                f'nodeType="tmRoot"><p:childTnLst>{main_seq}{seqs}</p:childTnLst></p:cTn></p:par>'
                f'</p:tnLst>{bld}</p:timing>')

    def commit(self, transition="fade", speed="med", adv_click=False, sound=None):
        sld = self.slide._element
        snd = ""
        if sound:
            rid = self.sounds.rid(self.slide, sound)
            snd = f'<p:sndAc><p:stSnd><p:snd r:embed="{rid}" name="{sound}.wav"/></p:stSnd></p:sndAc>'
        adv = "" if adv_click else ' advClick="0"'
        tr = etree.fromstring(f'<p:transition {NS} spd="{speed}"{adv}><p:{transition}/>{snd}</p:transition>')
        sld.append(tr)
        if self.main or self.trig:
            sld.append(etree.fromstring(self.xml()))


def add_background_music(slide, tl, prs):
    """Nhung bgm.m4a vao slide 1 dang 'Play in Background' (tu phat, xuyen slide, lap lai)."""
    path = os.path.join(AUD, "bgm.m4a")
    if not os.path.exists(path):
        return None
    import subprocess
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                                "default=nw=1:nk=1", path], capture_output=True, text=True).stdout)
    with open(path, "rb") as f:
        media = Part(PackURI("/ppt/media/bgm_fifa.m4a"), "audio/mp4", prs.part.package, f.read())
    r_link = slide.part.relate_to(media, RT.AUDIO)
    r_media = slide.part.relate_to(media, "http://schemas.microsoft.com/office/2007/relationships/media")
    icon = pic(slide, "icon_music", -1.1, 0.2, w=0.7, label="Background music (FIFA Anthem)")
    nvPr = icon._element.nvPicPr.nvPr
    nvPr.append(etree.fromstring(f'<a:audioFile {NS} r:link="{r_link}"/>'))
    nvPr.append(etree.fromstring(
        f'<p:extLst {NS}><p:ext uri="{{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}}">'
        f'<p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="{r_media}"/>'
        f'</p:ext></p:extLst>'))
    tl.bgm = (icon, int(dur * 1000))
    tl.add(0, icon, "media_play", int(dur * 1000))
    return icon


# ============================================================ HIEU UNG DUNG CHUNG
def confetti(slide, tl, n, t0, t_spread, repeat=None):
    colors = ["FF4D6D", "FFD23F", "3EC1F3", "7CE577", "B983FF", "FF9F1C", "FFFFFF"]
    for k in range(n):
        x = random.uniform(0.2, SW - 0.4)
        w, h = random.uniform(0.1, 0.17), random.uniform(0.18, 0.3)
        s = box(slide, x, -0.6, w, h, fill=random.choice(colors), shape=MSO_SHAPE.RECTANGLE, label=f"Confetti {k+1}")
        s.rotation = random.uniform(0, 180)
        t = t0 + random.uniform(0, t_spread)
        dur = random.uniform(2300, 3300)
        sway = random.uniform(-0.04, 0.04)
        path = f"M 0 0 C {sway:.3f} 0.35 {-sway:.3f} 0.75 {sway/2:.3f} 1.12 E"
        kw = dict(repeat=repeat) if repeat else {}
        tl.add(t, s, "appear")
        tl.add(t, s, "path", dur=dur, path=path, **kw)
        tl.add(t, s, "spin", dur=dur, deg=random.choice([360, 540, 720]) * random.choice([1, -1]), **kw)


def home_button(slide, target, label="HOME", macro=None):
    b = pic(slide, "btn_home", 0.3, 0.25, w=2.1, label=label)
    if macro:
        set_macro(b, macro)
    else:
        b.click_action.target_slide = target
    return b


def set_macro(shape, name):
    """Gan hanh dong 'Run macro' khi bam vao hinh."""
    cNvPr = shape._element.xpath("./*[1]/p:cNvPr")[0]
    for old in cNvPr.findall(qn("a:hlinkClick")):
        cNvPr.remove(old)
    cNvPr.insert(0, etree.fromstring(f'<a:hlinkClick {NS} r:id="" action="ppaction://macro?name={name}"/>'))


def hide_shape(shape):
    shape._element.xpath("./*[1]/p:cNvPr")[0].set("hidden", "1")


def to_pptm(src, dst):
    """Chuyen .pptx thanh .pptm: them vbaProject.bin + khai bao loai noi dung + quan he."""
    import zipfile
    with zipfile.ZipFile(src) as zin, zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == "[Content_Types].xml":
                t = data.decode("utf-8")
                t = t.replace("application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml",
                              "application/vnd.ms-powerpoint.presentation.macroEnabled.main+xml")
                t = t.replace("</Types>", '<Override PartName="/ppt/vbaProject.bin" '
                                          'ContentType="application/vnd.ms-office.vbaProject"/></Types>')
                data = t.encode("utf-8")
            elif item.filename == "ppt/_rels/presentation.xml.rels":
                t = data.decode("utf-8")
                t = t.replace("</Relationships>", '<Relationship Id="rIdVbaProject1" '
                              'Type="http://schemas.microsoft.com/office/2006/relationships/vbaProject" '
                              'Target="vbaProject.bin"/></Relationships>')
                data = t.encode("utf-8")
            zout.writestr(item, data)
        with open(VBA_BIN, "rb") as f:
            zout.writestr("ppt/vbaProject.bin", f.read())


# ============================================================ DUNG SLIDE
def build():
    """Khong dung macro. PowerPoint khong nho duoc qua nao da tra loi dung khi quay lai slide,
    nen dung san man hinh chon bong cho MOI truong hop (qua nao da xong) va moi duong di toi no.
    Hoc sinh / giao vien thay nhu game 18 slide binh thuong."""
    global INTRO, FINAL, MENU
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(SW), Inches(SH)
    blank = prs.slide_layouts[6]
    snd = Sounds(prs)
    links = []  # (shape, slide dich) - gan sau
    N = len(QUESTIONS)
    letters = "ABCD"

    # ---- tao san tat ca slide theo thu tu (de gan lien ket)
    new = lambda: prs.slides.add_slide(blank)  # noqa: E731
    INTRO = new()
    MENU = {(frozenset(), None): new()}            # slide 2: man hinh chon bong luc dau
    states = [frozenset(c) for r in range(N + 1) for c in combinations(range(N), r)]
    for done in states:
        for last in sorted(done):
            MENU[(done, last)] = new()             # man hinh chon bong ngay sau khi tra loi dung cau `last`
    QS, GOAL = {}, {}
    for done in states:
        for i in range(N):
            if i not in done:
                QS[(done, i)] = new()
                GOAL[(done, i)] = new()
    WRONG = {i: new() for i in range(N)}
    FINAL = new()

    # ---------------------------------------------------- SLIDE 1: gioi thieu
    s = INTRO
    tl = Timeline(s, snd)
    pic(s, "bg_stadium.jpg", 0, 0, SW, SH, label="Background")
    p_red = pic(s, "happy_red7", -0.4, 3.45, h=4.1, label="Player 7")
    p_blue = pic(s, "happy_blue10", 9.55, 3.45, h=4.1, label="Player 10")
    t1 = pic(s, "t_football", 2.62, 0.35, w=8.1, label="Title FOOTBALL")
    t2 = pic(s, "t_challenge", 2.95, 2.25, w=7.45, label="Title CHALLENGE")
    sub = pic(s, "t_subtitle", 4.42, 4.05, w=4.5, label="Subtitle")
    start = pic(s, "btn_start", 4.92, 5.35, w=3.5, label="START button")
    add_background_music(s, tl, prs)
    links.append((start, MENU[(frozenset(), None)]))
    tl.add(0, t1, "drop_in", 900, sound="intro", bounce=True)
    tl.add(350, t2, "drop_in", 900, bounce=True)
    tl.add(1100, sub, "fade_in", 600)
    tl.add(900, p_red, "rise_in", 700)
    tl.add(1150, p_blue, "rise_in", 700)
    tl.add(1700, start, "pop_in", 600)
    tl.add(2400, start, "scale", 650, by=107, autorev=True, repeat="indefinite")
    tl.commit("fade", "slow", adv_click=False)
    s.notes_slide.notes_text_frame.text = (
        "Trình chiếu từ đầu (F5). Bấm START để vào màn hình chọn bóng.")


    # ---------------------------------------------------- MAN HINH CHON BONG (moi truong hop)
    ball_x = [2.06, 4.37, 6.66, 8.96, 11.25]
    ball_y, ball_r = 5.45, 0.97
    for (done, last), s in MENU.items():
        tl = Timeline(s, snd)
        pic(s, "bg_choose.jpg", 0, 0, SW, SH, label="Background")
        banner = pic(s, "t_choose", 3.47, 0.3, w=6.4, label="CHOOSE A BALL")
        fin = pic(s, "btn_finish", 0.3, 0.3, w=2.2, label="FINISH button")
        links.append((fin, FINAL))
        tl.add(0, banner, "drop_in", 800, sound="whistle" if last is None else None, bounce=True)
        tl.add(1500, fin, "fade_in", 500)
        for i, q in enumerate(QUESTIONS):
            cx = ball_x[i]
            if i in done and i != last:
                # cau da tra loi dung tu truoc: bong mo san, khong con so, khong bam duoc
                pic(s, "done_overlay", cx - 1.05, ball_y - 1.05, w=2.1, label=f"Ball {i + 1} done")
                continue
            badge = box(s, cx - 0.45, 6.58, 0.9, 0.9, fill=TEAM_RGB[q["color"]], line="FFFFFF", line_w=5,
                        shape=MSO_SHAPE.OVAL, label=f"Ball number {i + 1}")
            write(badge, str(i + 1), size=40, color="FFFFFF", margins=0)
            shadow(badge, 6, 3, 45)
            tl.add(600 + 150 * i, badge, "pop_in", 450, sound="pop" if i == 0 and last is None else None)
            if i == last:
                # vua tra loi dung: bong tu mo dan, so thu nho roi bien mat
                veil = pic(s, "done_overlay", cx - 1.05, ball_y - 1.05, w=2.1, label=f"Ball {i + 1} fade")
                tl.add(1500, veil, "zoom_in", 700, sound="pop")
                tl.add(1500, badge, "scale", 600, by=15)
                tl.add(1500, badge, "fade_out", 600)
                continue
            hot = box(s, cx - ball_r, ball_y - ball_r, 2 * ball_r, 2 * ball_r, fill="FFFFFF", alpha=0,
                      shape=MSO_SHAPE.OVAL, label=f"Ball {i + 1} (bam de choi)")
            links.append((hot, QS[(done, i)]))
            hot_n = box(s, cx - 0.45, 6.58, 0.9, 0.9, fill="FFFFFF", alpha=0, shape=MSO_SHAPE.OVAL,
                        label=f"Ball number {i + 1} (bam de choi)")
            links.append((hot_n, QS[(done, i)]))
        if len(done) == N:
            tl.add(2300, fin, "scale", 600, by=112, autorev=True, repeat="indefinite")
        tl.commit("fade", "med")
        s.notes_slide.notes_text_frame.text = (
            "Màn hình chọn bóng. Bấm vào quả bóng (hoặc số) để chơi câu hỏi của cầu thủ đó.\n"
            "Trả lời ĐÚNG rồi bấm HOME: quay lại đây, quả bóng và số của câu đó tự mờ / biến mất.\n"
            "Trả lời SAI: bấm BACK để quay lại câu hỏi chọn lại.\n"
            "Chơi xong, bấm FINISH để sang màn hình chúc mừng. "
            "(File có nhiều slide vì dựng sẵn màn hình này cho mọi trường hợp; trình chiếu từ slide 1.)")

    # ---------------------------------------------------- CAU HOI + KET QUA
    for (done, i), s_q in QS.items():
        q = QUESTIONS[i]
        s_ok, s_bad = GOAL[(done, i)], WRONG[i]
        # ---- slide cau hoi
        s = s_q
        tl = Timeline(s, snd)
        pic(s, q["kick"], 0, 0, SW, SH, label="Background (cau thu chuan bi sut)")
        card = box(s, 4.7, 0.55, 7.0, 4.75, fill="FFFFFF", alpha=92, line=NAVY, line_w=4, radius=0.08,
                   label="Question card")
        shadow(card, 14, 6, 40)
        tab = box(s, 6.42, 0.2, 3.55, 0.72, fill="FFC83D", line=NAVY, line_w=3.5, radius=0.5, label="Question tab")
        write(tab, f"QUESTION {i + 1}", size=26, color=NAVY, margins=0.02)
        qtext = box(s, 4.95, 1.05, 6.5, 1.75, label="Question text")
        write(qtext, q["q"], size=30, color=NAVY)
        tl.add(0, card, "zoom_in", 500, sound="question")
        tl.add(250, tab, "drop_in", 600, bounce=True)
        tl.add(550, qtext, "fade_in", 500)
        for k, opt in enumerate(q["opts"]):
            col, row = k % 2, k // 2
            x = 4.98 + col * 3.27
            y = 3.0 + row * 1.08
            b = box(s, x, y, 3.12, 0.88, fill=ANSWER_RGB[k], line="FFFFFF", line_w=3.5, radius=0.35,
                    label=f"Answer {letters[k]}" + (" (DUNG)" if k == q["ans"] else ""))
            write(b, f"{letters[k]}.  {opt}", size=26, color="FFFFFF", margins=0.08)
            shadow(b, 6, 3, 40)
            links.append((b, s_ok if k == q["ans"] else s_bad))
            tl.add(900 + 140 * k, b, "pop_in", 450, sound="pop")
        tl.commit("fade", "med")
        s.notes_slide.notes_text_frame.text = (
            f"Câu {i + 1} – cầu thủ số {q['num']}. Đáp án đúng: {letters[q['ans']]}. {q['opts'][q['ans']]}.\n"
            "Bấm vào đáp án: đúng → slide GOAL!, sai → slide OH NO!. "
            "Muốn sửa câu hỏi: sửa chữ trực tiếp; nếu đổi đáp án đúng thì đổi lại liên kết (Insert > Link > Place in This Document).")


    for key, s in list(GOAL.items()) + [(None, w) for w in WRONG.values()]:
        correct = key is not None
        if correct:
            done, i = key
        else:
            i = [k for k, w in WRONG.items() if w is s][0]
        q = QUESTIONS[i]
        if True:
            tl = Timeline(s, snd)
            pic(s, "bg_goalcam.jpg", 0, 0, SW, SH, label="Background (khung thanh)")
            # thu mon dung cho
            k_stand = pic(s, "keeper_stand", 5.46, 2.82, h=1.98, label="Keeper standing")
            # thu mon bay nguoi
            if correct:
                k_dive = pic(s, "keeper_dive_miss", 5.35, 3.15, w=3.0, label="Keeper dive (miss)")
                dive_path = "M 0 0 L 0.095 -0.035 E"
            else:
                k_dive = pic(s, "keeper_dive_miss", 5.35, 3.15, w=3.0, label="Keeper dive")
                dive_path = "M 0 0 L 0.05 -0.04 E"
                k_catch = pic(s, "keeper_dive_catch", 6.02, 2.86, w=3.0, label="Keeper catch")
            # qua bong
            bw = 0.78
            ball = pic(s, "ball_classic", 6.66 - bw / 2, 5.62 - bw / 2, w=bw, label="Ball")
            if correct:
                tx, ty, scale = 4.95, 3.22, 52
            else:
                tx, ty, scale = 8.55, 3.2, 52
            dx, dy = (tx - 6.66) / SW, (ty - 5.62) / SH
            ball_path = f"M 0 0 C {dx*0.15:.4f} {dy*0.55:.4f} {dx*0.6:.4f} {dy*0.95:.4f} {dx:.4f} {dy:.4f} E"

            tl.add(150, ball, "scale", 260, sound="whistle", by=112, autorev=True)
            tl.add(900, ball, "path", 560, sound="shot", path=ball_path, decel=40000)
            tl.add(900, ball, "scale", 560, by=scale)
            tl.add(900, ball, "spin", 560, deg=540)
            tl.add(1000, k_stand, "disappear")
            tl.add(1000, k_dive, "appear")
            tl.add(1000, k_dive, "path", 430, path=dive_path, decel=60000)
            if correct:
                flash = box(s, 0, 0, SW, SH, fill="FFFFFF", alpha=75, shape=MSO_SHAPE.RECTANGLE, label="Flash")
                tl.add(1460, ball, "path", 320, path="M 0 0 L 0 0.018 E", decel=80000)
                tl.add(1460, flash, "appear")
                tl.add(1480, flash, "fade_out", 380)
                player = pic(s, q["happy"] + ".png", 8.75, 3.0, h=4.5, label=f"Player {q['num']} happy")
                word = pic(s, "t_goal", 3.67, 0.25, w=6.0, label="GOAL!")
                confetti(s, tl, 34, 1600, 1000)
                tl.add(1520, word, "pop_in", 700, sound="goal")
                tl.add(1900, player, "rise_in", 650)
                tl.add(2400, word, "scale", 520, by=108, autorev=True, repeat="indefinite")
                hb = home_button(s, MENU[(done | {i}, i)])
                tl.add(2600, hb, "pop_in", 450)
                s.notes_slide.notes_text_frame.text = "Trả lời ĐÚNG. Bấm HOME để quay lại chọn bóng."
            else:
                tl.add(1460, ball, "disappear")
                tl.add(1460, k_dive, "disappear")
                tl.add(1460, k_catch, "appear", sound="catch")
                tl.add(1470, k_catch, "path", 250, path="M 0 0 L 0.006 0.01 E", decel=80000)
                player = pic(s, q["sad"] + ".png", -0.35, 3.0, h=4.5, label=f"Player {q['num']} sad")
                word = pic(s, "t_ohno", 3.82, 0.3, w=5.7, label="OH NO!")
                tl.add(1800, word, "pop_in", 700, sound="ohno")
                tl.add(2000, player, "rise_in", 650)
                tl.add(2600, word, "spin", 260, deg=6, autorev=True, repeat="3000")
                hb = pic(s, "btn_back", 0.3, 0.25, w=2.1, label="BACK")
                go_last_viewed(hb)  # ve lai dung slide cau hoi vua xem
                tl.add(3000, hb, "pop_in", 450)
                s.notes_slide.notes_text_frame.text = (
                    f"Trả lời SAI. Bấm BACK để quay lại câu hỏi và chọn lại "
                    f"(đáp án đúng: {letters[q['ans']]}. {q['opts'][q['ans']]}).")
            tl.commit("fade", "fast")


    # ---------------------------------------------------- SLIDE 18: chuc mung
    s = FINAL
    tl = Timeline(s, snd)
    pic(s, "bg_confetti.jpg", 0, 0, SW, SH, label="Background")
    cast = [("happy_red7", -0.45), ("happy_purple8", 1.85), ("happy_yellow9", 8.05),
            ("happy_blue10", 10.0), ("happy_green11", 6.2)]
    order = []
    for name, x in cast:
        order.append(pic(s, name, x, 3.35, h=4.15, label=name))
    keeper = pic(s, "keeper_happy", 4.15, 3.1, h=4.4, label="Keeper happy")
    title = pic(s, "t_congrats", 2.67, 0.35, w=9.0, label="CONGRATULATIONS!")
    champ = pic(s, "t_champions", 3.97, 1.8, w=6.2, label="YOU ARE THE CHAMPIONS!")
    again = pic(s, "btn_again", 0.3, 0.25, w=2.6, label="PLAY AGAIN button")
    links.append((again, INTRO))
    tl.add(0, title, "drop_in", 900, sound="victory", bounce=True)
    tl.add(700, champ, "zoom_in", 600)
    for k, shp in enumerate([order[0], order[1], keeper, order[4], order[2], order[3]]):
        tl.add(1000 + 220 * k, shp, "rise_in", 650)
    confetti(s, tl, 40, 900, 2500, repeat="indefinite")
    tl.add(2600, title, "scale", 600, by=106, autorev=True, repeat="indefinite")
    tl.add(3000, again, "pop_in", 500)
    tl.commit("fade", "slow")
    s.notes_slide.notes_text_frame.text = "Màn hình chúc mừng. PLAY AGAIN quay về slide đầu."

    # ---------------------------------------------------- gan lien ket
    for shape, target in links:
        shape.click_action.target_slide = target

    out = os.path.join(OUTDIR, "Football_Challenge.pptx")
    prs.save(out)
    print("Saved", out, "-", len(prs.slides), "slides")


def go_last_viewed(shape):
    """Hanh dong 'Last Slide Viewed' (quay lai slide vua xem)."""
    cNvPr = shape._element.xpath("./*[1]/p:cNvPr")[0]
    for old in cNvPr.findall(qn("a:hlinkClick")):
        cNvPr.remove(old)
    cNvPr.insert(0, etree.fromstring(
        f'<a:hlinkClick {NS} r:id="" action="ppaction://hlinkshowjump?jump=lastslideviewed"/>'))


if __name__ == "__main__":
    build()
