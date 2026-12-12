// ==============================================================================
// Hook: Stop — Cổng kiểm soát chất lượng TypeScript (Stop Quality Gate)
// Nhiệm vụ: Khi AI chuẩn bị kết thúc lượt trả lời, nếu trong workspace đang có
//           file .ts/.tsx thay đổi và local `tsc --noEmit` phát hiện lỗi -> yêu cầu
//           AI tiếp tục sửa lỗi trước khi dừng.
// Lưu ý:
//   - Luôn kiểm tra `continuationActive` & `terminationReason` để tránh vòng lặp vô hạn.
//   - Luôn dùng binary local `node_modules/.bin/tsc` (nếu chưa cài node_modules thì bỏ qua
//     an toàn, không gọi `npx tsc` vì npx có thể tải nhầm gói `tsc@2.0.4` cũ).
// ==============================================================================
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, execSync } from 'node:child_process'

let payload = {}
try {
  const raw = fs.readFileSync(0, 'utf8')
  payload = JSON.parse(raw || '{}')
} catch {
  payload = {}
}

// [1] Tránh vòng lặp vô hạn: chỉ chạy 1 lần ở lượt kết thúc bình thường
if (payload.continuationActive || payload.terminationReason !== 'NO_TOOL_CALL') {
  process.stdout.write(JSON.stringify({ decision: 'stop' }))
  process.exit(0)
}

const projectDir = payload.cwd || process.cwd()
const tscBin = path.join(
  projectDir,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tsc.cmd' : 'tsc'
)

// [2] Nếu dự án chưa cài dependencies -> bỏ qua an toàn
if (!fs.existsSync(tscBin)) {
  process.stdout.write(JSON.stringify({ decision: 'stop' }))
  process.exit(0)
}

try {
  // [3] Kiểm tra xem có file .ts / .tsx nào đang thay đổi chưa commit không
  const changed = execSync('git status --porcelain', {
    cwd: projectDir,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  })

  if (!/\.(ts|tsx)(\r?\n|$)/m.test(changed)) {
    process.stdout.write(JSON.stringify({ decision: 'stop' }))
    process.exit(0)
  }

  // [4] Chạy local TypeScript compiler không sinh file build
  execFileSync(tscBin, ['--noEmit'], {
    cwd: projectDir,
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  process.stdout.write(JSON.stringify({ decision: 'stop' }))
} catch (err) {
  // [5] Nếu tsc báo lỗi -> cắt gọn tối đa 1500 ký tự để không làm phình context và yêu cầu AI sửa tiếp
  const rawOut = `${err?.stdout || ''}\n${err?.stderr || ''}`.trim()
  if (!rawOut) {
    process.stdout.write(JSON.stringify({ decision: 'stop' }))
    process.exit(0)
  }

  const trimmed = rawOut.slice(0, 1500)
  process.stdout.write(
    JSON.stringify({
      decision: 'continue',
      reason: `Stop Quality Gate phát hiện lỗi TypeScript (tsc --noEmit). Hãy kiểm tra và sửa triệt để trước khi kết thúc:\n\n${trimmed}`,
    })
  )
}
