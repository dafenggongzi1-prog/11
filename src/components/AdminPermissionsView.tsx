import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckSquare,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  ADMIN_PERMISSION_SPECS,
  ADMIN_ROLE_PRESETS,
  ALL_ADMIN_PERMISSIONS,
  inferRolePresetFromPermissions,
  type AdminPermissionKey,
  type AdminRolePreset,
} from '../lib/adminPermissions';
import { adminPermissionsApi } from '../lib/apiClient';
import type {
  AdminAccountSummary,
  AdminPermissionAuditLog,
  PublicUser,
} from '../types/starace';

interface AdminPermissionsViewProps {
  currentUser: PublicUser;
}

const PRESET_LABELS: Record<AdminRolePreset, string> = {
  SUPER_ADMIN: '超级管理员',
  CONTENT_EDITOR: '内容采编与评论官',
  DATA_OPS: '采集与 Agent 运维官',
  COMMUNITY_MOD: '社区风控与会员官',
  READONLY_AUDITOR: '投研只读巡检员',
  CUSTOM: '自定义权限组合',
};

const RISK_BADGE: Record<'LOW' | 'MEDIUM' | 'HIGH', { label: string; cls: string }> = {
  LOW: { label: '基础', cls: 'bg-[#f1efe9] text-[#555]' },
  MEDIUM: { label: '业务', cls: 'bg-[#ebf5f4] text-[#0f6e6a]' },
  HIGH: { label: '高敏', cls: 'bg-[#fdeceb] text-[#b80e08]' },
};

const AUDIT_ACTION_LABELS: Record<AdminPermissionAuditLog['action'], string> = {
  CREATE_ADMIN: '开通管理账号',
  UPDATE_PERMISSIONS: '变更权限矩阵',
  DISABLE_ADMIN: '停用管理账号',
  ENABLE_ADMIN: '恢复启用账号',
  DELETE_ADMIN: '注销管理账号',
};

