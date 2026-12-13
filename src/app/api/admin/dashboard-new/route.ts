export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getAdminFromToken, createApiResponse } from '@/lib/auth'
import {
    CommonFilter,
    DashboardDateRange,
    DashboardDemographics,
    DashboardNewData,
    DashboardRecentPendingFile,
    DashboardStatusBreakdownItem,
    DashboardTopContributor,
    DashboardTrendGranularity,
    DashboardTrendPoint,
    Gender,
    Region,
    TrainingStatus,
} from '@/types'

// Chuẩn hóa múi giờ Việt Nam (UTC+7, không có DST) để đồng bộ giữa local/Docker/cloud
const VN_OFFSET_HOURS = 7
const VN_OFFSET_MS = VN_OFFSET_HOURS * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const querySchema = z.object({
    range: z.enum(['7d', '30d', '90d', 'all']).default('30d'),
    status: z
        .enum([
            CommonFilter.ALL,
            TrainingStatus.PENDING,
            TrainingStatus.APPROVED,
            TrainingStatus.REJECTED,
        ])
        .default(CommonFilter.ALL),
    region: z
        .enum([CommonFilter.ALL, Region.BAC, Region.TRUNG, Region.NAM])
        .default(CommonFilter.ALL),
})

interface VnCalendarDate {
    year: number
    month: number // 0-indexed (0..11)
    day: number
}

interface DemographicsAggregateRow {
    totalUsers: bigint | number
    regionN: bigint | number | null
    regionM: bigint | number | null
    regionS: bigint | number | null
    regionUnknown: bigint | number | null
    genderM: bigint | number | null
    genderF: bigint | number | null
    genderO: bigint | number | null
    genderUnknown: bigint | number | null
    ageUnder18: bigint | number | null
    age18To25: bigint | number | null
    age26To35: bigint | number | null
    age36To50: bigint | number | null
    ageOver50: bigint | number | null
    ageUnknown: bigint | number | null
}

interface TrendAggregateRow {
    bucketKey: string
    uploads: bigint | number
    approved: bigint | number | null
    rejected: bigint | number | null
    pending: bigint | number | null
}

interface TopContributorRow {
    userId: number
    phone: string
    region: string | null
    totalFiles: bigint | number
    approvedFiles: bigint | number | null
    pendingFiles: bigint | number | null
    rejectedFiles: bigint | number | null
}

function toCount(value: bigint | number | null | undefined): number {
    if (value === null || value === undefined) {
        return 0
    }
    return Number(value)
}

function pad2(value: number): string {
    return String(value).padStart(2, '0')
}

function toVnCalendarDate(utcDate: Date): VnCalendarDate {
    const shifted = new Date(utcDate.getTime() + VN_OFFSET_MS)
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth(),
        day: shifted.getUTCDate(),
    }
}

function vnMidnightToUtc(date: VnCalendarDate): Date {
    return new Date(Date.UTC(date.year, date.month, date.day, 0, 0, 0, 0) - VN_OFFSET_MS)
}

function addVnDays(date: VnCalendarDate, days: number): VnCalendarDate {
    const utc = new Date(Date.UTC(date.year, date.month, date.day) + days * DAY_MS)
    return {
        year: utc.getUTCFullYear(),
        month: utc.getUTCMonth(),
        day: utc.getUTCDate(),
    }
}

function startOfVnWeekMonday(date: VnCalendarDate): VnCalendarDate {
    const utcDay = new Date(Date.UTC(date.year, date.month, date.day)).getUTCDay()
    const diffToMonday = (utcDay + 6) % 7
    return addVnDays(date, -diffToMonday)
}

function formatDayKey(date: VnCalendarDate): string {
    return `${date.year}-${pad2(date.month + 1)}-${pad2(date.day)}`
}

function formatDayLabel(date: VnCalendarDate): string {
    return `${pad2(date.day)}/${pad2(date.month + 1)}`
}

function formatMonthKey(year: number, month: number): string {
    return `${year}-${pad2(month + 1)}`
}

