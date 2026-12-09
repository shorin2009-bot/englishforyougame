"""Matching slide built the same way as the teacher's reference file (b542b4f1-matching.pptx):
 - highlight frame (pulsing) on the current left item
 - transparent click hotspots on the right-hand options (only the options still left)
 - wrong option  -> shake + 'wrong' sound
 - right option  -> flies next to the left item + 'correct' sound, highlight moves on
usage: SRC=<dir> REF=<dir> python3 build_matching.py out_dir [--final]   (--final = static preview with answers already moved)
"""
import sys, os, re, shutil, copy
from lxml import etree
import numpy as np
from PIL import Image

SRC = os.environ['SRC']                # unpacked pptx that holds the 5+5 pills (e.g. Canva Untitled_design_2)
REF = os.environ['REF']                # unpacked matching_mau_cua_giao_vien.pptx (gives media1/media2.mp3 + speaker icon)
OUT = sys.argv[1]
FINAL = '--final' in sys.argv

NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
P = '{%s}' % NS['p']
SLIDE_W, SLIDE_H = 15925800, 8953500

# ---------------------------------------------------------------- content
# left rows (pill, number box, word box) and right rows (pill, letter box, word box)
LEFT = [(12, 13, 14), (15, 16, 17), (18, 19, 20), (21, 22, 23), (24, 25, 26)]
RIGHT = [(29, 30, 31), (32, 33, 34), (35, 36, 37), (38, 39, 40), (41, 42, 43)]
LETTERS = 'abcde'
ANSWER = [3, 2, 1, 4, 0]          # 1-d, 2-c, 3-b, 4-e, 5-a   (index of right row for each left row)
N = len(LEFT)

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT)
for f in ('media1.mp3', 'media2.mp3'):
    shutil.copy(f'{REF}/ppt/media/{f}', f'{OUT}/ppt/media/{f}')
shutil.copy(f'{REF}/ppt/media/image26.png', f'{OUT}/ppt/media/image_speaker.png')

sld_path = f'{OUT}/ppt/slides/slide1.xml'
tree = etree.parse(sld_path)
root = tree.getroot()
sptree = root.find('.//p:spTree', NS)
rel_path = f'{OUT}/ppt/slides/_rels/slide1.xml.rels'
rels = etree.parse(rel_path)
R = {e.get('Id'): e.get('Target') for e in rels.getroot()}


def by_id(i):
    for e in sptree:
        c = e.find('.//p:cNvPr', NS)
        if c is not None and c.get('id') == str(i):
            return e
    raise KeyError(i)


def geom(i):
    e = by_id(i)
    off, ext = e.find('.//a:off', NS), e.find('.//a:ext', NS)
    return int(off.get('x')), int(off.get('y')), int(ext.get('cx')), int(ext.get('cy'))


def visible(i):
    """visible rectangle of a pill picture (alpha bbox), in EMU"""
    e = by_id(i)
    X, Y, w, h = geom(i)
    rid = e.find('.//a:blip', NS).get('{%s}embed' % NS['r'])
    a = np.array(Image.open(f'{SRC}/ppt/' + R[rid].replace('../', '')).convert('RGBA'))[:, :, 3]
    ys, xs = np.where(a > 40)
    H, W = a.shape
    x0, x1, y0, y1 = xs.min() / W, xs.max() / W, ys.min() / H, ys.max() / H
    return int(X + x0 * w), int(Y + y0 * h), int((x1 - x0) * w), int((y1 - y0) * h)


# ---------------------------------------------------------------- tidy the Canva text boxes
# the Canva font is not on every PC; never let a word wrap onto a second line
for e in sptree:
    c = e.find('.//p:cNvPr', NS)
    if c is None or c.get('id') == '8':          # id 8 = the two-line instruction, keep it wrapping
        continue
    for bp in e.iter('{%s}bodyPr' % NS['a']):
        bp.set('wrap', 'none')

# ---------------------------------------------------------------- shrink both columns so a flown-in answer fits in the gap
# (otherwise the landed answer covers the options that are still in column B)
K = float(os.environ.get('SCALE', '0.8'))
A_NS = '{%s}' % NS['a']


