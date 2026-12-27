# Máy chủ TT Social

Web chạy trong Ubuntu (WSL) trên PC, thư mục `/srv/tt-social`.

- `git push` lên nhánh `main` → GitHub kiểm tra (`.github/workflows/ci.yml`) → đạt thì nhánh `production` được dời tới bản đó → trong khoảng 1 phút máy chủ tự lấy về, build, khởi động lại. Bản mới không chạy được thì tự quay về bản cũ.
- Cài đặt bí mật nằm ở `/srv/tt-social/env` trên máy chủ, không có trong kho này.
- Cloudflare Tunnel → nginx (`127.0.0.1:18080`) → web `14200`, API `13100`.

| Việc | Lệnh (trong Ubuntu) |
|---|---|
| Xem trạng thái | `systemctl status tt-backend tt-frontend tt-orchestrator` |
| Xem lỗi | `journalctl -u tt-backend -n 100` |
| Xem lần cập nhật gần nhất | `journalctl -u tt-deploy -n 30`, chi tiết ở `/srv/tt-social/deploy.log` và `build-*.log` |
| Bản sao lưu dữ liệu | `/srv/tt-social/backups` (mỗi ngày lúc 3:30, và trước mỗi lần cập nhật) |

Windows tự bật máy chủ khi đăng nhập: Task Scheduler → `TT Social - may chu web` (chạy `D:\WSL\khoi-dong-tt-social.vbs`). PC tắt thì web tắt.

Các tệp nginx, docker-compose, systemd trong thư mục này không tự cài khi cập nhật: sửa xong phải chép tay vào máy chủ.
