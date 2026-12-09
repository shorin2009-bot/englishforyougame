"""'Happy Steps To School' quiz-board game (game school.pptx): replace the 5 questions + options and
re-wire which button is the correct one.
usage: python3 quiz_game.py <unpacked pptx dir>
Slide layout per question slide (ids are identical on all question slides):
   Nut A..D   = 43..46  transparent round buttons (hyperlinks + interactive animation triggers)
   badge A..D = 35..38  letter stickers that disappear on a wrong answer
   back  A..D = 39..42  card backgrounds that disappear on a wrong answer
   marks      = 'B Bao Sai n' (wrong, one per wrong option) and 'B Bao Dung' (id 34, correct)
   TextBox 22 (A) 24 (B) 23 (C) 25 (D) = option texts, TextBox 26 = question, TextBox 27 = 'Question n'
"""
import sys, copy
from lxml import etree

D = sys.argv[1]
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main',
      'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
P = '{%s}' % NS['p']
A = '{%s}' % NS['a']
LET = 'ABCD'
NUT = dict(zip(LET, (43, 44, 45, 46)))
BADGE = dict(zip(LET, (35, 36, 37, 38)))
BACK = dict(zip(LET, (39, 40, 41, 42)))
OPT_TB = dict(zip(LET, (22, 24, 23, 25)))
CORRECT_MARK = 34

# slide file -> (question prefix, question suffix, [A, B, C, D], correct letter)
QUIZ = {
    3:  ('Binh Minh Lower Secondary School is for ', ' in the city.',
         ['school facilities', 'outdoor activities', 'gifted students', 'entrance examinations'], 'C'),
    6:  ('Our ', ' usually covers the first three units.',
         ['midterm test', 'entrance examination', 'school activity', 'outdoor activity'], 'A'),
    9:  ('Students in my school take part in many ', ' during the school year.',
         ['school facilities', 'gifted students', 'entrance examinations', 'outdoor activities'], 'D'),
    12: ('Our school has a lot of modern ', '.',
         ['outdoor activities', 'school facilities', 'midterm tests', 'entrance examinations'], 'B'),
    15: ('In order to study at Quoc Hoc - Hue, you have to pass a(n) ', '.',
         ['midterm test', 'school project', 'entrance examination', 'final examination'], 'C'),
}
Q_SZ = 3800            # a touch under the original 40 so the longest question stays on 2 lines
Q_BOX_W = 8900000      # stays clear of the leaf decoration at the top right
OPT_SZ = 2800          # big: fills the card (long phrases wrap onto 2 lines, centred)
OPT_W = 3000000        # text area between the letter sticker and the kid sticker on the card
OPT_H = 1100000
SHIFT = -200000        # nudge text left, away from the kid sticker on the right edge of each card


def by_id(root, i):
    for c in root.iter(P + 'cNvPr'):
        if c.get('id') == str(i):
            return c.getparent().getparent()          # nvSpPr -> sp
    raise KeyError(i)


def off_ext(sp):
    return sp.find('p:spPr/a:xfrm/a:off', NS), sp.find('p:spPr/a:xfrm/a:ext', NS)


def set_text_runs(sp, runs, sz):
    """runs = [(text, colour or None)]  -> one centred paragraph in Calibri bold (question)"""
    body = sp.find('p:txBody', NS)
    for p in body.findall('a:p', NS):
        body.remove(p)
    rs = ''
    for text, col in runs:
        fill = f'<a:solidFill><a:srgbClr val="{col}"/></a:solidFill>' if col else '<a:solidFill><a:schemeClr val="dk1"/></a:solidFill>'
        rs += (f'<a:r><a:rPr lang="en-US" sz="{sz}" b="1" dirty="0">{fill}<a:latin typeface="Calibri"/><a:ea typeface="Calibri"/>'
               f'<a:cs typeface="Calibri"/><a:sym typeface="Calibri"/></a:rPr><a:t>{text}</a:t></a:r>')
    p = etree.fromstring(f'<a:p xmlns:a="{NS["a"]}"><a:pPr algn="ctr"><a:spcBef><a:spcPct val="0"/></a:spcBef></a:pPr>{rs}</a:p>')
    body.append(p)


def seq_of(root, nut_id):
    for seq in root.iter(P + 'seq'):
        ct = seq.find('p:cTn', NS)
        if ct.get('nodeType') == 'interactiveSeq':
            t = ct.find('p:stCondLst/p:cond/p:tgtEl/p:spTgt', NS)
            if t is not None and t.get('spid') == str(nut_id):
                return seq
    raise KeyError(nut_id)


def retarget(el, mapping):
    for t in el.iter(P + 'spTgt'):
        if t.get('spid') in mapping:
            t.set('spid', str(mapping[t.get('spid')]))


def current_correct(root):
    for L in LET:
        if any(t.get('spid') == str(CORRECT_MARK) for t in seq_of(root, NUT[L]).iter(P + 'spTgt')):
            return L
    raise RuntimeError('no correct option')


