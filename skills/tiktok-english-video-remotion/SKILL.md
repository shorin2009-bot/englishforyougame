---
name: "tiktok-english-video-remotion"
description: "Dựng video TikTok (9:16) và video chiếu lớp (16:9) dạy tiếng Anh bằng Remotion từ source người dùng gửi: clip, mp3, ảnh sách, hoặc bộ ảnh + voice rap/bài hát (karaoke chữ chạy theo từng tiếng). Dùng khi cô giáo gửi source và nhờ làm video, video rap, video bài hát."
---

# Dựng video TikTok tiếng Anh bằng Remotion

## Khi nào dùng
Người dùng (giáo viên tiếng Anh THCS, học sinh 11–15 tuổi, kênh TikTok "Cô giáo tiếng Anh thích A.I") gửi source như clip AI, file mp3, ảnh trang sách, ảnh chat, hoặc bộ ảnh + voice rap, và nhờ làm video ngắn. Trả lời bằng tiếng Việt, giải thích chi tiết, dễ hiểu.

## Quy tắc bắt buộc: tự lưu sau mỗi bản final
Mỗi lần người dùng chốt bản final (khen "tốt", "ok", "được rồi"), **tự làm, không cần nhắc**:
1. Cập nhật skill này: thêm cái mới làm thành công, các lỗi đã gặp và cách sửa, các thay đổi người dùng yêu cầu. Đóng gói `.skill` (zip thư mục skill) và gửi cho người dùng để tải lên thay bản cũ (skill đồng bộ trong container là bản chỉ đọc).
2. Lưu mẫu code và ghi chú vào repo của người dùng (`video-templates/<tên-mẫu>/`, kèm NOTES.md), commit và push lên branch làm việc. Không commit ảnh hoặc voice của người dùng (repo công khai).
3. Gửi người dùng một đoạn tóm tắt ngắn để dán vào bộ nhớ Claude.

## Mức sáng tạo (hỏi hoặc theo lời người dùng)
- **Theo đúng mẫu:** làm giống video trước, chỉ đổi nội dung. Làm luôn, không hỏi thêm.
- **Sáng tạo vừa:** giữ khung kịch bản, đề xuất 2–3 kiểu hook và chuyển cảnh khác nhau, người dùng chọn rồi mới dựng.
- **Sáng tạo mạnh:** đề xuất 3 hướng phong cách hoàn toàn khác nhau (ví dụ truyện tranh, retro, tối giản) kèm cách mở đầu mới.
- Người dùng nói "bạn tự lên idea" thì tự quyết, trình bày ý tưởng ngắn gọn rồi làm luôn.
- Nếu người dùng không nói gì, dùng mức đã lưu trong bộ nhớ; nếu chưa có thì dùng "theo đúng mẫu" và cuối câu trả lời gợi ý thêm một ý tưởng sáng tạo.

## Cách làm việc
1. Liệt kê các file nhận được và xem/nghe kỹ từng file. Không đoán nội dung mp3: chép lời bằng Whisper (xem phần rap). Nếu chưa chắc, ghi rõ giả định.
2. Người dùng nói "chờ, khoan làm" thì chỉ xác nhận đã nhận file và nêu nhận xét ngắn, không làm gì thêm.
3. Nếu yêu cầu đã rõ thì làm luôn. Chỉ hỏi một câu ngắn khi thiếu thông tin lớn (kịch bản, độ dài, có được cắt clip không, tên sách và unit).
4. Làm thẳng một video hoàn chỉnh. Người dùng từng nói rõ "tôi muốn 1 video hoàn chỉnh", nên chỉ làm storyboard riêng khi họ yêu cầu.
5. Clip gốc giữ nguyên, không cắt, giữ âm thanh gốc, trừ khi người dùng nói khác.
6. Render vài khung hình mẫu (still), ghép thành contact sheet (ffmpeg xstack) và xem lại trước khi render đầy đủ.
7. Người dùng sốt ruột khi render lâu: báo trước thời gian dự kiến (mỗi bản 1080p khoảng 57 giây mất ~3 phút render + ~2 phút hậu kỳ), và khi họ hỏi thì trả lời ngay đang ở bước nào.

