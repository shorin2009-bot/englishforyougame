---
name: video-bai-hat-rap
description: Dựng video bài hát / rap / chant học tập (tiếng Anh, Toán bằng tiếng Anh…) bằng Remotion từ file nhạc (beat hoặc bài có giọng), bộ ảnh minh họa và LỜI BÀI HÁT cô giáo gửi. Phụ đề karaoke sáng từng chữ đúng nhịp, nghĩa tiếng Việt, mỗi câu hát một ảnh khớp nội dung, thumbnail làm khung mở đầu và ảnh bìa. Dùng khi cô giáo nhờ "làm video bài hát/rap/chant từ sound + ảnh", "video karaoke", "video rap môn …". Sau khi xong, tự động lưu sản phẩm cuối và cập nhật nhật ký của skill này.
---

# Video bài hát / rap học tập (Remotion)

Người dùng: giáo viên tiếng Anh THCS (học sinh 11–15 tuổi), kênh "Cô giáo tiếng Anh thích A.I".
Luôn trả lời bằng **tiếng Việt**, giải thích rõ, dễ hiểu.

## Mặc định (đã được cô chốt)
- **KIỂU MẶC ĐỊNH MỚI (12/2026): `Full` – ảnh tràn màn hình + tách lớp.** Ảnh phủ kín khung 1920×1080 (không đặt trong thẻ). Mỗi chi tiết trong ảnh (hình, số, nhãn, dòng chữ…) được **tách thành lớp riêng và hiện ra đúng lúc lời hát nhắc tới**. Hình lớn hiện qua ô kính mờ có dấu "?". Phụ đề ở cuối màn hình, **chữ to (tiếng Anh 78–86 px, tiếng Việt 44 px), chỉ có chữ trong một khung bo tròn vừa khít dòng chữ** (viền màu theo phần đang học). **Không dùng dải trắng che hết bề ngang, không thẻ tên phần, không micro/cột nhạc** (cô đã yêu cầu). Dòng tiếng Anh tô màu dần từng chữ, dòng tiếng Việt bên dưới. Cách làm ở mục "Tách lớp ảnh" bên dưới. Kiểu cũ (`Wide`, ảnh trong khung) chỉ dùng khi cô yêu cầu.
- **Khổ 16:9, 1920×1080, 60 fps**, chỉ xuất **bản tiêu chuẩn** (~25 MB/phút, H.264 + AAC). **Không làm bản nhẹ**, trừ khi cô yêu cầu.
- **Màn kết không có dòng tên kênh / "Follow"** (cô đã yêu cầu bỏ): chỉ có lời kết (ví dụ "Maths is fun!") và ô ôn lại các từ.
- **Không có cột 4 hình bên trái** (cô đã yêu cầu bỏ). Chỉ giữ thẻ tên phần ở góc ảnh và logo + cột nhạc bên phải.
- **Hỏi cô cần bản nào; nếu cô không nói thì xuất 2 bản:**
  - **Bản TA** (`WideEN`, file `<ten>_16x9_TA.mp4`): chỉ tiếng Anh, không còn chữ tiếng Việt nào. Phụ đề hạ xuống giữa vùng trống dưới ảnh.
  - **Bản Anh – Việt** (`Wide`, file `<ten>_16x9_AnhViet.mp4`): có nghĩa tiếng Việt dưới mỗi câu và trên thẻ tên phần.
  - Ngôn ngữ chọn qua prop `lang: 'en' | 'envi'` (React context `LangCtx` + hook `useVi()` trong `Wide.tsx`). Chữ tiếng Việt mới thêm vào đâu thì phải bọc `vi && …`.
- **Thumbnail đưa vào video**: hiện 1 giây đầu rồi chuyển mượt vào video, và gắn làm ảnh bìa của file mp4.
- Cần bản TikTok 9:16 thì làm thêm khi cô yêu cầu (mẫu 9:16 nằm ở `tiktok-video/shapes-rap/remotion/src/Video.tsx`).

## QUY TẮC VÀNG (rút ra từ lỗi đã gặp)
1. **Không tự viết lời.** Nếu cô chưa gửi lời bài hát, hỏi xin lời trước khi dựng. Chỉ sáng tác lời khi cô yêu cầu rõ.
2. **Không đoán nội dung file nhạc.** Kiểm tra file có giọng hát không (dùng faster-whisper; nếu không tải được mô hình vì mạng chặn huggingface.co thì hỏi cô). File tên "Beat" vẫn có thể có giọng hát.
3. **Mỗi câu hát đi với đúng một ảnh khớp nội dung.** Lập bảng "câu → ảnh" và cho cô xem trước khi render đầy đủ. Nếu ảnh có chữ in sẵn, ưu tiên ghép với câu hát có cùng nội dung.
4. **Thứ tự ảnh theo thứ tự lời bài hát**, không theo thứ tự file gửi lên.
5. Mốc thời gian cô ghi trong lời (ví dụ "Verse 12–48s") có thể là của bản nhạc khác. Hãy khớp lời theo **câu nhạc thật trong file**, rồi báo lại cô giả định này.
6. Nội dung tiếng Anh cho học sinh phải đúng trình độ THCS; kiến thức (Toán…) phải đúng; tiếng Việt có dấu đúng.