def scale_group(ids, anchor_x, anchor_y):
    for i in ids:
        e = by_id(i)
        off, ext = e.find('.//a:off', NS), e.find('.//a:ext', NS)
        x, y, w, h = int(off.get('x')), int(off.get('y')), int(ext.get('cx')), int(ext.get('cy'))
        off.set('x', str(int(anchor_x + K * (x - anchor_x)))); off.set('y', str(int(anchor_y + K * (y - anchor_y))))
        ext.set('cx', str(int(w * K))); ext.set('cy', str(int(h * K)))
        for rpr in e.iter(A_NS + 'rPr'):
            for att in ('sz', 'spc'):
                if rpr.get(att):
                    rpr.set(att, str(int(int(rpr.get(att)) * K)))
        for sp in e.iter(A_NS + 'spcPts'):
            sp.set('val', str(int(int(sp.get('val')) * K)))


for rows, side in ((LEFT, 'L'), (RIGHT, 'R')):
    for row in rows:
        vx, vy, vw, vh = visible(row[0])
        scale_group(row, vx if side == 'L' else vx + vw, vy + vh / 2)

# ---------------------------------------------------------------- geometry of the answer flight
visL = [visible(l[0]) for l in LEFT]
visR = [visible(r[0]) for r in RIGHT]
GAP = 40000
TARGET_X = visL[0][0] + visL[0][2] + GAP          # visible left edge of an answer once it has landed
move = {}                                          # (left i, right j) -> (dx, dy)
for i in range(N):
    j = ANSWER[i]
    dx = TARGET_X - visR[j][0]
    dy = (visL[i][1] + visL[i][3] / 2) - (visR[j][1] + visR[j][3] / 2)
    move[(i, j)] = (int(dx), int(dy))

# ---------------------------------------------------------------- new shapes
next_id = max(int(c.get('id')) for c in sptree.iter(P + 'cNvPr')) + 1
HL, HOT = {}, {}


def new_id():
    global next_id
    next_id += 1
    return next_id - 1


EXPAND = 90000
for i in range(N):
    x, y, w, h = visL[i]
    sid = new_id(); HL[i] = sid
    xml = f'''<p:sp xmlns:p="{NS['p']}" xmlns:a="{NS['a']}"><p:nvSpPr><p:cNvPr id="{sid}" name="Highlight word {i+1}" descr="Khung vang danh dau tu dang hoi"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{x-EXPAND}" y="{y-EXPAND}"/><a:ext cx="{w+2*EXPAND}" cy="{h+2*EXPAND}"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val 34000"/></a:avLst></a:prstGeom><a:solidFill><a:srgbClr val="FFC21A"/></a:solidFill><a:ln><a:noFill/></a:ln><a:effectLst><a:glow rad="150000"><a:srgbClr val="FFD54F"><a:alpha val="55000"/></a:srgbClr></a:glow></a:effectLst></p:spPr></p:sp>'''
    sptree.insert(list(sptree).index(by_id(LEFT[i][0])), etree.fromstring(xml))   # right behind its pill

# hotspots: step s (left word s) -> options still free
free = list(range(N))
STEP_OPTS = []
for s in range(N):
    STEP_OPTS.append(list(free))
    free.remove(ANSWER[s])
for s, opts in enumerate(STEP_OPTS):
    for j in opts:
        x, y, w, h = visR[j]
        sid = new_id(); HOT[(s, j)] = sid
        xml = f'''<p:sp xmlns:p="{NS['p']}" xmlns:a="{NS['a']}"><p:nvSpPr><p:cNvPr id="{sid}" name="Click step {s+1} - {LETTERS[j]}" descr="Vung bam trong suot (buoc {s+1}, o {LETTERS[j]})"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="0"/></a:srgbClr></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>'''
        sptree.append(etree.fromstring(xml))

# sound pictures (off-slide), same construction as the reference
rels_root = rels.getroot()
RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
MS = 'http://schemas.microsoft.com/office/2007/relationships/media'


def add_rel(typ, target):
    n = 1 + max(int(re.sub(r'\D', '', e.get('Id'))) for e in rels_root)
    rid = f'rId{n}'
    etree.SubElement(rels_root, '{http://schemas.openxmlformats.org/package/2006/relationships}Relationship',
                     Id=rid, Type=typ, Target=target)
    return rid


icon = add_rel(RT + '/image', '../media/image_speaker.png')


def sound_pic(name, mp3, y):
    a = add_rel(RT + '/audio', f'../media/{mp3}')
    m = add_rel(MS, f'../media/{mp3}')
    sid = new_id()
    xml = f'''<p:pic xmlns:p="{NS['p']}" xmlns:a="{NS['a']}" xmlns:r="{NS['r']}"><p:nvPicPr><p:cNvPr id="{sid}" name="{name}"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr><a:audioFile r:link="{a}"/><p:extLst><p:ext uri="{{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}}"><p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="{m}"/></p:ext></p:extLst></p:nvPr></p:nvPicPr><p:blipFill><a:blip r:embed="{icon}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm><a:off x="-1100000" y="{y}"/><a:ext cx="609600" cy="609600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'''
    sptree.append(etree.fromstring(xml))
    return sid


