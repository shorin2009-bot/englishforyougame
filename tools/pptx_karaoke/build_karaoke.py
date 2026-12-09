"""Chant / bài hát "karaoke": âm thanh chạy tới từ nào thì từ đó đổi màu.
usage: SRC=<pptx đã giải nén> AUDIO=<file wav/mp3> TIMING=<json của align_words.py> python3 build_karaoke.py <thư mục ra>

Cách làm (chạy chắc trên mọi PowerPoint, không cần font đặc biệt):
- Mỗi từ có 1 bản sao của cả hộp chữ (cùng chữ, cùng font, cùng vị trí) đặt chồng lên hộp gốc; trong bản sao
  chỉ từ đó có màu nổi (HILITE), các chữ còn lại trong suốt -> từ màu nằm khít lên từ gốc dù máy có thiếu font.
- Bấm 1 lần trên slide (hoặc bấm vào hình tai nghe) -> mp3 chạy, đồng thời từng bản sao hiện (Appear) đúng giây
  từ đó được đọc và biến mất khi sang từ kế tiếp.
- Hộp chữ gốc đặt wrap="none" để mỗi câu luôn nằm 1 dòng (máy thiếu font cũng không bị xuống dòng lung tung).
"""
import copy, json, os, re, shutil, subprocess, sys, zipfile
from lxml import etree

SRC, AUDIO, TIMING, OUT = os.environ['SRC'], os.environ['AUDIO'], os.environ['TIMING'], sys.argv[1]
HERE = os.path.dirname(os.path.abspath(__file__))
ICON_ZIP = os.path.join(HERE, '..', 'pptx_matching', 'matching_mau_cua_giao_vien.pptx')

TEXTBOXES = [12, 15]        # hộp chữ của bài chant, theo thứ tự đọc; mỗi đoạn (paragraph) = 1 dòng trong TIMING
REPLAY = 8                  # hình tai nghe ở tiêu đề: bấm vào để nghe lại cả bài
TITLE = 9                   # hộp tiêu đề chứa phiên âm
IPA_FIX = {'/tf/': '/tʃ/', '/dz/': '/dʒ/'}
IPA_FONT = 'Arial'          # VAG Rounded Next không có ký tự ʃ ʒ
HILITE = 'F60F6C'           # màu từ đang đọc (hồng đỏ giống phiên âm ở tiêu đề)
LEAD = 60                   # ms: hiện màu sớm một chút để mắt kịp theo tai
TAIL = 350                  # ms: từ cuối của câu giữ màu thêm sau khi đọc xong (nếu sau đó là khoảng nghỉ)

NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
P, A = '{%s}' % NS['p'], '{%s}' % NS['a']

shutil.rmtree(OUT, ignore_errors=True)
shutil.copytree(SRC, OUT)
with zipfile.ZipFile(ICON_ZIP) as z:
    open(f'{OUT}/ppt/media/image_speaker.png', 'wb').write(z.read('ppt/media/image26.png'))
subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y', '-i', AUDIO, '-codec:a', 'libmp3lame', '-b:a', '192k',
                       f'{OUT}/ppt/media/media_chant.mp3'])
DUR = int(float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                         f'{OUT}/ppt/media/media_chant.mp3'])) * 1000) + 50
LINES = json.load(open(TIMING))

sld_path, rel_path = f'{OUT}/ppt/slides/slide1.xml', f'{OUT}/ppt/slides/_rels/slide1.xml.rels'
tree = etree.parse(sld_path); root = tree.getroot()
sptree = root.find('.//p:spTree', NS)
rels = etree.parse(rel_path); rr = rels.getroot()


def by_id(i):
    for c in sptree.iter(P + 'cNvPr'):
        if c.get('id') == str(i):
            return c.getparent().getparent()
    raise KeyError(i)


# ---- 1) phiên âm đúng: /tʃ/ và /dʒ/
for r in by_id(TITLE).iter(A + 'r'):
    t = r.find('a:t', NS)
    if t.text in IPA_FIX:
        t.text = IPA_FIX[t.text]
        rpr = r.find('a:rPr', NS)
        for tag in ('latin', 'ea', 'cs', 'sym'):
            rpr.find('a:' + tag, NS).set('typeface', IPA_FONT)

