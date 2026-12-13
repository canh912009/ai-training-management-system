'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Users,
    FileAudio,
    CheckCircle2,
    Clock,
    Upload,
    XCircle,
    TrendingUp,
    TrendingDown,
    Minus,
} from 'lucide-react'
import { DashboardDateRange, DashboardNewKpis } from '@/types'

export interface KpiCardsProps {
    kpis: DashboardNewKpis
    range?: DashboardDateRange
}

function formatNumber(value: number): string {
    return new Intl.NumberFormat('vi-VN').format(value)
}

function GrowthBadge({ growthPercent }: { growthPercent: number | null }) {
    if (growthPercent === null) {
        return (
            <Badge variant="outline" className="text-muted-foreground font-normal">
                Toàn thời gian
            </Badge>
        )
    }

    if (growthPercent > 0) {
        return (
            <Badge
                variant="outline"
                className="border-green-200 bg-green-50 text-green-700 gap-1"
            >
                <TrendingUp className="h-3 w-3" />
                +{growthPercent}%
            </Badge>
        )
    }

    if (growthPercent < 0) {
        return (
            <Badge
                variant="outline"
                className="border-red-200 bg-red-50 text-red-700 gap-1"
            >
                <TrendingDown className="h-3 w-3" />
                {growthPercent}%
            </Badge>
        )
    }

    return (
        <Badge variant="secondary" className="gap-1 font-normal">
            <Minus className="h-3 w-3" />
            0%
        </Badge>
    )
}

export function KpiCards({ kpis, range }: KpiCardsProps) {
    const isAllTime = range === 'all' || kpis.usersGrowthPercent === null

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* 1. Tổng người dùng */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        Tổng người dùng
                    </CardTitle>
                    <Users className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight">
                            {formatNumber(kpis.totalUsers)}
                        </div>
                        <GrowthBadge growthPercent={kpis.usersGrowthPercent} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        {isAllTime
                            ? 'Tổng tài khoản đã đăng ký'
                            : `+${formatNumber(kpis.newUsersInRange)} người dùng mới trong kỳ`}
                    </p>
                </CardContent>
            </Card>

            {/* 2. Tổng file audio */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        Tổng file audio
                    </CardTitle>
                    <FileAudio className="h-4 w-4 text-indigo-600" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight">
                            {formatNumber(kpis.totalFiles)}
                        </div>
                        <GrowthBadge growthPercent={kpis.filesGrowthPercent} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        {isAllTime
                            ? 'Tổng số file đã tải lên hệ thống'
                            : `+${formatNumber(kpis.filesInRange)} file tải lên trong kỳ`}
                    </p>
                </CardContent>
            </Card>

            {/* 3. Tỷ lệ duyệt */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        Tỷ lệ duyệt
                    </CardTitle>
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight text-green-600">
                            {kpis.approvalRate}%
                        </div>
                        <Badge variant="success">Approved</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        {formatNumber(kpis.approvedFiles)} / {formatNumber(kpis.totalFiles)} file đã duyệt
                    </p>
                </CardContent>
            </Card>

            {/* 4. File chờ duyệt */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        File chờ duyệt
                    </CardTitle>
                    <Clock className="h-4 w-4 text-amber-500" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight text-amber-600">
                            {formatNumber(kpis.pendingFiles)}
                        </div>
                        <Badge variant="warning">Pending</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        Đang chờ quản trị viên nghe &amp; kiểm duyệt
                    </p>
                </CardContent>
            </Card>

            {/* 5. Upload hôm nay */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        Upload hôm nay
                    </CardTitle>
                    <Upload className="h-4 w-4 text-sky-600" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight text-sky-600">
                            {formatNumber(kpis.todayUploads)}
                        </div>
                        <Badge variant="pending">Hôm nay</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        Số file audio mới gửi trong ngày
                    </p>
                </CardContent>
            </Card>

            {/* 6. File bị từ chối */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        File bị từ chối
                    </CardTitle>
                    <XCircle className="h-4 w-4 text-red-500" />
                </CardHeader>
                <CardContent>
                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-2xl font-bold tracking-tight text-red-600">
                            {formatNumber(kpis.rejectedFiles)}
                        </div>
                        <Badge variant="destructive">Rejected</Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                        Không đạt tiêu chuẩn dữ liệu huấn luyện
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
