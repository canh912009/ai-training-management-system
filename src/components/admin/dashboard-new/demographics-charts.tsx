'use client'

import { useState } from 'react'
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Cell,
} from 'recharts'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MapPin, Users } from 'lucide-react'
import { DashboardDemographicItem, DashboardDemographics } from '@/types'

export interface DemographicsChartsProps {
    demographics: DashboardDemographics
}

type DemographicTab = 'age' | 'gender'

const REGION_COLORS: Record<string, string> = {
    N: '#3b82f6',
    M: '#0ea5e9',
    S: '#10b981',
    UNKNOWN: '#94a3b8',
}

const GENDER_COLORS: Record<string, string> = {
    M: '#3b82f6',
    F: '#ec4899',
    O: '#8b5cf6',
    UNKNOWN: '#94a3b8',
}

const AGE_BAR_COLOR = '#6366f1'

interface TooltipPayloadItem {
    payload?: DashboardDemographicItem
}

interface CustomTooltipProps {
    active?: boolean
    payload?: TooltipPayloadItem[]
    total: number
}

function DemographicTooltip({ active, payload, total }: CustomTooltipProps) {
    if (!active || !payload || payload.length === 0 || !payload[0].payload) {
        return null
    }

    const item = payload[0].payload
    const percent = total > 0 ? Math.round((item.count / total) * 1000) / 10 : 0

    return (
        <div className="rounded-lg border bg-background p-3 shadow-md text-xs">
            <p className="font-semibold text-foreground">{item.label}</p>
            <div className="mt-1 space-y-0.5 text-muted-foreground">
                <p>
                    Người dùng:{' '}
                    <span className="font-semibold text-foreground">
                        {new Intl.NumberFormat('vi-VN').format(item.count)}
                    </span>
                </p>
                <p>
                    Tỷ lệ:{' '}
                    <span className="font-semibold text-foreground">{percent}%</span>
                </p>
            </div>
        </div>
    )
}

function EmptyBarState({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex h-72 flex-col items-center justify-center rounded-md border border-dashed text-center px-4">
            <Users className="h-8 w-8 text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium text-foreground">{title}</p>
            <p className="text-xs text-muted-foreground mt-1">{description}</p>
        </div>
    )
}

export function DemographicsCharts({ demographics }: DemographicsChartsProps) {
    const [activeTab, setActiveTab] = useState<DemographicTab>('age')

    const regionTotal = demographics.byRegion.reduce((sum, item) => sum + item.count, 0)
    const activeData =
        activeTab === 'age' ? demographics.byAgeGroup : demographics.byGender
    const activeTotal = activeData.reduce((sum, item) => sum + item.count, 0)

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Biểu đồ 1: Khu vực */}
            <Card>
                <CardHeader className="pb-4">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-blue-600" />
                        Phân bố người dùng theo khu vực
                    </CardTitle>
                    <CardDescription>
                        Thống kê người dùng theo miền Bắc, Trung, Nam và chưa khai báo
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {regionTotal === 0 ? (
                        <EmptyBarState
                            title="Chưa có dữ liệu khu vực"
                            description="Không có người dùng nào phù hợp với bộ lọc hiện tại."
                        />
                    ) : (
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={demographics.byRegion}
                                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                                >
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
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tick={{ fontSize: 12, fill: '#6b7280' }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                                        content={<DemographicTooltip total={regionTotal} />}
                                    />
                                    <Bar
                                        dataKey="count"
                                        name="Người dùng"
                                        radius={[6, 6, 0, 0]}
                                        maxBarSize={52}
                                    >
                                        {demographics.byRegion.map((entry) => (
                                            <Cell
                                                key={entry.key}
                                                fill={REGION_COLORS[entry.key] ?? '#3b82f6'}
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Biểu đồ 2: Nhóm tuổi / Giới tính */}
            <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4">
                    <div className="space-y-1">
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Users className="h-4 w-4 text-indigo-600" />
                            Nhân khẩu học người dùng
                        </CardTitle>
                        <CardDescription>
                            {activeTab === 'age'
                                ? 'Phân bố người dùng theo nhóm tuổi'
                                : 'Phân bố người dùng theo giới tính'}
                        </CardDescription>
                    </div>
                    <div className="inline-flex rounded-md border bg-muted/40 p-0.5 shrink-0">
                        <Button
                            type="button"
                            size="sm"
                            variant={activeTab === 'age' ? 'default' : 'ghost'}
                            aria-pressed={activeTab === 'age'}
                            className="h-7 px-2.5 text-xs"
                            onClick={() => setActiveTab('age')}
                        >
                            Nhóm tuổi
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={activeTab === 'gender' ? 'default' : 'ghost'}
                            aria-pressed={activeTab === 'gender'}
                            className="h-7 px-2.5 text-xs"
                            onClick={() => setActiveTab('gender')}
                        >
                            Giới tính
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {activeTotal === 0 ? (
                        <EmptyBarState
                            title="Chưa có dữ liệu nhân khẩu học"
                            description="Không có người dùng nào phù hợp với bộ lọc hiện tại."
                        />
                    ) : (
                        <div className="h-72 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={activeData}
                                    margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                                >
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
                                    />
                                    <YAxis
                                        allowDecimals={false}
                                        tick={{ fontSize: 12, fill: '#6b7280' }}
                                        tickLine={false}
                                        axisLine={false}
                                    />
                                    <Tooltip
                                        cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                                        content={<DemographicTooltip total={activeTotal} />}
                                    />
                                    <Bar
                                        dataKey="count"
                                        name="Người dùng"
                                        radius={[6, 6, 0, 0]}
                                        maxBarSize={48}
                                    >
                                        {activeData.map((entry) => (
                                            <Cell
                                                key={entry.key}
                                                fill={
                                                    activeTab === 'gender'
                                                        ? GENDER_COLORS[entry.key] ?? AGE_BAR_COLOR
                                                        : entry.key === 'UNKNOWN'
                                                            ? '#94a3b8'
                                                            : AGE_BAR_COLOR
                                                }
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