# ---- 2) bản sao tô màu cho từng từ
next_id = max(int(c.get('id')) for c in sptree.iter(P + 'cNvPr')) + 1
WORDS = []                  # (spid, start_ms, end_ms)
line_no = 0
for tb_id in TEXTBOXES:
    tb = by_id(tb_id)
    tb.find('.//a:bodyPr', NS).set('wrap', 'none')
    # tách mỗi dòng thành từng run: [từ][dấu câu/khoảng trắng]...
    for p in tb.findall('.//a:p', NS):
        runs = p.findall('a:r', NS)
        text = ''.join(r.find('a:t', NS).text for r in runs)
        rpr = runs[0].find('a:rPr', NS)
        for r in runs:
            p.remove(r)
        end = p.find('a:endParaRPr', NS)
        for tok in re.findall(r"[A-Za-z']+|[^A-Za-z']+", text):
            r = etree.Element(A + 'r'); r.append(copy.deepcopy(rpr))
            etree.SubElement(r, A + 't').text = tok
            p.insert(list(p).index(end) if end is not None else len(p), r)
    insert_at = list(sptree).index(tb) + 1
    paras = tb.findall('.//a:p', NS)
    for pi, p in enumerate(paras):
        timing = LINES[line_no]; line_no += 1
        word_runs = [k for k, r in enumerate(p.findall('a:r', NS)) if re.match(r"[A-Za-z']", r.find('a:t', NS).text)]
        assert len(word_runs) == len(timing), (p, timing)
        for wi, k in enumerate(word_runs):
            assert re.sub(r"[^a-z']", '', p.findall('a:r', NS)[k].find('a:t', NS).text.lower()) == timing[wi][0], timing[wi]
            cp = copy.deepcopy(tb)
            nv = cp.find('.//p:cNvPr', NS)
            nv.set('id', str(next_id)); nv.set('name', f'Karaoke line {line_no} word {wi + 1}')
            for qi, q in enumerate(cp.findall('.//a:p', NS)):
                for ri, r in enumerate(q.findall('a:r', NS)):
                    rp = r.find('a:rPr', NS)
                    fill = rp.find('a:solidFill', NS)
                    clr = fill.find('a:srgbClr', NS)
                    if qi == pi and ri == k:
                        clr.set('val', HILITE)
                        # viền cùng màu làm nét chữ dày hơn 1 chút -> che kín viền chữ gốc nằm bên dưới
                        ln = etree.Element(A + 'ln', w='9525'); f = etree.SubElement(ln, A + 'solidFill')
                        etree.SubElement(f, A + 'srgbClr', val=HILITE)
                        fill.addprevious(ln)
                    else:
                        for old in list(clr):
                            clr.remove(old)
                        etree.SubElement(clr, A + 'alpha', val='0')
                q_end = q.find('a:endParaRPr', NS)
                if q_end is not None:
                    q.remove(q_end)
            sptree.insert(insert_at, cp); insert_at += 1
            WORDS.append((next_id, timing[wi][1], timing[wi][2]))
            next_id += 1
assert line_no == len(LINES)

# thời gian hiện/ẩn của từng từ
SHOW = []
for n, (sid, st, en) in enumerate(WORDS):
    nxt = WORDS[n + 1][1] if n + 1 < len(WORDS) else None
    off = nxt if nxt is not None and nxt - en < 0.5 else en + TAIL / 1000
    SHOW.append((sid, max(0, int(st * 1000) - LEAD), max(0, int(off * 1000) - LEAD)))

# ---- 3) nhúng mp3 (hình loa đặt ngoài slide)
ct_path = f'{OUT}/[Content_Types].xml'
ct = open(ct_path, encoding='utf8').read()
if 'Extension="mp3"' not in ct:
    open(ct_path, 'w', encoding='utf8').write(ct.replace('<Default ', '<Default Extension="mp3" ContentType="audio/mpeg"/><Default ', 1))
RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
RELNS = '{http://schemas.openxmlformats.org/package/2006/relationships}Relationship'


def add_rel(typ, target):
    n = 1 + max(int(re.sub(r'\D', '', e.get('Id'))) for e in rr)
    etree.SubElement(rr, RELNS, Id=f'rId{n}', Type=typ, Target=target)
    return f'rId{n}'


