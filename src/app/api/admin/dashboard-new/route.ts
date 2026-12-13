export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getAdminFromToken, createApiResponse } from '@/lib/auth'
import {
    CommonFilter,
    DashboardDateRange,
    DashboardDemographicItem,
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

function startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
}

function addDays(date: Date, days: number): Date {
    const next = new Date(date.getTime())
    next.setDate(next.getDate() + days)
    return next
}

function startOfWeekMonday(date: Date): Date {
    const dayStart = startOfDay(date)
    const diffToMonday = (dayStart.getDay() + 6) % 7
    return addDays(dayStart, -diffToMonday)
}

function pad2(value: number): string {
    return String(value).padStart(2, '0')
}

function formatDayKey(date: Date): string {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

function formatDayLabel(date: Date): string {
    return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}`
}

function formatMonthKey(date: Date): string {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`
}

function formatMonthLabel(date: Date): string {
    return `${pad2(date.getMonth() + 1)}/${date.getFullYear()}`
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

function getDateWindows(range: DashboardDateRange, todayStart: Date): {
    rangeStart: Date | null
    prevStart: Date | null
    granularity: DashboardTrendGranularity
} {
    if (range === 'all') {
        return {
            rangeStart: null,
            prevStart: null,
            granularity: 'month',
        }
    }

    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
    const rangeStart = addDays(todayStart, -(days - 1))
    const prevStart = addDays(rangeStart, -days)
    const granularity: DashboardTrendGranularity = range === '90d' ? 'week' : 'day'

    return { rangeStart, prevStart, granularity }
}

function buildTrend(
    files: Array<{ createdAt: Date; trainingStatus: string }>,
    granularity: DashboardTrendGranularity,
    rangeStart: Date | null,
    todayStart: Date
): DashboardTrendPoint[] {
    const buckets = new Map<string, DashboardTrendPoint>()

    if (granularity === 'day' && rangeStart) {
        let cursor = new Date(rangeStart.getTime())
        while (cursor <= todayStart) {
            const key = formatDayKey(cursor)
            buckets.set(key, {
                key,
                label: formatDayLabel(cursor),
                uploads: 0,
                approved: 0,
                rejected: 0,
                pending: 0,
            })
            cursor = addDays(cursor, 1)
        }
    } else if (granularity === 'week' && rangeStart) {
        let cursor = startOfWeekMonday(rangeStart)
        const lastWeekStart = startOfWeekMonday(todayStart)
        while (cursor <= lastWeekStart) {
            const key = formatDayKey(cursor)
            buckets.set(key, {
                key,
                label: formatDayLabel(cursor),
                uploads: 0,
                approved: 0,
                rejected: 0,
                pending: 0,
            })
            cursor = addDays(cursor, 7)
        }
    } else if (granularity === 'month') {
        if (files.length === 0) {
            return []
        }

        let earliest = files[0].createdAt
        for (const file of files) {
            if (file.createdAt < earliest) {
                earliest = file.createdAt
            }
        }

        let year = earliest.getFullYear()
        let month = earliest.getMonth()
        const endYear = todayStart.getFullYear()
        const endMonth = todayStart.getMonth()

        while (year < endYear || (year === endYear && month <= endMonth)) {
            const cursor = new Date(year, month, 1)
            const key = formatMonthKey(cursor)
            buckets.set(key, {
                key,
                label: formatMonthLabel(cursor),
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

    for (const file of files) {
        let key: string
        if (granularity === 'day') {
            key = formatDayKey(file.createdAt)
        } else if (granularity === 'week') {
            key = formatDayKey(startOfWeekMonday(file.createdAt))
        } else {
            key = formatMonthKey(file.createdAt)
        }

        const bucket = buckets.get(key)
        if (!bucket) {
            continue
        }

        bucket.uploads += 1
        if (file.trainingStatus === TrainingStatus.APPROVED) {
            bucket.approved += 1
        } else if (file.trainingStatus === TrainingStatus.REJECTED) {
            bucket.rejected += 1
        } else if (file.trainingStatus === TrainingStatus.PENDING) {
            bucket.pending += 1
        }
    }

    return Array.from(buckets.values())
}

function getAgeGroupKey(age: number | null): string {
    if (age === null || age === undefined) {
        return 'UNKNOWN'
    }
    if (age < 18) return '<18'
    if (age <= 25) return '18-25'
    if (age <= 35) return '26-35'
    if (age <= 50) return '36-50'
    return '>50'
}

function buildDemographics(
    users: Array<{ region: string | null; gender: string | null; age: number | null }>
): {
    byRegion: DashboardDemographicItem[]
    byGender: DashboardDemographicItem[]
    byAgeGroup: DashboardDemographicItem[]
} {
    const regionCounts = new Map<string, number>([
        [Region.BAC, 0],
        [Region.TRUNG, 0],
        [Region.NAM, 0],
        ['UNKNOWN', 0],
    ])

    const genderCounts = new Map<string, number>([
        [Gender.MALE, 0],
        [Gender.FEMALE, 0],
        [Gender.OTHER, 0],
        ['UNKNOWN', 0],
    ])

    const ageCounts = new Map<string, number>([
        ['<18', 0],
        ['18-25', 0],
        ['26-35', 0],
        ['36-50', 0],
        ['>50', 0],
        ['UNKNOWN', 0],
    ])

    for (const user of users) {
        const regionKey = user.region && regionCounts.has(user.region) ? user.region : 'UNKNOWN'
        regionCounts.set(regionKey, (regionCounts.get(regionKey) ?? 0) + 1)

        const genderKey = user.gender && genderCounts.has(user.gender) ? user.gender : 'UNKNOWN'
        genderCounts.set(genderKey, (genderCounts.get(genderKey) ?? 0) + 1)

        const ageKey = getAgeGroupKey(user.age)
        ageCounts.set(ageKey, (ageCounts.get(ageKey) ?? 0) + 1)
    }

    return {
        byRegion: [
            { key: Region.BAC, label: 'Miền Bắc', count: regionCounts.get(Region.BAC) ?? 0 },
            { key: Region.TRUNG, label: 'Miền Trung', count: regionCounts.get(Region.TRUNG) ?? 0 },
            { key: Region.NAM, label: 'Miền Nam', count: regionCounts.get(Region.NAM) ?? 0 },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: regionCounts.get('UNKNOWN') ?? 0 },
        ],
        byGender: [
            { key: Gender.MALE, label: 'Nam', count: genderCounts.get(Gender.MALE) ?? 0 },
            { key: Gender.FEMALE, label: 'Nữ', count: genderCounts.get(Gender.FEMALE) ?? 0 },
            { key: Gender.OTHER, label: 'Khác', count: genderCounts.get(Gender.OTHER) ?? 0 },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: genderCounts.get('UNKNOWN') ?? 0 },
        ],
        byAgeGroup: [
            { key: '<18', label: 'Dưới 18', count: ageCounts.get('<18') ?? 0 },
            { key: '18-25', label: '18 - 25', count: ageCounts.get('18-25') ?? 0 },
            { key: '26-35', label: '26 - 35', count: ageCounts.get('26-35') ?? 0 },
            { key: '36-50', label: '36 - 50', count: ageCounts.get('36-50') ?? 0 },
            { key: '>50', label: 'Trên 50', count: ageCounts.get('>50') ?? 0 },
            { key: 'UNKNOWN', label: 'Chưa rõ', count: ageCounts.get('UNKNOWN') ?? 0 },
        ],
    }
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
        const todayStart = startOfDay(now)
        const { rangeStart, prevStart, granularity } = getDateWindows(range, todayStart)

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

        const fileInRangeWhere: Prisma.AudioTrainingFileWhereInput = {
            ...fileBaseWhere,
            ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
        }

        const shouldFetchPending =
            status === CommonFilter.ALL || status === TrainingStatus.PENDING

        const [
            usersForDemographics,
            newUsersCountOrNull,
            prevPeriodUsers,
            fileStatusGroups,
            prevPeriodFiles,
            todayUploads,
            trendFiles,
            contributorGroups,
            recentPendingRaw,
        ] = await Promise.all([
            db.user.findMany({
                where: userRegionWhere,
                select: {
                    region: true,
                    gender: true,
                    age: true,
                },
            }),
            rangeStart
                ? db.user.count({
                      where: {
                          ...userRegionWhere,
                          createdAt: { gte: rangeStart },
                      },
                  })
                : Promise.resolve(null),
            prevStart && rangeStart
                ? db.user.count({
                      where: {
                          ...userRegionWhere,
                          createdAt: {
                              gte: prevStart,
                              lt: rangeStart,
                          },
                      },
                  })
                : Promise.resolve(0),
            db.audioTrainingFile.groupBy({
                by: ['trainingStatus'],
                where: fileBaseWhere,
                _count: { _all: true },
            }),
            prevStart && rangeStart
                ? db.audioTrainingFile.count({
                      where: {
                          ...fileBaseWhere,
                          createdAt: {
                              gte: prevStart,
                              lt: rangeStart,
                          },
                      },
                  })
                : Promise.resolve(0),
            db.audioTrainingFile.count({
                where: {
                    ...fileBaseWhere,
                    createdAt: { gte: todayStart },
                },
            }),
            db.audioTrainingFile.findMany({
                where: fileInRangeWhere,
                select: {
                    createdAt: true,
                    trainingStatus: true,
                },
            }),
            db.audioTrainingFile.groupBy({
                by: ['userId', 'trainingStatus'],
                where: fileInRangeWhere,
                _count: { _all: true },
            }),
            shouldFetchPending
                ? db.audioTrainingFile.findMany({
                      where: {
                          ...fileRegionWhere,
                          trainingStatus: TrainingStatus.PENDING,
                          ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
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

        const totalUsers = usersForDemographics.length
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
        const filesInRange = trendFiles.length
        const filesGrowthPercent =
            range === 'all' ? null : calculateGrowthPercent(filesInRange, prevPeriodFiles)
        const approvalRate =
            totalFiles > 0 ? roundOneDecimal((approvedFiles / totalFiles) * 100) : 0

        const statusBreakdown: DashboardStatusBreakdownItem[] = [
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

        const contributorMap = new Map<
            number,
            {
                totalFiles: number
                approvedFiles: number
                pendingFiles: number
                rejectedFiles: number
            }
        >()

        for (const group of contributorGroups) {
            const current = contributorMap.get(group.userId) ?? {
                totalFiles: 0,
                approvedFiles: 0,
                pendingFiles: 0,
                rejectedFiles: 0,
            }
            const count = group._count._all
            current.totalFiles += count
            if (group.trainingStatus === TrainingStatus.APPROVED) {
                current.approvedFiles += count
            } else if (group.trainingStatus === TrainingStatus.PENDING) {
                current.pendingFiles += count
            } else if (group.trainingStatus === TrainingStatus.REJECTED) {
                current.rejectedFiles += count
            }
            contributorMap.set(group.userId, current)
        }

        const topEntries = Array.from(contributorMap.entries())
            .sort((a, b) => {
                if (b[1].totalFiles !== a[1].totalFiles) {
                    return b[1].totalFiles - a[1].totalFiles
                }
                if (b[1].approvedFiles !== a[1].approvedFiles) {
                    return b[1].approvedFiles - a[1].approvedFiles
                }
                return a[0] - b[0]
            })
            .slice(0, 8)

        let topContributors: DashboardTopContributor[] = []
        if (topEntries.length > 0) {
            const topUserIds = topEntries.map(([userId]) => userId)
            const topUsers = await db.user.findMany({
                where: { id: { in: topUserIds } },
                select: {
                    id: true,
                    phone: true,
                    region: true,
                },
            })
            const userById = new Map(topUsers.map((u) => [u.id, u]))

            topContributors = topEntries
                .map(([userId, counts]) => {
                    const user = userById.get(userId)
                    if (!user) {
                        return null
                    }
                    return {
                        userId: user.id,
                        phone: user.phone,
                        region: (user.region as Region | null) ?? null,
                        totalFiles: counts.totalFiles,
                        approvedFiles: counts.approvedFiles,
                        pendingFiles: counts.pendingFiles,
                        rejectedFiles: counts.rejectedFiles,
                    }
                })
                .filter((item): item is DashboardTopContributor => item !== null)
        }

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
            trend: buildTrend(trendFiles, granularity, rangeStart, todayStart),
            statusBreakdown,
            demographics: buildDemographics(usersForDemographics),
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
