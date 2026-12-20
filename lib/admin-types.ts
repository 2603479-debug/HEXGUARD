export type AppRole = "client" | "lawyer" | "admin";

export type LoginRoleOption = "user" | "lawyer" | "admin";

export type AccountStatus = "active" | "suspended" | "blocked" | "soft_deleted";

export type CaseStatus =
  | "pending"
  | "under_review"
  | "in_progress"
  | "resolved"
  | "rejected"
  | "closed";

export type PriorityLevel = "low" | "medium" | "high" | "critical";

export type AdminUserRecord = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: AppRole;
  account_status: AccountStatus;
  suspended_reason: string | null;
  suspended_at: string | null;
  deleted_at: string | null;
  created_at: string | null;
  last_sign_in_at: string | null;
  email_confirmed_at: string | null;
  reports_count: number;
  cases_count: number;
  is_current_admin: boolean;
  has_auth_record: boolean;
};

export type AdminLawyerRecord = {
  id: string;
  user_id: string | null;
  full_name: string;
  specialization: string | null;
  city: string | null;
  bar_council: string | null;
  bar_registration_number: string | null;
  education: string | null;
  experience_years: number | null;
  introduction: string | null;
  verification_status: string | null;
  account_status: string | null;
  verification_docs_url: string | null;
  admin_notes: string | null;
  suspended_reason: string | null;
  created_at: string | null;
  assigned_cases_count: number;
  completed_cases_count: number;
};

export type AdminReportRecord = {
  id: string;
  user_id: string;
  complainant_name: string | null;
  complainant_email: string | null;
  incident_type: string;
  description: string;
  incident_date: string | null;
  platform: string | null;
  internal_status: string | null;
  severity: PriorityLevel;
  priority: PriorityLevel;
  admin_notes: string | null;
  is_flagged: boolean;
  flag_reason: string | null;
  is_duplicate: boolean;
  is_archived: boolean;
  archived_at: string | null;
  reviewed_at: string | null;
  legal_hold: boolean;
  evidence_urls: string[];
  assigned_lawyer_id: string | null;
  assigned_lawyer_name: string | null;
  created_at: string | null;
  updated_at: string | null;
  converted_case_id: string | null;
};

export type AdminCaseRecord = {
  id: string;
  case_number: string | null;
  source_report_id: string | null;
  user_id: string | null;
  complainant_name: string | null;
  complainant_email: string | null;
  assigned_lawyer_id: string | null;
  assigned_lawyer_name: string | null;
  assigned_lawyer_specialization: string | null;
  title: string;
  category: string;
  description: string;
  platform: string | null;
  incident_date: string | null;
  priority: PriorityLevel;
  status: CaseStatus;
  confidential_notes: string | null;
  evidence_urls: string[];
  legal_hold: boolean;
  is_archived: boolean;
  archived_at: string | null;
  deleted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  source: "admin_cases" | "cyber_reports";
};

export type CaseActivityLog = {
  id: string;
  case_id: string | null;
  report_id: string | null;
  actor_id: string | null;
  actor_role: string;
  action: string;
  previous_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  note: string | null;
  created_at: string;
};

export type AdminNotificationRecord = {
  id: string;
  recipient_id: string;
  recipient_name?: string | null;
  title: string;
  message: string;
  notification_type: string | null;
  is_read: boolean;
  created_at: string;
};

export type AnnouncementRecord = {
  id: string;
  title: string;
  message: string;
  severity: "info" | "warning" | "critical" | "success";
  target_role: "all" | "client" | "lawyer";
  created_by: string | null;
  is_archived: boolean;
  expires_at: string | null;
  created_at: string;
};

export type AuditLogRecord = {
  id: string;
  admin_id: string | null;
  admin_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  previous_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
};

export type OverviewStats = {
  totalUsers: number;
  totalLawyers: number;
  activeCases: number;
  pendingCases: number;
  resolvedCases: number;
  totalReports: number;
  suspendedAccounts: number;
  blockedAccounts: number;
  pendingLawyerRequests: number;
  flaggedReports: number;
  serviceRoleConfigured: boolean;
  migrationsApplied: {
    adminCases: boolean;
    auditLogs: boolean;
    announcements: boolean;
    extendedProfiles: boolean;
    extendedReports: boolean;
  };
  casesByStatus: Array<{ label: string; count: number; color: string }>;
  reportsByCategory: Array<{ label: string; count: number }>;
  activityTrend: Array<{ label: string; reports: number; cases: number }>;
  recentReports: AdminReportRecord[];
  recentCases: AdminCaseRecord[];
  recentAuditLogs: AuditLogRecord[];
};

export function roleToDashboardPath(role: AppRole): string {
  if (role === "admin") return "/admin";
  if (role === "lawyer") return "/lawyer-dashboard";
  return "/dashboard";
}
