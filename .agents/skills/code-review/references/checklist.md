# Checklist Review Code — `ai-training-management-system`

> File tham chiếu chi tiết của skill `code-review`. Đối chiếu từng mục với code trong phạm vi review.

## 1. Bảo mật & Phân quyền (Security & Auth)
- [ ] **Không hardcode secret**: Không dùng fallback secret (như `process.env.JWT_SECRET || 'fallback-secret'` — hiện là điểm yếu cần lưu ý ở `src/lib/auth.ts`).
- [ ] **Đúng helper xác thực**:
  - API `/api/admin/**` phải gọi `getAdminFromToken(request)`.
  - API `/api/user/**` và `/api/training/**` phải gọi `getUserFromToken(request)`.
- [ ] **Kiểm tra quyền sở hữu (IDOR)**: User thường chỉ được xem/sửa/xóa bản ghi `AudioTrainingFile` thuộc về chính mình (`where: { id, userId: user.id }`), không thể truyền ID người khác để thao tác trái phép.
- [ ] **Cấm lộ dữ liệu nhạy cảm**: Mọi truy vấn `db.user.*` phải dùng `select` tường minh và TUYỆT ĐỐI không chọn `password`.
- [ ] **Upload / Download an toàn**: Chống Path Traversal (`../`, đường dẫn tuyệt đối giả mạo), kiểm tra MIME type và kích thước file tối đa.
- [ ] **Không lộ stack trace**: `catch (error)` log chi tiết ở server (`console.error`), nhưng chỉ trả thông điệp lỗi an toàn ra client.

## 2. Dữ liệu & Prisma MySQL
- [ ] **Validate chặt bằng `zod`**: Mọi `request.json()` và `searchParams` phải qua `zod.safeParse(...)`; xử lý cả trường hợp JSON body lỗi cú pháp (trả `400`, không crash `500`).
- [ ] **Phân trang an toàn**: Không dùng `parseInt` trần không check `NaN`; kẹp chặt `page >= 1`, `1 <= limit <= 100`.
- [ ] **Không N+1 Query**: Không `await db.*` bên trong vòng lặp `for` / `map` nếu có thể gộp bằng `in`, `include`, `select`, hoặc `Promise.all`.
- [ ] **Transaction & Race Condition**: Các thao tác ghi nhiều bảng hoặc cập nhật hàng loạt dùng `db.$transaction(...)`; kiểm tra nguy cơ 2 request chạy đồng thời ghi đè trạng thái.

## 3. Chuẩn Next.js 14, TypeScript & UI
- [ ] **Dynamic Route**: Route đọc `headers` / `url` / DB động có `export const dynamic = 'force-dynamic'`.
- [ ] **Format Response thống nhất**: Mọi nhánh trả về dùng `createApiResponse(success, data, message, error)`.
- [ ] **Type Safety**: Không lạm dụng `any` hoặc ép kiểu `as ...` không kiểm chứng.
- [ ] **UI Admin & UX**:
  - Trang admin bảo vệ bởi `useAdminAuth()`.
  - Tái sử dụng component ở `src/components/ui/`.
  - Chặn double-submit (disable nút trong lúc `isSubmitting = true`).
  - Xử lý đủ `loading`, `error`, `empty state`; dependency của `useEffect`/`useCallback` đầy đủ.

## 4. Vệ sinh mã nguồn (Maintainability)
- [ ] Không tồn tại file backup rác (`*.ts~`, `*.tsx~`).
- [ ] Không để `console.log` debug in token, mật khẩu hoặc dữ liệu cá nhân.
- [ ] Code rõ ràng, tách helper hợp lý nếu handler quá dài (> 120 dòng).
