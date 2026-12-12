# Khuôn mẫu API Route chuẩn — `ai-training-management-system`

> Tài liệu tham khảo cho skill `create-feature` (đặt dạng `.md` để không ảnh hưởng tới `tsc` / `next build`).

## Mẫu 1: Admin API (Cập nhật hàng loạt với `zod` + `getAdminFromToken` + `$transaction`)

```typescript
// [1] Bắt buộc với route đọc headers/query/DB động trong Next.js 14 App Router
export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { TrainingStatus } from '@prisma/client'
import { db } from '@/lib/db'
import { getAdminFromToken, createApiResponse } from '@/lib/auth'

// [2] Validate payload chặt chẽ bằng Zod (giới hạn số lượng tối đa tránh quá tải DB)
const bulkUpdateStatusSchema = z.object({
  ids: z
    .array(z.number().int().positive('ID phải là số nguyên dương'))
    .min(1, 'Cần chọn ít nhất 1 file audio')
    .max(100, 'Chỉ được cập nhật tối đa 100 file mỗi lần'),
  status: z.nativeEnum(TrainingStatus, {
    errorMap: () => ({ message: 'Trạng thái phải là pending, approved hoặc rejected' }),
  }),
})

export async function PATCH(request: NextRequest) {
  try {
    // [3] Xác thực & phân quyền Admin tập trung qua helper chuẩn
    const admin = await getAdminFromToken(request)
    if (!admin) {
      return NextResponse.json(
        createApiResponse(false, null, null, 'Unauthorized - Yêu cầu quyền Admin'),
        { status: 401 }
      )
    }

    // [4] Parse JSON an toàn (tránh crash 500 khi body sai cú pháp JSON)
    let rawBody: unknown
    try {
      rawBody = await request.json()
    } catch {
      return NextResponse.json(
        createApiResponse(false, null, null, 'Payload JSON không hợp lệ'),
        { status: 400 }
      )
    }

    // [5] Kiểm tra schema với safeParse
    const parsed = bulkUpdateStatusSchema.safeParse(rawBody)
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Dữ liệu đầu vào không hợp lệ'
      return NextResponse.json(
        createApiResponse(false, { issues: parsed.error.issues }, null, firstError),
        { status: 400 }
      )
    }

    const { ids, status } = parsed.data

    // [6] Bọc trong Transaction để đảm bảo tính toàn vẹn dữ liệu
    const result = await db.$transaction(async (tx) => {
      const updated = await tx.audioTrainingFile.updateMany({
        where: { id: { in: ids } },
        data: { trainingStatus: status },
      })

      return {
        requestedCount: ids.length,
        updatedCount: updated.count,
        status,
      }
    })

    // [7] Trả response chuẩn createApiResponse thống nhất toàn dự án
    return NextResponse.json(
      createApiResponse(
        true,
        result,
        `Đã cập nhật trạng thái "${status}" cho ${result.updatedCount}/${result.requestedCount} file`
      ),
      { status: 200 }
    )
  } catch (error) {
    // [8] Log chi tiết ở server, trả thông báo an toàn cho client
    console.error('[PATCH /api/admin/training-files/bulk-status] Error:', error)
    return NextResponse.json(
      createApiResponse(false, null, null, 'Lỗi hệ thống'),
      { status: 500 }
    )
  }
}
```

---

## Mẫu 2: User-Owned API (Phân trang an toàn + Chống IDOR bằng `userId: user.id`)

```typescript
export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getUserFromToken, createApiResponse } from '@/lib/auth'

// [1] Validate & kẹp giới hạn query params phân trang (chống NaN, số âm, limit quá lớn)
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
})

export async function GET(request: NextRequest) {
  try {
    // [2] Xác thực User đã đăng nhập
    const user = await getUserFromToken(request)
    if (!user) {
      return NextResponse.json(
        createApiResponse(false, null, null, 'Unauthorized'),
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const parsedQuery = listQuerySchema.safeParse({
      page: searchParams.get('page') ?? undefined,
      limit: searchParams.get('limit') ?? undefined,
    })

    if (!parsedQuery.success) {
      return NextResponse.json(
        createApiResponse(false, null, null, 'Tham số phân trang không hợp lệ'),
        { status: 400 }
      )
    }

    const { page, limit } = parsedQuery.data
    const skip = (page - 1) * limit

    // [3] Bắt buộc lọc theo userId: user.id để user chỉ thấy dữ liệu của chính mình (chống IDOR)
    const where = { userId: user.id }

    const [items, total] = await Promise.all([
      db.audioTrainingFile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.audioTrainingFile.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json(
      createApiResponse(true, {
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
      }),
      { status: 200 }
    )
  } catch (error) {
    console.error('[GET /api/training/my-files] Error:', error)
    return NextResponse.json(
      createApiResponse(false, null, null, 'Lỗi hệ thống'),
      { status: 500 }
    )
  }
}
```
