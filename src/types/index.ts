// Enums
export enum CommonFilter {
    ALL = 'all',
}

export enum TrainingStatus {
    PENDING = 'pending',
    APPROVED = 'approved',
    REJECTED = 'rejected'
}

export enum Gender {
    MALE = 'M',
    FEMALE = 'F',
    OTHER = 'O'
}

export enum Region {
    BAC = 'N',
    TRUNG = 'M',
    NAM = 'S'
}

// Interfaces
export interface User {
    id: number
    phone: string
    isAdmin: boolean
    age?: number
    gender?: Gender
    region?: Region
    createdAt: Date
    updatedAt: Date
}

export interface AudioTrainingFile {
    id: number
    userId: number
    filePath: string
    contentVietnamese?: string
    contentKorean?: string
    trainingStatus: TrainingStatus
    createdAt: Date
    updatedAt: Date
    user?: User
}

export interface ApiResponse<T = any> {
    success: boolean
    data: T | null
    message: string | null
    error: string | null
}

export interface LoginRequest {
    phone: string
    password: string
}

export interface RegisterRequest {
    phone: string
    password: string
    age?: number
    gender?: Gender
    region?: Region
}

export interface UpdateProfileRequest {
    age?: number
    gender?: Gender
    region?: Region
}

export interface UploadTrainingFileRequest {
    file: File
    contentVietnamese?: string
    contentKorean?: string
}

export interface DashboardStats {
    totalUsers: number
    totalFiles: number
    pendingFiles: number
    approvedFiles: number
    rejectedFiles: number
    todayUploads: number
}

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