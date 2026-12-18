# SHAPES RAP – video 16:9 (chiếu lớp/YouTube) và 9:16 (TikTok), dựng bằng Remotion

Video rap/hát theo beat "Twinkle Twinkle Little Star" để học tên các hình học bằng tiếng Anh
(circle, triangle, square, parallelogram). Phụ đề karaoke sáng từng chữ đúng nhịp, kèm nghĩa tiếng Việt.

Bản 16:9 dùng đúng lời bài hát cô giáo gửi, xuất 2 bản: `out/ShapesRap_16x9_TA.mp4` (chỉ tiếng Anh) và `out/ShapesRap_16x9_AnhViet.mp4` (Anh – Việt), mỗi bản có 1 giây thumbnail mở đầu và ảnh bìa. Bản 9:16 cũ còn dùng lời Claude tự viết, chưa cập nhật.


**Bản mới nhất (18/12/2026): `out/ShapesRap_Full_AnhViet.mp4`.** Ảnh tràn màn hình, mỗi ảnh đã tách lớp
(`remotion/public/layers/`) nên từng hình, số, nhãn hiện ra đúng lúc lời hát nhắc tới; phụ đề karaoke tiếng Anh
và nghĩa tiếng Việt chạy ở dải trắng cuối màn hình. Mã: `remotion/src/Full.tsx` + `remotion/src/fullShots.json`.
Render: `node render.mjs Full`; tiếng hiệu ứng: `python3 sfx_times.py` → `mix_audio.py`.

## Lời bài hát (1 câu = 1 câu nhạc Twinkle ≈ 5,9 giây)

| # | Giây | Lời tiếng Anh | Nghĩa tiếng Việt | Ảnh |
|---|---|---|---|---|
| 1 | 2,3 | A circle is round, round, round! | Hình tròn thì tròn, tròn, tròn! | img/2 hình tròn |
| 2 | 8,2 | A triangle has three sides! | Hình tam giác có ba cạnh! | img/7 tam giác |
| 3 | 14,1 | A circle is round, round, round! | Hình tròn thì tròn, tròn, tròn! | img/2 (zoom bóng, đồng hồ, donut) |
| 4 | 20,0 | A triangle has three sides! | Hình tam giác có ba cạnh! | img/7 (vẽ viền 3 cạnh) |
| 5 | 25,8 | A square has four equal sides, | Hình vuông có bốn cạnh bằng nhau, | img/5 vuông 1-2-3-4 |
| 6 | 31,6 | It has four right angles, too. | Nó còn có bốn góc vuông nữa. | img/3 vuông 90° |
| 7 | 37,5 | Parallelograms have four sides, | Hình bình hành có bốn cạnh, | img/6 bình hành 1-2-3-4 |
| 8 | 43,4 | Opposite sides match in length. | Các cạnh đối dài bằng nhau. | img/4 6 cm / 4 cm |
| 9 | 49,2 | Each pair is parallel, too, | Mỗi cặp cạnh đối còn song song, | img/1 song song |
| 10 | 55,0 | Now you know these shapes so well! | Giờ em đã hiểu rõ các hình này rồi! | img/8 ảnh kết |
| Kết | 60,8 | Maths is fun! | Toán thật vui! | màn kết |

Mỗi câu hát trên 7 nốt giai điệu Twinkle (mỗi nốt = 2 phách, nốt cuối ngân dài).

## Dựng lại

```bash
cd remotion && npm install
node stills.mjs Main 5 18 33   # xem thử vài khung hình (giây)
node render.mjs Wide           # bản 16:9 Anh – Việt (src/Wide.tsx)
node render.mjs WideEN         # bản 16:9 chỉ tiếng Anh
node render.mjs Main           # bản 9:16 (src/Video.tsx)
```

Sau đó trộn beat + hiệu ứng âm thanh bằng ffmpeg (loudnorm I=-14, TP=-1.5) và ghép vào video.