## Yêu cầu chất lượng của sản phẩm cuối
- **Nội dung và hook:** hook nằm trong 3 giây đầu; đi đúng kịch bản người dùng đưa.
- **Khung hình:** 9:16 là 1080×1920, 30 fps; nội dung chính nằm trong vùng y 170–1500, tránh cột nút bên phải (x > 940). Nếu ảnh nguồn 16:9 có khung trống để ghi chữ, làm **cả hai bản**: 16:9 (chiếu lớp) và 9:16 (TikTok).
- **Chữ:** tiếng Anh đúng trình độ THCS, chữ to rõ, ít chữ mỗi cảnh, tiếng Việt có dấu đúng.
- **Âm thanh:** giọng rõ, âm thanh gốc không bị át, hiệu ứng âm thanh nhẹ; chuẩn hóa loudnorm I=-14, đỉnh ≤ -1.5 dBTP. Sau khi nén AAC, đỉnh tăng ~0.3–0.7 dB, nên đặt TP=-2.2 trong loudnorm để file cuối đạt -1.5.
- **Thẩm mỹ:** màu vui mắt, chuyển cảnh mượt, hiệu ứng không rối, một phong cách xuyên suốt.
- **Màn cuối:** KHÔNG ghi tên kênh "Cô giáo tiếng Anh thích A.I" (người dùng đã bảo không cần), trừ khi được yêu cầu. Kết bằng màn tổng kết (ví dụ "GREAT JOB!" + các từ khóa).
- **Kỹ thuật và giao nhận:** H.264; file chính ~25 MB (-b:v 3300k, audio 192k) kèm bản nhẹ ~11 MB (720p, -b:v 1350k, audio 128k), -movflags +faststart; thumbnail JPG đúng khung (1920×1080 và 1080×1920).

## Kỹ thuật Remotion đã chạy ổn
- Remotion 4 với Chrome headless (`--browser-executable=/usr/bin/google-chrome`), ảnh jpeg chất lượng 92, crf 17. Máy 4 lõi thì concurrency 4; máy 2 lõi thì 2.
- Render still nhanh: bundle một lần rồi renderStill nhiều khung (script `stills.mjs`, scale 0.5), không gọi `npx remotion still` từng khung.
- Dùng OffthreadVideo cho clip; tạo proxy 720p của clip nguồn và video nền mờ nhỏ bằng ffmpeg.
- Font lấy từ npm @fontsource (Baloo 2 800 cho chữ chính, Be Vietnam Pro cho tiếng Việt, Bungee cho nhãn). Nạp bằng FontFace **kèm unicodeRange từng subset** (latin, latin-ext, vietnamese), dùng `delayRender` trong component và chỉ `continueRender` sau khi state "ready" đã render. Đo chữ bằng canvas measureText sau khi font đã nạp, để tự thu nhỏ hàng chữ cho vừa khung.
- Hiệu ứng âm thanh tự tổng hợp bằng ffmpeg (aevalsrc, anoisesrc); dùng gt() thay cho dấu > trong biểu thức.
- Camera trên ảnh sách dùng keyframe (tâm, scale, xoay) và nội suy scale theo hàm mũ.

## Video rap / bài hát từ bộ ảnh + voice (mẫu thành công 12/2026)
Code mẫu đầy đủ: `references/rap-template/` (setup.sh, src/, render.sh, post.sh, thumbs.mjs, stills.mjs, transcribe.py, download-page.html). Chi tiết: `references/rap-video.md`.

