# Ghi nhớ cho Claude khi làm việc với thầy/cô (giáo viên tiếng Anh THCS)

Luôn trả lời bằng tiếng Việt. Nội dung tiếng Anh cho học sinh phải đúng trình độ THCS (11–15 tuổi).

## Bài tập MATCHING trong PowerPoint — LUÔN làm theo cách này

Thầy/cô đã chốt cách làm bằng file mẫu `tools/pptx_matching/matching_mau_cua_giao_vien.pptx`
(slide "Match the verbs with the nouns", chủ đề Tết). **Không tự nghĩ kiểu khác** (không vẽ đường nối).

Cách chạy của bài:
- Cột trái: các từ 1, 2, 3… Cột phải: các đáp án a, b, c…
- Khung vàng phát sáng (`Highlight word N`) đặt phía sau từ đang hỏi, **nhấp nháy phóng to/thu nhỏ liên tục**
  (emphasis Grow/Shrink, lặp 2000 lần, tự chạy khi vào slide). Chỉ từ 1 hiện lúc đầu, các khung còn lại ẩn.
- Mỗi đáp án bên phải có **vùng bấm trong suốt** (`Click step S - x`, hình chữ nhật alpha 0) nằm trên cùng.
  Mỗi bước chỉ có vùng bấm của những đáp án còn lại.
- Bấm **sai**: ô đáp án (khung + chữ) **rung ngang 0,5 s** + phát tiếng sai (`media2.mp3`, 757 ms).
- Bấm **đúng**: ô đáp án **bay sang nằm cạnh từ bên trái** (0,9 s, accel/decel 50%) + tiếng đúng (`media1.mp3`, 1080 ms);
  khung vàng cũ mờ dần (fade 0,3 s), các vùng bấm của bước đó biến mất, sau 0,9 s khung vàng của từ kế tiếp hiện (fade)
  và bắt đầu nhấp nháy, vùng bấm bước kế tiếp xuất hiện.
- Hai file mp3 nhúng thật vào slide (hình loa `Sound correct` / `Sound wrong` đặt ngoài slide, gọi bằng
  `cmd playFrom(0.0)` trong interactive sequence). Dùng lại đúng 2 file mp3 của file mẫu.
- Mọi hiệu ứng là các `interactiveSeq` (trigger onClick vào vùng bấm), không phụ thuộc click của mainSeq.

Công cụ dựng sẵn: `tools/pptx_matching/build_matching.py`
```bash
# 1) giải nén file chứa 5+5 ô (SRC) và file mẫu (REF) ra 2 thư mục
# 2) sửa LEFT / RIGHT / ANSWER trong script cho đúng id hình của slide
SRC=<thư mục SRC> REF=<thư mục REF> python3 tools/pptx_matching/build_matching.py <thư mục ra>
# 3) nén lại (đặt [Content_Types].xml đầu tiên), chạy validate.py --original, render bằng LibreOffice để xem trạng thái cuối
#    (thêm --final để ra bản xem trước đáp án đã bay sang vị trí)
```
**Kích thước (quan trọng):** ô đáp án bay sang cạnh từ bên trái nên phải *còn chỗ trống* giữa hai cột, nếu không ô bay sang sẽ đè lên các đáp án chưa chọn
ở cột phải (lỗi đã gặp ở bản đầu). Điều kiện: bề rộng cột trái + 2 × bề rộng cột phải + lề ≤ bề rộng slide.
Script tự thu nhỏ cả khung lẫn chữ của 2 cột theo `SCALE` (mặc định 0.8); chữ dài thì giảm SCALE thêm. Luôn render bản `--final` để kiểm tra không đè.

Lưu ý: LibreOffice không chạy hiệu ứng, chỉ PowerPoint (chế độ trình chiếu) mới chạy đúng bài này.

Bài đã làm theo cách này: `Matching_entrance_examination_theo_mau.pptx`
(đáp án: 1–d entrance examination, 2–c school facilities, 3–b outdoor activities, 4–e midterm test, 5–a gifted students).

## Quy trình sửa PPTX (đã dùng ở bộ PW G7 U6 Look 1)
- PPTX là file zip XML: giải nén → sửa bằng lxml → nén lại (`[Content_Types].xml` đứng đầu) →
  `validate.py --original <gốc>` → render LibreOffice kiểm tra.
- Hiệu ứng "Shape" vào = `presetID=6 entr`, `animEffect filter="circle(out)"`. Âm thanh hiện ra = copy `media1.mp3` của bộ bài.
- Morph = `mc:AlternateContent` + `p159:morph option="byObject"`; đặt tên đối tượng bắt đầu bằng `!!` để Morph ghép giữa các slide.
- Giọng đọc từ vựng tạo bằng TTS offline (festival slt, giọng Mỹ nữ) — thầy/cô có thể thay bằng ghi âm thật.

## Game "Happy Steps To School" (file `game school.pptx`, bản đã thay câu hỏi: `game school - cau hoi moi.pptx`)
- 5 slide câu hỏi: 3, 6, 9, 12, 15 (các slide giữa là cảnh cậu bé đi học: sai → slide kế tiếp, đúng → nhảy tới slide cảnh thắng).
- Trên mỗi slide câu hỏi, id giống nhau: nút bấm `Nút A..D` = 43..46, chữ cái A..D = 35..38, nền thẻ = 39..42, dấu đúng `B Báo Đúng` = 34,
  dấu sai `B Báo Sai n` = 30..33, chữ đáp án = TextBox 22 (A) 24 (B) 23 (C) 25 (D), câu hỏi = TextBox 26.
