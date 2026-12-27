# Tài liệu nghiên cứu và cách làm tiếp trên máy khác

## Trong thư mục này

| Tệp | Nội dung |
|---|---|
| `bao-cao.md` | Báo cáo nghiên cứu, bản chép ngày 27/12/2026 |
| `thiet-ke-mvp.md` | Thiết kế MVP |
| `phieu-do-va-phong-van.md` | Phiếu đo thời gian và câu hỏi phỏng vấn |
| `slide/` | Nội dung 15 slide và lời nói gợi ý |
| `anh/` | 3 ảnh chụp sản phẩm |
| `tt-social-icon-1024.png`, `video-thu.mp4` | Biểu tượng và video thử |

Bản chính để sửa và trình bày nằm trên claude.ai, đăng nhập cùng tài khoản là mở được:

- Báo cáo: https://claude.ai/artifact/HgxRUozXAjLXJJwxzA83PG
- Slide: https://claude.ai/artifact/64zutqPEQzbQ1hvvt3Sco8

Bản trong kho không tự cập nhật theo. Các sơ đồ chỉ có trên bản online.

## Sửa mã trên máy mới

Cần có: Git, Node 22, pnpm 10.6.1, Docker (chỉ khi muốn chạy thử tại máy).

1. `git clone https://github.com/TuanDeveloper/tt-social.git`, đăng nhập GitHub khi được hỏi.
2. `cd tt-social` rồi `pnpm install`.
3. Sửa, commit, `git push`. Đẩy lên `main` là web thật tự cập nhật sau khi GitHub kiểm tra đạt, xem `var/server/README.md`.

Ở máy cũ, kho này tên là `tt` và `origin` là Postiz gốc. Trên bản clone mới, `origin` chính là kho này.

## Chạy thử tại máy mới

1. Chép tệp `.env` từ máy cũ bằng USB. Tệp này chứa mật khẩu và khóa nên không có trong kho, đừng đưa lên GitHub.
2. `pnpm run dev:docker` để bật cơ sở dữ liệu.
3. `pnpm run prisma-db-push` để tạo bảng.
4. `pnpm run dev`, mở http://localhost:4200.

Dữ liệu tại máy mới trống: kênh đã kết nối và bài đăng nằm ở máy chủ. Khi chỉ dùng web thì không cần phần này, mở https://social.tuanmentor.com là được.

## Máy chủ

Web chạy trên PC cũ. PC đó tắt thì web tắt, kể cả khi đang sửa mã ở máy khác.

## Việc đang dở

- Đo 10 video đăng tay và 10 video đăng qua TT Social.
- Phỏng vấn 3 đến 5 người làm nội dung.
- Chạy quy trình có AI trên web với đủ ba kênh.
- Sau khi có góp ý cho bản thiết kế: làm chiến dịch (F6) và link theo dõi (F7).

Giữ khóa duyệt: trợ lý AI chỉ được tạo bản nháp, người dùng bấm lên lịch.