## Quy trình
1. **Liệt kê nguồn**: file nhạc, ảnh (xem kỹ từng ảnh và chữ trên ảnh), lời bài hát. Kiểm tra ảnh có đủ và đúng kiến thức không, báo cô những điểm cần lưu ý.
2. **Phân tích nhạc**: `python3 -I scripts/analyze_beat.py <nhạc.mp3> [bpm]`
   - Dán dòng `BT=[...]` vào hằng số `BT` trong `Wide.tsx`.
   - Nhìn bảng nốt để tìm phách bắt đầu câu nhạc đầu tiên (`LINE0`) và độ dài một câu nhạc (thường 16 phách). Ví dụ "Twinkle": 1 nốt = 2 phách, 1 câu = 7 nốt = 16 phách.
   - Nếu file có giọng hát: lấy mốc từng chữ từ whisper và dùng các mốc đó thay vì chia đều theo phách.
3. **Dựng dự án**: chép `template/` sang `tiktok-video/<ten-du-an>/remotion/`, chép ảnh vào `public/img/` (chuyển webp sang jpg), rồi `npm install`. Chỉ sửa phần **DỮ LIỆU** trong `src/Wide.tsx`:
   - `BT`, `LINE0`, `TOTAL` (độ dài nhạc × 30), `END_BEAT`
   - `SECS` + `SEC_STARTS`: các phần (tên EN/VI, màu)
   - `SHOTS`: mỗi câu một ảnh, kiểu chuyển cảnh (`circle | tri | square | para | star | swipe`), camera (giữ s ≈ 1.0–1.05 để không cắt chữ trên ảnh), hiệu ứng `ring` / `trace` / `box` / `burst` / `spin` theo tọa độ pixel của ảnh gốc, hẹn giờ theo phách trong câu.
   - `LINES`: lời từng câu, mỗi từ kèm phách bắt đầu `[phách, 'từ', 1 = từ khóa]` và nghĩa tiếng Việt.
   - `Intro`, `EndCard` (lời kết, ví dụ "Maths is fun!"), `Thumb`.
4. **Xem thử trước khi render**: `node stills.mjs Wide <giây...>` (cộng thêm 1 giây đoạn cover), ghép ảnh lại và tự kiểm tra: chữ không đè, ảnh khớp lời, phụ đề rõ.
5. **Render**: kiểu mặc định `node render.mjs Full` (Anh – Việt) / `node render.mjs FullEN` (chỉ TA); kiểu cũ `node render.mjs Wide` rồi `node render.mjs WideEN` (mỗi bản khoảng 8–10 phút cho 1 phút video, chạy nền). Nhớ báo cô đang render.
6. **Âm thanh**: `bash scripts/make_sfx.sh sfx` rồi `python3 -I scripts/mix_audio.py --beat ... --cover 1.0 --whoosh <mốc chuyển cảnh> --pop ... --ding ...`
7. **Xuất bản cuối** (mỗi bản một lần; dùng chung `mix.wav`):
   `bash scripts/finalize.sh ../out/Wide_silent.mp4 mix.wav ../out/<ten>_16x9_AnhViet_thumbnail.jpg ../out/<ten>_16x9_AnhViet.mp4`
   `bash scripts/finalize.sh ../out/WideEN_silent.mp4 mix.wav ../out/<ten>_16x9_TA_thumbnail.jpg ../out/<ten>_16x9_TA.mp4`
   Thumbnail PNG do render.mjs xuất ra; đổi sang JPG bằng `ffmpeg -i X.png -q:v 2 X.jpg`.
8. **Bảng đối chiếu**: `bash scripts/contact_sheet.sh <video> doi_chieu_cau_va_anh.jpg <giây giữa mỗi câu…>`. Xem lại bảng này trước khi gửi.
9. **Giao**: gửi 2 file mp4 (TA, Anh – Việt), 2 thumbnail JPG và bảng đối chiếu bằng SendUserFile. Kèm bảng "câu | giây | lời | ảnh" và các giả định chưa xác nhận.

## TỰ ĐỘNG LƯU SẢN PHẨM CUỐI (bắt buộc, không cần hỏi)
Khi cô duyệt hoặc khi đã giao bản cuối:
1. Commit và push toàn bộ thư mục `tiktok-video/<ten-du-an>/` (mã nguồn, ảnh, nhạc, `out/` gồm mp4 tiêu chuẩn và thumbnail). Bỏ qua video câm và `stills/` (đã có trong .gitignore).
2. Chép thumbnail và bảng đối chiếu vào `.claude/skills/video-bai-hat-rap/vi-du/<ten-du-an>/`, kèm `README.md` ghi lời bài hát, bảng câu → ảnh và đường dẫn file video.
3. Thêm một mục vào `.claude/skills/video-bai-hat-rap/nhat-ky.md`: ngày, tên video, nguồn, đường dẫn sản phẩm, **bài học / yêu cầu mới của cô**. Nếu cô chốt yêu cầu mới (khổ hình, phong cách…), cập nhật luôn phần "Mặc định" hoặc "Quy tắc vàng" ở trên.
4. Nếu `src/Wide.tsx` có cải tiến dùng lại được, chép đè lên `template/src/Wide.tsx`.

