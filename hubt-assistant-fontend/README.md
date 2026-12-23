# HUBT Assistant — Admin Dashboard ReactJS (Backend Connected)

Bản này đã bỏ hoàn toàn dữ liệu demo/fix cứng trong Dashboard và nối với backend Spring Boot hiện có.

## 1. Backend API đang dùng

### Authentication
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh-token`
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`
- `POST /api/v1/auth/forgot-password`

Login response backend của dự án:
- `userId`
- `fullName`
- `email`
- `roles`
- `accessToken`
- `refreshToken`
- `tokenType`
- `expiresIn`

Frontend chỉ cho vào Admin Dashboard khi `roles` chứa `SYSTEM_ADMIN`.

### Dashboard Phase 8
- `GET /api/v1/admin/dashboard/overview`
- `GET /api/v1/admin/dashboard/admission`
- `GET /api/v1/admin/dashboard/candidates`

### Notification Phase 9
- `GET /api/v1/notifications`
- `GET /api/v1/notifications/unread-count`
- `PATCH /api/v1/notifications/{id}/read`
- `PATCH /api/v1/notifications/read-all`

### Phase 10
- `GET /api/v1/system/health-detail`

## 2. Chạy project

Terminal 1 — backend:

```bash
cd hubt-assistant-backend
mvn spring-boot:run
```

Backend: `http://localhost:8080`

Terminal 2 — frontend:

```bash
cd HUBT_Admin_Dashboard_React_Backend_Connected
npm install
npm run dev
```

Frontend: `http://localhost:5173`

Vite proxy `/api` -> `http://localhost:8080`, nên khi dev không cần hard-code token hay base URL.

## 3. Đăng nhập

Mở:

`http://localhost:5173/login`

Dùng tài khoản thật trong PostgreSQL có role `SYSTEM_ADMIN`.

Không cần copy token từ Postman. Frontend tự:
1. Login.
2. Lưu access token + refresh token.
3. Gắn `Authorization: Bearer ...` vào request.
4. Khi access token hết hạn, gọi refresh-token và retry request.
5. Logout gọi backend và xóa session.

## 4. Dashboard không còn mock

Dashboard hiện hiển thị dữ liệu thật từ các API Phase 8–10.

Lưu ý: backend Phase 8 hiện chỉ cung cấp số đếm tổng hợp, chưa có API `trend 6 tháng`, `top ngành được quan tâm`, hoặc `recent activities`. Vì vậy bản này KHÔNG bịa số liệu giống ảnh demo. Ba panel giữa được thiết kế lại nhưng vẫn giữ đúng UI/UX của mẫu:
- Quy mô dữ liệu hệ thống — từ `/overview`
- Cấu trúc dữ liệu tuyển sinh — từ `/admission`
- Dữ liệu cá nhân hóa thí sinh — từ `/candidates`

Khi backend bổ sung API analytics theo thời gian/top ngành, chỉ cần thay datasource của component tương ứng.

## 5. File quan trọng

- `src/context/AuthContext.jsx`: auth state + role SYSTEM_ADMIN
- `src/services/apiClient.js`: JWT interceptor + refresh token
- `src/services/authApi.js`: login/me/logout
- `src/services/adminDashboardApi.js`: Phase 8–10 APIs
- `src/components/auth/ProtectedRoute.jsx`: route guard
- `src/pages/LoginPage.jsx`: UI login
- `src/pages/DashboardPage.jsx`: dashboard dữ liệu thật
- `src/pages/NotificationsPage.jsx`: list/read/read-all thật
- `src/pages/SystemPage.jsx`: health check thật

## 6. Nếu login bị CORS

Bản dev dùng Vite proxy nên request từ React đi `/api/...` và được proxy sang Spring Boot. Không cần bật CORS chỉ để chạy local.

Nếu deploy frontend khác domain backend, lúc đó cấu hình CORS ở Spring Security và đặt `VITE_API_BASE_URL=https://backend-domain`.
