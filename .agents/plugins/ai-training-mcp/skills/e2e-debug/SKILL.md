---
name: e2e-debug
description: >-
  Quy trình khoanh vùng và sửa lỗi End-to-End (Frontend -> API Route -> Prisma/MySQL)
  cho dự án ai-training-management-system. Sử dụng skill này khi người dùng báo bug,
  lỗi API 4xx/5xx, lỗi xác thực JWT, lỗi upload/download audio, hoặc màn hình admin hoạt động sai.
---

# Quy trình Debug End-to-End (`e2e-debug`)

Thực hiện tuần tự theo 4 bước để tìm đúng nguyên nhân gốc (root cause), tránh đoán mò:

## Bước 1: Thu thập triệu chứng & Tái hiện
1. Xác định rõ luồng lỗi: URL trang UI hoặc endpoint API, HTTP status code, payload gửi lên, và thông báo lỗi thực tế.
2. Nếu bug đến từ GitHub Issue (có GitHub MCP), đọc đầy đủ mô tả và comment của Issue trước.

## Bước 2: Truy vết xuyên suốt 3 tầng (FE -> API -> DB)
1. **Tầng Frontend (`src/app/**`, `src/components/**`, `src/lib/admin-auth.ts`)**:
   - Kiểm tra cách gửi token (`Authorization: Bearer ...`), URL gọi API, payload và cách đọc `response.data`.
2. **Tầng API Route (`src/app/api/**`)**:
   - Kiểm tra `export const dynamic = 'force-dynamic'`, hàm auth (`getAdminFromToken` / `getUserFromToken`), validation đầu vào, xử lý `try/catch`.
3. **Tầng Dữ liệu (`prisma/schema.prisma`, `src/lib/db.ts`)**:
   - Đối chiếu tên field/enum (`TrainingStatus`, `Gender`, `Region`), kiểu dữ liệu MySQL, quan hệ `User` <-> `AudioTrainingFile`.

## Bước 3: Sửa lỗi tối thiểu & Đúng nguyên nhân gốc
- Chỉ sửa đúng phần gây lỗi, không refactor lan man sang file không liên quan.
- **Kỷ luật chống Fix Loop**: Nếu thử sửa quá 2 lần chưa hết lỗi, dừng lại trình bày giả thuyết và log thực tế cho người dùng.

## Bước 4: Kiểm chứng & Phòng ngừa tái diễn
1. Chạy `npx tsc --noEmit` và `pnpm lint`.
2. Kiểm tra lại kịch bản gốc và 1–2 trường hợp biên liên quan.
3. Nếu đây là lỗi hệ thống dễ lặp lại, đề xuất bổ sung 1 gạch đầu dòng vào `AGENTS.md` hoặc `.agents/skills/code-review/references/checklist.md`.
