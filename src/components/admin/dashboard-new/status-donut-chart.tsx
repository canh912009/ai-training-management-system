'use client'

import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Tooltip,
} from 'recharts'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { PieChart as PieChartIcon } from 'lucide-react'
import { DashboardStatusBreakdownItem, TrainingStatus } from '@/types'

export interface StatusDonutChartProps {
    data: DashboardStatusBreakdownItem[]
}

const STATUS_COLORS: Record<TrainingStatus, string> = {
    [TrainingStatus.APPROVED]: '#22c55e',
    [TrainingStatus.PENDING]: '#f59e0b',
    [TrainingStatus.REJECTED]: '#ef4444',
}

interface TooltipPayloadItem {
    payload?: DashboardStatusBreakdownItem
}

interface CustomTooltipProps {
    active?: boolean
    payload?: TooltipPayloadItem[]
}

function StatusTooltip({ active, payload }: CustomTooltipProps) {
    if (!active || !payload || payload.length === 0 || !payload[0].payload) {
        return null
    }

    const item = payload[0].payload
    return (
        <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
            <div className="flex items-center gap-2 font-semibold text-foreground">
                <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[item.status] }}
                />
                {item.label}
            </div>
            <div className="mt-1.5 space-y-0.5 text-muted-foreground">
                <p>
                    Số lượng:{' '}
                    <span className="font-semibold text-foreground">
                        {new Intl.NumberFormat('vi-VN').format(item.count)}
                    </span>
                </p>
                <p>
                    Tỷ lệ:{' '}
                    <span className="font-semibold text-foreground">
                        {item.percentage}%
                    </span>
                </p>
            </div>
        </div>
    )
}

export function StatusDonutChart({ data }: StatusDonutChartProps) {
    const total = data.reduce((sum, item) => sum + item.count, 0)
    const chartData = data.filter((item) => item.count > 0)

    return (
        <Card className="h-full">
            <CardHeader className="pb-4">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <PieChartIcon className="h-4 w-4 text-green-600" />
                    Phân bố trạng thái file
                </CardTitle>
                <CardDescription>
                    Tỷ lệ Approved, Pending và Rejected trên tổng số file
                </CardDescription>
            </CardHeader>
            <CardContent>
                {total === 0 ? (
                    <div className="flex h-72 flex-col items-center justify-center rounded-md border border-dashed text-center px-4">
                        <PieChartIcon className="h-8 w-8 text-muted-foreground/50 mb-2" />
                        <p className="text-sm font-medium text-foreground">
                            Chưa có dữ liệu trạng thái
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Chưa có file audio nào phù hợp với bộ lọc hiện tại.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        <div className="relative h-56 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        dataKey="count"
                                        nameKey="label"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={62}
                                        outerRadius={88}
                                        paddingAngle={chartData.length > 1 ? 3 : 0}
                                        strokeWidth={0}
                                    >
                                        {chartData.map((entry) => (
                                            <Cell
                                                key={entry.status}
                                                fill={STATUS_COLORS[entry.status]}
                                            />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<StatusTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-2xl font-bold tracking-tight text-foreground">
                                    {new Intl.NumberFormat('vi-VN').format(total)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                    Tổng file
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2 pt-1">
                            {data.map((item) => (
                                <div
                                    key={item.status}
                                    className="flex items-center justify-between text-sm"
                                >
                                    <div className="flex items-center gap-2">
                                        <span
                                            className="h-3 w-3 rounded-full shrink-0"
                                            style={{
                                                backgroundColor: STATUS_COLORS[item.status],
                                            }}
                                        />
                                        <span className="text-muted-foreground">
                                            {item.label}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-foreground">
                                            {new Intl.NumberFormat('vi-VN').format(item.count)}
                                        </span>
                                        <span className="w-12 text-right text-xs text-muted-foreground">
                                            ({item.percentage}%)
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
