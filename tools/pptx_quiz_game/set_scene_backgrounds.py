"""Give each question's two 'boy walking' scenes (wrong, correct) a location background.
usage: python3 set_scene_backgrounds.py <unpacked pptx dir> <dir with loc1.jpg..loc5.jpg>
Question n (slide 3n) -> scenes 3n+1 and 3n+2; the picture is the shape named 'Freeform 2' (full-slide background)."""
import os, re, shutil, sys
from lxml import etree
D, BG = sys.argv[1], sys.argv[2]
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main', 'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}
for n in range(1, 6):
    shutil.copy(f'{BG}/loc{n}.jpg', f'{D}/ppt/media/bg_location_{n}.jpg')
    for s in (3 * n + 1, 3 * n + 2):
        p = f'{D}/ppt/slides/_rels/slide{s}.xml.rels'
        t = etree.parse(p)
        sl = etree.parse(f'{D}/ppt/slides/slide{s}.xml').getroot()
        bg = [e for e in sl.find('.//p:spTree', NS) if e.find('.//p:cNvPr', NS) is not None and e.find('.//p:cNvPr', NS).get('name') == 'Freeform 2'][0]
        rid = bg.find('.//a:blip', NS).get('{%s}embed' % NS['r'])
        for rel in t.getroot():
            if rel.get('Id') == rid:
                rel.set('Target', f'../media/bg_location_{n}.jpg')
        t.write(p, xml_declaration=True, encoding='UTF-8', standalone=True)
ct = open(f'{D}/[Content_Types].xml', encoding='utf8').read()
if 'Extension="jpg"' not in ct:
    open(f'{D}/[Content_Types].xml', 'w', encoding='utf8').write(ct.replace('<Default ', '<Default Extension="jpg" ContentType="image/jpeg"/><Default ', 1))
refs = ''.join(open(os.path.join(dp, f), encoding='utf8').read() for dp, _, fs in os.walk(D) for f in fs if f.endswith('.rels'))
for img in ('image63.png', 'image64.png'):
    if img not in refs and os.path.exists(f'{D}/ppt/media/{img}'):
        os.remove(f'{D}/ppt/media/{img}')
