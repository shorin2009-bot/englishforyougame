"""Talk-show style slide: questions appear one by one (click), each with its own mp3 playing together,
and clicking a question afterwards replays its mp3.
usage: SRC=<unpacked pptx> AUDIO=<dir with q1.mp3..qN.mp3> python3 build_reveal.py <out dir>

Per question i:  pill / number badge / number / text  -> Wipe-from-left entrance (1st = click, others = with previous)
                 hidden transparent hotspot 'Replay question i' appears with it
                 mediacall playFrom(0.0) of the mp3 starts with the wipe
                 interactiveSeq: click on the hotspot -> mediacall again (listen again)
"""
import os, re, sys, shutil, subprocess, zipfile
from lxml import etree

SRC, AUDIO, OUT = os.environ['SRC'], os.environ['AUDIO'], sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ICON_ZIP = os.path.join(HERE, '..', 'pptx_matching', 'matching_mau_cua_giao_vien.pptx')   # speaker icon used for audio objects

NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
P = '{%s}' % NS['p']
# (pill, number badge, number text, question text) per question, in slide order
ROWS = [(11, 12, 13, 14), (15, 16, 17, 18), (19, 20, 21, 22), (23, 24, 25, 26), (27, 28, 29, 30)]
WIPE_MS = 600
AUDIO_DELAY = 150

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT)
with zipfile.ZipFile(ICON_ZIP) as z:
    open(f'{OUT}/ppt/media/image_speaker.png', 'wb').write(z.read('ppt/media/image26.png'))

sld_path = f'{OUT}/ppt/slides/slide1.xml'
rel_path = f'{OUT}/ppt/slides/_rels/slide1.xml.rels'
tree = etree.parse(sld_path); root = tree.getroot()
sptree = root.find('.//p:spTree', NS)
rels = etree.parse(rel_path); rr = rels.getroot()


def by_id(i):
    for c in sptree.iter(P + 'cNvPr'):
        if c.get('id') == str(i):
            return c.getparent().getparent()
    raise KeyError(i)


def box(i):
    e = by_id(i)
    off, ext = e.find('.//a:off', NS), e.find('.//a:ext', NS)
    return int(off.get('x')), int(off.get('y')), int(ext.get('cx')), int(ext.get('cy'))


# fonts of the Canva design may be missing on a PC: titles/numbers (centred) must never wrap by themselves.
# Left-aligned question texts keep their designed wrapping (their own paragraphs hold the real line breaks).
for e in sptree:
    if e.find('.//p:cNvSpPr[@txBox="true"]', NS) is None and e.find('.//p:cNvSpPr[@txBox="1"]', NS) is None:
        continue
    ppr = e.find('.//a:pPr', NS)
    if ppr is not None and ppr.get('algn') == 'ctr':
        for bp in e.iter('{%s}bodyPr' % NS['a']):
            bp.set('wrap', 'none')

# give the left-aligned question texts all the room of their pill so a missing font cannot push words onto a third line
# (the text of a row ends at the pill's right edge minus a margin; Q3 keeps its designed 2-line box)
for row, keep in zip(ROWS, (False, False, True, False, False)):
    if keep:
        continue
    tb = by_id(row[3])
    off, ext = tb.find('.//a:off', NS), tb.find('.//a:ext', NS)
    px, _, pw, _ = box(row[0])
    ext.set('cx', str(px + pw - int(off.get('x')) - 300000))

# ---- media + rels + content types
ct_path = f'{OUT}/[Content_Types].xml'
ct = open(ct_path, encoding='utf8').read()
if 'Extension="mp3"' not in ct:
    ct = ct.replace('<Default ', '<Default Extension="mp3" ContentType="audio/mpeg"/><Default ', 1)
    open(ct_path, 'w', encoding='utf8').write(ct)
RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
MS = 'http://schemas.microsoft.com/office/2007/relationships/media'
RELNS = '{http://schemas.openxmlformats.org/package/2006/relationships}Relationship'


def add_rel(typ, target):
    n = 1 + max(int(re.sub(r'\D', '', e.get('Id'))) for e in rr)
    etree.SubElement(rr, RELNS, Id=f'rId{n}', Type=typ, Target=target)
    return f'rId{n}'


icon = add_rel(RT + '/image', '../media/image_speaker.png')
next_id = max(int(c.get('id')) for c in sptree.iter(P + 'cNvPr')) + 1


def new_id():
    global next_id
    next_id += 1
    return next_id - 1


def dur_ms(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path])
    return int(float(out) * 1000) + 50


HOT, SND, DUR = [], [], []
for k, row in enumerate(ROWS, 1):
    # replay hotspot over the whole row
    x, y, w, h = box(row[0])
    hid = new_id(); HOT.append(hid)
    sptree.append(etree.fromstring(
        f'<p:sp xmlns:p="{NS["p"]}" xmlns:a="{NS["a"]}"><p:nvSpPr><p:cNvPr id="{hid}" name="Replay question {k}" descr="Bam de nghe lai cau {k}"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>'
        f'<p:spPr><a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{w}" cy="{h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>'
        f'<a:solidFill><a:srgbClr val="FFFFFF"><a:alpha val="0"/></a:srgbClr></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>'))
