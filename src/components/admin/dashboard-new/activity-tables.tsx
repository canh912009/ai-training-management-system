'use client'

import Link from 'next/link'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Award, Clock, ExternalLink } from 'lucide-react'
import {
    DashboardRecentPendingFile,
    DashboardTopContributor,
    Region,
} from '@/types'

export interface ActivityTablesProps {
    topContributors: DashboardTopContributor[]
    recentPendingFiles: DashboardRecentPendingFile[]
}

const REGION_LABELS: Record<Region, string> = {
    [Region.BAC]: 'Miền Bắc',
    [Region.TRUNG]: 'Miền Trung',
    [Region.NAM]: 'Miền Nam',
}

function getRegionLabel(region: Region | null): string {
    if (!region) {
        return 'Chưa rõ'
    }
    return REGION_LABELS[region] ?? 'Chưa rõ'
}

function formatDateTime(isoString: string): string {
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
    })
}

export function ActivityTables({
    topContributors,
    recentPendingFiles,
}: ActivityTablesProps) {
    return (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* Bảng 1: Top người đóng góp */}
            <Card>
                <CardHeader className="pb-4">
                    <CardTitle className="text-base font-semibold flex items-center gap-2">
                        <Award className="h-4 w-4 text-amber-500" />
                        Top người đóng góp
                    </CardTitle>
                    <CardDescription>
                        Tối đa 8 người dùng gửi nhiều file audio nhất trong phạm vi lọc
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {topContributors.length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-md border border-dashed text-center px-4">
                            <Award className="h-8 w-8 text-muted-foreground/50 mb-2" />
                            <p className="text-sm font-medium text-foreground">
                                Chưa có dữ liệu đóng góp
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                Không có người dùng nào tải lên file trong bộ lọc hiện tại.
                            </p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-10">#</TableHead>
                                    <TableHead>Số điện thoại</TableHead>
                                    <TableHead>Khu vực</TableHead>
                                    <TableHead className="text-right">Tổng file</TableHead>
                                    <TableHead className="text-right">Đã duyệt</TableHead>
                                    <TableHead className="text-right">Chờ duyệt</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {topContributors.map((contributor, index) => (
                                    <TableRow key={contributor.userId}>
                                        <TableCell className="font-medium text-muted-foreground">
                                            {index + 1}
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {contributor.phone}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="font-normal whitespace-nowrap">
                                                {getRegionLabel(contributor.region)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {new Intl.NumberFormat('vi-VN').format(
                                                contributor.totalFiles
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="success">
                                                {new Intl.NumberFormat('vi-VN').format(
                                                    contributor.approvedFiles
                                                )}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant="warning">
                                                {new Intl.NumberFormat('vi-VN').format(
                                                    contributor.pendingFiles
                                                )}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Bảng 2: File chờ duyệt gần nhất */}
            <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4">
                    <div className="space-y-1">
                        <CardTitle className="text-base font-semibold flex items-center gap-2">
                            <Clock className="h-4 w-4 text-blue-600" />
                            File chờ duyệt gần nhất
                        </CardTitle>
                        <CardDescription>
                            Xem nhanh danh sách mới nhất và mở trang duyệt để nghe audio trước khi quyết định
                        </CardDescription>
                    </div>
                    <Button asChild size="sm" variant="outline" className="shrink-0">
                        <Link href="/admin/training">
                            Mở trang duyệt
                            <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                        </Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {recentPendingFiles.length === 0 ? (
                        <div className="flex h-48 flex-col items-center justify-center rounded-md border border-dashed text-center px-4">
                            <Clock className="h-8 w-8 text-muted-foreground/50 mb-2" />
                            <p className="text-sm font-medium text-foreground">
                                Không có file chờ duyệt
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                Hiện không có file nào ở trạng thái chờ duyệt theo bộ lọc đang chọn.
                            </p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-16">ID</TableHead>
                                    <TableHead>Người gửi</TableHead>
                                    <TableHead>Nội dung (Việt / Hàn)</TableHead>
                                    <TableHead className="whitespace-nowrap">Thời gian</TableHead>
                                    <TableHead className="text-right">Thao tác</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentPendingFiles.map((file) => (
                                    <TableRow key={file.id}>
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            #{file.id}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap">
                                            <div className="font-medium text-sm">
                                                {file.userPhone}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {getRegionLabel(file.userRegion)}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-[220px]">
                                            {file.contentVietnamese || file.contentKorean ? (
                                                <div className="space-y-0.5">
                                                    {file.contentVietnamese && (
                                                        <p
                                                            className="truncate text-sm text-foreground"
                                                            title={file.contentVietnamese}
                                                        >
                                                            {file.contentVietnamese}
                                                        </p>
                                                    )}
                                                    {file.contentKorean && (
                                                        <p
                                                            className="truncate text-xs text-muted-foreground"
                                                            title={file.contentKorean}
                                                        >
                                                            {file.contentKorean}
                                                        </p>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    Chưa có nội dung
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                                            {formatDateTime(file.createdAt)}
                                        </TableCell>
                                        <TableCell className="text-right whitespace-nowrap">
                                            <Button asChild size="sm" variant="ghost" className="h-8 px-2.5 text-xs">
                                                <Link href="/admin/training">
                                                    Mở trang duyệt
                                                    <ExternalLink className="ml-1 h-3 w-3" />
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