icon = add_rel(RT + '/image', '../media/image_speaker.png')
a_rel = add_rel(RT + '/audio', '../media/media_chant.mp3')
m_rel = add_rel('http://schemas.microsoft.com/office/2007/relationships/media', '../media/media_chant.mp3')
SND = next_id; next_id += 1
sptree.append(etree.fromstring(
    f'<p:pic xmlns:p="{NS["p"]}" xmlns:a="{NS["a"]}" xmlns:r="{NS["r"]}"><p:nvPicPr><p:cNvPr id="{SND}" name="Chant audio"><a:hlinkClick r:id="" action="ppaction://media"/></p:cNvPr>'
    f'<p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr><a:audioFile r:link="{a_rel}"/><p:extLst><p:ext uri="{{DAA4B4D4-6D71-4841-9C94-3DE7FCFB9230}}">'
    f'<p14:media xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" r:embed="{m_rel}"/></p:ext></p:extLst></p:nvPr></p:nvPicPr>'
    f'<p:blipFill><a:blip r:embed="{icon}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>'
    f'<p:spPr><a:xfrm><a:off x="-1300000" y="600000"/><a:ext cx="609600" cy="609600"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>'))
rels.write(rel_path, xml_declaration=True, encoding='UTF-8', standalone=True)


# ---- 4) hiệu ứng
def tgt(spid):
    return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


VIS = '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst>'


def setvis(spid, delay, cls, val, node='withEffect'):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="{cls}" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="0" dur="1" fill="hold">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt(spid)}{VIS}</p:cBhvr><p:to><p:strVal val="{val}"/></p:to></p:set></p:childTnLst></p:cTn></p:par>')


def play(node):
    return (f'<p:par><p:cTn id="0" presetID="1" presetClass="mediacall" presetSubtype="0" fill="hold" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:cmd type="call" cmd="playFrom(0.0)"><p:cBhvr>'
            f'<p:cTn id="0" dur="{DUR}" fill="hold"/>{tgt(SND)}</p:cBhvr></p:cmd></p:childTnLst></p:cTn></p:par>')


def group():
    eff = play('clickEffect')
    for sid, on, off in SHOW:
        eff += setvis(sid, on, 'entr', 'visible') + setvis(sid, off, 'exit', 'hidden')
    return (f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
            f'<p:par><p:cTn id="0" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>{eff}</p:childTnLst></p:cTn></p:par>'
            f'</p:childTnLst></p:cTn></p:par>')


main = group()
inter = group().replace('<p:cond delay="indefinite"/>', '<p:cond delay="0"/>', 1)
audio_node = (f'<p:audio><p:cMediaNode vol="80000"><p:cTn id="0" fill="hold" display="0"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>'
              f'<p:endCondLst><p:cond evt="onStopAudio" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:endCondLst></p:cTn>{tgt(SND)}</p:cMediaNode></p:audio>')
replay = (f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" restart="whenNotActive" fill="hold" evtFilter="cancelBubble" nodeType="interactiveSeq">'
          f'<p:stCondLst><p:cond evt="onClick" delay="0">{tgt(REPLAY)}</p:cond></p:stCondLst><p:endSync evt="end" delay="0"><p:rtn val="all"/></p:endSync>'
          f'<p:childTnLst>{inter}</p:childTnLst></p:cTn><p:nextCondLst><p:cond evt="onClick" delay="0">{tgt(REPLAY)}</p:cond></p:nextCondLst></p:seq>')
bld = ''.join(f'<p:bldP spid="{s}" grpId="0" animBg="1"/>' for s, _, _ in SHOW)
timing = etree.fromstring(
    f'<p:timing xmlns:p="{NS["p"]}"><p:tnLst><p:par><p:cTn id="0" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
    f'<p:seq concurrent="1" nextAc="seek"><p:cTn id="0" dur="indefinite" nodeType="mainSeq"><p:childTnLst>{main}</p:childTnLst></p:cTn>'
    f'<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
    f'<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
    f'{audio_node}{replay}</p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>{bld}</p:bldLst></p:timing>')
for k, c in enumerate(timing.iter(P + 'cTn'), 1):
    c.set('id', str(k))
for old in root.findall('p:timing', NS):
    root.remove(old)
root.find('p:clrMapOvr', NS).addnext(timing)
tree.write(sld_path, xml_declaration=True, encoding='UTF-8', standalone=True)
print('ok', len(SHOW), 'words, audio', DUR, 'ms; first', SHOW[0], 'last', SHOW[-1])
