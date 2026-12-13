'use client'

import { useId } from 'react'
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from 'recharts'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { TrendingUp } from 'lucide-react'
import { DashboardTrendGranularity, DashboardTrendPoint } from '@/types'

export interface UploadTrendChartProps {
    data: DashboardTrendPoint[]
    granularity: DashboardTrendGranularity
}

const GRANULARITY_LABELS: Record<DashboardTrendGranularity, string> = {
    day: 'Theo ngày',
    week: 'Theo tuần',
    month: 'Theo tháng',
}

interface TooltipPayloadItem {
    name?: string
    value?: number
    color?: string
    dataKey?: string
}

interface CustomTooltipProps {
    active?: boolean
    payload?: TooltipPayloadItem[]
    label?: string
}

function TrendTooltip({ active, payload, label }: CustomTooltipProps) {
    if (!active || !payload || payload.length === 0) {
        return null
    }

    return (
        <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
            <p className="mb-2 font-semibold text-foreground">{label}</p>
            <div className="space-y-1">
                {payload.map((entry) => (
                    <div
                        key={String(entry.dataKey ?? entry.name)}
                        className="flex items-center justify-between gap-4"
                    >
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                            <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: entry.color }}
                            />
                            {entry.name}
                        </span>
                        <span className="font-semibold text-foreground">
                            {new Intl.NumberFormat('vi-VN').format(entry.value ?? 0)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export function UploadTrendChart({ data, granularity }: UploadTrendChartProps) {
    const gradientPrefix = useId().replace(/:/g, '')
    const uploadsGradId = `${gradientPrefix}-uploads`
    const approvedGradId = `${gradientPrefix}-approved`
    const rejectedGradId = `${gradientPrefix}-rejected`
    const showSinglePointDot = data.length <= 1 ? { r: 4 } : false

    const hasData =
        data.length > 0 &&
        data.some(
            (point) =>
                point.uploads > 0 || point.approved > 0 || point.rejected > 0
        )

    return (
        <Card className="h-full">
            <CardHeader className="flex flex-row items-start justify-between gap-2 pb-4">
                <div className="space-y-1">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-blue-600" />
                        Xu hướng upload &amp; kiểm duyệt
                    </CardTitle>
                    <CardDescription>
                        Số lượng file tải lên, đã duyệt và bị từ chối theo thời gian
                    </CardDescription>
                </div>
                <Badge variant="secondary" className="shrink-0 font-normal">
                    {GRANULARITY_LABELS[granularity]}
                </Badge>
            </CardHeader>
            <CardContent>
                {!hasData ? (
                    <div className="flex h-72 flex-col items-center justify-center rounded-md border border-dashed text-center px-4">
                        <TrendingUp className="h-8 w-8 text-muted-foreground/50 mb-2" />
                        <p className="text-sm font-medium text-foreground">
                            Chưa có dữ liệu xu hướng
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Không có file audio nào được ghi nhận trong khoảng thời gian và bộ lọc hiện tại.
                        </p>
                    </div>
                ) : (
                    <div className="h-72 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={data}
                                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                            >
                                <defs>
                                    <linearGradient id={uploadsGradId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                                    </linearGradient>
                                    <linearGradient id={approvedGradId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.28} />
                                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
                                    </linearGradient>
                                    <linearGradient id={rejectedGradId} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.24} />
                                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0.02} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="#e5e7eb"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="label"
                                    tick={{ fontSize: 12, fill: '#6b7280' }}
                                    tickLine={false}
                                    axisLine={false}
                                    minTickGap={18}
                                />
                                <YAxis
                                    allowDecimals={false}
                                    tick={{ fontSize: 12, fill: '#6b7280' }}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <Tooltip content={<TrendTooltip />} />
                                <Legend
                                    wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                                    iconType="circle"
                                />
                                <Area
                                    type="monotone"
                                    dataKey="uploads"
                                    name="Upload"
                                    stroke="#3b82f6"
                                    strokeWidth={2}
                                    fill={`url(#${uploadsGradId})`}
                                    dot={showSinglePointDot}
                                    activeDot={{ r: 4 }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="approved"
                                    name="Đã duyệt"
                                    stroke="#22c55e"
                                    strokeWidth={2}
                                    fill={`url(#${approvedGradId})`}
                                    dot={showSinglePointDot}
                                    activeDot={{ r: 4 }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="rejected"
                                    name="Từ chối"
                                    stroke="#ef4444"
                                    strokeWidth={2}
                                    fill={`url(#${rejectedGradId})`}
                                    dot={showSinglePointDot}
                                    activeDot={{ r: 4 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