## Tách lớp ảnh cho kiểu `Full` (bắt buộc với kiểu mặc định)
1. **Mô hình xóa vật (LaMa ONNX, 92 MB)**: tải từ GitHub (huggingface bị chặn):
   `curl -L -o lama.onnx https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/inpainting_lama/inpainting_lama_2025jan.onnx`
   rồi `pip install opencv-python-headless` (onnxruntime đã có). Đặt biến `LAMA_ONNX=<đường dẫn lama.onnx>`.
2. Chép ảnh gốc thành `src1.jpg … srcN.jpg` vào một thư mục. Vẽ lưới tọa độ lên từng ảnh để đọc vị trí từng chi tiết.
3. Viết hàm `spec(i, c)` trong `scripts/tach_lop/separate.py` (file hiện có là ví dụ Shapes Rap, sửa theo ảnh mới): mỗi chi tiết là `add(tên, mặt_nạ_sprite, mặt_nạ_lỗ, cách_lấp)`.
   - Mặt nạ: `c.rect / c.ell / c.poly / c.line / c.annulus`, giao với màu (`c.yellow()`, `c.magenta()`, `c.blue_txt()`, `c.hsv_in(...)`), nới bằng `dil(...)`.
   - Cách lấp nền: `lama` cho chi tiết nhỏ; `onion` (LaMa bóc từng lớp 36 px) cho hình to trên nền nhiều chi tiết (cửa sổ, cây); `pp` (nội suy mượt) cho hình to trên nền trơn (tường, trời, bảng trắng). **LaMa 1 lượt với lỗ to sẽ ra mảng xám, không dùng.**
   - `P` = vùng **bảo vệ nhân vật** (tay, mặt, tóc chồng lên chi tiết) để không bị xóa. `X` = các điểm không được lấy làm màu nguồn khi lấp mượt (ví dụ chỉ cho lấy màu tường/trời, không lấy màu tóc, bàn).
   - Mũi tên/viền phải nằm trọn trong mặt nạ (kể cả viền trắng, bóng), nếu không LaMa sẽ "vẽ lại" phần còn sót.
4. Chạy `LAMA_ONNX=... python3 scripts/tach_lop/separate.py <thư_mục_src> <thư_mục_ra> [số ảnh]` (khoảng 4 phút cho 8 ảnh). Kết quả: `plate<i>.jpg` (nền trống), `<i>_<tên>.png` (sprite), `sprites.json`, `prev<i>.jpg` (trên: nền trống, dưới: ghép lại). **Xem kỹ từng `prev`**: nền trống không còn vết, nhân vật còn nguyên.
5. Chép `plate*.jpg` + `*.png` vào `public/layers/`, `sprites.json` vào `src/`.
6. Viết `src/fullShots.json`: mỗi câu một shot `{img, sec, sb, inT, cam, mys, els, ov}`.
   - `els`: `{n: tên sprite, t: phách trong câu, a: pop|rise|drop|wipe|sweep|fade, d: số phách (wipe/sweep), hi: [phách nảy lại]}`; `t: -99` = có sẵn từ đầu (câu lặp lại).
   - `mys`: ô kính mờ "?" che chỗ hình to sắp hiện (`kind: circle|tri|square|para`, `el`: sprite lấy khung).
   - `cam`: `[phách, zoom, x, y]` (tọa độ ảnh gốc). Chi tiết sát mép dưới thì đẩy `y` lên để không bị khung phụ đề che (mép trên khung khoảng y = 900). Ảnh được đẩy lên tối đa tới `COVER_Y = 940`; phần trống bên dưới tự lấp bằng ảnh phản chiếu mờ của sàn/bàn.
7. Hiệu ứng âm thanh tự tính từ `fullShots.json`: `python3 -I sfx_times.py` in ra `--whoosh/--pop/--ding` để đưa vào `mix_audio.py`.

## Kỹ thuật đã chạy ổn
- Remotion 4 + `/usr/bin/google-chrome`, concurrency 4, render 60 fps (K = 2, mọi mốc thời gian tính theo đơn vị 30 fps), crf 17, rồi nén 2-pass ở 2950k.
- Font: Baloo 2 (tiêu đề, phụ đề) + Be Vietnam Pro (tiếng Việt), nạp bằng FontFace + delayRender. Emoji dùng Noto Color Emoji.
- Bố cục 16:9: ảnh 1464×835 ở giữa (y 22–857); không có cột trái; cột phải là logo + cột nhạc nhảy theo beat; thẻ tên phần ở góc trên trái ảnh; phụ đề một dòng 82–90 px ở y≈862, nghĩa tiếng Việt ở y≈986.
- Chuyển cảnh: mở theo hình dạng của phần đang học (clip-path), trượt ngang giữa các ảnh cùng phần, chớp trắng nhẹ đúng phách.
- Âm thanh chuẩn hóa loudnorm I=-14, TP=-1.5.
