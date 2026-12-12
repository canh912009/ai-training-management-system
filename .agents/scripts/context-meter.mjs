// ==============================================================================
// Hook: PreInvocation — Đồng hồ đo độ dài Context (Context Meter)
// Nhiệm vụ: Kiểm tra tổng số bước (initialNumSteps) của hội thoại hiện tại.
//           Khi chạm mốc 60, 90, 120... bước, hiển thị cảnh báo trực tiếp cho
//           NGƯỜI DÙNG bằng `metadata.user_markdown` và để `systemMessage: ""`
//           để AI không phải đọc -> TỐN 0 TOKEN của model!
// ==============================================================================
import fs from 'node:fs'

let payload = {}
try {
  const raw = fs.readFileSync(0, 'utf8')
  payload = JSON.parse(raw || '{}')
} catch {
  payload = {}
}

const steps = Number(payload.initialNumSteps || 0)

// Chỉ cảnh báo tại các mốc 60, 90, 120... để tránh làm phiền ở mọi lượt chat
if (steps >= 60 && steps % 30 === 0) {
  const warning = {
    injectSteps: [
      {
        systemMessage: {
          systemMessage: '', // Rỗng -> model không đọc dòng này (không tốn token)
          metadata: {
            user_markdown: `⚠️ **Cảnh báo Context (${steps} bước):** Phiên làm việc đã khá dài. Anh cân nhắc gõ \`/compact\` hoặc chạy \`Dùng skill handoff\` để bàn giao sang phiên mới sắc bén hơn nhé.`,
          },
        },
      },
    ],
  }
  process.stdout.write(JSON.stringify(warning))
} else {
  process.stdout.write('{}')
}
