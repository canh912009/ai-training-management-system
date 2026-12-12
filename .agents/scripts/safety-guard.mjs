// ==============================================================================
// Hook: PreToolUse — Hàng rào an toàn (Safety Guard)
// Nhiệm vụ:
//   1. Chặn cứng (deny) các lệnh có nguy cơ phá DB MySQL hoặc mất lịch sử Git.
//   2. Bắt buộc hỏi xác nhận (force_ask) với lệnh đổi schema DB.
//   3. Chặn AI tự ý ghi đè file bí mật (.env thật), vẫn cho phép sửa .env.example.
// Lưu ý: Với thao tác bình thường, trả "ask" (tôn trọng cache/quyền hệ thống của user,
//        không dùng "allow" để tránh vô tình bỏ qua cơ chế xin phép của Antigravity).
// ==============================================================================
import fs from 'node:fs'

let payload = {}
try {
  const raw = fs.readFileSync(0, 'utf8')
  payload = JSON.parse(raw || '{}')
} catch {
  payload = {}
}

const toolName = String(payload?.toolCall?.name || '')
const toolArgs = payload?.toolCall?.args || {}

function respond(decision, reason = '') {
  const out = reason ? { decision, reason } : { decision }
  process.stdout.write(JSON.stringify(out))
  process.exit(0)
}

// [1] Kiểm tra lệnh Terminal nguy hiểm
if (toolName === 'run_command') {
  const cmd = String(toolArgs.CommandLine || '')

  const hardBlockedPatterns = [
    { regex: /prisma\s+db\s+push\s+.*--force-reset/i, label: 'prisma db push --force-reset' },
    { regex: /prisma\s+migrate\s+reset/i, label: 'prisma migrate reset' },
    { regex: /\bDROP\s+(DATABASE|TABLE)\b/i, label: 'SQL DROP DATABASE/TABLE' },
    { regex: /git\s+push\s+.*(--force\b|-f\b)/i, label: 'git push --force' },
  ]

  for (const rule of hardBlockedPatterns) {
    if (rule.regex.test(cmd)) {
      respond(
        'deny',
        `[Safety Guard] Đã chặn lệnh nguy hiểm (${rule.label}). Hãy thao tác an toàn hoặc tự chạy thủ công nếu thật sự cần.`
      )
    }
  }

  // Lệnh thay đổi cấu trúc DB thật -> luôn bật hộp thoại xác nhận
  if (/prisma\s+db\s+push|prisma\s+migrate\s+deploy/i.test(cmd)) {
    respond(
      'force_ask',
      '[Safety Guard] Lệnh này tác động trực tiếp đến cấu trúc Database MySQL. Vui lòng kiểm tra kỹ trước khi cho phép.'
    )
  }
}

// [2] Chặn AI tự sửa file .env thật (nhưng vẫn cho sửa .env.example)
if (toolName === 'edit_file' || toolName === 'write_file') {
  const targetPath = String(toolArgs.Path || '')
  if (/(^|[\\/])\.env(\.local|\.development|\.production)?$/i.test(targetPath)) {
    respond(
      'deny',
      '[Safety Guard] Không cho phép AI tự sửa file .env chứa biến môi trường/mật khẩu thật. Hãy cập nhật .env.example và hướng dẫn người dùng tự sửa .env.'
    )
  }
}

// [3] Các thao tác bình thường -> tuân theo cấu hình quyền hiện tại của người dùng
respond('ask')