function formatMonthLabel(year: number, month: number): string {
    return `${pad2(month + 1)}/${year}`
}

function parseMonthKey(key: string): { year: number; month: number } | null {
    const match = /^(\d{4})-(\d{2})$/.exec(key)
    if (!match) return null
    const year = Number(match[1])
    const month = Number(match[2]) - 1
    if (month < 0 || month > 11) return null
    return { year, month }
}

function formatLabelFromKey(key: string, granularity: DashboardTrendGranularity): string {
    if (granularity === 'month') {
        const parsed = parseMonthKey(key)
        return parsed ? formatMonthLabel(parsed.year, parsed.month) : key
    }
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
    return match ? `${match[3]}/${match[2]}` : key
}

function roundOneDecimal(value: number): number {
    return Math.round(value * 10) / 10
}

function calculateGrowthPercent(current: number, previous: number): number {
    if (previous === 0) {
        return current > 0 ? 100 : 0
    }
    return roundOneDecimal(((current - previous) / previous) * 100)
}

function getDateWindows(range: DashboardDateRange, todayVn: VnCalendarDate): {
    rangeStartVn: VnCalendarDate | null
    rangeStartUtc: Date | null
    prevStartUtc: Date | null
    granularity: DashboardTrendGranularity
} {
    if (range === 'all') {
        return {
            rangeStartVn: null,
            rangeStartUtc: null,
            prevStartUtc: null,
            granularity: 'month',
        }
    }

    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
    const rangeStartVn = addVnDays(todayVn, -(days - 1))
    const prevStartVn = addVnDays(rangeStartVn, -days)
    const granularity: DashboardTrendGranularity = range === '90d' ? 'week' : 'day'

    return {
        rangeStartVn,
        rangeStartUtc: vnMidnightToUtc(rangeStartVn),
        prevStartUtc: vnMidnightToUtc(prevStartVn),
        granularity,
    }
}

function buildTrendFromAggregates(
    rows: TrendAggregateRow[],
    granularity: DashboardTrendGranularity,
    rangeStartVn: VnCalendarDate | null,
    todayVn: VnCalendarDate
): DashboardTrendPoint[] {
    const buckets = new Map<string, DashboardTrendPoint>()

    if (granularity === 'day' && rangeStartVn) {
        const endKey = formatDayKey(todayVn)
        let cursor = rangeStartVn
        while (formatDayKey(cursor) <= endKey) {
            const key = formatDayKey(cursor)
            buckets.set(key, {
                key,
                label: formatDayLabel(cursor),
                uploads: 0,
                approved: 0,
                rejected: 0,
                pending: 0,
            })
            cursor = addVnDays(cursor, 1)
        }
    } else if (granularity === 'week' && rangeStartVn) {
        let cursor = startOfVnWeekMonday(rangeStartVn)
        const lastWeekKey = formatDayKey(startOfVnWeekMonday(todayVn))
        while (formatDayKey(cursor) <= lastWeekKey) {
            const key = formatDayKey(cursor)
            buckets.set(key, {
                key,
                label: formatDayLabel(cursor),
                uploads: 0,
                approved: 0,
                rejected: 0,
                pending: 0,
            })
            cursor = addVnDays(cursor, 7)
        }
    } else if (granularity === 'month') {
        if (rows.length === 0) {
            return []
        }

        const firstParsed = parseMonthKey(rows[0].bucketKey)
        const lastRowParsed = parseMonthKey(rows[rows.length - 1].bucketKey)
        if (firstParsed) {
            let year = firstParsed.year
            let month = firstParsed.month
            let endYear = todayVn.year
            let endMonth = todayVn.month

            if (
                lastRowParsed &&
                (lastRowParsed.year > endYear ||
                    (lastRowParsed.year === endYear && lastRowParsed.month > endMonth))
            ) {
                endYear = lastRowParsed.year
                endMonth = lastRowParsed.month
            }

            while (year < endYear || (year === endYear && month <= endMonth)) {
                const key = formatMonthKey(year, month)
                buckets.set(key, {
                    key,
                    label: formatMonthLabel(year, month),
                    uploads: 0,
                    approved: 0,
                    rejected: 0,
                    pending: 0,
                })
                month += 1
                if (month > 11) {
                    month = 0
                    year += 1
                }
            }
        }
    }

    for (const row of rows) {
        const key = row.bucketKey
        const existing = buckets.get(key)
        const point: DashboardTrendPoint = existing ?? {
            key,
            label: formatLabelFromKey(key, granularity),
            uploads: 0,
            approved: 0,
            rejected: 0,
            pending: 0,
        }

        point.uploads += toCount(row.uploads)
        point.approved += toCount(row.approved)
        point.rejected += toCount(row.rejected)
        point.pending += toCount(row.pending)

        if (!existing) {
            buckets.set(key, point)
        }
    }

    return Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key))
}