- Đáp án đúng gắn vào *hiệu ứng tương tác + hyperlink* của từng nút (không phải chữ). Đổi đáp án đúng phải đổi cả hai.
  Công cụ: `tools/pptx_quiz_game/quiz_game.py <thư mục giải nén>` — sửa dict `QUIZ` (câu, 4 đáp án, chữ cái đúng), script tự đổi hiệu ứng, link, vị trí dấu đúng/sai.
- Bộ câu đã làm (đề thầy/cô gửi): Q1 C gifted students · Q2 A midterm test · Q3 D outdoor activities · Q4 B school facilities · Q5 C entrance examination.

## Slide "câu hỏi hiện lần lượt + giọng đọc mp3 + bấm nghe lại" (Talk Show)
- Công cụ: `tools/pptx_audio_reveal/build_reveal.py` (`SRC=<thư mục giải nén> AUDIO=<thư mục có q1.mp3..q5.mp3> python3 build_reveal.py <ra>`).
  Mỗi click: 1 câu hiện (Wipe từ trái, cả khung + số + chữ) và mp3 chạy cùng lúc; sau đó bấm vào câu để nghe lại (vùng bấm trong suốt `Replay question n`).
- Muốn thay giọng: chỉ cần thay `q1.mp3..q5.mp3` rồi chạy lại script (độ dài mp3 tự đo).
- Google AI Studio: web không vào được từ môi trường cloud này, và khoá API Gemini không lưu được qua `request_credential` (header `x-goog-api-key` bị từ chối).
  Nên mặc định dùng giọng offline (`gen_voice_offline.sh`, festival slt, Mỹ nữ). Thầy/cô có thể tạo 5 file mp3 trong AI Studio rồi gửi để thay vào.
- Nền các slide "cảnh cậu bé đi" của game theo thứ tự bản đồ (slide 2): câu 1 = Flower Garden (slide 4,5), câu 2 = Small Bridge (7,8),
  câu 3 = Bookshop (10,11), câu 4 = Playground (13,14), câu 5 = School (16,17). Mỗi cặp slide (sai, đúng) dùng chung 1 ảnh nền
  (`ppt/media/bg_location_n.jpg`, đổi bằng cách trỏ lại rel của hình `Freeform 2`).
- Cỡ chữ game (thầy/cô muốn "chữ to vừa khung"): đáp án 28 pt, căn giữa thẻ, cụm dài tự xuống 2 dòng (hộp chữ 3,0M x 1,1M EMU, lệch trái 0,2M để tránh hình bé bên phải thẻ);
  câu hỏi 38 pt trong hộp rộng 8,9M EMU (không chạm chiếc lá ở góc phải). Đừng thu nhỏ chữ để tránh chồng, hãy cho xuống dòng.
- Hiệu ứng/liên kết các slide câu hỏi PHẢI giống game gốc: kiểm tra bằng cách so XML timing của nút đúng/sai với slide gốc (đã đối chiếu: Q1, Q2, Q4 giống hệt, Q3/Q5 chỉ đổi spid).
- Dựng lại từ file gốc: `quiz_game.py` (câu hỏi + đáp án) rồi `set_scene_backgrounds.py <thư mục> <thư mục có loc1..5.jpg>` (nền cảnh).
- Điều hướng game: cảnh ĐÚNG (slide 5, 8, 11, 14, 17) bấm hình cậu bé → **sang câu kế tiếp** (slide 6, 9, 12, 15; câu 5 → slide 18 "thank you"),
  KHÔNG quay về câu hỏi. Cảnh SAI (4, 7, 10, 13, 16) bấm → quay lại câu hỏi để chọn lại. Công cụ: `tools/pptx_quiz_game/link_next_question.py <thư mục>` (chạy sau quiz_game.py).

## Chant/bài hát "karaoke": âm thanh đọc tới từ nào, từ đó đổi màu (file `Chant_tf_dz_karaoke.pptx`)
- Công cụ: `tools/pptx_karaoke/` — `align_words.py` (tìm giây đọc từng từ, offline bằng pocketsphinx, căn từng dòng theo nhịp)
  rồi `SRC=<giải nén> AUDIO=<wav/mp3> TIMING=<json> python3 build_karaoke.py <ra>`.
- Cách làm: mỗi từ có 1 bản sao cả hộp chữ (chỉ từ đó màu hồng `F60F6C` + viền cùng màu, chữ khác trong suốt) chồng khít lên hộp gốc;
  bản sao hiện/ẩn (Appear/Disappear) đúng giây trong cùng 1 click với mp3. Bấm slide 1 lần → nhạc + chữ chạy; bấm tai nghe (id 8) → nghe lại.
- Phiên âm: âm "ch" = /tʃ/, âm "j" = /dʒ/ (không viết /tf/, /dz/); font VAG Rounded không có ʃ ʒ nên run phiên âm dùng Arial.
- Font Canva nhúng dạng EOT trong `ppt/fonts` (có thể tách ra OTF để LibreOffice render đúng). Kèm video xem trước `Chant_tf_dz_xem_truoc.mp4` để kiểm tra khớp tiếng.