export const AdminPermissionsView: React.FC<AdminPermissionsViewProps> = ({ currentUser }) => {
  const [accounts, setAccounts] = useState<AdminAccountSummary[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminPermissionAuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create new admin form state
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newPreset, setNewPreset] = useState<AdminRolePreset>('COMMUNITY_MOD');
  const [newPerms, setNewPerms] = useState<AdminPermissionKey[]>(
    ADMIN_ROLE_PRESETS.find((p) => p.id === 'COMMUNITY_MOD')?.permissions ?? [
      'overview',
      'moderation',
      'members',
    ],
  );
  const [creating, setCreating] = useState(false);

  // Edit existing admin modal state
  const [editing, setEditing] = useState<AdminAccountSummary | null>(null);
  const [editName, setEditName] = useState('');
  const [editPreset, setEditPreset] = useState<AdminRolePreset>('CUSTOM');
  const [editPerms, setEditPerms] = useState<AdminPermissionKey[]>([]);
  const [editDisabled, setEditDisabled] = useState(false);
  const [editNote, setEditNote] = useState('');
  const [editResetPassword, setEditResetPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Inline delete confirmation state (never window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await adminPermissionsApi.list();
      setAccounts(payload.accounts);
      setAuditLogs(payload.auditLogs);
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载权限数据失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const applyPresetToNew = (presetId: AdminRolePreset) => {
    setNewPreset(presetId);
    const found = ADMIN_ROLE_PRESETS.find((p) => p.id === presetId);
    if (found) setNewPerms([...found.permissions]);
  };

  const toggleNewPerm = (key: AdminPermissionKey) => {
    setNewPerms((prev) => {
      const next = prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key];
      setNewPreset(inferRolePresetFromPermissions(next));
      return next;
    });
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setCreating(true);
    try {
      const result = await adminPermissionsApi.create({
        displayName: newName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim() || undefined,
        password: newPassword,
        rolePreset: newPreset,
        permissions: newPerms,
        note: newNote.trim() || undefined,
      });
      setNotice(
        `已为「${result.account.displayName}」开通后台账号（${result.account.email}），授予 ${result.account.adminPermissions.length} 项模块权限。`,
      );
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setNewNote('');
      setCreateOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : '开通管理账号失败');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (acc: AdminAccountSummary) => {
    setEditing(acc);
    setEditName(acc.displayName);
    setEditPreset(acc.adminRolePreset);
    setEditPerms([...acc.adminPermissions]);
    setEditDisabled(acc.adminDisabled);
    setEditNote(acc.adminNote || '');
    setEditResetPassword('');
    setError(null);
  };

  const applyPresetToEdit = (presetId: AdminRolePreset) => {
    setEditPreset(presetId);
    const found = ADMIN_ROLE_PRESETS.find((p) => p.id === presetId);
    if (found) setEditPerms([...found.permissions]);
  };

  const toggleEditPerm = (key: AdminPermissionKey) => {
    setEditPerms((prev) => {
      const next = prev.includes(key) ? prev.filter((p) => p !== key) : [...prev, key];
      setEditPreset(inferRolePresetFromPermissions(next));
      return next;
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setError(null);
    setNotice(null);
    try {
      const result = await adminPermissionsApi.update(editing.id, {
        displayName: editName.trim(),
        rolePreset: editPreset,
        permissions: editPerms,
        disabled: editDisabled,
        note: editNote.trim(),
        ...(editResetPassword.trim() ? { resetPassword: editResetPassword.trim() } : {}),
      });
      setNotice(
        `已更新「${result.account.displayName}」权限配置（${PRESET_LABELS[result.account.adminRolePreset]} · ${result.account.adminPermissions.length}/10 项权限）。`,
      );
      setEditing(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存权限变更失败');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickToggleDisabled = async (acc: AdminAccountSummary) => {
    setBusyId(acc.id);
    setError(null);
    setNotice(null);
    try {
      await adminPermissionsApi.update(acc.id, { disabled: !acc.adminDisabled });
      setNotice(
        acc.adminDisabled
          ? `已恢复启用管理账号「${acc.displayName}」。`
          : `已停用管理账号「${acc.displayName}」，该账号无法再登录后台。`,
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : '切换账号状态失败');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAdmin = async (acc: AdminAccountSummary) => {
    setBusyId(acc.id);
    setError(null);
    setNotice(null);
    try {
      await adminPermissionsApi.remove(acc.id);
      setConfirmDeleteId(null);
      setNotice(`已注销后台管理账号「${acc.displayName}」（${acc.email}）。`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : '注销管理账号失败');
    } finally {
      setBusyId(null);
    }
  };

  const activeAdminCount = accounts.filter((a) => !a.adminDisabled).length;
  const superAdminCount = accounts.filter(
    (a) => !a.adminDisabled && a.adminPermissions.includes('permissions'),
  ).length;
  const modEnabledCount = accounts.filter(
    (a) => !a.adminDisabled && a.adminPermissions.includes('moderation'),
  ).length;

  return (
    <div
      data-testid="admin-permissions-view"
      className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8"
    >
      {/* Masthead */}
      <header className="border-b-2 border-[#121212] pb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-data text-[11px] font-bold uppercase tracking-[0.14em] text-[#e3120b]">
            INKSTONE RBAC · 后台权限与管理账号矩阵
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#121212] mt-1">
            权限管理与子管理员开通
          </h1>
          <p className="text-sm text-[#555] mt-1.5 max-w-3xl">
            主管理员（Super Admin）默认持有全站 10 项模块权限（涵盖互动评论治理与权限分配）。可按岗位模板或细粒度模块勾选开通子管理员账号，所有越权请求均在服务端路由层硬拦截。
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#121212] text-[#121212] hover:bg-[#f7f5f0] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>刷新列表</span>
          </button>
          <button
            type="button"
            data-testid="open-create-admin-btn"
            onClick={() => {
              setCreateOpen((v) => !v);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{createOpen ? '收起开通表单' : '开通管理账号'}</span>
          </button>
        </div>
      </header>

      {/* Alerts */}
      {error && (
        <div
          role="alert"
          className="border border-[#e3120b] bg-[#fdeceb] px-4 py-3 text-sm text-[#99100b] flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-xs underline cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {notice && (
        <div className="border border-[#0f6e6a] bg-[#ebf5f4] px-4 py-3 text-sm text-[#0c534f] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs underline cursor-pointer"
          >
            关闭
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-[#dcd8cf] bg-[#faf8f4] p-4">
          <p className="text-xs text-[#6f6f6f] font-semibold">有效后台账号</p>
          <p className="font-data text-2xl font-bold text-[#121212] mt-1">
            {activeAdminCount}
            <span className="text-xs font-normal text-[#6f6f6f] ml-1">/ {accounts.length} 总计</span>
          </p>
        </div>
        <div className="border border-[#dcd8cf] bg-[#faf8f4] p-4">
          <p className="text-xs text-[#6f6f6f] font-semibold">超级管理员席位</p>
          <p className="font-data text-2xl font-bold text-[#e3120b] mt-1">{superAdminCount}</p>
        </div>
        <div className="border border-[#dcd8cf] bg-[#faf8f4] p-4">
          <p className="text-xs text-[#6f6f6f] font-semibold">评论治理授权人数</p>
          <p className="font-data text-2xl font-bold text-[#0f6e6a] mt-1">{modEnabledCount}</p>
        </div>
        <div className="border border-[#dcd8cf] bg-[#faf8f4] p-4">
          <p className="text-xs text-[#6f6f6f] font-semibold">当前登录身份</p>
          <p className="text-sm font-bold text-[#121212] mt-1.5 truncate">
            {currentUser.displayName} ·{' '}
            <span className="text-[#e3120b]">
              {PRESET_LABELS[currentUser.adminRolePreset || 'SUPER_ADMIN']}
            </span>
          </p>
        </div>
      </section>

      {/* Create New Admin Drawer/Panel */}
      {createOpen && (
        <section
          data-testid="create-admin-form-panel"
          className="border-2 border-[#121212] bg-[#faf8f4] p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#dcd8cf] pb-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#e3120b]" />
              <h2 className="font-editorial text-lg font-bold text-[#121212]">
                开通新后台管理账号
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="text-xs text-[#6f6f6f] hover:text-[#121212] cursor-pointer"
            >
              收起
            </button>
          </div>

          <form onSubmit={(e) => void handleCreateAdmin(e)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#121212]">
                  管理员姓名 / 称呼 <span className="text-[#e3120b]">*</span>
                </span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例如：林审核（评论运营）"
                  data-testid="new-admin-name"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#121212] focus:outline-none focus:border-[#e3120b]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#121212]">
                  登录邮箱 <span className="text-[#e3120b]">*</span>
                </span>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="ops@starter-race.local"
                  data-testid="new-admin-email"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#121212] focus:outline-none focus:border-[#e3120b]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#121212]">
                  初始密码（至少 8 位） <span className="text-[#e3120b]">*</span>
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="建议字母 + 数字组合"
                  data-testid="new-admin-password"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#121212] focus:outline-none focus:border-[#e3120b]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#555]">绑定手机号（选填）</span>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="可用于手机号直接登录"
                  data-testid="new-admin-phone"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#c8c3b8] focus:outline-none focus:border-[#121212]"
                />
              </label>
            </div>

            {/* Role Preset Quick Select */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#121212]">
                快捷角色模板（点选自动勾选对应权限，也可下方单独微调）
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {ADMIN_ROLE_PRESETS.map((preset) => {
                  const active = newPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`preset-btn-${preset.id}`}
                      onClick={() => applyPresetToNew(preset.id)}
                      className={`text-left p-3 border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#131327] text-white border-[#131327]'
                          : 'bg-white text-[#121212] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      <div className="text-xs font-bold">{preset.labelZh}</div>
                      <div
                        className={`text-[11px] mt-1 leading-snug ${
                          active ? 'text-white/80' : 'text-[#6f6f6f]'
                        }`}
                      >
                        {preset.permissions.length} 项权限
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Granular 10-Module Permission Matrix */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#121212]">
                  细粒度后台模块权限（已选 {newPerms.length} / {ALL_ADMIN_PERMISSIONS.length}）
                </p>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setNewPerms([...ALL_ADMIN_PERMISSIONS]);
                      setNewPreset('SUPER_ADMIN');
                    }}
                    className="text-[#0f6e6a] hover:underline cursor-pointer"
                  >
                    全选 10 项
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewPerms(['overview']);
                      setNewPreset('CUSTOM');
                    }}
                    className="text-[#6f6f6f] hover:underline cursor-pointer"
                  >
                    仅保留总览
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {ADMIN_PERMISSION_SPECS.map((spec) => {
                  const checked = newPerms.includes(spec.key);
                  const risk = RISK_BADGE[spec.riskTier];
                  return (
                    <button
                      key={spec.key}
                      type="button"
                      onClick={() => toggleNewPerm(spec.key)}
                      className={`flex items-start gap-2.5 p-3 text-left border transition-colors cursor-pointer ${
                        checked
                          ? 'bg-white border-[#121212] shadow-[inset_3px_0_0_#e3120b]'
                          : 'bg-[#f5f3ee] border-[#e4e0d7] text-[#6f6f6f] hover:bg-white'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#e3120b] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[#999] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#121212]">{spec.labelZh}</span>
                          <span className={`px-1.5 py-0.5 text-[10px] font-bold ${risk.cls}`}>
                            {risk.label}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-[#6f6f6f] mt-0.5 leading-snug">
                          {spec.descriptionZh}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#dcd8cf]">
              <input
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="岗位备注（选填，例如：负责每日社区评论巡检与实名审核）"
                className="flex-1 min-w-[240px] px-3 py-2 text-xs bg-white border border-[#c8c3b8]"
              />
              <button
                type="submit"
                disabled={creating || newPerms.length === 0}
                data-testid="submit-create-admin-btn"
                className="px-5 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] disabled:opacity-50 cursor-pointer"
              >
                {creating ? '开通中…' : '确认开通后台账号'}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Admin Accounts Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-lg font-bold text-[#121212] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#e3120b]" />
            <span>后台管理账号清单（{accounts.length}）</span>
          </h2>
          <span className="text-xs text-[#6f6f6f]">
            系统保护最后一位有效超级管理员，防止误操作导致后台锁死
          </span>
        </div>

        <div className="border border-[#dcd8cf] overflow-x-auto bg-white">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-[#f7f5f0] border-b border-[#dcd8cf] text-[11px] font-bold uppercase tracking-wider text-[#555]">
                <th className="py-3 px-4">管理员</th>
                <th className="py-3 px-4">角色模板 / 状态</th>
                <th className="py-3 px-4">已授模块权限</th>
                <th className="py-3 px-4">创建时间 / 备注</th>
                <th className="py-3 px-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ece8df] text-xs">
              {accounts.map((acc) => {
                const isSelf = acc.id === currentUser.id;
                const isBusy = busyId === acc.id;
                return (
                  <tr
                    key={acc.id}
                    data-testid={`admin-account-row-${acc.email}`}
                    className={acc.adminDisabled ? 'bg-[#fafafa] opacity-70' : 'hover:bg-[#faf8f4]'}
                  >
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-bold text-[#121212] flex items-center gap-1.5 flex-wrap">
                        <span>{acc.displayName}</span>
                        {acc.isPrimaryAdmin && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#131327] text-white">
                            主管理员
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#ebf5f4] text-[#0f6e6a]">
                            当前账号
                          </span>
                        )}
                      </div>
                      <div className="font-data text-[11px] text-[#555] mt-0.5">{acc.email}</div>
                      {acc.phone && (
                        <div className="font-data text-[11px] text-[#777]">{acc.phone}</div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      <div className="font-semibold text-[#121212]">
                        {PRESET_LABELS[acc.adminRolePreset]}
                      </div>
                      <div className="mt-1">
                        {acc.adminDisabled ? (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold bg-[#fdeceb] text-[#b80e08]">
                            <UserX className="w-3 h-3" />
                            <span>已停用</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold bg-[#ebf5f4] text-[#0f6e6a]">
                            <UserCheck className="w-3 h-3" />
                            <span>正常启用</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top max-w-[380px]">
                      <div className="flex flex-wrap gap-1">
                        {acc.adminPermissions.map((permKey) => {
                          const spec = ADMIN_PERMISSION_SPECS.find((s) => s.key === permKey);
                          const highlight = permKey === 'moderation' || permKey === 'permissions';
                          return (
                            <span
                              key={permKey}
                              className={`px-1.5 py-0.5 text-[10.5px] font-medium border ${
                                highlight
                                  ? 'bg-[#fff5f5] text-[#b80e08] border-[#f2c6c4]'
                                  : 'bg-[#f7f5f0] text-[#333] border-[#e2ddd2]'
                              }`}
                            >
                              {spec?.labelZh || permKey}
                            </span>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-[#666]">
                      <div className="font-data text-[11px]">
                        {acc.createdAt?.slice(0, 10) || '—'}
                      </div>
                      {acc.adminNote && <p className="text-[11px] text-[#444] mt-1">{acc.adminNote}</p>}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(acc)}
                          disabled={isBusy}
                          className="px-2.5 py-1 text-[11px] font-semibold border border-[#121212] text-[#121212] hover:bg-[#121212] hover:text-white cursor-pointer"
                        >
                          配置权限
                        </button>
                        {!acc.isPrimaryAdmin && !isSelf && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleQuickToggleDisabled(acc)}
                              disabled={isBusy}
                              className="px-2.5 py-1 text-[11px] font-semibold border border-[#c8c3b8] text-[#555] hover:border-[#121212] hover:text-[#121212] cursor-pointer"
                            >
                              {acc.adminDisabled ? '启用' : '停用'}
                            </button>
                            {confirmDeleteId === acc.id ? (
                              <span className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAdmin(acc)}
                                  disabled={isBusy}
                                  className="px-2 py-1 text-[11px] font-bold bg-[#e3120b] text-white cursor-pointer"
                                >
                                  确认注销
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-1.5 py-1 text-[11px] text-[#666] cursor-pointer"
                                >
                                  取消
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(acc.id)}
                                disabled={isBusy}
                                aria-label={`注销 ${acc.displayName}`}
                                className="p-1 text-[#888] hover:text-[#e3120b] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && accounts.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#6f6f6f]">
                    暂无后台管理账号记录
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Permission Audit Logs */}
      <section className="space-y-3">
        <h2 className="font-editorial text-lg font-bold text-[#121212] flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#0f6e6a]" />
          <span>权限变更审计日志（最近 {auditLogs.length} 条）</span>
        </h2>
        <div className="border border-[#dcd8cf] bg-white divide-y divide-[#ece8df]">
          {auditLogs.length === 0 ? (
            <div className="p-5 text-xs text-[#6f6f6f]">
              尚未产生权限变更记录；开通或修改后台账号后将自动写入不可篡改审计流。
            </div>
          ) : (
            auditLogs.slice(0, 20).map((log) => (
              <div
                key={log.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#131327] text-white">
                    {AUDIT_ACTION_LABELS[log.action]}
                  </span>
                  <span className="font-semibold text-[#121212]">{log.actorName}</span>
                  <span className="text-[#666]">→</span>
                  <span className="font-data font-semibold text-[#0f6e6a]">{log.targetEmail}</span>
                  <span className="text-[#444]">{log.detail}</span>
                </div>
                <span className="font-data text-[11px] text-[#777]">
                  {log.createdAt.replace('T', ' ').slice(0, 19)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Edit Existing Admin Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="编辑管理账号权限"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white border-2 border-[#121212] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#dcd8cf] pb-3">
              <div>
                <h3 className="font-editorial text-lg font-bold text-[#121212]">
                  配置权限 · {editing.displayName}
                </h3>
                <p className="font-data text-xs text-[#666]">{editing.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#666] hover:text-[#121212] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-[#121212]">管理员称呼</span>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#121212]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#555]">重置登录密码（留空不改）</span>
                  <input
                    type="password"
                    minLength={8}
                    value={editResetPassword}
                    onChange={(e) => setEditResetPassword(e.target.value)}
                    placeholder="如需重置请输入 ≥8 位新密码"
                    className="w-full px-3 py-2 text-sm border border-[#c8c3b8]"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#121212]">切换角色模板</p>
                <div className="flex flex-wrap gap-2">
                  {ADMIN_ROLE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={editing.isPrimaryAdmin && preset.id !== 'SUPER_ADMIN'}
                      onClick={() => applyPresetToEdit(preset.id)}
                      className={`px-2.5 py-1.5 text-xs font-semibold border cursor-pointer disabled:opacity-40 ${
                        editPreset === preset.id
                          ? 'bg-[#131327] text-white border-[#131327]'
                          : 'bg-white text-[#121212] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      {preset.labelZh}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ADMIN_PERMISSION_SPECS.map((spec) => {
                  const checked = editPerms.includes(spec.key);
                  const locked = editing.isPrimaryAdmin;
                  return (
                    <button
                      key={spec.key}
                      type="button"
                      disabled={locked}
                      onClick={() => toggleEditPerm(spec.key)}
                      className={`flex items-start gap-2 p-2.5 text-left border text-xs cursor-pointer disabled:opacity-75 ${
                        checked
                          ? 'bg-[#faf8f4] border-[#121212]'
                          : 'bg-white border-[#e4e0d7] text-[#666]'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-4 h-4 text-[#e3120b] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[#999] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="font-bold text-[#121212]">{spec.labelZh}</div>
                        <div className="text-[11px] text-[#666] leading-snug">
                          {spec.descriptionZh}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {editing.isPrimaryAdmin && (
                <p className="text-xs text-[#0f6e6a] bg-[#ebf5f4] px-3 py-2 border border-[#0f6e6a]/30">
                  主管理员账号固定保有全部 10 项核心权限（含评论管理与权限分配），不可降权或停用。
                </p>
              )}

              {!editing.isPrimaryAdmin && (
                <label className="flex items-center gap-2 text-xs text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editDisabled}
                    onChange={(e) => setEditDisabled(e.target.checked)}
                    className="accent-[#e3120b]"
                  />
                  <span>停用此管理账号（立即禁止登录与调用后台接口）</span>
                </label>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#555]">岗位备注</span>
                <input
                  type="text"
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-[#c8c3b8]"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#dcd8cf]">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#c8c3b8] text-[#555] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={savingEdit || editPerms.length === 0}
                  className="px-5 py-2 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? '保存中…' : '保存权限配置'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
