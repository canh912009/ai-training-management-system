---
name: handoff
description: >-
  Tóm tắt ngắn gọn và chính xác trạng thái công việc hiện tại để bàn giao sạch ngữ cảnh
  sang một phiên chat mới. Sử dụng skill này khi hội thoại đã dài, agent có dấu hiệu
  loãng ngữ cảnh (ví dụ quên cách xưng hô), hoặc người dùng yêu cầu handoff / tóm tắt chuyển phiên.
---

# Quy trình Bàn giao Phiên làm việc (`handoff`)

Thực hiện đúng 3 bước sau để tạo bản bàn giao ngắn gọn, chính xác theo trạng thái thực tế của repo:

## Bước 1: Kiểm tra trạng thái thực tế bằng Git
Chạy nhanh 2 lệnh sau để không dựa vào trí nhớ bị loãng:
- `git status --short`
- `git diff --stat`

## Bước 2: Tổng hợp Bản Bàn Giao (dạng sẵn sàng copy-paste)
Xuất **đúng 1 khối Markdown rõ ràng** gồm 5 mục ngắn gọn:
1. **Mục tiêu gốc**: Tính năng/bug đang giải quyết và phạm vi đã chốt.
2. **Đã hoàn thành & Quyết định kỹ thuật**: Những gì đã làm xong, kèm lý do chọn phương án (để phiên mới không đảo ngược quyết định).
3. **Danh sách file đang thay đổi**: Lấy chính xác từ `git status --short`.
4. **Những hướng đã thử nhưng thất bại** *(nếu có)*: Ghi rõ lỗi gặp phải để phiên mới không lặp lại vết xe đổ.
5. **Bước tiếp theo ngay lập tức**: 1–3 đầu việc cụ thể cần làm tiếp ngay khi mở phiên mới.

## Bước 3: Kiểm tra gọn nhẹ
- Giữ toàn bộ bản bàn giao dưới **40 dòng** để phiên mới có ngữ cảnh sạch nhất.
- Không sửa thêm file code nào trong bước handoff này.
