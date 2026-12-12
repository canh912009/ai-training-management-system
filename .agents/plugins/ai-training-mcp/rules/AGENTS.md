---
description: Quy tắc riêng khi dùng MCP (GitHub) và debug E2E trong plugin ai-training-mcp
---

# Quy tắc Plugin `ai-training-mcp`

- **An toàn khi thao tác GitHub MCP**:
  - Được phép đọc Issue, PR, diff, CI checks tự do.
  - Trước khi **đăng comment review công khai**, **tạo/merge PR**, hoặc **đóng Issue** trên GitHub, LUÔN trình bày bản nháp cho người dùng duyệt trước.
- **Bảo mật Token**: Tuyệt đối không ghi GitHub PAT hay secret thật vào bất kỳ file nào nằm trong repo Git (chỉ lưu token trong `~/.gemini/config/mcp_config.json` trên máy cục bộ).
