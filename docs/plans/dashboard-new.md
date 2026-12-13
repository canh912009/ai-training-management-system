# Kế hoạch triển khai: Trang `/admin/dashboard-new`

> **Trạng thái**: Đã duyệt kế hoạch — Đã hoàn tất phần nền tảng trên nhánh `feat/dashboard-new`
> **Phạm vi**: Xây dựng dashboard quản trị trực quan bằng Recharts chạy song song với `/admin/dashboard` cũ.

---

## 1. Checklist tiến độ

- [x] **Chuẩn bị & Nền tảng**: Duyệt kế hoạch, tạo nhánh `feat/dashboard-new` từ `main`, tạo Jira tasks, thêm types vào `src/types/index.ts`, cài `recharts`
- [x] **Task 1 (`SCRUM-9`) — Backend API**: Xây dựng `GET /api/admin/dashboard-new` ([SCRUM-9](https://nguyencanhvnu.atlassian.net/browse/SCRUM-9))
- [x] **Task 2 (`SCRUM-10`) — Chart Components**: Tạo bộ component biểu đồ & bảng trong `src/components/admin/dashboard-new/*` ([SCRUM-10](https://nguyencanhvnu.atlassian.net/browse/SCRUM-10))
- [ ] **Task 3 (`SCRUM-11`) — Page Integration & Sidebar**: Xây dựng trang `src/app/admin/dashboard-new/page.tsx` và gắn mục **"Dashboard mới"** vào `src/components/admin/sidebar.tsx` ([SCRUM-11](https://nguyencanhvnu.atlassian.net/browse/SCRUM-11))
- [ ] **Kiểm chứng cuối**: Chạy `npx tsc --noEmit`, `pnpm lint`, kiểm thử thủ công đầy đủ các bộ lọc và trạng thái UI (`loading`, `error`, `empty`, `success`)

## 2. Ghi chú phát sinh

> Cập nhật mục này trong các phiên triển khai sau nếu có thay đổi phạm vi, bug, quyết định kỹ thuật hoặc lưu ý môi trường.

- **2026-12-13 (Nền tảng)**: Đã tạo nhánh `feat/dashboard-new` từ `main`, tạo 3 Jira tasks (`SCRUM-9`, `SCRUM-10`, `SCRUM-11`), bổ sung sẵn shared types vào `src/types/index.ts` và cài sẵn `recharts` qua `pnpm`. Do đó Task 1 chỉ cần tạo mới `src/app/api/admin/dashboard-new/route.ts` và Task 2 chỉ cần tạo mới các file trong `src/components/admin/dashboard-new/*`.
- **2026-12-13 (Git)**: File `.gitignore` có chỉnh sửa cục bộ từ trước trên `main` (ignore `.agents/plugins/ai-training-mcp/mcp_config.json`), giữ nguyên unstaged để tránh gom nhầm vào commit tính năng.

---

## 3. Bối cảnh & Quyết định thiết kế đã chốt

Dựa trên `prisma/schema.prisma` (2 bảng `User` và `AudioTrainingFile`; chưa có cột `duration`/`fileSize`) và phiên chốt yêu cầu:

1. **KPI & Biểu đồ (Toàn diện Vận hành + Nhân khẩu học)**:
   - **6 KPI Cards** (kèm `% tăng trưởng` so với kỳ liền trước khi lọc `7d/30d/90d`): Tổng người dùng (+ user mới trong kỳ), Tổng file audio, Tỷ lệ duyệt (`Approved / Total`), File chờ duyệt (`Pending`), Upload hôm nay, File bị từ chối (`Rejected`).
   - **Biểu đồ xu hướng (Area/Line Chart)**: Upload / Đã duyệt / Từ chối theo thời gian (gom theo ngày cho `7d/30d`, theo tuần cho `90d`, theo tháng cho `all`).
   - **Biểu đồ trạng thái (Donut Chart)**: Tỷ lệ `Pending` / `Approved` / `Rejected`.
   - **Biểu đồ nhân khẩu học (2 Bar Charts)**: Phân bố người dùng theo **Khu vực** (`Bắc / Trung / Nam / Chưa rõ`) và theo **Giới tính / Nhóm tuổi** (`<18`, `18-25`, `26-35`, `36-50`, `>50`, `Chưa rõ`).
   - **2 Bảng thao tác nhanh**:
     - **Top người dùng đóng góp** (tối đa 8 user, sắp xếp theo số file giảm dần).
     - **File chờ duyệt gần nhất** (tối đa 8 file mới nhất, **chỉ xem + nút điều hướng sang `/admin/training`** để admin nghe audio trước khi quyết định, tránh duyệt nhầm).
2. **Bộ lọc đồng bộ toàn trang**:
   - Thời gian: `7d` (7 ngày) | `30d` (30 ngày — mặc định) | `90d` (90 ngày) | `all` (Tất cả).
   - Trạng thái: `all` | `pending` | `approved` | `rejected`.
   - Khu vực: `all` | `N` (Bắc) | `M` (Trung) | `S` (Nam).
   - Nút **Làm mới** (khóa khi đang fetch để tránh double-submit).
3. **Thư viện biểu đồ**: **Recharts** (cài qua `pnpm add recharts`), tương thích React 18.2 + Next.js 14.1 + Tailwind 3.4 + Radix UI.
4. **Chiến lược điều hướng**: Giữ nguyên `/admin/dashboard` và `/api/admin/dashboard` cũ, chạy song song `/admin/dashboard-new` và thêm mục **"Dashboard mới"** trong `AdminSidebar`.

```mermaid
flowchart LR
    UI["/admin/dashboard-new\n(page.tsx + Filters)"] -->|GET + Bearer JWT\nrange, status, region| API["/api/admin/dashboard-new\n(Zod + getAdminFromToken)"]
    API -->|Prisma parallel queries\nselect tường minh| DB[(MySQL\nusers + audio_training_files)]
    API -->|DashboardNewData JSON| UI
    UI --> C1["KpiCards"]
    UI --> C2["UploadTrendChart (Recharts Area)"]
    UI --> C3["StatusDonutChart (Recharts Pie)"]
    UI --> C4["DemographicsCharts (Recharts Bar)"]
    UI --> C5["ActivityTables (Top Users + Pending -> /admin/training)"]
```

---

## 4. API Contract & TypeScript Types

### 4.1. Endpoint Specification

- **Method & URL**: `GET /api/admin/dashboard-new`
- **Directive bắt buộc**: `export const dynamic = 'force-dynamic'`
- **Authentication**: Header `Authorization: Bearer <adminToken>` → xác thực bằng `getAdminFromToken(request)` từ `@/lib/auth`.
  - Thiếu/sai token hoặc không phải Admin → HTTP `401` (`createApiResponse(false, null, null, 'Unauthorized')`).
- **Query Parameters** (validate bằng `zod`):

| Tham số | Kiểu hợp lệ | Mặc định | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `range` | `'7d' \| '30d' \| '90d' \| 'all'` | `'30d'` | Khoảng thời gian thống kê |
| `status` | `'all' \| 'pending' \| 'approved' \| 'rejected'` | `'all'` | Lọc theo `trainingStatus` của `AudioTrainingFile` |
| `region` | `'all' \| 'N' \| 'M' \| 'S'` | `'all'` | Lọc theo `User.region` (áp dụng đồng bộ cho cả user & file của user đó) |

- Tham số không hợp lệ → HTTP `400` (`createApiResponse(false, null, null, 'Tham số truy vấn không hợp lệ')`).

### 4.2. Quy ước tính toán & lọc đồng bộ

1. **Khoảng thời gian (`range`) & % tăng trưởng (`growthPercent`)**:
   - `7d`: từ `00:00:00` của `today - 6 ngày` đến hiện tại; kỳ trước là 7 ngày liền kề trước đó.
   - `30d`: từ `00:00:00` của `today - 29 ngày` đến hiện tại; kỳ trước là 30 ngày liền kề trước đó.
   - `90d`: từ `00:00:00` của `today - 89 ngày` đến hiện tại; kỳ trước là 90 ngày liền kề trước đó.
   - `all`: toàn thời gian → `usersGrowthPercent` và `filesGrowthPercent` trả về `null`.
   - Nếu kỳ trước bằng `0`: kỳ này `> 0` trả `100`, kỳ này `= 0` trả `0`.
2. **Mức gom nhóm trục thời gian (`trendGranularity`)**:
   - `7d`, `30d` → `'day'` (mỗi điểm là 1 ngày, điền đủ ngày trống bằng `0`, `label: "dd/MM"`).
   - `90d` → `'week'` (gom theo tuần, `label: "dd/MM"` ngày đầu tuần).
   - `all` → `'month'` (gom theo tháng, `label: "MM/YYYY"`).
3. **Đồng bộ theo `region` và `status`**:
   - `region !== 'all'`: lọc `User` có `region` tương ứng và `AudioTrainingFile` có `user: { region }`.
   - `status !== 'all'`: lọc `AudioTrainingFile` có `trainingStatus = status` cho `totalFiles`, `todayUploads`, `trend`, `statusBreakdown`, `topContributors`.
   - `recentPendingFiles`: luôn lấy các file có `trainingStatus = 'pending'` thuộc phạm vi `range + region` (tối đa 8 bản ghi mới nhất). Nếu người dùng đang chọn `status = 'approved'` hoặc `'rejected'`, trả về `[]` để đồng bộ bộ lọc.
   - `approvalRate`: `totalFiles > 0 ? Math.round((approvedFiles / totalFiles) * 1000) / 10 : 0` (làm tròn 1 chữ số thập phân).
4. **Bảo mật & Hiệu năng**:
   - Tuyệt đối không truy vấn hay trả về `password` — luôn dùng `select` tường minh trên `db.user.*`.
   - Không chạy vòng lặp query N ngày; lấy tối giản các cột cần thiết trong 1 truy vấn rồi gom nhóm bằng `Map` trong bộ nhớ kết hợp `Promise.all`.

### 4.3. JSON Response mẫu (HTTP 200)

```json
{
  "success": true,
  "message": "Lấy dữ liệu dashboard thành công",
  "error": null,
  "data": {
    "filters": {
      "range": "30d",
      "status": "all",
      "region": "all"
    },
    "generatedAt": "2026-12-13T09:30:00.000Z",
    "kpis": {
      "totalUsers": 148,
      "newUsersInRange": 24,
      "usersGrowthPercent": 14.3,
      "totalFiles": 1240,
      "filesInRange": 310,
      "filesGrowthPercent": 21.5,
      "approvalRate": 72.6,
      "pendingFiles": 195,
      "approvedFiles": 900,
      "rejectedFiles": 145,
      "todayUploads": 18
    },
    "trendGranularity": "day",
    "trend": [
      {
        "key": "2026-12-12",
        "label": "12/12",
        "uploads": 22,
        "approved": 15,
        "rejected": 2,
        "pending": 5
      }
    ],
    "statusBreakdown": [
      { "status": "approved", "label": "Đã duyệt", "count": 900, "percentage": 72.6 },
      { "status": "pending", "label": "Chờ duyệt", "count": 195, "percentage": 15.7 },
      { "status": "rejected", "label": "Từ chối", "count": 145, "percentage": 11.7 }
    ],
    "demographics": {
      "byRegion": [
        { "key": "N", "label": "Miền Bắc", "count": 62 },
        { "key": "M", "label": "Miền Trung", "count": 31 },
        { "key": "S", "label": "Miền Nam", "count": 48 },
        { "key": "UNKNOWN", "label": "Chưa rõ", "count": 7 }
      ],
      "byGender": [
        { "key": "M", "label": "Nam", "count": 70 },
        { "key": "F", "label": "Nữ", "count": 68 },
        { "key": "O", "label": "Khác", "count": 4 },
        { "key": "UNKNOWN", "label": "Chưa rõ", "count": 6 }
      ],
      "byAgeGroup": [
        { "key": "<18", "label": "Dưới 18", "count": 5 },
        { "key": "18-25", "label": "18 - 25", "count": 54 },
        { "key": "26-35", "label": "26 - 35", "count": 49 },
        { "key": "36-50", "label": "36 - 50", "count": 26 },
        { "key": ">50", "label": "Trên 50", "count": 8 },
        { "key": "UNKNOWN", "label": "Chưa rõ", "count": 6 }
      ]
    },
    "topContributors": [
      {
        "userId": 12,
        "phone": "0912345678",
        "region": "N",
        "totalFiles": 64,
        "approvedFiles": 58,
        "pendingFiles": 4,
        "rejectedFiles": 2
      }
    ],
    "recentPendingFiles": [
      {
        "id": 982,
        "userId": 12,
        "userPhone": "0912345678",
        "userRegion": "N",
        "contentVietnamese": "Xin chào, tôi muốn đặt lịch hẹn",
        "contentKorean": "안녕하세요, 예약하고 싶습니다",
        "createdAt": "2026-12-13T08:45:00.000Z"
      }
    ]
  }
}
```

### 4.4. TypeScript Types dự kiến bổ sung vào `src/types/index.ts`

```ts
// Dashboard New Types
export type DashboardDateRange = '7d' | '30d' | '90d' | 'all'
export type DashboardStatusFilter = CommonFilter.ALL | TrainingStatus
export type DashboardRegionFilter = CommonFilter.ALL | Region
export type DashboardTrendGranularity = 'day' | 'week' | 'month'

export interface DashboardNewFilters {
    range: DashboardDateRange
    status: DashboardStatusFilter
    region: DashboardRegionFilter
}

export interface DashboardNewKpis {
    totalUsers: number
    newUsersInRange: number
    usersGrowthPercent: number | null
    totalFiles: number
    filesInRange: number
    filesGrowthPercent: number | null
    approvalRate: number
    pendingFiles: number
    approvedFiles: number
    rejectedFiles: number
    todayUploads: number
}

export interface DashboardTrendPoint {
    key: string
    label: string
    uploads: number
    approved: number
    rejected: number
    pending: number
}

export interface DashboardStatusBreakdownItem {
    status: TrainingStatus
    label: string
    count: number
    percentage: number
}

export interface DashboardDemographicItem {
    key: string
    label: string
    count: number
}

export interface DashboardDemographics {
    byRegion: DashboardDemographicItem[]
    byGender: DashboardDemographicItem[]
    byAgeGroup: DashboardDemographicItem[]
}

export interface DashboardTopContributor {
    userId: number
    phone: string
    region: Region | null
    totalFiles: number
    approvedFiles: number
    pendingFiles: number
    rejectedFiles: number
}

export interface DashboardRecentPendingFile {
    id: number
    userId: number
    userPhone: string
    userRegion: Region | null
    contentVietnamese: string | null
    contentKorean: string | null
    createdAt: string
}

export interface DashboardNewData {
    filters: DashboardNewFilters
    generatedAt: string
    kpis: DashboardNewKpis
    trendGranularity: DashboardTrendGranularity
    trend: DashboardTrendPoint[]
    statusBreakdown: DashboardStatusBreakdownItem[]
    demographics: DashboardDemographics
    topContributors: DashboardTopContributor[]
    recentPendingFiles: DashboardRecentPendingFile[]
}
```

---

## 5. Phân chia 3 Task độc lập (Không trùng File Ownership)

### Bảng tổng hợp File Ownership

| Task | Mã Jira | File `[NEW]` | File `[MODIFY]` |
| :--- | :--- | :--- | :--- |
| **Nền tảng (Đã xong)** | — | `docs/plans/dashboard-new.md` | `src/types/index.ts`<br>`package.json`<br>`pnpm-lock.yaml` |
| **Task 1: Backend API** | `SCRUM-9` | `src/app/api/admin/dashboard-new/route.ts` | *(không sửa file chung)* |
| **Task 2: Chart Components** | `SCRUM-10` | `src/components/admin/dashboard-new/kpi-cards.tsx`<br>`src/components/admin/dashboard-new/upload-trend-chart.tsx`<br>`src/components/admin/dashboard-new/status-donut-chart.tsx`<br>`src/components/admin/dashboard-new/demographics-charts.tsx`<br>`src/components/admin/dashboard-new/activity-tables.tsx`<br>`src/components/admin/dashboard-new/index.ts` | *(không sửa file chung)* |
| **Task 3: Page & Sidebar** | `SCRUM-11` | `src/app/admin/dashboard-new/page.tsx` | `src/components/admin/sidebar.tsx` |

> **Thứ tự phụ thuộc**: Task 1 nên hoàn thành trước (hoặc chốt xong `src/types/index.ts`) để Task 2 và Task 3 import trực tiếp các interface từ `@/types` mà không sửa trùng file.

---

### Task 1: Backend API (`/api/admin/dashboard-new/route.ts`)

- **File Ownership**:
  - `[MODIFY] src/types/index.ts` — bổ sung các types ở Mục 4.4 (giữ nguyên toàn bộ enum & interface hiện có).
  - `[NEW] src/app/api/admin/dashboard-new/route.ts` — triển khai `GET` handler theo API Contract ở Mục 4.1–4.3.
- **File mẫu cần tham chiếu**:
  - `prisma/schema.prisma` (cấu trúc bảng `User`, `AudioTrainingFile` và các enum `Gender`, `Region`, `TrainingStatus`).
  - `src/app/api/admin/analytics/route.ts` (mẫu dùng `export const dynamic = 'force-dynamic'`, `getAdminFromToken`, `createApiResponse`).
  - `src/app/api/admin/dashboard/route.ts` (đối chiếu cách tính `todayUploads` và thống kê cơ bản).
  - `src/lib/auth.ts` (signature của `getAdminFromToken` và `createApiResponse`).
  - `src/lib/db.ts` (singleton Prisma client `db`).
- **Yêu cầu kỹ thuật trọng tâm**:
  - Khai báo `export const dynamic = 'force-dynamic'` ngay dòng đầu tiên.
  - Validate query params (`range`, `status`, `region`) bằng `zod`; trả `400` khi sai định dạng.
  - Xác thực admin bằng `getAdminFromToken(request)`; trả `401` nếu không phải admin.
  - Dùng `Promise.all` song song cho các nhóm query (`user` counts/demographics, `audioTrainingFile` counts/trend, `groupBy` top contributors, `findMany` recent pending files).
  - Tuyệt đối không truy vấn trường `password` trên `db.user.*`.
- **Tiêu chí Done**:
  1. `GET /api/admin/dashboard-new` trả đúng schema `ApiResponse<DashboardNewData>` với mọi tổ hợp `range`, `status`, `region`.
  2. Request không có token hoặc token không phải admin trả HTTP `401`; query param sai (vd: `?range=999d`) trả HTTP `400`.
  3. Không xuất hiện trường `password` trong mọi truy vấn Prisma và response JSON.
  4. Không làm thay đổi hay ảnh hưởng `GET /api/admin/dashboard` và `GET /api/admin/analytics`.
  5. Chạy `npx tsc --noEmit` và `pnpm lint` không có lỗi ở các file thuộc Task 1.

---

### Task 2: Các component biểu đồ (`src/components/admin/dashboard-new/*`)

- **File Ownership**:
  - `[MODIFY] package.json`, `pnpm-lock.yaml` — cài thư viện bằng lệnh `pnpm add recharts`.
  - `[NEW] src/components/admin/dashboard-new/kpi-cards.tsx` — lưới 6 thẻ KPI kèm icon Lucide và badge `% tăng trưởng` (ẩn hoặc hiển thị trung tính khi `growthPercent === null`).
  - `[NEW] src/components/admin/dashboard-new/upload-trend-chart.tsx` — Recharts `ResponsiveContainer` + `AreaChart` cho 3 đường dữ liệu (`Upload`, `Đã duyệt`, `Từ chối`), custom Tailwind tooltip, trạng thái empty rõ ràng khi tất cả bằng 0.
  - `[NEW] src/components/admin/dashboard-new/status-donut-chart.tsx` — Recharts `PieChart` (donut có tổng số ở giữa hoặc chú thích tỷ lệ % bên cạnh) cho `Approved / Pending / Rejected`.
  - `[NEW] src/components/admin/dashboard-new/demographics-charts.tsx` — 2 biểu đồ Recharts `BarChart`: (1) Phân bố người dùng theo Khu vực (`Bắc / Trung / Nam / Chưa rõ`), (2) Chuyển tab hoặc hiển thị song song theo Giới tính & Nhóm tuổi.
  - `[NEW] src/components/admin/dashboard-new/activity-tables.tsx` — 2 bảng dùng `Table` từ `@/components/ui/table` và `Badge` từ `@/components/ui/badge`:
    - Bảng **Top người đóng góp** (SĐT, Khu vực, Tổng file, Đã duyệt, Chờ duyệt).
    - Bảng **File chờ duyệt gần nhất** (ID, SĐT, trích đoạn nội dung Việt/Hàn, thời gian gửi + nút/link **"Mở trang duyệt"** điều hướng sang `/admin/training`, **không** có nút Approve/Reject trực tiếp).
  - `[NEW] src/components/admin/dashboard-new/index.ts` — barrel export tất cả component trên.
- **File mẫu cần tham chiếu**:
  - `src/types/index.ts` (import các interface `DashboardNew*` từ Task 1).
  - `src/components/ui/card.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/table.tsx`, `src/components/ui/button.tsx` (tái sử dụng UI chuẩn của dự án).
  - `src/app/admin/dashboard/page.tsx` & `src/app/admin/analytics/page.tsx` (đồng bộ bảng màu trạng thái: xanh lá = Approved, vàng/xanh dương = Pending, đỏ = Rejected, phong cách spacing & typography).
- **Yêu cầu kỹ thuật trọng tâm**:
  - Tất cả file component có directive `'use client'` ở đầu file.
  - Mỗi biểu đồ bọc trong `ResponsiveContainer` có chiều cao cố định rõ ràng (vd `h-72` / `h-80`) để tránh cảnh báo `width(0)/height(0)` của Recharts.
  - Mọi component đều xử lý mượt trạng thái **dữ liệu rỗng (`empty`)** bằng thông báo trực quan thân thiện (không crash khi mảng rỗng hoặc `total === 0`).
  - Không tự gọi `fetch` bên trong chart components — nhận `props` thuần từ trang cha để dễ tái sử dụng và kiểm thử.
- **Tiêu chí Done**:
  1. `recharts` được cài bằng `pnpm` (không sinh `package-lock.json` hay `yarn.lock`).
  2. Toàn bộ 5 nhóm component hiển thị đúng cấu trúc props từ `DashboardNewData`, responsive tốt trên desktop (`lg`) và tablet/mobile (`md`/`sm`).
  3. Trạng thái dữ liệu rỗng hiển thị fallback rõ ràng, không lỗi runtime.
  4. Chạy `npx tsc --noEmit` và `pnpm lint` pass hoàn toàn.

---

### Task 3: Trang `/admin/dashboard-new` và gắn link vào Sidebar

- **File Ownership**:
  - `[NEW] src/app/admin/dashboard-new/page.tsx` — trang chính ghép thanh bộ lọc, gọi `GET /api/admin/dashboard-new` và render các component từ `@/components/admin/dashboard-new`.
  - `[MODIFY] src/components/admin/sidebar.tsx` — thêm mục điều hướng **"Dashboard mới"** trỏ tới `/admin/dashboard-new` (dùng icon Lucide phù hợp như `PieChart` hoặc `LineChart`), giữ nguyên mục **"Dashboard"** (`/admin/dashboard`) và 4 mục còn lại.
- **File mẫu cần tham chiếu**:
  - `src/app/admin/layout.tsx` (xác nhận toàn bộ route con trong `/admin/**` đã được bảo vệ bởi `useAdminAuth()` ở layout).
  - `src/app/admin/dashboard/page.tsx` (mẫu lấy `adminToken` từ `localStorage` và bố cục header trang).
  - `src/app/admin/analytics/page.tsx` (mẫu quản lý bộ lọc `useState` + `useCallback` + `useEffect` + `useToast`).
  - `src/components/ui/select.tsx`, `src/components/ui/button.tsx`, `src/components/ui/alert.tsx` (tái sử dụng cho thanh filter, nút Làm mới và banner lỗi).
- **Yêu cầu kỹ thuật trọng tâm**:
  - Thanh bộ lọc đồng bộ 3 tiêu chí (`range`, `status`, `region`) dùng `@/components/ui/select` + nút **Làm mới** (`disabled={loading || refreshing}` để chống double-submit) + hiển thị thời điểm `generatedAt`.
  - Xử lý đủ **4 trạng thái UI**:
    - `loading`: skeleton hoặc spinner tải lần đầu + trạng thái đang cập nhật nhẹ khi đổi filter.
    - `error`: hiển thị `Alert` báo lỗi kèm nút **Thử lại** (không để màn hình trắng).
    - `empty`: khi tổng file và user theo bộ lọc đều bằng 0, hiển thị thông báo kèm nút **Đặt lại bộ lọc**.
    - `success`: bố cục rõ ràng 4 tầng (Filter Bar → 6 KPI Cards → Trend Area + Status Donut → Demographics Bar Charts → Top Contributors + Recent Pending Tables).
  - Dùng `AbortController` trong `useEffect` (hoặc guard chống race condition) khi người dùng đổi bộ lọc nhanh liên tiếp.
  - Kiểm tra kỹ không chỉnh sửa `/admin/dashboard/page.tsx` hay `/admin/page.tsx`.
- **Tiêu chí Done**:
  1. Truy cập `/admin/dashboard-new` hiển thị đầy đủ bộ lọc, KPI, 4 biểu đồ Recharts và 2 bảng hoạt động.
  2. Thay đổi bất kỳ bộ lọc nào (`range`, `status`, `region`) gọi lại `/api/admin/dashboard-new?...` và cập nhật đồng bộ toàn trang.
  3. Nút **"Mở trang duyệt"** ở bảng File chờ duyệt gần nhất điều hướng đúng sang `/admin/training`.
  4. Sidebar hiển thị mục **"Dashboard mới"** với trạng thái active đúng khi đứng tại `/admin/dashboard-new`; trang `/admin/dashboard` cũ hoạt động hoàn toàn bình thường.
  5. Chạy `npx tsc --noEmit` và `pnpm lint` pass 0 lỗi; không để lại file rác `*~`.

---

## 6. Kế hoạch kiểm chứng sau khi triển khai

### Kiểm tra tự động
```powershell
npx tsc --noEmit
pnpm lint
```

### Kiểm tra thủ công (Manual Verification)
1. Đăng nhập tài khoản Admin, kiểm tra Sidebar có đủ mục **Dashboard** (cũ) và **Dashboard mới**.
2. Mở `/admin/dashboard-new`:
   - Kiểm tra 6 KPI cards, Area chart xu hướng, Donut chart trạng thái, Bar charts nhân khẩu học, bảng Top đóng góp và File chờ duyệt gần nhất.
   - Đổi từng bộ lọc: `7 ngày` → `30 ngày` → `90 ngày` → `Tất cả`; đổi `Trạng thái` (`Pending/Approved/Rejected`); đổi `Khu vực` (`Bắc/Trung/Nam`). Xác nhận Network request gọi đúng query params và UI cập nhật đồng bộ.
   - Bấm nút **Làm mới** liên tiếp → đảm bảo nút bị khóa trong lúc tải (không bắn nhiều request trùng).
   - Bấm **"Mở trang duyệt"** từ bảng file chờ duyệt → chuyển đúng sang `/admin/training`.
3. Kiểm tra bảo mật API: gọi `GET /api/admin/dashboard-new` không có token → trả `401`; gọi `?range=invalid` với token admin → trả `400`.
4. Mở lại `/admin/dashboard` cũ → xác nhận không bị ảnh hưởng.
