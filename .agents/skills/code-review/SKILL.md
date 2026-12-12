---
name: code-review
description: >-
  Review code chuyên sâu cho dự án ai-training-management-system (Next.js 14, TypeScript,
  Prisma MySQL). Sử dụng skill này khi người dùng yêu cầu review code, kiểm tra một tính năng
  vừa tạo, đánh giá git diff/PR, hoặc rà soát bảo mật và chất lượng trước khi merge.
---

# Quy trình Review Code chuẩn dự án (`code-review`)

Skill này cung cấp quy trình và bộ tiêu chuẩn nền (baseline). **Mọi phạm vi cụ thể hoặc tiêu chí
mong muốn bổ sung do người dùng nêu trong câu lệnh luôn được ưu tiên kiểm tra sâu nhất.**

## Bước 1: Xác định phạm vi & Yêu cầu bổ sung của người dùng
1. **Ưu tiên yêu cầu riêng trong prompt**: Ghi nhận rõ tính năng cụ thể và các điểm người dùng muốn soi kỹ (ví dụ: race condition, phân quyền sở hữu, hiệu năng query, UI double-submit...).
2. **Xác định danh sách file cần đọc**:
   - Nếu người dùng chỉ định tên tính năng/thư mục/file -> tìm và đọc đầy đủ toàn bộ file liên quan (API route, UI page, component, types, Prisma schema).
   - Nếu người dùng không chỉ định cụ thể -> chạy `git status --short` và `git diff` (hoặc `git diff main...HEAD`) để lấy các file đang thay đổi.
   - Nếu review PR trên GitHub và đã bật GitHub MCP -> dùng MCP tool đọc danh sách file và diff của PR.

## Bước 2: Chạy kiểm tra tự động sơ bộ (Pre-check)
Chạy script PowerShell kiểm tra nhanh (quét file rác `*~`, pattern bảo mật cơ bản, `tsc --noEmit`, `pnpm lint`):
- Script: [precheck.ps1](./scripts/precheck.ps1)
- Lệnh chạy:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .agents/skills/code-review/scripts/precheck.ps1
  ```
- Nếu người dùng chỉ định review một tính năng hẹp và không cần chạy toàn repo, vẫn nên kiểm tra lỗi type/lint liên quan đến các file trong phạm vi review.

## Bước 3: Review chuyên sâu theo Checklist dự án + Yêu cầu riêng
Đọc bộ tiêu chuẩn chi tiết tại [checklist.md](./references/checklist.md) (Progressive Disclosure: chỉ mở khi thực sự chạy review).
Đánh giá đủ 5 nhóm:
1. **Yêu cầu riêng của người dùng** (nếu có nêu trong câu lệnh).
2. **Bảo mật & Phân quyền** (JWT, `getAdminFromToken` / `getUserFromToken`, quyền sở hữu dữ liệu, cấm lộ `password`, Path Traversal).
3. **Prisma & Hiệu năng MySQL** (`zod` validation, giới hạn `page`/`limit`, N+1 query, `db.$transaction`).
4. **Chuẩn Next.js 14, TypeScript & UI** (`force-dynamic`, `createApiResponse`, tránh `any`, tránh double-submit & lỗi React hooks).
5. **Khả năng bảo trì** (file rác `*~`, `console.log` chứa dữ liệu nhạy cảm, xử lý lỗi rõ ràng).

## Bước 4: Xuất báo cáo Review chuẩn hóa
- Không tự ý sửa code nếu người dùng chỉ yêu cầu review (trừ khi người dùng bảo "review và sửa luôn").
- Phân loại phát hiện thành 3 mức, **bắt buộc ghi rõ file + số dòng + lý do + cách sửa cụ thể**:
  - 🔴 **Critical (Bắt buộc sửa trước khi merge)**: Lỗ hổng bảo mật, sai phân quyền, mất dữ liệu, crash runtime.
  - 🟡 **Warning (Nên sửa)**: Thiếu validate `zod`, hiệu năng kém, lệch convention dự án, thiếu xử lý edge case UI.
  - 🔵 **Suggestion (Gợi ý cải thiện)**: Refactor dễ đọc hơn, tối ưu nhỏ.
- Kết thúc bằng kết luận rõ ràng: **APPROVE**, **APPROVE WITH COMMENTS**, hoặc **REQUEST CHANGES**.
