'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useAdminAuth } from '@/lib/admin-auth'
import {
    KpiCards,
    UploadTrendChart,
    StatusDonutChart,
    DemographicsCharts,
    ActivityTables,
} from '@/components/admin/dashboard-new'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    AlertCircle,
    Calendar,
    Filter,
    Inbox,
    MapPin,
    RefreshCw,
    RotateCcw,
} from 'lucide-react'
import {
    ApiResponse,
    CommonFilter,
    DashboardDateRange,
    DashboardNewData,
    DashboardRegionFilter,
    DashboardStatusFilter,
    Region,
    TrainingStatus,
} from '@/types'

const DEFAULT_RANGE: DashboardDateRange = '30d'
const DEFAULT_STATUS: DashboardStatusFilter = CommonFilter.ALL
const DEFAULT_REGION: DashboardRegionFilter = CommonFilter.ALL

const RANGE_OPTIONS: Array<{ value: DashboardDateRange; label: string }> = [
    { value: '7d', label: '7 ngày qua' },
    { value: '30d', label: '30 ngày qua' },
    { value: '90d', label: '90 ngày qua' },
    { value: 'all', label: 'Tất cả thời gian' },
]

const STATUS_OPTIONS: Array<{ value: DashboardStatusFilter; label: string }> = [
    { value: CommonFilter.ALL, label: 'Tất cả trạng thái' },
    { value: TrainingStatus.PENDING, label: 'Chờ duyệt' },
    { value: TrainingStatus.APPROVED, label: 'Đã duyệt' },
    { value: TrainingStatus.REJECTED, label: 'Từ chối' },
]

const REGION_OPTIONS: Array<{ value: DashboardRegionFilter; label: string }> = [
    { value: CommonFilter.ALL, label: 'Tất cả khu vực' },
    { value: Region.BAC, label: 'Miền Bắc' },
    { value: Region.TRUNG, label: 'Miền Trung' },
    { value: Region.NAM, label: 'Miền Nam' },
]

function formatGeneratedAt(isoString: string): string {
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) {
        return '—'
    }
    return date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    })
}