SND_OK = sound_pic('Sound correct', 'media1.mp3', 1500000)
SND_BAD = sound_pic('Sound wrong', 'media2.mp3', 2400000)
rels.write(rel_path, xml_declaration=True, encoding='UTF-8', standalone=True)

ct = open(f'{OUT}/[Content_Types].xml', encoding='utf8').read()
if 'Extension="mp3"' not in ct:
    ct = ct.replace('<Default ', '<Default Extension="mp3" ContentType="audio/mpeg"/><Default ', 1)
    open(f'{OUT}/[Content_Types].xml', 'w', encoding='utf8').write(ct)

# ---------------------------------------------------------------- timing
SHAKE = 'M 0 0 L 0.00833 0.00000 L -0.00833 0.00000 L 0.00667 0.00000 L -0.00667 0.00000 L 0.00333 0.00000 L 0.00000 0.00000 E'


def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


VIS = '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'


def path_eff(spid, node, path, dur, ptypes, fly=None):
    acc = ' accel="50000" decel="50000"' if fly else ''
    rc = f'<p:rCtr x="{fly[0]}" y="{fly[1]}"/>' if fly else '<p:rCtr x="0" y="0"/>'
    return (f'<p:par><p:cTn id="0" presetID="0" presetClass="path" presetSubtype="0"{acc} fill="hold" grpId="@{spid}" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            f'<p:animMotion origin="layout" path="{path}" pathEditMode="relative" rAng="0" ptsTypes="{ptypes}">'
            f'<p:cBhvr><p:cTn id="0" dur="{dur}" fill="hold"/>{tgt(spid)}'
            f'<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr>{rc}</p:animMotion>'
            f'</p:childTnLst></p:cTn></p:par>')


def set_vis(spid, val, delay=0):
    return (f'<p:set><p:cBhvr><p:cTn id="0" dur="1" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst></p:cTn>'
            f'{tgt(spid)}{VIS}</p:cBhvr><p:to><p:strVal val="{val}"/></p:to></p:set>')


def appear(spid, cls, node):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="{cls}" presetSubtype="0" fill="hold" grpId="@{spid}" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{set_vis(spid, "visible" if cls == "entr" else "hidden")}</p:childTnLst></p:cTn></p:par>')


def fade_in(spid, node):
    return (f'<p:par><p:cTn id="0" presetID="10" presetClass="entr" presetSubtype="0" fill="hold" grpId="@{spid}" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{set_vis(spid, "visible")}'
            f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="0" dur="300"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
            f'</p:childTnLst></p:cTn></p:par>')


def fade_out(spid, node):
    return (f'<p:par><p:cTn id="0" presetID="10" presetClass="exit" presetSubtype="0" fill="hold" grpId="@{spid}" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            f'<p:animEffect transition="out" filter="fade"><p:cBhvr><p:cTn id="0" dur="300"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
            f'{set_vis(spid, "hidden", 299)}</p:childTnLst></p:cTn></p:par>')


def pulse(spid, node, delay=0):
    return (f'<p:par><p:cTn id="0" presetID="6" presetClass="emph" presetSubtype="0" repeatCount="2000" autoRev="1" fill="hold" grpId="@{spid}" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst><p:animScale><p:cBhvr><p:cTn id="0" dur="350" fill="hold"/>{tgt(spid)}</p:cBhvr>'
            f'<p:by x="105000" y="108000"/></p:animScale></p:childTnLst></p:cTn></p:par>')


def media_call(spid, dur):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="withEffect">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)">'
            f'<p:cBhvr><p:cTn id="0" dur="{dur}" fill="hold"/>{tgt(spid)}</p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par>')


def inter_seq(trigger, body):
    return (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">'
            f'<p:stCondLst><p:cond evt="onClick" delay="0">{tgt(trigger)}</p:cond></p:stCondLst>'
            f'<p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>'
            f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>'
            f'</p:childTnLst></p:cTn><p:nextCondLst><p:cond evt="onClick" delay="0">{tgt(trigger)}</p:cond></p:nextCondLst></p:seq>')


def group(delay, inner):
    return f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{inner}</p:childTnLst></p:cTn></p:par>'