function buildDemographicsFromAggregate(row?: DemographicsAggregateRow): DashboardDemographics {
    return {
        byRegion: [
            { key: Region.BAC, label: 'Miền Bắc', count: toCount(row?.regionN) },
            { key: Region.TRUNG, label: 'Miền Trung', count: toCount(row?.regionM) },
            { key: Region.NAM, label: 'Miền Nam', count: toCount(row?.regionS) },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: toCount(row?.regionUnknown) },
        ],
        byGender: [
            { key: Gender.MALE, label: 'Nam', count: toCount(row?.genderM) },
            { key: Gender.FEMALE, label: 'Nữ', count: toCount(row?.genderF) },
            { key: Gender.OTHER, label: 'Khác', count: toCount(row?.genderO) },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: toCount(row?.genderUnknown) },
        ],
        byAgeGroup: [
            { key: '<18', label: 'Dưới 18', count: toCount(row?.ageUnder18) },
            { key: '18-25', label: '18 - 25', count: toCount(row?.age18To25) },
            { key: '26-35', label: '26 - 35', count: toCount(row?.age26To35) },
            { key: '36-50', label: '36 - 50', count: toCount(row?.age36To50) },
            { key: '>50', label: 'Trên 50', count: toCount(row?.ageOver50) },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: toCount(row?.ageUnknown) },
        ],
    }
}

function buildStatusBreakdown(
    approvedFiles: number,
    pendingFiles: number,
    rejectedFiles: number,
    totalFiles: number
): DashboardStatusBreakdownItem[] {
    return [
        {
            status: TrainingStatus.APPROVED,
            label: 'Đã duyệt',
            count: approvedFiles,
            percentage:
                totalFiles > 0 ? roundOneDecimal((approvedFiles / totalFiles) * 100) : 0,
        },
        {
            status: TrainingStatus.PENDING,
            label: 'Chờ duyệt',
            count: pendingFiles,
            percentage:
                totalFiles > 0 ? roundOneDecimal((pendingFiles / totalFiles) * 100) : 0,
        },
        {
            status: TrainingStatus.REJECTED,
            label: 'Từ chối',
            count: rejectedFiles,
            percentage:
                totalFiles > 0 ? roundOneDecimal((rejectedFiles / totalFiles) * 100) : 0,
        },
    ]
}

