---
description: Quy chuẩn kỹ thuật cốt lõi và kỷ luật giữ Context cho dự án AI Training Management System
---

# Quy chuẩn dự án `ai-training-management-system`

## 1. Stack & Công cụ bắt buộc
- **Framework**: Next.js 14 (App Router), React 18, TypeScript (`strict: true`).
- **ORM & Database**: Prisma 5 + MySQL (`prisma/schema.prisma`), singleton client tại `src/lib/db.ts` (`db`).
- **UI**: TailwindCSS + Radix UI components tại `src/components/ui/`.
- **Package manager**: **LUÔN dùng `pnpm`** (không dùng `npm install` hay `yarn`).
- **Validation**: Luôn dùng `zod` để validate request body và query params cho mọi API mới/chỉnh sửa.

## 2. Quy ước Backend API (`src/app/api/**`)
1. Mọi route đọc `request.headers`, `request.url` hoặc query DB động PHẢI khai báo `export const dynamic = 'force-dynamic'` ở đầu file.
2. Mọi response API PHẢI dùng helper chuẩn `createApiResponse(success, data, message, error)` từ `@/lib/auth`.
3. **Phân quyền nhất quán**:
   - Route `/api/admin/**`: PHẢI xác thực bằng `getAdminFromToken(request)` (không tự viết lại check `isAdmin`).
   - Route `/api/user/**`, `/api/training/**`: PHẢI xác thực bằng `getUserFromToken(request)` và kiểm tra quyền sở hữu dữ liệu (`userId: user.id`).
4. **Bảo mật dữ liệu**:
   - **CẤM** trả về trường `password` trong mọi truy vấn `db.user.*` — luôn dùng `select` tường minh.
   - **CẤM** hardcode secret fallback (như `JWT_SECRET || 'fallback-secret'`) trong code mới.
   - Chống Path Traversal (`../`) ở mọi thao tác đọc/ghi/download file.
5. **Phân trang & Transaction**:
   - Mọi tham số phân trang phải kẹp giới hạn an toàn: `page >= 1`, `1 <= limit <= 100`.
   - Thao tác ghi nhiều bảng hoặc cập nhật hàng loạt phải bọc trong `db.$transaction(...)`.

## 3. Quy ước Frontend (`src/app/**`, `src/components/**`)
- Tái sử dụng component trong `src/components/ui/` trước khi tạo component mới.
- Trang Admin phải bảo vệ bằng `useAdminAuth()` từ `@/lib/admin-auth`.
- Luôn xử lý đủ 4 trạng thái UI: `loading`, `error`, `empty`, và `success` (tránh double-submit khi gọi API).

## 4. Kỷ luật giữ Context & Chất lượng
- **Chống Fix Loop**: Nếu sửa cùng một lỗi quá **2 lần liên tiếp** vẫn thất bại, PHẢI dừng lại, tóm tắt 2 hướng đã thử vì sao chưa được, và đề xuất hướng khác hoặc hỏi người dùng trước khi tiếp tục.
- **Giữ phạm vi (Scope)**: Không tự ý refactor file ngoài phạm vi yêu cầu. Cuối mỗi lượt chỉnh sửa code, ghi ngắn gọn 1 dòng: `[Phạm vi: <tên tính năng/task đang làm>]`.
- **Chống rác log**: Khi chạy lệnh kiểm tra (`tsc`, `lint`, test), chỉ trích xuất phần lỗi cốt lõi (tối đa ~30 dòng), không dump log dài không cần thiết.
- **Vệ sinh repo**: Không tạo hoặc giữ file backup editor kết thúc bằng `~` (`*.ts~`, `*.tsx~`).

## 5. Kiểm chứng bắt buộc trước khi kết thúc
- Sau khi sửa TypeScript/Next.js: chạy `npx tsc --noEmit` và `pnpm lint`.
- Sau khi sửa `prisma/schema.prisma`: chạy `pnpm db:generate` (CHỈ chạy `db:migrate` / `db:push` khi người dùng xác nhận).