for k in range(1, len(ROWS) + 1):
    mp3 = f'media_q{k}.mp3'
    shutil.copy(f'{AUDIO}/q{k}.mp3', f'{OUT}/ppt/media/{mp3}')
    DUR.append(dur_ms(f'{AUDIO}/q{k}.mp3'))
    a = add_rel(RT + '/audio', f'../media/{mp3}')
    m = add_rel(MS, f'../media/{mp3}')
    sid = new_id(); SND.append(sid)
    sptree.append(etree.fromstring(
        f'<p:pic xmlns:p="{NS["p"]}" xmlns:a="{NS["a"]}" xmlns:r="{NS["r"]}"><p:nvPicPr><p:cNvPr id="{sid}" name="Voice question {k}"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr>'
        f'<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr><a:audioFile r:link="{a}"/><p:extLst><p:ext uri="{{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}}">'
        f'<p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="{m}"/></p:ext></p:extLst></p:nvPr></p:nvPicPr>'
        f'<p:blipFill><a:blip r:embed="{icon}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>'
        f'<p:spPr><a:xfrm><a:off x="-1300000" y="{600000 + k * 700000}"/><a:ext cx="609600" cy="609600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'))
rels.write(rel_path, xml_declaration=True, encoding='UTF-8', standalone=True)


# ---- timing
def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


VIS = '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'


def wipe(spid, node):
    return (f'<p:par><p:cTn id="0" presetID="22" presetClass="entr" presetSubtype="8" fill="hold" grpId="0" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            f'<p:set><p:cBhvr><p:cTn id="0" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt(spid)}{VIS}</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
            f'<p:animEffect transition="in" filter="wipe(left)"><p:cBhvr><p:cTn id="0" dur="{WIPE_MS}"/>{tgt(spid)}</p:cBhvr></p:animEffect></p:childTnLst></p:cTn></p:par>')


def appear(spid):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="withEffect">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="0" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
            f'{tgt(spid)}{VIS}</p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set></p:childTnLst></p:cTn></p:par>')


def play(spid, dur, delay=0, node='withEffect'):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr><p:cTn id="0" dur="{dur}" fill="hold"/>{tgt(spid)}</p:cBhvr></p:cmd>'
            f'</p:childTnLst></p:cTn></p:par>')


steps = ''
for k, row in enumerate(ROWS):
    eff = ''.join(wipe(sp, 'clickEffect' if j == 0 else 'withEffect') for j, sp in enumerate(row))
    eff += appear(HOT[k]) + play(SND[k], DUR[k], AUDIO_DELAY)
    steps += (f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
              f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{eff}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')

audio_nodes = ''.join(
    f'<p:audio><p:cMediaNode vol="80000"><p:cTn id="0" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>'
    f'<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst></p:cTn>{tgt(s)}</p:cMediaNode></p:audio>' for s in SND)

replay = ''.join(
    f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">'
    f'<p:stCondLst><p:cond evt="onClick" delay="0">{tgt(HOT[k])}</p:cond></p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync><p:childTnLst>'
    f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
    f'{play(SND[k], DUR[k], 0, "clickEffect")}</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn>'
    f'<p:nextCondLst><p:cond evt="onClick" delay="0">{tgt(HOT[k])}</p:cond></p:nextCondLst></p:seq>' for k in range(len(ROWS)))

bld = ''.join(f'<p:bldP spid="{s}" grpId="0" animBg="1"/>' for s in [sp for r in ROWS for sp in r] + HOT)
timing = etree.fromstring(
    f'<p:timing xmlns:p="{NS["p"]}"><p:tnLst><p:par><p:cTn id="0" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{steps}</p:childTnLst></p:cTn>'
    f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
    f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
    f'{audio_nodes}{replay}</p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>{bld}</p:bldLst></p:timing>')
for k, c in enumerate(timing.iter(P + 'cTn'), 1):
    c.set('id', str(k))

for old in root.findall('p:timing', NS):
    root.remove(old)
MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006'
for old in [c for c in root if c.tag == P + 'transition' or c.tag == '{%s}AlternateContent' % MC]:
    root.remove(old)
ac = etree.fromstring(f'<mc:AlternateContent xmlns:mc="{MC}" xmlns:p="{NS["p"]}"><mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159"><p:transition xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" spd="slow" p14:dur="1500"><p159:morph option="byObject"/></p:transition></mc:Choice><mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')
clr = root.find('p:clrMapOvr', NS)
clr.addnext(ac); ac.addnext(timing)
tree.write(sld_path, xml_declaration=True, encoding='UTF-8', standalone=True)
print('ok  hotspots', HOT, 'voices', SND, 'ms', DUR)
