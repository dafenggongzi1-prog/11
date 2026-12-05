/**
 * Fine-Grained Admin RBAC Permission Matrix & Account Validation Rules.
 * Pure module — safe for both Node.js server middleware and React Admin UI.
 */

export type AdminPermissionKey =
  | 'overview'
  | 'agents'
  | 'workflows'
  | 'tree'
  | 'rag'
  | 'collect'
  | 'moderation'
  | 'members'
  | 'db'
  | 'permissions';

export type AdminRolePreset =
  | 'SUPER_ADMIN'
  | 'CONTENT_EDITOR'
  | 'DATA_OPS'
  | 'COMMUNITY_MOD'
  | 'READONLY_AUDITOR'
  | 'CUSTOM';

export interface AdminPermissionSpec {
  key: AdminPermissionKey;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  riskTier: 'LOW' | 'MEDIUM' | 'HIGH';
}

export const ADMIN_PERMISSION_SPECS: AdminPermissionSpec[] = [
  {
    key: 'overview',
    labelZh: '总览驾驶舱',
    labelEn: 'Overview',
    descriptionZh: '查看全站核心指标、数据库健康度与近期融资信号总览',
    riskTier: 'LOW',
  },
  {
    key: 'agents',
    labelZh: 'Agent 中枢',
    labelEn: 'Agent Hub',
    descriptionZh: '管理模型 API 适配槽、自定义模型供应商、Autopilot 巡检与多 Agent 调度',
    riskTier: 'HIGH',
  },
  {
    key: 'workflows',
    labelZh: '工作流引擎',
    labelEn: 'Workflows',
    descriptionZh: '运行 WF-00 ~ WF-07 采集/补采/深度研究工作流及卡点自愈',
    riskTier: 'MEDIUM',
  },
  {
    key: 'tree',
    labelZh: '知识树与赛道治理',
    labelEn: 'Knowledge Tree',
    descriptionZh: '重构 8×51 专业 VC 知识树、调整赛道归属与分类漂移复核',
    riskTier: 'MEDIUM',
  },
  {
    key: 'rag',
    labelZh: 'RAG 深度研究',
    labelEn: 'RAG Research',
    descriptionZh: '执行全站 Hybrid RAG 检索与证据链合成研究',
    riskTier: 'LOW',
  },
  {
    key: 'collect',
    labelZh: '采集入库与模块监控',
    labelEn: 'Collect & Telemetry',
    descriptionZh: '查看底层各采集模块实时运行状态、执行结构化入库与 Gemini 联网核验补采',
    riskTier: 'MEDIUM',
  },
  {
    key: 'moderation',
    labelZh: '评论与互动管理',
    labelEn: 'Comments & Moderation',
    descriptionZh: '全站电子书批注、公司讨论、供需 BBS 与编辑部私信的新增、编辑、置顶、隐藏、删除与批量风控',
    riskTier: 'MEDIUM',
  },
  {
    key: 'members',
    labelZh: '会员、积分与建议箱',
    labelEn: 'Members & Governance',
    descriptionZh: '审核职业认证与名片、处理公司线索投稿、会员建议箱、尽调需求与积分调账',
    riskTier: 'MEDIUM',
  },
  {
    key: 'db',
    labelZh: '数据库与冗余治理',
    labelEn: 'Database Governance',
    descriptionZh: '执行数据库冗余巡检、数据清理与底层持久化维护',
    riskTier: 'HIGH',
  },
  {
    key: 'permissions',
    labelZh: '权限与后台账号管理',
    labelEn: 'Admin Permissions',
    descriptionZh: '开通/停用后台管理账号、配置角色模板与细粒度模块权限矩阵（超级管理员核心权限）',
    riskTier: 'HIGH',
  },
];

export const ALL_ADMIN_PERMISSIONS: AdminPermissionKey[] = ADMIN_PERMISSION_SPECS.map((p) => p.key);

export interface AdminRolePresetSpec {
  id: AdminRolePreset;
  labelZh: string;
  labelEn: string;
  descriptionZh: string;
  permissions: AdminPermissionKey[];
}