def audio_node(spid):
    return (f'<p:audio><p:cMediaNode vol="80000"><p:cTn id="0" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>'
            f'<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst></p:cTn>{tgt(spid)}</p:cMediaNode></p:audio>')


def groups_of(i, j):
    return [RIGHT[j][0], RIGHT[j][1], RIGHT[j][2]]



seqs = []
for s in range(N):
    right_ans = ANSWER[s]
    for j in STEP_OPTS[s]:
        trig = HOT[(s, j)]
        shapes = groups_of(s, j)
        if j != right_ans:                              # wrong -> shake + wrong sound
            eff = ''.join(path_eff(sp, 'clickEffect' if k == 0 else 'withEffect', SHAKE, 500, 'AAAAAAA')
                          for k, sp in enumerate(shapes)) + media_call(SND_BAD, 757)
            seqs.append(inter_seq(trig, group(0, eff)))
        else:                                           # right -> fly next to the word
            dx, dy = move[(s, j)]
            fx, fy = dx / SLIDE_W, dy / SLIDE_H
            path = f'M 0 0 L {fx:.5f} {fy:.5f} E'
            fly = (int(round(fx * 50000)), int(round(fy * 50000)))
            first = ''.join(path_eff(sp, 'clickEffect' if k == 0 else 'withEffect', path, 900, 'AA', fly)
                            for k, sp in enumerate(shapes))
            first += fade_out(HL[s], 'withEffect')
            for jj in STEP_OPTS[s]:
                first += appear(HOT[(s, jj)], 'exit', 'withEffect')
            first += media_call(SND_OK, 1080)
            body = group(0, first)
            if s + 1 < N:
                nxt = fade_in(HL[s + 1], 'afterEffect')
                for jj in STEP_OPTS[s + 1]:
                    nxt += appear(HOT[(s + 1, jj)], 'entr', 'withEffect')
                body += group(900, nxt) + group(1200, pulse(HL[s + 1], 'afterEffect'))
            seqs.append(inter_seq(trig, body))

timing_xml = (f'<p:timing xmlns:p="{NS["p"]}"><p:tnLst><p:par><p:cTn id="0" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
          f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
          f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:stCondLst><p:childTnLst>'
          f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{pulse(HL[0], "afterEffect", 400)}</p:childTnLst></p:cTn></p:par>'
          f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>'
          f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
          f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
          f'{audio_node(SND_OK)}{audio_node(SND_BAD)}'
          + ''.join(seqs) +
          f'</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')
timing = etree.fromstring(timing_xml)

# --- sequential cTn ids
for k, c in enumerate(timing.iter(P + 'cTn'), 1):
    c.set('id', str(k))

# --- grpId per (shape, effect) in document order; highlight 1 mimics the reference (exit=0, pulse=1)
count = {}
for c in timing.iter(P + 'cTn'):
    g = c.get('grpId')
    if g and g.startswith('@'):
        spid = g[1:]
        if spid == str(HL[0]):
            c.set('grpId', '1' if c.get('presetClass') == 'emph' else '0')
            count[spid] = 2
            continue
        n = count.get(spid, 0)
        c.set('grpId', str(n)); count[spid] = n + 1
bld = etree.SubElement(timing, P + 'bldLst')
for spid, n in sorted(count.items(), key=lambda kv: int(kv[0])):
    for g in range(n):
        etree.SubElement(bld, P + 'bldP', spid=spid, grpId=str(g), animBg='1')

# --- put timing into the slide (after transition)
for old in root.findall('p:timing', NS):
    root.remove(old)
MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
for old in [c for c in root if c.tag == P + 'transition' or c.tag == '{%s}AlternateContent' % MC]:
    root.remove(old)
ac = etree.fromstring(f'<mc:AlternateContent xmlns:mc="{MC}" xmlns:p="{NS["p"]}"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="1500"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')
clr = root.find('p:clrMapOvr', NS)
clr.addnext(ac)
ac.addnext(timing)

# --- preview mode: apply the final positions statically so LibreOffice can show the result
if FINAL:
    for (i, j), (dx, dy) in move.items():
        for sp in groups_of(i, j):
            off = by_id(sp).find('.//a:off', NS)
            off.set('x', str(int(off.get('x')) + dx)); off.set('y', str(int(off.get('y')) + dy))

tree.write(sld_path, xml_declaration=True, encoding='UTF-8', standalone=True)
print('ok  hl', HL, 'ok/bad sound', SND_OK, SND_BAD, 'hotspots', len(HOT), 'seqs', len(seqs))
print('moves', move)
