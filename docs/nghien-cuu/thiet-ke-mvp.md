# Phân tích và thiết kế MVP

MVP giúp một người bán hàng hoặc nhóm nhỏ chạy trọn một chiến dịch nội dung: đặt mục tiêu, đăng lên ba nền tảng, rồi xem bài nào mang lại lượt bấm. Phần đăng bài và khóa duyệt đã chạy; phần chiến dịch và link theo dõi cần làm thêm.

## Bài toán và người dùng

| Người dùng | Vấn đề | MVP giúp gì |
|---|---|---|
| Người bán hàng cá nhân | Đăng lặp lại nhiều nơi, không biết bài nào ra khách | Đăng một lần, mỗi bài có link riêng |
| Nhóm nhỏ | Không có lịch chung, thiếu bước duyệt | Một lịch chung, bài phải được duyệt |
| Người tiếp thị liên kết | Dễ quên khai báo quảng cáo | Nhắc kiểm tra trước khi duyệt |

Các vấn đề trên là giả định ban đầu, sẽ được kiểm tra bằng phỏng vấn.

## Phạm vi

**Có trong MVP:** chiến dịch, soạn bài với AI, duyệt, đăng lên YouTube, Facebook, TikTok, link theo dõi, báo cáo theo chiến dịch.

**Chưa làm:** quản lý kho và đơn hàng, chạy quảng cáo trả tiền, theo dõi thảo luận về thương hiệu, dựng video tự động, thu phí.

## Yêu cầu chức năng

| Mã | Yêu cầu | Ưu tiên | Tình trạng |
|---|---|---|---|
| F1 | Kết nối YouTube, Facebook, TikTok | Cao | Đã có |
| F2 | Soạn một bài, chỉnh riêng theo kênh | Cao | Đã có |
| F3 | Hẹn giờ, tự đăng, hiện bài lỗi | Cao | Đã có |
| F4 | AI tạo bản nháp qua MCP | Cao | Đã có, đã thử với YouTube |
| F5 | Bài do AI tạo chỉ được đăng sau khi người duyệt | Cao | Đã có từ 27/12, bài AI luôn nằm ở bản nháp |
| F6 | Tạo chiến dịch và gắn bài vào chiến dịch | Cao | Cần làm |
| F7 | Tạo link theo dõi riêng cho từng bài | Cao | Cần làm |
| F8 | Báo cáo theo chiến dịch: xem, tương tác, bấm | Trung bình | Cần làm |
| F9 | Nhập số đơn bằng tay để tính tỷ lệ chuyển đổi | Trung bình | Cần làm |
| F10 | Nhắc khai báo quảng cáo và nội dung AI trước khi duyệt | Trung bình | Cần làm |
| F11 | Chủ hệ thống duyệt thành viên mới | Trung bình | Đã có |

F9 nhập tay vì MVP chưa nối với sàn bán hàng.

## Luồng sử dụng chính

1. Người dùng tạo chiến dịch: tên, mục tiêu bằng số, khách hàng, ngày bắt đầu và kết thúc.
2. Tải video lên và dán link trang sản phẩm.
3. AI đọc thông tin chiến dịch, tạo bản nháp cho từng kênh.
4. Hệ thống thay link sản phẩm bằng link theo dõi riêng của bài.
5. Người dùng xem các mục nhắc, sửa nội dung rồi bấm duyệt.
6. Hệ thống đăng đúng giờ và ghi lại kết quả từng kênh.
7. Người dùng xem báo cáo, nhập số đơn và chọn bài nên làm tiếp.

## Trạng thái của bài đăng

| Trạng thái | Khi nào | Được làm gì tiếp |
|---|---|---|
| Nháp | Vừa tạo, kể cả bài do AI tạo | Sửa, gửi duyệt, xóa |
| Chờ duyệt (mới) | Đã gửi duyệt | Duyệt hoặc trả về nháp |
| Chờ đăng | Đã duyệt, chưa tới giờ | Dời lịch, hủy |
| Đã đăng | Nền tảng đã nhận bài | Xem số liệu |
| Lỗi | Nền tảng từ chối | Sửa và đăng lại riêng kênh đó |

## Mô hình dữ liệu

*(Sơ đồ: Mô hình dữ liệu chính của MVP, xem bản online)*

Bảng Lượt bấm không lưu địa chỉ IP, chỉ lưu đủ để đếm và loại bớt lượt bấm tự động.

## Yêu cầu khác

- **Bảo mật:** mỗi nhóm chỉ thấy dữ liệu của mình; quyền truy cập kênh không hiện ra giao diện.
- **Lưu trữ:** video tự xóa sau 24 giờ kể từ khi đăng xong, sau 7 ngày nếu lỗi hoặc không dùng.
- **Minh bạch:** bài do AI tạo được đánh dấu trong lịch sử.
- **Dễ dùng:** giao diện tiếng Việt, dùng được trên điện thoại.

## Tiêu chí nghiệm thu

| Tiêu chí | Đạt khi |
|---|---|
| Chạy trọn quy trình | Một chiến dịch 6 video đi hết 7 bước, không phải sửa dữ liệu bằng tay |
| Khóa duyệt | 10/10 lần AI thử đăng ngay đều bị giữ lại chờ duyệt |
| Đăng đúng giờ | Ít nhất 9/10 bài tới nền tảng trong 5 phút kể từ giờ hẹn |
| Đếm lượt bấm | 20 lượt bấm thử được ghi đủ và đúng bài |
| Tiết kiệm thời gian | Thời gian trung bình cho mỗi video giảm ít nhất 30% so với đăng tay |
| Người mới dùng được | 3 người tự lên lịch một bài mà không cần hướng dẫn |

Các mức trên là mục tiêu đề xuất. Khóa duyệt đã đạt 10/10 ngày 27/12; các mục còn lại chưa đo đủ.

## Thứ tự thực hiện đề xuất

| Tuần | Việc | Kết quả |
|---|---|---|
| 28/12 đến 03/01 | Đo thời gian, phỏng vấn | Có số đo đầu tiên |
| 04/01 đến 10/01 | F6, F7 | Tạo được chiến dịch và link theo dõi |
| 11/01 đến 17/01 | F8, F9, F10, dùng thử | Báo cáo một chiến dịch thật |
