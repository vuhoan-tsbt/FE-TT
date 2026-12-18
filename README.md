# FE-TT — SagaPay Payment Console (Vue 3 + TypeScript)

Giao diện UI/UX cho hệ thống thanh toán Microservices **JWT + Apache Kafka + Choreography-based Saga**, chạy trên **port `600`**.

## Tính năng chính
- **JWT Authentication & Inspector**: Đăng ký, đăng nhập, làm mới Access Token (`Refresh Token`) và xem trực tiếp payload JWT đã giải mã.
- **Ví điện tử (`payment-service`)**: Theo dõi số dư, nạp tiền nhanh (`+$500`, `+$2,000`, tùy chọn), xem lịch sử giao dịch với trạng thái `COMPLETED`, `FAILED`, `REFUNDED`.
- **Choreography Saga Pipeline**: Trực quan hóa 4 chặng (`order-events` → `payment-events` → `inventory-events` → `Completed / Compensated Refund`).
- **Test nhanh 3 kịch bản Saga (1-click)**:
  1. **Happy Path**: Thanh toán & trừ kho thành công.
  2. **Thiếu tiền**: Rollback sớm tại Payment.
  3. **Hết hàng → Refund**: Payment trừ tiền xong, Inventory hết hàng → tự động hoàn tiền về ví.
- **2 chế độ hoạt động**:
  - **Demo Simulator**: Chạy ngay không cần bật backend để trải nghiệm UI/UX và mô phỏng luồng Kafka/Refund.
  - **Live API**: Kết nối trực tiếp tới 4 Spring Boot microservices (`8081`–`8084`) thông qua Vite Proxy (không bị lỗi CORS).

## Cách chạy
```bash
cd D:\FE-TT
npm install
npm run dev
```
Sau đó truy cập: **http://localhost:600**

*(Nếu PowerShell báo lỗi ExecutionPolicy với `npm.ps1`, dùng `npm.cmd install` và `npm.cmd run dev`.)*
