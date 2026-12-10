# SHAPES RAP – video TikTok 9:16 (Remotion)

Video rap/hát theo beat "Twinkle Twinkle Little Star" để học tên các hình học bằng tiếng Anh
(circle, triangle, square, parallelogram). Phụ đề karaoke sáng từng chữ đúng nhịp, kèm nghĩa tiếng Việt.

## Lời rap (khớp 10 câu nhạc của beat, 1 câu ≈ 5,9 giây)

| # | Lời tiếng Anh | Nghĩa tiếng Việt | Ảnh |
|---|---|---|---|
| 1 | Circle, circle, round and round! | Hình tròn, hình tròn, tròn xoay tròn | circle |
| 2 | A ball, a clock, a donut — round! | Quả bóng, đồng hồ, bánh donut — đều tròn! | circle (zoom bóng/đồng hồ/donut) |
| 3 | Triangle, triangle, one, two, three, | Hình tam giác: một, hai, ba | triangle |
| 4 | Three straight sides, easy as can be! | Ba cạnh thẳng, dễ ợt luôn! | triangle (vẽ viền 3 cạnh) |
| 5 | Square! Four equal sides, you see? | Hình vuông! Bốn cạnh bằng nhau đó! | square 1-2-3-4 |
| 6 | Four right angles — ninety degrees! | Bốn góc vuông — chín mươi độ! | square 90° |
| 7 | Parallelogram has four sides, | Hình bình hành có bốn cạnh | parallelogram 1-2-3-4 |
| 8 | Opposite sides are parallel, | Các cạnh đối song song | parallel |
| 9 | Opposite sides are equal, too! | Các cạnh đối bằng nhau nữa! | 6 cm / 4 cm |
| 10 | Now you know these shapes so well! | Giờ em đã thuộc các hình rồi nhé! | ảnh kết |

Mỗi câu hát trên 7 nốt giai điệu Twinkle (mỗi nốt = 2 phách, nốt cuối ngân dài).

## Dựng lại

```bash
cd remotion && npm install
node stills.mjs Main 5 18 33   # xem thử vài khung hình (giây)
node render.mjs                # render video câm + thumbnail vào ../out
```

Sau đó trộn beat + hiệu ứng âm thanh bằng ffmpeg (loudnorm I=-14, TP=-1.5) và ghép vào video.