export const ADMIN_ROLE_PRESETS: AdminRolePresetSpec[] = [
  {
    id: 'SUPER_ADMIN',
    labelZh: '超级管理员（全权限）',
    labelEn: 'Super Admin',
    descriptionZh: '拥有全部 10 项后台模块权限，可开通管理账号与分配权限，默认涵盖评论治理与 Agent 中枢。',
    permissions: [...ALL_ADMIN_PERMISSIONS],
  },
  {
    id: 'CONTENT_EDITOR',
    labelZh: '内容采编与评论运营官',
    labelEn: 'Editorial & Moderation',
    descriptionZh: '负责全站评论与互动治理、内容采集入库、知识树赛道复核与 RAG 深度研究。',
    permissions: ['overview', 'tree', 'rag', 'collect', 'moderation'],
  },
  {
    id: 'DATA_OPS',
    labelZh: '数据采集与 Agent 运维官',
    labelEn: 'Data & Agent Ops',
    descriptionZh: '负责 WF-00~WF-07 采集工作流、底层采集入库监控、Agent 中枢与数据库治理。',
    permissions: ['overview', 'agents', 'workflows', 'tree', 'collect', 'db'],
  },
  {
    id: 'COMMUNITY_MOD',
    labelZh: '社区风控与会员治理官',
    labelEn: 'Community & Members',
    descriptionZh: '专注评论与电子书批注风控、私信回复、职业认证审核、会员线索与建议箱处理。',
    permissions: ['overview', 'moderation', 'members'],
  },
  {
    id: 'READONLY_AUDITOR',
    labelZh: '投研只读巡检员',
    labelEn: 'Read-Only Auditor',
    descriptionZh: '仅开放总览驾驶舱、知识树查看与 RAG 研究检索，禁止修改账号或风控数据。',
    permissions: ['overview', 'tree', 'rag'],
  },
];

const VALID_PERM_SET = new Set<string>(ALL_ADMIN_PERMISSIONS);

export function sanitizeAdminPermissions(
  raw: unknown,
  fallbackPreset: AdminRolePreset = 'SUPER_ADMIN',
): AdminPermissionKey[] {
  if (!Array.isArray(raw)) {
    const preset = ADMIN_ROLE_PRESETS.find((p) => p.id === fallbackPreset);
    return preset ? [...preset.permissions] : [...ALL_ADMIN_PERMISSIONS];
  }
  const unique = new Set<AdminPermissionKey>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_PERM_SET.has(item)) {
      unique.add(item as AdminPermissionKey);
    }
  }
  return ALL_ADMIN_PERMISSIONS.filter((k) => unique.has(k));
}

export function inferRolePresetFromPermissions(perms: AdminPermissionKey[]): AdminRolePreset {
  const sorted = [...new Set(perms)].sort().join(',');
  for (const preset of ADMIN_ROLE_PRESETS) {
    const pSorted = [...preset.permissions].sort().join(',');
    if (pSorted === sorted) return preset.id;
  }
  return 'CUSTOM';
}

export function resolveEffectiveAdminPermissions(user: {
  role: 'USER' | 'ADMIN';
  adminRolePreset?: AdminRolePreset;
  adminPermissions?: AdminPermissionKey[];
  adminDisabled?: boolean;
}): AdminPermissionKey[] {
  if (user.role !== 'ADMIN' || user.adminDisabled) return [];
  if (user.adminRolePreset === 'SUPER_ADMIN') {
    return [...ALL_ADMIN_PERMISSIONS];
  }
  if (Array.isArray(user.adminPermissions) && user.adminPermissions.length > 0) {
    return sanitizeAdminPermissions(user.adminPermissions, user.adminRolePreset || 'SUPER_ADMIN');
  }
  // Legacy admin accounts (created before RBAC upgrade) default to full SUPER_ADMIN rights
  // so primary admin always has Comment Moderation & Permissions access.
  return [...ALL_ADMIN_PERMISSIONS];
}

export function hasAdminPermission(
  user: {
    role: 'USER' | 'ADMIN';
    adminRolePreset?: AdminRolePreset;
    adminPermissions?: AdminPermissionKey[];
    adminDisabled?: boolean;
  } | null | undefined,
  permission: AdminPermissionKey,
): boolean {
  if (!user || user.role !== 'ADMIN' || user.adminDisabled) return false;
  const effective = resolveEffectiveAdminPermissions(user);
  return effective.includes(permission);
}

export function validateNewAdminAccountInput(input: {
  displayName?: string;
  email?: string;
  phone?: string;
  password?: string;
  permissions?: AdminPermissionKey[];
}): { valid: boolean; error?: string } {
  const displayName = (input.displayName || '').trim();
  const email = (input.email || '').trim().toLowerCase();
  const phone = (input.phone || '').trim();
  const password = input.password || '';
  const perms = Array.isArray(input.permissions) ? input.permissions : [];

  if (displayName.length < 2 || displayName.length > 32) {
    return { valid: false, error: '管理员姓名/称呼需在 2-32 个字符之间' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: '请输入合法的管理员登录邮箱（例如 ops@starter-race.local）' };
  }
  if (phone && !/^\d{6,15}$/.test(phone)) {
    return { valid: false, error: '手机号格式需为 6-15 位纯数字（或留空）' };
  }
  if (password.length < 8 || password.length > 64) {
    return { valid: false, error: '后台管理账号初始密码长度需在 8-64 位之间' };
  }
  if (perms.length === 0) {
    return { valid: false, error: '请至少勾选一项后台模块权限' };
  }
  return { valid: true };
}
