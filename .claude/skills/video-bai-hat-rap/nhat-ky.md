# Nhật ký sản phẩm – video bài hát / rap

Mỗi video hoàn thành được ghi thêm một mục ở cuối file (tự động, không cần hỏi cô).

## 2026-12-10 · SHAPES RAP (Toán bằng tiếng Anh: circle, triangle, square, parallelogram)
- **Nguồn:** beat "Twinkle Twinkle Little Star Beat" (64,4 s, ~164 BPM, 10 câu nhạc × 16 phách, câu đầu bắt đầu ở phách 6), 8 ảnh AI, lời bài hát của cô (10 câu + "Maths is fun!").
- **Sản phẩm cuối cô chọn:** `tiktok-video/shapes-rap/out/ShapesRap_16x9_TA.mp4` (chỉ tiếng Anh, 1920×1080, 60 fps, ~26 MB, có 1 s thumbnail mở đầu + ảnh bìa). Bản Anh – Việt đã làm nhưng cô không dùng (vẫn còn trong lịch sử git). Ví dụ: `vi-du/shapes-rap/`.
- **Bài học / yêu cầu của cô:**
  - Lần 1 Claude tự viết lời → **sai lời so với ý cô**. Phải xin lời bài hát trước khi dựng, không tự sáng tác.
  - Khổ dọc 9:16 làm ảnh 16:9 bị nhỏ, bị cắt → cô chọn **16:9**.
  - Ảnh phải **khớp từng câu hát**; ảnh có chữ in sẵn phải đi với câu cùng nội dung.
  - Đưa **thumbnail vào video** (khung mở đầu + ảnh bìa); chỉ cần **bản tiêu chuẩn**, không cần bản nhẹ.
  - Xuất **2 bản: TA (chỉ tiếng Anh) và Anh – Việt**.
  - Mạng chặn huggingface.co nên không chạy được whisper để kiểm tra giọng trong file nhạc → phải hỏi cô.
  - Cô **chọn bản TA** và yêu cầu **bỏ cột 4 hình bên trái** (thừa, rối) → đã bỏ khỏi template.
  - Cô yêu cầu **bỏ dòng "Cô giáo tiếng Anh thích A.I • Follow…" ở màn kết** → đã bỏ khỏi template.
