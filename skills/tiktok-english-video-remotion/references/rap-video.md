# Mẫu video rap "RAP WARM-UP – Good Kids Rap" (bản final 12/2026)

## Source
- 14 ảnh 16:9 (1672×941, hai ảnh 816×459), phong cách anime lớp học, khung mây trắng viền vàng bên phải để trống.
- Voice rap 54.4 giây (call & response), ~117.5 BPM, beat đầu ở 0.09 s.
- Lời gốc: Are you ready? / Here we go! / One, two, three! / I'm strong / I'm brave / I never fight / I've got a beautiful heart / Now we learn and play / Let's be kind / Let's be fair / Let's be respectful / I'm never selfish / I'm ready to be friendly / One more time! (vòng 2 nhanh, mỗi câu 1 lần).
- Audio thực tế: "never selfish" 1 lần, "friendly" 3 lần (khác lời giấy). Video theo audio.

## Cảnh (giây) → ảnh
intro 0–3.5 → 1 | đếm 3.5–5.3 → 2 | strong → 3 | brave → 4 | never fight → 5 | beautiful heart → 6 | learn and play → 7 | kind → 10 (nhặt sách giúp bạn) | fair → 11 (đưa bút màu) | respectful → 9 (cô giáo) | never selfish → 8 (chia bánh) | friendly → 12 (vẫy chào bạn mới) | one more time 35.4–37.75 → 13 | vòng 2 lặp lại ảnh 3,4,5,6,7,10,11,9,8,12 | finale 53.6–57.2 → 14.

## Kích thước chữ (k=1, bản 16:9)
xs 54, sm 92, md 128, lg 165, xl 210 px (Baloo 2 800). Nhãn nghĩa: Be Vietnam Pro 800 46 px, nền #FFF3B0, viền navy #1D2B6B 5 px, bóng 7 px.
Bảng màu từ khóa (top → bottom): orange #FFE15A→#FF7A1A, pink #FF9AD5→#FF2E7E, blue #7FE7FF→#2A6BFF, red #FF9A8B→#F0204F, green #B8F56A→#14B86A, yellow #FFF27A→#FFAA00, purple #D7A8FF→#7B3DFF, teal #8CFFE6→#00A8B5.

## Tâm khung mây (ảnh 1920×1080)
Phần lớn ảnh: x≈1265–1300, y≈500–520, rộng 930–980. Ảnh 11: (1490, 470, 690). Ảnh 12: (1525, 470, 640). Ảnh 14: (1320, 505, 880).

## Dùng lại cho bài mới
1. Copy `rap-template/` vào thư mục mới, chạy `bash setup.sh <thư_mục_ảnh> <voice.mp3>`.
2. Chạy `transcribe.py` để có mốc từng từ; librosa để có BPM và beat đầu; sửa `B0`, `BEAT` trong data.ts.
3. Viết lại `SCENES` (mỗi từ là `w(text, [các mốc được hát], size, key)`), `BUBBLE`, `RECAP`; cảnh đặc biệt (intro, đếm, onemore, finale) nằm trong `Main.tsx > SceneText`, sửa mốc giờ ở đó.
4. `node stills.mjs Land <các giây>` và `node stills.mjs Port <các giây>`, ghép contact sheet bằng ffmpeg xstack rồi xem.
5. `bash render.sh`, rồi `bash post.sh`, rồi `node thumbs.mjs` (sửa frame thumbnail).