Tóm tắt quy trình:
1. **Xin lời bài hát ngay từ đầu** (người dùng có sẵn lời). Vẫn chạy Whisper để lấy mốc thời gian từng từ.
2. **Chép lời có mốc từng từ:** faster-whisper `word_timestamps=True`, đưa vào mảng float32 PCM 16 kHz (`ffmpeg -ac 1 -ar 16000 -f f32le`) vì bản `av` lỗi khi tự đọc mp3. Mô hình: huggingface.co (đã được mở trong môi trường Default); nếu bị chặn thì `npm pack @skillninja/shortmovie-telop-model-p0..p3@1.0.0`, nối model.bin.part0..3, kiểm tra sha256 rồi dùng thư mục đó (Whisper small, CTranslate2 int8).
3. **Đối chiếu lời giấy và audio:** AI tạo nhạc có thể hát khác lời. Chữ trên video phải theo **tiếng hát thật**. Kiểm tra câu nghi ngờ bằng Whisper với `initial_prompt` là lời giấy, và so MFCC + DTW (librosa) với các câu đã biết. Nếu khác thì báo người dùng và giữ theo audio.
4. **Đo beat:** `librosa.beat.beat_track` để có lưới beat (bài mẫu ~117 BPM), dùng cho hiệu ứng nảy theo nhịp.
5. **Ghép ảnh với câu theo nghĩa** (strong là cậu bé gồng tay, fair là chia bút màu, never selfish là chia bánh...). Ảnh nào cũng có khung mây trống, nên chữ đặt vào khung mây; với từng ảnh, đo tâm và độ rộng khung mây (bảng `BUBBLE`). Ảnh có bố cục cận cảnh khác (ví dụ ảnh gốc 816×459) cần dời vùng chữ sang phải, thu hẹp lại.
6. **Motion chữ được khen "tốt lắm":**
   - Từ thường: pop lên đúng lúc được hát (spring), lóe màu khi lặp lại.
   - Từ khóa: chữ dán 3D (4 lớp: bóng navy lệch xuống, viền navy, ruột gradient dọc, lớp bóng sáng trắng); từng chữ cái rơi xuống xoay, nảy nhẹ theo beat; lần lặp thì nén giãn và lượn sóng.
   - Mỗi lần từ khóa được hát: tia sáng xoay và ngôi sao 4 cánh bắn ra.
   - Nhãn nghĩa tiếng Việt "= mạnh mẽ" dưới từ khóa; huy hiệu ×2, ×3 đặt ngay sau từ khóa ở hàng cuối.
   - Mở đầu: nhãn "RAP WARM-UP" + "Are you ready? YES!" + "HERE WE GO!"; đếm 1-2-3 bằng vòng tròn màu; phần 2 có nhãn "ROUND 2 · FASTER!", cắt ảnh nhanh bằng chớp trắng và zoom punch; vòng 1 chuyển cảnh bằng 3 dải chéo vàng, hồng, xanh quét qua (0.36 s, có whoosh).
   - Kết: pháo giấy, "GREAT JOB!", chip 6 từ khóa nảy lên.
7. **Bản 9:16:** nền là ảnh mờ dựng sẵn, nhãn tiêu đề ở y≈235, khung ảnh 1000×705 ở y 305 (ảnh phóng 1.16, lấy phần nhân vật bên trái), thẻ lời trắng viền vàng 900×480 ở y 1040, chữ k=0.8. Bỏ nhãn trùng trong thẻ (prop `compact`), các chip tổng kết phóng 1.15.
8. **Hậu kỳ:** `post.sh` (loudnorm 2 lượt, bản chính và bản nhẹ), `thumbs.mjs` (chọn khung chữ đã đứng yên, **không trùng lúc chuyển cảnh**).

## Lỗi từng gặp
- Cuối clip bị khung đen: kéo dài thời gian fade-out của lớp thẻ để không vượt quá Sequence.
- Chữ nền mờ bị lộ ở phần dưới: crop video nền mờ vào vùng phía trên.
- Phụ đề đè lên chữ trong sách: chỉnh camera và thêm mặt nạ mờ dần ở đáy.
- Ngôi sao trang trí đè tiêu đề thumbnail: dời vị trí.
- Gradient của chữ 3D không hiện: lớp có `transform` được vẽ đè lên lớp khác. Cho mọi lớp chồng `position: relative` để vẽ đúng thứ tự.
- Huy hiệu ×2 đè chữ: đặt nó trong hàng cuối, absolute bên phải, và cộng bề rộng của nó khi tính tỉ lệ thu chữ.
- Từ khóa dính nhau ("HEREWE"): khoảng cách giữa từ = 34·k.
- Thumbnail chụp trúng lúc dải chuyển cảnh che màn hình: chọn frame trước mốc chuyển cảnh hơn 0.2 s.
- Whisper nhầm câu lặp ("never selfish" thành "ready to be friendly"): luôn đối chiếu với lời người dùng và kiểm tra bằng MFCC/DTW.

## Giao nhận
- Gửi mp4 chính, bản nhẹ và thumbnail JPG bằng SendUserFile.
- Kèm trang tải về dạng artifact: publish_files (index.html + video + thumbnail, mỗi lượt ≤ 64 MiB nên chia 2 lượt), rồi `declare_capabilities {downloads: true}`. Trong trang, nút bấm fetch file của chính trang thành Blob rồi gọi `downloads.save`. Trang có kèm bảng lời rap + nghĩa tiếng Việt. Mẫu: `references/rap-template/download-page.html`.
- Cuối câu trả lời nêu các giả định chưa xác nhận (lời bài hát, tên sách, cách nối giữa các clip) để người dùng kiểm tra.
