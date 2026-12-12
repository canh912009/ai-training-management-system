---
name: create-feature
description: >-
  Quy trình chuẩn từng bước để phát triển một tính năng mới bất kỳ (Fullstack, Backend API,
  Frontend UI hoặc cập nhật Database Schema) trong dự án ai-training-management-system
  (Next.js 14 App Router, TypeScript, Prisma MySQL). Sử dụng skill này khi người dùng yêu cầu
  tạo mới, xây dựng hoặc mở rộng một chức năng/feature trong dự án.
---

# Quy trình Phát triển Tính năng Mới (`create-feature`)

Skill này cung cấp khung kỹ thuật chuẩn cho dự án. **Mọi yêu cầu nghiệp vụ chi tiết, edge case,
ràng buộc riêng do người dùng nêu trong câu lệnh luôn được ưu tiên thực hiện đầy đủ.**

## Bước 1: Phân tích yêu cầu & Xác định phạm vi (Scope)
1. Đọc kỹ toàn bộ yêu cầu chi tiết của người dùng. Nếu có điểm nghiệp vụ/DB còn mơ hồ dễ làm sai hướng, hỏi ngắn gọn tối đa 2–3 câu để chốt trước khi viết code.
2. Xác định rõ tính năng thuộc nhóm nào để chọn đúng lớp xác thực:
   - **Admin (`/api/admin/**`, `/admin/**`)**: Xác thực BE bằng `getAdminFromToken(request)`, bảo vệ FE bằng `useAdminAuth()`.
   - **User đã đăng nhập (`/api/user/**`, `/api/training/**`)**: Xác thực BE bằng `getUserFromToken(request)` và **luôn kiểm tra quyền sở hữu dữ liệu** (`userId: user.id`).
   - **Public (`/api/auth/**`...)**: Không yêu cầu token nhưng bắt buộc validate input chặt bằng `zod`.
3. Đọc `prisma/schema.prisma`, `src/types/index.ts`, và 1–2 file tương tự gần nhất trong `src/` để bám sát style hiện tại.

## Bước 2: Database Schema & Types (Nếu tính năng cần)
1. Nếu cần thêm bảng/cột/enum mới vào `prisma/schema.prisma`:
   - Đặt tên cột DB theo `@map("snake_case")` giống các model hiện có (`User`, `AudioTrainingFile`).
   - Chạy `pnpm db:generate` để cập nhật Prisma Client.
   - **KHÔNG** tự ý chạy `pnpm db:push` hay `pnpm db:migrate` khi chưa có xác nhận của người dùng.
2. Cập nhật Request/Response interface và Enum liên quan trong `src/types/index.ts`.

## Bước 3: Xây dựng Backend API (`src/app/api/.../route.ts`) — Nếu có BE
Tham khảo khuôn mẫu có chú thích chi tiết cho cả Admin API và User API tại [route-template.md](./examples/route-template.md).
Bắt buộc đảm bảo:
1. `export const dynamic = 'force-dynamic'` ở dòng 1 cho mọi route đọc header/query/DB động.
2. Kiểm tra Auth & phân quyền đúng nhóm đã xác định ở Bước 1 (trả `401`/`403` rõ ràng).
3. Parse JSON body an toàn (`try/catch`) và validate mọi body/query bằng `zod.safeParse(...)` (trả `400` kèm thông điệp rõ nếu sai).
4. Không bao giờ trả trường `password` trong truy vấn `db.user.*` (luôn dùng `select`).
5. Mọi phân trang phải kẹp giới hạn: `page >= 1`, `1 <= limit <= 100`.
6. Dùng `db.$transaction(...)` nếu ghi nhiều bảng hoặc cập nhật hàng loạt.
7. Mọi nhánh trả về bọc trong `createApiResponse(success, data, message, error)`.

## Bước 4: Xây dựng Giao diện Frontend (`src/app/...`, `src/components/...`) — Nếu có UI
1. Tái sử dụng component có sẵn trong `src/components/ui/` (Button, Card, Table, Dialog, Badge, Toast, Select, Input, Label, Alert, Tabs...).
2. Xử lý đủ 4 trạng thái: `loading`, `error` (thông báo rõ), `empty state`, và `success`.
3. Chặn double-submit (disable nút submit trong khi request đang chạy).
4. Nếu tạo trang mới trong khu vực Admin, cập nhật menu điều hướng tại `src/components/admin/sidebar.tsx`.

## Bước 5: Tự kiểm chứng & Bàn giao
1. Chạy `npx tsc --noEmit` — bắt buộc pass 0 lỗi.
2. Chạy `pnpm lint` — không phát sinh lỗi mới.
3. Trình bày gọn gàng:
   - Danh sách file đã tạo/chỉnh sửa (kèm link).
   - API contract (method, URL, body/query, response mẫu).
   - Gợi ý chạy skill `code-review` (tốt nhất ở một phiên mới) để kiểm tra chéo khách quan.