def rewire(root, new):
    old = current_correct(root)
    if old == new:
        return old
    X, Y = old, new
    seqX, seqY = seq_of(root, NUT[X]), seq_of(root, NUT[Y])
    # the wrong-mark that belonged to option Y
    wmark = next(t.get('spid') for t in seqY.iter(P + 'spTgt') if t.get('spid') in ('30', '31', '32', '33'))
    ok_copy = copy.deepcopy(seqX); retarget(ok_copy, {str(NUT[X]): NUT[Y]})
    bad_copy = copy.deepcopy(seqY)
    retarget(bad_copy, {str(NUT[Y]): NUT[X], str(BADGE[Y]): BADGE[X], str(BACK[Y]): BACK[X]})
    seqX.addprevious(bad_copy); seqY.addprevious(ok_copy)
    seqX.getparent().remove(seqX); seqY.getparent().remove(seqY)
    # build list: badge/back of Y are no longer animated, those of X now are
    bld = root.find('.//p:bldLst', NS)
    for b in list(bld):
        if b.get('spid') in (str(BADGE[Y]), str(BACK[Y])):
            bld.remove(b)
    for sid in (BADGE[X], BACK[X]):
        if not any(b.get('spid') == str(sid) for b in bld):
            etree.SubElement(bld, P + 'bldP', spid=str(sid), grpId='0', animBg='1')
    # hyperlinks: the 'correct' jump moves from button X to button Y
    hx = by_id(root, NUT[X]).find('p:nvSpPr/p:cNvPr/a:hlinkClick', NS)
    hy = by_id(root, NUT[Y]).find('p:nvSpPr/p:cNvPr/a:hlinkClick', NS)
    ax, ay = dict(hx.attrib), dict(hy.attrib)
    for k in list(hx.attrib): del hx.attrib[k]
    for k in list(hy.attrib): del hy.attrib[k]
    hx.attrib.update(ay); hy.attrib.update(ax)
    # marks: the tick follows the correct card, the cross takes the freed place on the old one
    cardX = off_ext(by_id(root, BACK[X]))[0]; cardY = off_ext(by_id(root, BACK[Y]))[0]
    cx, cy = int(cardX.get('x')), int(cardX.get('y')); dx, dy = int(cardY.get('x')), int(cardY.get('y'))
    mc, mw = off_ext(by_id(root, CORRECT_MARK))[0], off_ext(by_id(root, wmark))[0]
    mcx, mcy, mwx, mwy = int(mc.get('x')), int(mc.get('y')), int(mw.get('x')), int(mw.get('y'))
    mc.set('x', str(dx + mcx - cx)); mc.set('y', str(dy + mcy - cy))
    mw.set('x', str(cx + mwx - dx)); mw.set('y', str(cy + mwy - dy))
    by_id(root, wmark).find('p:nvSpPr/p:cNvPr', NS).set('name', f'B Báo Sai {LET.index(X) + 1}')
    return old


for n, (pre, post, opts, corr) in QUIZ.items():
    path = f'{D}/ppt/slides/slide{n}.xml'
    tree = etree.parse(path); root = tree.getroot()
    # sanity: ids are what we think
    for L in LET:
        assert by_id(root, NUT[L]).find('p:nvSpPr/p:cNvPr', NS).get('name') == f'Nút {L}'
    old = rewire(root, corr)
    # question text
    q = by_id(root, 26)
    off, ext = off_ext(q)
    off.set('x', str((12192000 - Q_BOX_W) // 2)); off.set('y', '880000'); ext.set('cx', str(Q_BOX_W)); ext.set('cy', '1200000')
    set_text_runs(q, [(pre, '000000'), ('_______', '939598'), (post, None)], Q_SZ)
    # options
    for L, text in zip(LET, opts):
        tb = by_id(root, OPT_TB[L])
        for t in tb.findall('.//a:t', NS)[1:]:
            t.getparent().getparent().remove(t.getparent())
        runs = tb.findall('.//a:r', NS)
        assert len(runs) == 1, (n, L, len(runs))
        runs[0].find('a:t', NS).text = text
        runs[0].find('a:rPr', NS).set('sz', str(OPT_SZ))
        for lp in tb.iter(A + 'spcPts'):
            lp.set('val', str(int(OPT_SZ * 1.15)))
        o, e = off_ext(tb)
        centre_x = int(o.get('x')) + int(e.get('cx')) // 2
        centre_y = int(o.get('y')) + int(e.get('cy')) // 2
        o.set('x', str(centre_x + SHIFT - OPT_W // 2)); o.set('y', str(centre_y - OPT_H // 2))
        e.set('cx', str(OPT_W)); e.set('cy', str(OPT_H))
        bp = tb.find('p:txBody/a:bodyPr', NS)
        bp.set('anchor', 'ctr'); bp.set('wrap', 'square')
        for ch in list(bp):
            bp.remove(ch)                                  # no autofit: the box is the card's text area, text centred in it
    tree.write(path, xml_declaration=True, encoding='UTF-8', standalone=True)
    print(f'slide{n}: correct {old} -> {corr}')