function DashboardLoadingSkeleton() {
    return (
        <div className="space-y-6" aria-label="Đang tải dữ liệu dashboard">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {Array.from({ length: 6 }).map((_, index) => (
                    <Card key={index}>
                        <CardContent className="p-6 space-y-3">
                            <div className="flex items-center justify-between">
                                <div className="h-4 w-28 rounded bg-muted animate-pulse" />
                                <div className="h-8 w-8 rounded-lg bg-muted animate-pulse" />
                            </div>
                            <div className="h-8 w-24 rounded bg-muted animate-pulse" />
                            <div className="h-3 w-40 rounded bg-muted animate-pulse" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2">
                    <CardContent className="p-6 space-y-4">
                        <div className="h-5 w-48 rounded bg-muted animate-pulse" />
                        <div className="h-72 w-full rounded bg-muted/60 animate-pulse" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6 space-y-4">
                        <div className="h-5 w-40 rounded bg-muted animate-pulse" />
                        <div className="h-72 w-full rounded bg-muted/60 animate-pulse" />
                    </CardContent>
                </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {Array.from({ length: 2 }).map((_, index) => (
                    <Card key={index}>
                        <CardContent className="p-6 space-y-4">
                            <div className="h-5 w-44 rounded bg-muted animate-pulse" />
                            <div className="h-64 w-full rounded bg-muted/60 animate-pulse" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}

export default function AdminDashboardNewPage() {
    const { user: adminUser, loading: authLoading, logout } = useAdminAuth()
    const logoutRef = useRef(logout)
    logoutRef.current = logout

    const [range, setRange] = useState<DashboardDateRange>(DEFAULT_RANGE)
    const [status, setStatus] = useState<DashboardStatusFilter>(DEFAULT_STATUS)
    const [region, setRegion] = useState<DashboardRegionFilter>(DEFAULT_REGION)

    const [data, setData] = useState<DashboardNewData | null>(null)
    const [loading, setLoading] = useState<boolean>(true)
    const [refreshing, setRefreshing] = useState<boolean>(false)
    const [error, setError] = useState<string | null>(null)

    const hasLoadedRef = useRef<boolean>(false)
    const abortControllerRef = useRef<AbortController | null>(null)

    const fetchDashboardData = useCallback(async () => {
        if (!adminUser) {
            return
        }

        if (abortControllerRef.current) {
            abortControllerRef.current.abort()
        }

        const controller = new AbortController()
        abortControllerRef.current = controller

        if (hasLoadedRef.current) {
            setRefreshing(true)
        } else {
            setLoading(true)
        }
        setError(null)

        try {
            const token = localStorage.getItem('adminToken')
            if (!token) {
                logoutRef.current()
                return
            }

            const params = new URLSearchParams({
                range,
                status,
                region,
            })

            const response = await fetch(`/api/admin/dashboard-new?${params.toString()}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                signal: controller.signal,
            })

            if (response.status === 401) {
                logoutRef.current()
                return
            }

            let payload: ApiResponse<DashboardNewData> | null = null
            try {
                payload = (await response.json()) as ApiResponse<DashboardNewData>
            } catch {
                payload = null
            }

            if (!response.ok || !payload?.success || !payload.data) {
                const message =
                    payload?.error ||
                    payload?.message ||
                    `Không thể tải dữ liệu dashboard (HTTP ${response.status})`
                setError(message)
                return
            }

            setData(payload.data)
            hasLoadedRef.current = true
        } catch (err: unknown) {
            if (err instanceof DOMException && err.name === 'AbortError') {
                return
            }
            if (err instanceof Error && err.name === 'AbortError') {
                return
            }
            setError('Không thể kết nối tới máy chủ. Vui lòng thử lại.')
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false)
                setRefreshing(false)
            }
        }
    }, [adminUser, range, status, region])

    useEffect(() => {
        if (authLoading || !adminUser) {
            return
        }

        fetchDashboardData()

        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort()
            }
        }
    }, [authLoading, adminUser, fetchDashboardData])

    const handleRefresh = () => {
        if (loading || refreshing) {
            return
        }
        fetchDashboardData()
    }

    const handleResetFilters = () => {
        setRange(DEFAULT_RANGE)
        setStatus(DEFAULT_STATUS)
        setRegion(DEFAULT_REGION)
    }

    const hasCustomFilters =
        range !== DEFAULT_RANGE ||
        status !== DEFAULT_STATUS ||
        region !== DEFAULT_REGION

    const isEmpty =
        !loading &&
        !error &&
        data !== null &&
        data.kpis.totalUsers === 0 &&
        data.kpis.totalFiles === 0

    if (authLoading) {
        return (
            <div className="flex items-center justify-center min-h-96">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
            </div>
        )
    }

    if (!adminUser) {
        return null
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard mới</h1>
                    <p className="text-sm text-muted-foreground">
                        Tổng quan vận hành, xu hướng tải lên và nhân khẩu học người dùng
                    </p>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {refreshing && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-blue-700 font-medium">
                            <RefreshCw className="h-3 w-3 animate-spin" />
                            Đang cập nhật...
                        </span>
                    )}
                    {data?.generatedAt && (
                        <span>Cập nhật lúc: {formatGeneratedAt(data.generatedAt)}</span>
                    )}
                </div>
            </div>

            {/* Filter Bar */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                            {/* Bộ lọc thời gian */}
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Khoảng thời gian
                                </label>
                                <Select
                                    value={range}
                                    onValueChange={(value) => setRange(value as DashboardDateRange)}
                                    disabled={loading}
                                >
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Chọn khoảng thời gian" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {RANGE_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Bộ lọc trạng thái */}
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <Filter className="h-3.5 w-3.5" />
                                    Trạng thái file
                                </label>
                                <Select
                                    value={status}
                                    onValueChange={(value) =>
                                        setStatus(value as DashboardStatusFilter)
                                    }
                                    disabled={loading}
                                >
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Chọn trạng thái" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {STATUS_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Bộ lọc khu vực */}
                            <div className="space-y-1">
                                <label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5" />
                                    Khu vực
                                </label>
                                <Select
                                    value={region}
                                    onValueChange={(value) =>
                                        setRegion(value as DashboardRegionFilter)
                                    }
                                    disabled={loading}
                                >
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Chọn khu vực" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {REGION_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Nút hành động */}
                        <div className="flex items-center gap-2 lg:self-end">
                            {hasCustomFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleResetFilters}
                                    disabled={loading || refreshing}
                                    className="h-9"
                                >
                                    <RotateCcw className="h-4 w-4 mr-1.5" />
                                    Đặt lại
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleRefresh}
                                disabled={loading || refreshing}
                                className="h-9"
                            >
                                <RefreshCw
                                    className={`h-4 w-4 mr-1.5 ${
                                        loading || refreshing ? 'animate-spin' : ''
                                    }`}
                                />
                                Làm mới
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Error State */}
            {error && (
                <Alert variant="destructive" className="bg-red-50/80">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Không thể tải dữ liệu dashboard</AlertTitle>
                    <AlertDescription className="mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <span>
                            {error}
                            {data &&
                                ' Dữ liệu hiển thị bên dưới là kết quả của lần tải trước đó.'}
                        </span>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={loading || refreshing}
                            className="shrink-0 bg-white text-red-700 border-red-300 hover:bg-red-50"
                        >
                            <RefreshCw
                                className={`h-4 w-4 mr-1.5 ${
                                    loading || refreshing ? 'animate-spin' : ''
                                }`}
                            />
                            Thử lại
                        </Button>
                    </AlertDescription>
                </Alert>
            )}

            {/* Loading State (initial load) */}
            {loading && !data && <DashboardLoadingSkeleton />}

            {/* Empty State */}
            {isEmpty && (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-16 px-4 text-center">
                        <div className="rounded-full bg-muted p-4 mb-4">
                            <Inbox className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <h2 className="text-lg font-semibold text-foreground">
                            Không có dữ liệu phù hợp với bộ lọc
                        </h2>
                        <p className="text-sm text-muted-foreground mt-1 max-w-md">
                            Chưa có người dùng hoặc file audio nào khớp với điều kiện lọc khu vực và
                            trạng thái hiện tại. Hãy thử thay đổi hoặc đặt lại bộ lọc.
                        </p>
                        <Button
                            type="button"
                            variant="default"
                            size="sm"
                            onClick={handleResetFilters}
                            disabled={refreshing}
                            className="mt-5"
                        >
                            <RotateCcw className="h-4 w-4 mr-1.5" />
                            Đặt lại bộ lọc
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Success State */}
            {data && !isEmpty && (
                <div
                    className={`space-y-6 transition-opacity duration-200 ${
                        refreshing || error ? 'opacity-60' : 'opacity-100'
                    }`}
                >
                    {/* Tầng 1: 6 KPI Cards */}
                    <KpiCards kpis={data.kpis} range={data.filters.range} />

                    {/* Tầng 2: Trend Area + Status Donut */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2">
                            <UploadTrendChart
                                data={data.trend}
                                granularity={data.trendGranularity}
                            />
                        </div>
                        <div>
                            <StatusDonutChart data={data.statusBreakdown} />
                        </div>
                    </div>

                    {/* Tầng 3: Demographics Bar Charts */}
                    <DemographicsCharts demographics={data.demographics} />

                    {/* Tầng 4: Activity Tables */}
                    <ActivityTables
                        topContributors={data.topContributors}
                        recentPendingFiles={data.recentPendingFiles}
                    />
                </div>
            )}
        </div>
    )
}
