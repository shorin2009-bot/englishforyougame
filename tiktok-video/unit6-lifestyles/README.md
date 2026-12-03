# Video TikTok "Cứu tui với!" – Global 8, Unit 6: LIFESTYLES, Lesson 2

- `CuuTuiVoi_Unit6_Lifestyles.mp4`: bản chính, 1080×1920, 60 fps, H.264, âm thanh -14 LUFS
- `CuuTuiVoi_Unit6_Lifestyles_nhe.mp4`: bản nhẹ để gửi Zalo
- `thumbnail.jpg`: ảnh bìa 1080×1920
- `remotion/`: mã nguồn Remotion để chỉnh sửa lại

## Dòng thời gian
| Thời gian | Nội dung |
|---|---|
| 0–2,6 s | Hook: "CÔ ƠIIII! CỨU TUI VỚI!" |
| 2,6–12 s | Trang sách bay vào, giấy note "Global 8 – Unit 6: LIFESTYLES – Lesson 2", zoom phần Vocabulary, "đang tải ý tưởng… 3%" |
| 12–16,5 s | "Cứu tui với bà ơiii! HUHUHU" |
| 16,5–22 s | Dòng ảnh slide chạy trái/phải kiểu điện ảnh 3D, không phụ đề |
| 22–69,6 s | Clip tiết dạy (giữ nguyên, không cắt) + thanh tiến trình 5 bước + phụ đề giải thích. Âm thanh gốc chỉ giữ ở đoạn "bridge" (từ 62,2 s) |
| 69,3–72 s | Màn cuối: "Cô giáo tiếng Anh thích A.I" |

## Render lại
1. `npm i`
2. Chép clip gốc (H.264, 60 fps) vào `public/clip60.mp4`; lấy khung cuối vào `public/lastframe.jpg`
3. `node render.mjs` (video chưa có tiếng), sau đó ghép âm thanh bằng ffmpeg
