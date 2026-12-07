export interface ReportMetrics {
  totalId: number;
  usaId: number;
  bdId: number;
  warmupId: number;
  dlSubmitted: number;
  dlSuccessful: number;
  liveId: number;
  posts: number;
  totalLead: number;
  idCreated: number;
}

export interface DailyReport extends ReportMetrics {
  id: string;
  name: string;
  reportDate: string; // YYYY-MM-DD
  note?: string;
  submissionType: 'quick' | 'full';
  createdByUid?: string;
  createdAt: string; // ISO string
}

export interface UserProfile {
  name: string;
  avatar?: string;
}

export interface DailyTargets {
  postsTarget: number;
  leadsTarget: number;
}

export interface ShiftMemberSummary {
  name: string;
  avatar?: string;
  warmupId: number;
  liveId: number;
  dlSubmitted: number;
  totalId: number;
  posts: number;
  totalLead: number;
  note?: string;
  hasSubmittedForDate: boolean;
  lastUpdated?: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar?: string;
  latestTotalId: number;
  latestLiveId: number;
  latestWarmupId: number;
  totalLeads: number;
  totalPosts: number;
  totalDlSubmitted: number;
  totalDlSuccessful: number;
  reportCount: number;
  lastUpdated: string;
}

export interface AdminStatus {
  configured: boolean;
  envOverride: boolean;
  isAdmin: boolean;
  isServerAdmin?: boolean;
}

export interface MemberEmailMapping {
  id: string;
  memberName: string;
  email: string;
}

export type ThemeMode = 'dark' | 'cream';
