# Backend mapping

Frontend này được map theo backend HUBT Assistant đã hoàn thành.

| UI | Endpoint | Dữ liệu |
|---|---|---|
| Login | POST `/api/v1/auth/login` | JWT + roles + user |
| Khôi phục session | GET `/api/v1/auth/me` | Current user |
| Refresh JWT | POST `/api/v1/auth/refresh-token` | New access/refresh token |
| Logout | POST `/api/v1/auth/logout` | Revoke refresh token |
| KPI Dashboard | GET `/api/v1/admin/dashboard/overview` | users, candidateProfiles, majors, admissionPlans, chatSessions |
| Admission analytics | GET `/api/v1/admin/dashboard/admission` | years, rounds, methods, plans |
| Candidate analytics | GET `/api/v1/admin/dashboard/candidates` | profiles, interests, academic |
| Notification | GET `/api/v1/notifications` | notification list |
| Unread badge | GET `/api/v1/notifications/unread-count` | count |
| Read notification | PATCH `/api/v1/notifications/{id}/read` | updated notification |
| Read all | PATCH `/api/v1/notifications/read-all` | success |
| System health | GET `/api/v1/system/health-detail` | application/database/timestamp |

## Không dùng dữ liệu giả

Không còn `mockDashboard.js` và không còn `VITE_USE_MOCK`.

Nếu backend không trả dữ liệu, UI hiển thị loading / empty / error state thay vì tự chèn con số demo.
