"""Sau khi trả lời ĐÚNG: bấm hình cậu bé (slide cảnh đúng 5,8,11,14,17) -> sang CÂU HỎI KẾ TIẾP
(câu 5 -> slide 18 'thank you'). Cảnh SAI (4,7,10,13,16) vẫn quay lại câu hỏi để thử lại.
usage: python3 link_next_question.py <thư mục pptx đã giải nén>"""
import re, sys
D = sys.argv[1]
for s in (5, 8, 11, 14, 17):
    p = f'{D}/ppt/slides/_rels/slide{s}.xml.rels'
    x = open(p, encoding='utf8').read()
    x = re.sub(r'(Id="rId6"[^>]*Target=")slide\d+\.xml', rf'\g<1>slide{s + 1}.xml', x)
    open(p, 'w', encoding='utf8').write(x)
