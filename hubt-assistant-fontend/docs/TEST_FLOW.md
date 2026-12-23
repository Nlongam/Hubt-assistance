# Test flow

1. Start Spring Boot :8080.
2. Start React :5173.
3. Truy cập `/admin` khi chưa login -> phải redirect `/login`.
4. Login USER/CANDIDATE -> frontend báo không có quyền SYSTEM_ADMIN.
5. Login SYSTEM_ADMIN -> vào `/admin`.
6. DevTools Network kiểm tra:
   - POST `/api/v1/auth/login`
   - GET `/api/v1/auth/me` sau refresh trang
   - GET `/api/v1/admin/dashboard/overview`
   - GET `/api/v1/admin/dashboard/admission`
   - GET `/api/v1/admin/dashboard/candidates`
   - GET `/api/v1/system/health-detail`
   - GET `/api/v1/notifications`
   - GET `/api/v1/notifications/unread-count`
7. Click bell -> `/admin/notifications`.
8. Mark read -> badge giảm.
9. Mở menu Admin -> Logout -> POST `/api/v1/auth/logout`, quay về `/login`.
10. Sau logout, `/admin` phải redirect login.
