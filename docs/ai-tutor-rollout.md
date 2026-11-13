# Gia sư AI cô Mai

## Bật thử ở môi trường nội bộ

1. Đặt `DEEPSEEK_API_KEY` trong `.env.local` hoặc Cloudflare Worker secret. Không đặt key trong biến `NEXT_PUBLIC_` hay gửi key qua giao diện chat.
2. Đặt `AI_TUTOR_ENABLED=true` ở đúng môi trường cần thử. Mặc định tính năng tắt. Có thể chọn `DEEPSEEK_MODEL=deepseek-chat` (mặc định) hoặc model DeepSeek tương thích streaming.
3. Khởi động lại ứng dụng. Đăng nhập bằng tài khoản admin và mở một trong 9 bài tại `/learn/[lessonKey]`. Bản thử hiện chỉ admin thấy nút Hỏi đáp cùng AI và gọi được API; tài khoản học sinh, giáo viên đều bị chặn.

## Kiểm tra trước khi phát hành

- Thử nút nổi kéo thả, di chuyển bằng phím mũi tên, mở/đóng popup bằng chuột, bàn phím và Escape trên desktop và điện thoại.
- Hỏi một công thức, hỏi tiếp theo ngữ cảnh, đổi mục bài học rồi hỏi lại; kiểm tra trạng thái chờ, chữ xuất hiện dần, nút Dừng và lỗi mạng.
- Kiểm tra tài khoản học sinh, giáo viên bị từ chối và giới hạn 6 câu/phút, 50 câu/24 giờ cho tài khoản admin; API phải từ chối đúng.
- Chủ dự án trải nghiệm bằng tài khoản admin trên production trước khi mở cho học sinh. Đọc lại thông báo tại `/privacy`.
- Theo dõi chi phí DeepSeek và lỗi trong đợt thử admin trước khi mở rộng.

Chat chỉ gửi tối đa 6 tin nhắn gần nhất mỗi lần hỏi. Các đoạn chat đã có câu trả lời được lưu trong Turso theo tài khoản admin, tối đa 40 tin nhắn gần nhất mỗi đoạn; có thể tạo, mở lại và xóa từ cột trái. Server gửi câu hỏi, các tin nhắn gần đây và ngữ cảnh bài học cho DeepSeek. Chat không đọc đáp án đề thi hay nội dung nộp riêng tư và không hiển thị phần suy luận nội bộ của model.
