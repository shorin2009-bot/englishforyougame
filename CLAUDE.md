# Ghi chú cho Claude trong repo này

Người dùng là giáo viên tiếng Anh THCS, làm game HTML và video TikTok dạy tiếng Anh. Luôn trả lời bằng tiếng Việt.

## Quy tắc tự lưu sau mỗi bản final (bắt buộc, không cần nhắc)
Khi người dùng chốt bản final của một sản phẩm (video, game...), tự làm:
1. Cập nhật skill liên quan trong `skills/<tên-skill>/` (SKILL.md + references): thêm cái mới làm thành công, lỗi đã gặp và cách sửa, các thay đổi người dùng yêu cầu. Đóng gói lại `skills/<tên-skill>.skill` (zip) và gửi cho người dùng tải lên claude.ai thay bản cũ.
2. Lưu mẫu code và ghi chú vào `video-templates/<tên-mẫu>/` (hoặc thư mục tương ứng), commit và push lên branch làm việc.
3. Không commit ảnh, voice, video của người dùng (repo công khai).
4. Gửi người dùng một đoạn tóm tắt ngắn để dán vào bộ nhớ Claude.

## Mẫu đang có
- `video-templates/rap-warmup/`: video rap từ bộ ảnh + voice, chữ karaoke 3D theo từng tiếng, có cả bản 16:9 và 9:16 (xem NOTES.md).
- `skills/tiktok-english-video-remotion/`: bản mới nhất của skill dựng video (nguồn để đóng gói lại).
