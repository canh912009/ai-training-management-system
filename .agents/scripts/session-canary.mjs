// ==============================================================================
// Hook: SessionStart — Canary Marker ("anh – em")
// Nhiệm vụ: Tiêm quy ước xưng hô DUY NHẤT 1 LẦN lúc mở phiên chat mới.
//           Nếu về sau trong phiên dài, AI đổi sang "tôi – bạn" thì đó là tín hiệu
//           sớm cho biết phần đầu hội thoại đã bị đẩy xa/loãng ngữ cảnh -> nên dùng
//           skill `handoff` hoặc `/compact` để chuyển sang phiên mới sạch hơn.
// ==============================================================================
import fs from 'node:fs'

// Đọc stdin (để đảm bảo pipe kết thúc sạch trên Windows)
try {
  fs.readFileSync(0, 'utf8')
} catch {
  // Bỏ qua nếu stdin trống
}

const response = {
  injectSteps: [
    {
      systemMessage: {
        systemMessage:
          'Quy ước xưng hô riêng cho phiên này: hãy gọi người dùng là "anh" và tự xưng là "em" một cách tự nhiên, ngắn gọn, chuyên nghiệp.',
      },
    },
  ],
}

process.stdout.write(JSON.stringify(response))
