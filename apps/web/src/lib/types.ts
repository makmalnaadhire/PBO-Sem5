export type UserRole = "user" | "auditor" | "admin";
export type AccountStatus = "pending" | "active" | "rejected";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
}

export interface AuditorProfile {
  homeInstitutionId: string | null;
  homeInstitutionName: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

export interface AuthResponse {
  user: AuthUser;
  auditorProfile: AuditorProfile | null;
  redirectTo: string;
}

export interface SessionResponse {
  user: AuthUser;
  auditorProfile: AuditorProfile | null;
}

export interface InstitutionOption {
  id: string;
  name: string;
  city: string;
}

export interface InstitutionAdmin {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InstitutionInput {
  name: string;
  slug: string;
  address: string;
  city: string;
  description: string;
  isActive: boolean;
}

export interface IndicatorAdmin {
  id: string;
  zoneId: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  isCritical: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ZoneAdmin {
  id: string;
  name: string;
  description: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  indicators: IndicatorAdmin[];
}

export interface ZoneInput {
  name?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface IndicatorInput {
  name?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
  isCritical?: boolean;
}

export type TemplateStatus = "draft" | "active" | "archived";

export interface TemplateVersionItem {
  indicatorId: string;
  zoneName: string;
  zoneDescription: string | null;
  zoneSortOrder: number;
  indicatorName: string;
  indicatorDescription: string | null;
  indicatorSortOrder: number;
  isCritical: boolean;
  stage: number;
  weight: number;
}

export interface TemplateVersionSummary {
  id: string;
  versionNumber: number;
  status: TemplateStatus;
  notes: string | null;
  createdAt: string;
  activatedAt: string | null;
  itemCount: number;
  totalWeight: number;
}

export interface TemplateVersionDetail extends TemplateVersionSummary {
  items: TemplateVersionItem[];
}

export interface MasterAuditOverview {
  zones: ZoneAdmin[];
  versions: TemplateVersionSummary[];
  activeVersion: TemplateVersionDetail | null;
  draftVersion: TemplateVersionDetail | null;
}

export interface DraftWeightInput {
  indicatorId: string;
  weight: number;
  stage?: number;
}

export interface SaveChecklistDraftInput {
  notes?: string;
  items: DraftWeightInput[];
}

export type ReportStatus =
  | "submitted"
  | "assigned"
  | "in_review"
  | "in_audit"
  | "pending_monitor"
  | "revision_required"
  | "published"
  | "rejected"
  | "archived";

export interface ModerationReport {
  id: string;
  description: string;
  locationDetail: string;
  status: ReportStatus;
  upvoteCount: number;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  institution: { id: string; name: string };
  reporter: { id: string; fullName: string; email: string };
}

export interface ModerationActionSummary {
  id: string;
  action: "archive";
  previousStatus: ReportStatus;
  reason: string;
  createdAt: string;
}

export interface ArchiveReportResponse {
  report: ModerationReport;
  moderationAction: ModerationActionSummary;
}

export interface DirectoryInstitutionSummary {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  description: string;
  latestScore: number | null;
  publishedAt: string | null;
}

export interface DirectoryListResponse {
  institutions: DirectoryInstitutionSummary[];
}

export interface PublicScoreIndicator {
  indicatorName: string;
  score: number;
  weight: number;
}

export interface PublicScoreZone {
  zoneName: string;
  score: number;
  indicators: PublicScoreIndicator[];
}

export interface DirectoryLatestScore {
  id: string;
  totalScore: number;
  computedScore: number;
  capped: boolean;
  capReason: string | null;
  criticalIndicators: Array<{
    indicatorId: string;
    indicatorName: string;
    score: number;
  }>;
  publishedAt: string;
  templateVersionNumber: number;
  zones: PublicScoreZone[];
}

export interface DirectoryReport {
  id: string;
  description: string;
  locationDetail: string;
  status: ReportStatus;
  upvoteCount: number;
  createdAt: string;
  updatedAt: string;
  viewerHasUpvoted: boolean;
  viewerIsReporter: boolean;
  officialReportUrl: string | null;
}

export interface InstitutionDetailResponse {
  institution: {
    id: string;
    name: string;
    slug: string;
    address: string;
    city: string;
    description: string;
  };
  latestScore: DirectoryLatestScore | null;
  reports: DirectoryReport[];
  viewer: {
    authenticated: boolean;
    role: UserRole | null;
    bookmarked: boolean;
  };
}

export interface PublishedScoreItem {
  indicatorId: string;
  zoneName: string;
  indicatorName: string;
  score: number;
  weight: number;
  finding: string | null;
}

export interface PublishedReportResponse {
  report: {
    id: string;
    description: string;
    locationDetail: string;
    status: ReportStatus;
    createdAt: string;
    updatedAt: string;
    institution: {
      id: string;
      name: string;
      slug: string;
      address: string;
      city: string;
    };
    score: {
      snapshotId: string;
      totalScore: number;
      computedScore: number;
      capped: boolean;
      capReason: string | null;
      criticalIndicators: Array<{
        indicatorId: string;
        indicatorName: string;
        score: number;
      }>;
      publishedAt: string;
      templateVersionNumber: number;
      items: PublishedScoreItem[];
    };
  };
}

export interface UpvoteResponse {
  voted: boolean;
  upvoteCount: number;
}

export interface BookmarkToggleResponse {
  bookmarked: boolean;
}

export interface UserReportListItem {
  id: string;
  description: string;
  locationDetail: string;
  status: ReportStatus;
  upvoteCount: number;
  rejectionReason: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  institution: { id: string; name: string; slug: string };
}

export interface UserReportsResponse {
  reports: UserReportListItem[];
}

export interface UserReportMedia {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sortOrder: number;
  url: string;
}

export interface UserReportTimelineEntry {
  id: string;
  fromStatus: ReportStatus | null;
  toStatus: ReportStatus;
  reason: string | null;
  createdAt: string;
}

export interface UserReportDetail {
  id: string;
  description: string;
  locationDetail: string;
  status: ReportStatus;
  upvoteCount: number;
  rejectionReason: string | null;
  moderationReason: string | null;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
  institution: { id: string; name: string; slug: string };
  media: UserReportMedia[];
  timeline: UserReportTimelineEntry[];
  officialReportUrl: string | null;
  institutionUrl: string;
}

export interface UserReportDetailResponse {
  report: UserReportDetail;
}

export interface BookmarkItem {
  institutionId: string;
  createdAt: string;
  isAvailable: boolean;
  institution: {
    id: string;
    name: string;
    slug: string;
    address: string;
    city: string;
    latestScore: number | null;
    publishedAt: string | null;
  };
}

export interface BookmarksResponse {
  bookmarks: BookmarkItem[];
}

export interface AuditOverviewQueueItem {
  id: string;
  description: string;
  locationDetail: string;
  status: ReportStatus;
  upvoteCount: number;
  createdAt: string;
  updatedAt: string;
  institution: { id: string; name: string; slug: string };
}

export interface AuditOverviewAuditor {
  userId: string;
  fullName: string;
  email: string;
  homeInstitution: { id: string; name: string } | null;
}

export interface AuditOverviewTemplate {
  id: string;
  versionNumber: number;
  activatedAt: string | null;
  itemCount: number;
}

export interface AuditAssignmentSummary {
  id: string;
  reportId: string;
  monitorRequired: boolean;
  templateVersionId: string;
  templateVersionNumber: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  monitorApprovedAt: string | null;
  revisionCount: number;
  report: {
    id: string;
    status: ReportStatus;
    description: string;
    upvoteCount: number;
    createdAt: string;
  };
  institution: { id: string; name: string; slug: string };
  leadAuditor: { userId: string; fullName: string };
  monitorAuditor: { userId: string; fullName: string } | null;
  scoreSnapshot: {
    id: string;
    totalScore: number;
    publishedAt: string;
  } | null;
}

export interface AdminAuditsOverview {
  queue: AuditOverviewQueueItem[];
  auditors: AuditOverviewAuditor[];
  activeTemplate: AuditOverviewTemplate | null;
  audits: AuditAssignmentSummary[];
}

export interface AssignAuditResponse {
  audit: AuditAssignmentSummary;
}

export type AuditorTaskRole = "lead" | "monitor";

export interface AuditorTaskSummary {
  id: string;
  role: AuditorTaskRole;
  reportId: string;
  reportStatus: ReportStatus;
  reportDescription: string;
  reportLocation: string;
  upvoteCount: number;
  reportCreatedAt: string;
  reportUpdatedAt: string;
  institution: { id: string; name: string; slug: string };
  templateVersionNumber: number;
  monitorRequired: boolean;
  revisionCount: number;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  monitorApprovedAt: string | null;
  publishedScore: number | null;
  publishedAt: string | null;
}

export interface AuditorTasksResponse {
  tasks: AuditorTaskSummary[];
}

export interface AuditorTaskMedia {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sortOrder: number;
  url: string;
}

export interface AuditorTaskTemplateItem {
  indicatorId: string;
  zoneName: string;
  zoneDescription: string | null;
  zoneSortOrder: number;
  indicatorName: string;
  indicatorDescription: string | null;
  indicatorSortOrder: number;
  isCritical: boolean;
  stage: number;
  weight: number;
}

export interface AuditorTaskStage {
  stage: number;
  completed: boolean;
  completedAt: string | null;
}

export interface AuditorTaskEntry {
  indicatorId: string;
  stage: number;
  valueNumeric: number | null;
  finding: string | null;
  updatedAt: string;
}

export interface AuditorMonitorNote {
  id: string;
  note: string;
  createdAt: string;
  author: { id: string; fullName: string };
}

export interface AuditorTaskScoreItem {
  indicatorId: string;
  zoneName: string;
  indicatorName: string;
  score: number;
  weight: number;
  finding: string | null;
}

export interface AuditorTaskScoreSnapshot {
  id: string;
  totalScore: number;
  computedScore: number;
  capped: boolean;
  capReason: string | null;
  criticalIndicators: Array<{
    indicatorId: string;
    indicatorName: string;
    score: number;
  }>;
  publishedAt: string;
  items: AuditorTaskScoreItem[];
}

export interface AuditorTaskScorePreview {
  computedScore: number | null;
  finalScore: number | null;
  capped: boolean;
  capReason: string | null;
  criticalIndicators: Array<{
    indicatorId: string;
    indicatorName: string;
    score: number;
  }>;
}

export interface AuditorTaskDetail {
  id: string;
  role: AuditorTaskRole;
  reportId: string;
  monitorRequired: boolean;
  startedAt: string | null;
  completedAt: string | null;
  monitorApprovedAt: string | null;
  revisionCount: number;
  createdAt: string;
  updatedAt: string;
  report: {
    id: string;
    description: string;
    locationDetail: string;
    status: ReportStatus;
    upvoteCount: number;
    rejectionReason: string | null;
    createdAt: string;
    updatedAt: string;
    media: AuditorTaskMedia[];
  };
  institution: {
    id: string;
    name: string;
    slug: string;
    address: string;
    city: string;
  };
  leadAuditor: { userId: string; fullName: string };
  monitorAuditor: { userId: string; fullName: string } | null;
  template: {
    id: string;
    versionNumber: number;
    notes: string | null;
    items: AuditorTaskTemplateItem[];
  };
  stages: AuditorTaskStage[];
  entries: AuditorTaskEntry[];
  monitorNotes: AuditorMonitorNote[];
  revisionReasons: Array<{
    id: string;
    reason: string;
    createdAt: string;
  }>;
  scorePreview: AuditorTaskScorePreview;
  scoreSnapshot: AuditorTaskScoreSnapshot | null;
  exportUrls: { pdf: string; csv: string } | null;
}

export interface AuditorTaskDetailResponse {
  task: AuditorTaskDetail;
}

export interface AuditorCredentialSummary {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface AdminAuditor {
  userId: string;
  fullName: string;
  email: string;
  status: AccountStatus;
  createdAt: string;
  homeInstitution: { id: string; name: string } | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
  credentials: AuditorCredentialSummary[];
}

export interface AdminAuditorsResponse {
  auditors: AdminAuditor[];
}

export interface VerifyAuditorInput {
  action: "approve" | "reject";
  homeInstitutionId?: string | null;
  rejectionReason?: string;
}

export interface VerifyAuditorResponse {
  auditor: AdminAuditor;
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: {
    id: string;
    fullName: string;
    role: UserRole;
  } | null;
}

export interface AuditLogListResponse {
  items: AuditLogItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  actions: string[];
}