export async function GET(request: NextRequest) {
    try {
        const admin = await getAdminFromToken(request)
        if (!admin) {
            return NextResponse.json(
                createApiResponse(false, null, null, 'Unauthorized'),
                { status: 401 }
            )
        }

        const { searchParams } = new URL(request.url)
        const parsedQuery = querySchema.safeParse({
            range: searchParams.get('range') ?? undefined,
            status: searchParams.get('status') ?? undefined,
            region: searchParams.get('region') ?? undefined,
        })

        if (!parsedQuery.success) {
            return NextResponse.json(
                createApiResponse(false, null, null, 'Tham số truy vấn không hợp lệ'),
                { status: 400 }
            )
        }

        const { range, status, region } = parsedQuery.data
        const now = new Date()
        const todayVn = toVnCalendarDate(now)
        const todayStartUtc = vnMidnightToUtc(todayVn)
        const { rangeStartVn, rangeStartUtc, prevStartUtc, granularity } = getDateWindows(
            range,
            todayVn
        )

        const userRegionWhere: Prisma.UserWhereInput =
            region !== CommonFilter.ALL ? { region } : {}

        const fileRegionWhere: Prisma.AudioTrainingFileWhereInput =
            region !== CommonFilter.ALL ? { user: { region } } : {}

        const fileStatusWhere: Prisma.AudioTrainingFileWhereInput =
            status !== CommonFilter.ALL ? { trainingStatus: status } : {}

        const fileBaseWhere: Prisma.AudioTrainingFileWhereInput = {
            ...fileRegionWhere,
            ...fileStatusWhere,
        }

        const userRegionSqlWhere =
            region !== CommonFilter.ALL
                ? Prisma.sql`WHERE region = ${region}`
                : Prisma.empty

        const fileSqlConditions: Prisma.Sql[] = []
        if (region !== CommonFilter.ALL) {
            fileSqlConditions.push(Prisma.sql`u.region = ${region}`)
        }
        if (status !== CommonFilter.ALL) {
            fileSqlConditions.push(Prisma.sql`f.training_status = ${status}`)
        }
        if (rangeStartUtc) {
            fileSqlConditions.push(Prisma.sql`f.created_at >= ${rangeStartUtc}`)
        }
        const fileInRangeSqlWhere =
            fileSqlConditions.length > 0
                ? Prisma.sql`WHERE ${Prisma.join(fileSqlConditions, ' AND ')}`
                : Prisma.empty

        const trendUserJoinSql =
            region !== CommonFilter.ALL
                ? Prisma.sql`INNER JOIN users u ON u.id = f.user_id`
                : Prisma.empty

        const trendBucketExpr =
            granularity === 'day'
                ? Prisma.sql`DATE_FORMAT(DATE_ADD(f.created_at, INTERVAL 7 HOUR), '%Y-%m-%d')`
                : granularity === 'week'
                    ? Prisma.sql`DATE_FORMAT(DATE_SUB(DATE(DATE_ADD(f.created_at, INTERVAL 7 HOUR)), INTERVAL WEEKDAY(DATE_ADD(f.created_at, INTERVAL 7 HOUR)) DAY), '%Y-%m-%d')`
                    : Prisma.sql`DATE_FORMAT(DATE_ADD(f.created_at, INTERVAL 7 HOUR), '%Y-%m')`

        const shouldFetchPending =
            status === CommonFilter.ALL || status === TrainingStatus.PENDING

        const [
            demographicsRows,
            newUsersCountOrNull,
            prevPeriodUsers,
            fileStatusGroups,
            prevPeriodFiles,
            todayUploads,
            trendRows,
            topContributorRows,
            recentPendingRaw,
        ] = await Promise.all([
            db.$queryRaw<DemographicsAggregateRow[]>(Prisma.sql`
                SELECT
                    COUNT(*) AS totalUsers,
                    COALESCE(SUM(CASE WHEN region = 'N' THEN 1 ELSE 0 END), 0) AS regionN,
                    COALESCE(SUM(CASE WHEN region = 'M' THEN 1 ELSE 0 END), 0) AS regionM,
                    COALESCE(SUM(CASE WHEN region = 'S' THEN 1 ELSE 0 END), 0) AS regionS,
                    COALESCE(SUM(CASE WHEN region IS NULL OR region NOT IN ('N', 'M', 'S') THEN 1 ELSE 0 END), 0) AS regionUnknown,
                    COALESCE(SUM(CASE WHEN gender = 'M' THEN 1 ELSE 0 END), 0) AS genderM,
                    COALESCE(SUM(CASE WHEN gender = 'F' THEN 1 ELSE 0 END), 0) AS genderF,
                    COALESCE(SUM(CASE WHEN gender = 'O' THEN 1 ELSE 0 END), 0) AS genderO,
                    COALESCE(SUM(CASE WHEN gender IS NULL OR gender NOT IN ('M', 'F', 'O') THEN 1 ELSE 0 END), 0) AS genderUnknown,
                    COALESCE(SUM(CASE WHEN age IS NOT NULL AND age < 18 THEN 1 ELSE 0 END), 0) AS ageUnder18,
                    COALESCE(SUM(CASE WHEN age >= 18 AND age <= 25 THEN 1 ELSE 0 END), 0) AS age18To25,
                    COALESCE(SUM(CASE WHEN age >= 26 AND age <= 35 THEN 1 ELSE 0 END), 0) AS age26To35,
                    COALESCE(SUM(CASE WHEN age >= 36 AND age <= 50 THEN 1 ELSE 0 END), 0) AS age36To50,
                    COALESCE(SUM(CASE WHEN age > 50 THEN 1 ELSE 0 END), 0) AS ageOver50,
                    COALESCE(SUM(CASE WHEN age IS NULL THEN 1 ELSE 0 END), 0) AS ageUnknown
                FROM users
                ${userRegionSqlWhere}
            `),
            rangeStartUtc
                ? db.user.count({
                      where: {
                          ...userRegionWhere,
                          createdAt: { gte: rangeStartUtc },
                      },
                  })
                : Promise.resolve(null),
            prevStartUtc && rangeStartUtc
                ? db.user.count({
                      where: {
                          ...userRegionWhere,
                          createdAt: {
                              gte: prevStartUtc,
                              lt: rangeStartUtc,
                          },
                      },
                  })
                : Promise.resolve(0),
            db.audioTrainingFile.groupBy({
                by: ['trainingStatus'],
                where: fileBaseWhere,
                _count: { _all: true },
            }),
            prevStartUtc && rangeStartUtc
                ? db.audioTrainingFile.count({
                      where: {
                          ...fileBaseWhere,
                          createdAt: {
                              gte: prevStartUtc,
                              lt: rangeStartUtc,
                          },
                      },
                  })
                : Promise.resolve(0),
            db.audioTrainingFile.count({
                where: {
                    ...fileBaseWhere,
                    createdAt: { gte: todayStartUtc },
                },
            }),
            db.$queryRaw<TrendAggregateRow[]>(Prisma.sql`
                SELECT
                    ${trendBucketExpr} AS bucketKey,
                    COUNT(*) AS uploads,
                    COALESCE(SUM(CASE WHEN f.training_status = 'approved' THEN 1 ELSE 0 END), 0) AS approved,
                    COALESCE(SUM(CASE WHEN f.training_status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejected,
                    COALESCE(SUM(CASE WHEN f.training_status = 'pending' THEN 1 ELSE 0 END), 0) AS pending
                FROM audio_training_files f
                ${trendUserJoinSql}
                ${fileInRangeSqlWhere}
                GROUP BY bucketKey
                ORDER BY bucketKey ASC
            `),
            db.$queryRaw<TopContributorRow[]>(Prisma.sql`
                SELECT
                    u.id AS userId,
                    u.phone AS phone,
                    u.region AS region,
                    COUNT(*) AS totalFiles,
                    COALESCE(SUM(CASE WHEN f.training_status = 'approved' THEN 1 ELSE 0 END), 0) AS approvedFiles,
                    COALESCE(SUM(CASE WHEN f.training_status = 'pending' THEN 1 ELSE 0 END), 0) AS pendingFiles,
                    COALESCE(SUM(CASE WHEN f.training_status = 'rejected' THEN 1 ELSE 0 END), 0) AS rejectedFiles
                FROM audio_training_files f
                INNER JOIN users u ON u.id = f.user_id
                ${fileInRangeSqlWhere}
                GROUP BY u.id, u.phone, u.region
                ORDER BY totalFiles DESC, approvedFiles DESC, u.id ASC
                LIMIT 8
            `),
            shouldFetchPending
                ? db.audioTrainingFile.findMany({
                      where: {
                          ...fileRegionWhere,
                          trainingStatus: TrainingStatus.PENDING,
                          ...(rangeStartUtc ? { createdAt: { gte: rangeStartUtc } } : {}),
                      },
                      orderBy: { createdAt: 'desc' },
                      take: 8,
                      select: {
                          id: true,
                          userId: true,
                          contentVietnamese: true,
                          contentKorean: true,
                          createdAt: true,
                          user: {
                              select: {
                                  phone: true,
                                  region: true,
                              },
                          },
                      },
                  })
                : Promise.resolve([]),
        ])

        const demographicsRow = demographicsRows[0]
        const totalUsers = toCount(demographicsRow?.totalUsers)
        const newUsersInRange = newUsersCountOrNull ?? totalUsers
        const usersGrowthPercent =
            range === 'all' ? null : calculateGrowthPercent(newUsersInRange, prevPeriodUsers)

        let approvedFiles = 0
        let pendingFiles = 0
        let rejectedFiles = 0
        for (const group of fileStatusGroups) {
            if (group.trainingStatus === TrainingStatus.APPROVED) {
                approvedFiles = group._count._all
            } else if (group.trainingStatus === TrainingStatus.PENDING) {
                pendingFiles = group._count._all
            } else if (group.trainingStatus === TrainingStatus.REJECTED) {
                rejectedFiles = group._count._all
            }
        }

        const totalFiles = approvedFiles + pendingFiles + rejectedFiles
        const filesInRange = trendRows.reduce((sum, row) => sum + toCount(row.uploads), 0)
        const filesGrowthPercent =
            range === 'all' ? null : calculateGrowthPercent(filesInRange, prevPeriodFiles)
        const approvalRate =
            totalFiles > 0 ? roundOneDecimal((approvedFiles / totalFiles) * 100) : 0

        const topContributors: DashboardTopContributor[] = topContributorRows.map((row) => ({
            userId: Number(row.userId),
            phone: row.phone,
            region: (row.region as Region | null) ?? null,
            totalFiles: toCount(row.totalFiles),
            approvedFiles: toCount(row.approvedFiles),
            pendingFiles: toCount(row.pendingFiles),
            rejectedFiles: toCount(row.rejectedFiles),
        }))

        const recentPendingFiles: DashboardRecentPendingFile[] = recentPendingRaw.map((file) => ({
            id: file.id,
            userId: file.userId,
            userPhone: file.user.phone,
            userRegion: (file.user.region as Region | null) ?? null,
            contentVietnamese: file.contentVietnamese,
            contentKorean: file.contentKorean,
            createdAt: file.createdAt.toISOString(),
        }))

        const data: DashboardNewData = {
            filters: {
                range,
                status,
                region,
            },
            generatedAt: now.toISOString(),
            kpis: {
                totalUsers,
                newUsersInRange,
                usersGrowthPercent,
                totalFiles,
                filesInRange,
                filesGrowthPercent,
                approvalRate,
                pendingFiles,
                approvedFiles,
                rejectedFiles,
                todayUploads,
            },
            trendGranularity: granularity,
            trend: buildTrendFromAggregates(trendRows, granularity, rangeStartVn, todayVn),
            statusBreakdown: buildStatusBreakdown(
                approvedFiles,
                pendingFiles,
                rejectedFiles,
                totalFiles
            ),
            demographics: buildDemographicsFromAggregate(demographicsRow),
            topContributors,
            recentPendingFiles,
        }

        return NextResponse.json(
            createApiResponse<DashboardNewData>(true, data, 'Lấy dữ liệu dashboard thành công'),
            { status: 200 }
        )
    } catch (error) {
        console.error('Dashboard new stats error:', error)
        return NextResponse.json(
            createApiResponse(false, null, null, 'Lỗi hệ thống'),
            { status: 500 }
        )
    }
}
