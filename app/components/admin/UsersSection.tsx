"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import type {
  AccountStatus,
  AdminUserRecord,
  AppRole,
} from "@/lib/admin-types";
import {
  AdminBadge,
  AdminEmptyState,
  AdminModal,
  ConfirmReasonModal,
  Pagination,
  TableSkeleton,
  downloadCsv,
  formatDate,
  formatDateTime,
} from "./AdminUI";

type UserDetailPayload = {
  profile: Record<string, unknown> | null;
  authUser: {
    email?: string | null;
    created_at?: string | null;
    last_sign_in_at?: string | null;
    email_confirmed_at?: string | null;
  } | null;
  reports: Array<{
    id: string;
    incident_type: string;
    internal_status: string | null;
    platform: string | null;
    created_at: string | null;
  }>;
  cases: Array<{
    id: string;
    case_number: string | null;
    title: string;
    status: string;
    priority: string;
  }>;
  appointments: Array<{
    id: string;
    appointment_date: string | null;
    status: string | null;
    consultation_reason: string | null;
  }>;
  lawyerProfile: {
    id: string;
    full_name: string;
    specialization: string | null;
    verification_status: string | null;
  } | null;
};

export default function UsersSection({
  onToast,
  onChanged,
}: {
  onToast: (type: "success" | "error", text: string) => void;
  onChanged: () => void;
}) {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [serviceRoleConfigured, setServiceRoleConfigured] = useState(true);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [detailUser, setDetailUser] = useState<AdminUserRecord | null>(null);
  const [detailData, setDetailData] = useState<UserDetailPayload | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [editUser, setEditUser] = useState<AdminUserRecord | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const [roleModalUser, setRoleModalUser] = useState<AdminUserRecord | null>(null);
  const [nextRole, setNextRole] = useState<AppRole>("client");
  const [roleReason, setRoleReason] = useState("");

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    requirePhrase?: string;
    onRun: (reason: string, phrase: string) => Promise<void>;
  } | null>(null);

  const pageSize = 12;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        search,
        role: roleFilter,
        status: statusFilter,
        dateFrom,
        dateTo,
        page: String(page),
        pageSize: String(pageSize),
      });
      const res = await fetch(`/api/admin/users?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load users.");
      setUsers(json.users ?? []);
      setTotal(json.total ?? 0);
      setServiceRoleConfigured(Boolean(json.serviceRoleConfigured));
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load users."
      );
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, dateFrom, dateTo, page, onToast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  async function openDetail(u: AdminUserRecord) {
    setDetailUser(u);
    setDetailData(null);
    setDetailLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${u.id}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load user details.");
      setDetailData(json);
    } catch (err) {
      onToast(
        "error",
        err instanceof Error ? err.message : "Could not load user profile."
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveProfileEdit() {
    if (!editUser) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          userId: editUser.id,
          full_name: editName,
          phone: editPhone,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed.");
      onToast("success", json.message || "Profile updated.");
      setEditUser(null);
      await loadUsers();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function saveRoleChange() {
    if (!roleModalUser || !roleReason.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "role",
          userId: roleModalUser.id,
          role: nextRole,
          reason: roleReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Role update failed.");
      onToast("success", json.message || "Role updated.");
      setRoleModalUser(null);
      setRoleReason("");
      await loadUsers();
      onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Role update failed.");
    } finally {
      setSaving(false);
    }
  }

  function requestStatusChange(ids: string[], status: AccountStatus, label: string) {
    setConfirmState({
      open: true,
      title: `${label} Account${ids.length > 1 ? "s" : ""}`,
      description: `Change status of ${ids.length} selected account(s) to "${status.replace("_", " ")}". Your own administrator account is automatically protected.`,
      confirmLabel: label,
      danger: status !== "active",
      onRun: async (reason) => {
        setSaving(true);
        try {
          const res = await fetch("/api/admin/users", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: ids.length > 1 ? "bulk_status" : "status",
              userIds: ids,
              account_status: status,
              reason,
            }),
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || "Action failed.");
          onToast("success", json.message);
          setSelectedIds([]);
          setConfirmState(null);
          await loadUsers();
          onChanged();
        } catch (err) {
          onToast("error", err instanceof Error ? err.message : "Action failed.");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function requestDelete(u: AdminUserRecord, permanent: boolean) {
    setConfirmState({
      open: true,
      title: permanent
        ? `Permanently Delete ${u.full_name || u.email || u.id}`
        : `Soft Delete ${u.full_name || u.email || u.id}`,
      description: permanent
        ? "DANGER: Permanent deletion removes the authentication record and profile irreversibly. Accounts with reports under legal hold are blocked from permanent deletion."
        : "Soft deletion revokes account access immediately while preserving submitted reports, cases, and legal audit records for compliance.",
      confirmLabel: permanent ? "Delete Permanently" : "Soft Delete Account",
      danger: true,
      requirePhrase: permanent ? "DELETE PERMANENTLY" : undefined,
      onRun: async (reason, phrase) => {
        setSaving(true);
        try {
          const res = await fetch("/api/admin/users", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: u.id,
              permanent,
              reason,
              confirmationText: phrase,
            }),
          });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || "Deletion failed.");
          onToast("success", json.message);
          setConfirmState(null);
          await loadUsers();
          onChanged();
        } catch (err) {
          onToast("error", err instanceof Error ? err.message : "Deletion failed.");
        } finally {
          setSaving(false);
        }
      },
    });
  }

  function exportUsersCsv() {
    downloadCsv(
      `hexguard-users-${new Date().toISOString().slice(0, 10)}.csv`,
      ["ID", "Full Name", "Email", "Role", "Status", "Reports", "Cases", "Registered"],
      users.map((u) => [
        u.id,
        u.full_name,
        u.email,
        u.role,
        u.account_status,
        u.reports_count,
        u.cases_count,
        u.created_at,
      ])
    );
    onToast("success", `Exported ${users.length} user record(s) to CSV.`);
  }

  const allSelected =
    users.length > 0 && users.every((u) => selectedIds.includes(u.id));

  return (
    <div className="space-y-5">
      {!serviceRoleConfigured && (
        <div className="rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-3.5 text-xs text-[#FEF3C7]">
          Showing records from <code>profiles</code>. Configure{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> on the server to pull complete
          Supabase Auth emails, last sign-in times, bans, role changes, and
          permanent deletions.
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FB923C]"
            />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, ID, or role..."
              className="w-full rounded-xl border border-white/15 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
          >
            <option value="all">All Roles</option>
            <option value="client">Client</option>
            <option value="lawyer">Lawyer</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/15 bg-[#190713] px-3 py-2.5 text-sm text-[#F8FAFC] outline-none focus:border-[#FB923C]"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
            <option value="soft_deleted">Soft Deleted</option>
          </select>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadUsers}
              className="hg-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#FB923C]/50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={exportUsersCsv}
              className="hg-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-3 py-2.5 text-xs font-semibold text-[#FDE68A] hover:bg-[#FBBF24]/20"
            >
              <Download size={14} />
              CSV
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#CBD5E1]">
          <label className="flex items-center gap-2">
            From:
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-xs text-[#F8FAFC]"
            />
          </label>
          <label className="flex items-center gap-2">
            To:
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-white/15 bg-black/30 px-2.5 py-1 text-xs text-[#F8FAFC]"
            />
          </label>

          {selectedIds.length > 0 && (
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#FBBF24]">
                {selectedIds.length} selected
              </span>
              <button
                type="button"
                onClick={() => requestStatusChange(selectedIds, "active", "Reactivate")}
                className="rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1 text-emerald-300 hover:bg-emerald-500/20"
              >
                Reactivate
              </button>
              <button
                type="button"
                onClick={() => requestStatusChange(selectedIds, "suspended", "Suspend")}
                className="rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/12 px-2.5 py-1 text-[#FDE68A] hover:bg-[#FBBF24]/20"
              >
                Suspend
              </button>
              <button
                type="button"
                onClick={() => requestStatusChange(selectedIds, "blocked", "Block")}
                className="rounded-lg border border-[#F43F5E]/35 bg-[#F43F5E]/12 px-2.5 py-1 text-[#FDA4AF] hover:bg-[#F43F5E]/20"
              >
                Block
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#FB923C]/20 bg-[#240B1A]/70 p-4 backdrop-blur-xl">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : users.length === 0 ? (
          <AdminEmptyState
            icon={<Users size={34} />}
            title="No matching users found"
            description="Adjust your search criteria or verify Supabase RLS/service-role configuration."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#CBD5E1]/70">
                  <th className="py-3 pr-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() =>
                        setSelectedIds(
                          allSelected ? [] : users.map((u) => u.id)
                        )
                      }
                      aria-label="Select all users"
                      className="accent-[#FB923C]"
                    />
                  </th>
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Reports / Cases</th>
                  <th className="py-3 pr-4">Registered</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => (
                  <tr
                    key={u.id}
                    className="transition hover:bg-[#3D1028]/35"
                  >
                    <td className="py-3.5 pr-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(u.id)}
                        disabled={u.is_current_admin}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(u.id)
                              ? prev.filter((id) => id !== u.id)
                              : [...prev, u.id]
                          )
                        }
                        aria-label={`Select ${u.full_name || u.id}`}
                        className="accent-[#FB923C] disabled:opacity-30"
                      />
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#F8FAFC]">
                        {u.full_name || "Unnamed User"}{" "}
                        {u.is_current_admin && (
                          <span className="ml-1 rounded bg-[#FBBF24]/20 px-1.5 py-0.5 text-[10px] text-[#FBBF24]">
                            YOU
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#CBD5E1]/70">
                        {u.email || u.id.slice(0, 12) + "…"}
                      </p>
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={u.role} />
                    </td>
                    <td className="py-3.5 pr-4">
                      <AdminBadge value={u.account_status} />
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#CBD5E1]">
                      {u.reports_count} reports · {u.cases_count} cases
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#CBD5E1]/75">
                      {formatDate(u.created_at)}
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          title="View profile"
                          onClick={() => openDetail(u)}
                          className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:border-[#FB923C]/50 hover:text-white"
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          title="Edit profile"
                          onClick={() => {
                            setEditUser(u);
                            setEditName(u.full_name || "");
                            setEditPhone(u.phone || "");
                          }}
                          className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:border-[#FBBF24]/50 hover:text-[#FBBF24]"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          title="Change role"
                          onClick={() => {
                            setRoleModalUser(u);
                            setNextRole(u.role);
                            setRoleReason("");
                          }}
                          className="rounded-lg border border-white/10 p-1.5 text-[#CBD5E1] hover:border-[#FB923C]/50 hover:text-[#FB923C]"
                        >
                          <Shield size={14} />
                        </button>
                        {!u.is_current_admin && (
                          <>
                            {u.account_status === "active" ? (
                              <>
                                <button
                                  type="button"
                                  title="Suspend account"
                                  onClick={() =>
                                    requestStatusChange([u.id], "suspended", "Suspend")
                                  }
                                  className="rounded-lg border border-white/10 p-1.5 text-[#FDE68A] hover:border-[#FBBF24]/50"
                                >
                                  <UserX size={14} />
                                </button>
                                <button
                                  type="button"
                                  title="Block account"
                                  onClick={() =>
                                    requestStatusChange([u.id], "blocked", "Block")
                                  }
                                  className="rounded-lg border border-white/10 p-1.5 text-[#FDA4AF] hover:border-[#F43F5E]/50"
                                >
                                  <Ban size={14} />
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                title="Reactivate / Unblock"
                                onClick={() =>
                                  requestStatusChange([u.id], "active", "Reactivate")
                                }
                                className="rounded-lg border border-emerald-400/30 p-1.5 text-emerald-300 hover:bg-emerald-500/15"
                              >
                                <UserCheck size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Soft delete"
                              onClick={() => requestDelete(u, false)}
                              className="rounded-lg border border-[#F43F5E]/30 p-1.5 text-[#FDA4AF] hover:bg-[#F43F5E]/15"
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={total}
          onChange={setPage}
        />
      </div>

      {/* User Detail Modal */}
      <AdminModal
        open={Boolean(detailUser)}
        title={detailUser?.full_name || "User Profile"}
        subtitle={detailUser?.email || detailUser?.id}
        onClose={() => setDetailUser(null)}
        maxWidth="max-w-3xl"
      >
        {detailLoading ? (
          <TableSkeleton rows={4} />
        ) : detailUser && (
          <div className="space-y-6 text-sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="text-xs text-[#CBD5E1]/60">Role</p>
                <div className="mt-1"><AdminBadge value={detailUser.role} /></div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="text-xs text-[#CBD5E1]/60">Status</p>
                <div className="mt-1"><AdminBadge value={detailUser.account_status} /></div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3">
                <p className="text-xs text-[#CBD5E1]/60">Last Sign In</p>
                <p className="mt-1 font-medium text-[#F8FAFC]">
                  {formatDateTime(detailData?.authUser?.last_sign_in_at)}
                </p>
              </div>
            </div>

            {detailUser.suspended_reason && (
              <div className="rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 p-3 text-xs text-[#FECDD3]">
                <strong>Restriction reason:</strong> {detailUser.suspended_reason}
              </div>
            )}

            <div>
              <h4 className="mb-2 font-bold text-[#FBBF24]">
                Submitted Cybercrime Reports ({detailData?.reports.length ?? 0})
              </h4>
              {!detailData || detailData.reports.length === 0 ? (
                <p className="text-xs text-[#CBD5E1]/60">No reports submitted.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.reports.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#F8FAFC]">{r.incident_type}</p>
                        <p className="text-[#CBD5E1]/60">
                          {r.platform || "N/A"} · {formatDate(r.created_at)}
                        </p>
                      </div>
                      <AdminBadge value={r.internal_status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 font-bold text-[#FBBF24]">
                Formal Cases ({detailData?.cases.length ?? 0})
              </h4>
              {!detailData || detailData.cases.length === 0 ? (
                <p className="text-xs text-[#CBD5E1]/60">No formal cases linked.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.cases.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 p-3 text-xs"
                    >
                      <span className="font-semibold text-[#F8FAFC]">
                        {c.case_number} — {c.title}
                      </span>
                      <AdminBadge value={c.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!detailUser.is_current_admin && (
              <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const target = detailUser;
                    setDetailUser(null);
                    requestDelete(target, true);
                  }}
                  className="rounded-xl border border-[#F43F5E]/45 bg-[#F43F5E]/15 px-4 py-2 text-xs font-bold text-[#FDA4AF] hover:bg-[#F43F5E]/25"
                >
                  Permanent Delete (Restricted)
                </button>
              </div>
            )}
          </div>
        )}
      </AdminModal>

      {/* Edit Profile Modal */}
      <AdminModal
        open={Boolean(editUser)}
        title="Edit User Information"
        subtitle={editUser?.email || editUser?.id}
        onClose={() => setEditUser(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
              Full Name
            </label>
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
              Phone Number
            </label>
            <input
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditUser(null)}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-[#CBD5E1]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={saveProfileEdit}
              className="hg-btn inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#FBBF24] px-5 py-2 text-sm font-bold text-[#12060E] disabled:opacity-50"
            >
              <CheckCircle2 size={15} />
              Save Changes
            </button>
          </div>
        </div>
      </AdminModal>

      {/* Restricted Role Change Modal */}
      <AdminModal
        open={Boolean(roleModalUser)}
        title="Restricted Role Management"
        subtitle={`Target: ${roleModalUser?.full_name || roleModalUser?.email || roleModalUser?.id}`}
        onClose={() => setRoleModalUser(null)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-3 text-xs text-[#FEF3C7]">
            Role changes update <code>app_metadata.role</code> server-side via
            the Supabase service-role key and are permanently recorded in the
            audit log.
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
              Assign Role
            </label>
            <select
              value={nextRole}
              onChange={(e) => setNextRole(e.target.value as AppRole)}
              className="w-full rounded-xl border border-white/15 bg-[#190713] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
            >
              <option value="client">Client (Standard User)</option>
              <option value="lawyer">Lawyer</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#CBD5E1]">
              Justification Reason *
            </label>
            <textarea
              value={roleReason}
              onChange={(e) => setRoleReason(e.target.value)}
              rows={3}
              placeholder="Explain why this role change is authorized..."
              className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#FB923C]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRoleModalUser(null)}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm text-[#CBD5E1]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !roleReason.trim()}
              onClick={saveRoleChange}
              className="hg-btn rounded-xl bg-gradient-to-r from-[#FB923C] to-[#F43F5E] px-5 py-2 text-sm font-bold text-white disabled:opacity-45"
            >
              Update Role
            </button>
          </div>
        </div>
      </AdminModal>

      {confirmState && (
        <ConfirmReasonModal
          open={confirmState.open}
          title={confirmState.title}
          description={confirmState.description}
          confirmLabel={confirmState.confirmLabel}
          danger={confirmState.danger}
          requirePhrase={confirmState.requirePhrase}
          loading={saving}
          onCancel={() => setConfirmState(null)}
          onConfirm={(r, p) => void confirmState.onRun(r, p)}
        />
      )}
    </div>
  );
}
