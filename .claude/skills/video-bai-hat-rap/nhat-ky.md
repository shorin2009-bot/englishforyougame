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

## 2026-12-18 · SHAPES RAP – làm lại bản `Full` (ảnh tràn màn hình + tách lớp)
- **Yêu cầu của cô:** làm lại video **full ảnh**, cho **từng hình/chi tiết trong ảnh xuất hiện riêng đúng lúc lời hát nhắc tới** (được tự tách nhân vật, tự thêm hình), **chữ chạy cuối màn hình, Anh + Việt**.
- **Sản phẩm:** `tiktok-video/shapes-rap/out/ShapesRap_Full_AnhViet.mp4` (65,4 s, 1920×1080, 60 fps, 25,8 MB, có thumbnail mở đầu + ảnh bìa). Ví dụ: `vi-du/shapes-rap/` (thumbnail_Full_AnhViet.jpg, doi_chieu_full.jpg).
- **Cách làm:** tách 8 ảnh thành nền sạch + 56 sprite PNG (`scripts/tach_lop/separate.py`, LaMa ONNX tải từ media.githubusercontent.com vì huggingface bị chặn); dựng bằng `src/Full.tsx` + `fullShots.json`; tiếng pop/ding tự tính bằng `sfx_times.py`.
- **Bài học:**
  - Lỗ lớn: LaMa 1 lần cho ra mảng xám → dùng **onion** (nền có họa tiết) hoặc **harmonic pp** (tường, trời, bảng trắng) và **chỉ lấy màu nguồn từ nền** (X), không lấy từ tóc/da/bàn.
  - Phải **bảo vệ nhân vật** (P) nằm chồng lên chi tiết (tay, mặt) để không bị khoét mất.
  - Gỡ chi tiết sau phải gỡ **toàn bộ mặt nạ** của chi tiết chồng lên, nếu không sprite còn vết.
  - Dấu hiệu nằm trên viền hình (dấu bằng nhau) phải hiện **gần như cùng lúc** với hình, tránh viền bị hở.
  - Ô "?" mờ che chỗ hình lớn trước khi lộ ra giúp khán giả chờ đợi, hợp quay TikTok.
- **Mặc định mới:** kiểu `Full` là kiểu dựng ưu tiên khi cô muốn ảnh to, chi tiết hiện theo lời (đã ghi vào SKILL.md).
- **Cô duyệt:** giữ **bản Anh – Việt** của kiểu `Full`, không cần bản TA.
- **Cô sửa (18/12):** phụ đề **chữ to hơn, chỉ có chữ, nằm trong khung vừa khít dòng chữ**, không dùng dải trắng che hết ảnh; bỏ thẻ tên phần và micro/cột nhạc. Đã đưa vào template `Full.tsx` và SKILL.md.
