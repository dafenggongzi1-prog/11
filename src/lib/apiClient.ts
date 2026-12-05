import type {
  AdminCommentFilter,
  AdminCommentKind,
  AdminCommentsPayload,
  AdminManagedComment,
  BatchGovernCommentsInput,
  CommentGovernanceAuditLog,
  CompanyAnnotation,
  CompanyDiscussionTopic,
  CreateAdminCommentInput,
  DiscussionTag,
  UpdateAdminCommentInput,
} from '../types/starace';

/**
 * In-memory Bearer token client.
 * Session tokens are deliberately kept ONLY in JavaScript memory (never localStorage/sessionStorage)
 * to eliminate persistent browser token leakage.
 */

let inMemoryBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryBearerToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryBearerToken;
}

export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (inMemoryBearerToken) {
    headers.set('Authorization', `Bearer ${inMemoryBearerToken}`);
  }
  if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, {
    ...init,
    headers,
  });
}

async function parseJsonOrThrow<T>(resp: Response, fallbackMessage: string): Promise<T> {
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const errMsg =
      typeof data?.error === 'string' && data.error.trim().length > 0
        ? data.error
        : fallbackMessage;
    throw new Error(errMsg);
  }
  return data as T;
}

/**
 * Strongly-typed Comment CRUD & Admin Governance API Client.
 * Supports both Admin governance endpoints (/api/admin/comments*)
 * and member-facing company annotation/discussion CRUD routes.
 */
export const commentsApi = {
  // ---- Admin Comment Governance CRUD ----
  async listAdminComments(filter: AdminCommentFilter = {}): Promise<AdminCommentsPayload> {
    const params = new URLSearchParams();
    if (filter.companySlug && filter.companySlug !== 'ALL') {
      params.set('companySlug', filter.companySlug);
    }
    if (filter.authorId && filter.authorId !== 'ALL') {
      params.set('authorId', filter.authorId);
    }
    if (filter.status && filter.status !== 'ALL') {
      params.set('status', filter.status);
    }
    if (filter.kind && filter.kind !== 'ALL') {
      params.set('kind', filter.kind);
    }
    if (filter.pinnedOnly) {
      params.set('pinnedOnly', '1');
    }
    if (filter.flaggedOnly) {
      params.set('flaggedOnly', '1');
    }
    if (filter.query && filter.query.trim()) {
      params.set('q', filter.query.trim());
    }
    const qs = params.toString();
    const resp = await apiFetch(`/api/admin/comments${qs ? `?${qs}` : ''}`);
    return parseJsonOrThrow<AdminCommentsPayload>(resp, '加载后台评论治理数据失败');
  },

  async createAdminComment(
    input: CreateAdminCommentInput,
  ): Promise<{ comment: AdminManagedComment; auditLog: CommentGovernanceAuditLog }> {
    const resp = await apiFetch('/api/admin/comments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow(resp, '新增评论失败');
  },

  async updateAdminComment(
    id: string,
    patch: UpdateAdminCommentInput,
  ): Promise<{ comment: AdminManagedComment; auditLog: CommentGovernanceAuditLog }> {
    const resp = await apiFetch(`/api/admin/comments/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return parseJsonOrThrow(resp, '更新评论状态或内容失败');
  },

  async deleteAdminComment(
    id: string,
    kind?: AdminCommentKind,
  ): Promise<{ ok: boolean; auditLog: CommentGovernanceAuditLog }> {
    const qs = kind ? `?kind=${encodeURIComponent(kind)}` : '';
    const resp = await apiFetch(`/api/admin/comments/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow(resp, '删除评论失败');
  },

  async batchGovernComments(
    input: BatchGovernCommentsInput,
  ): Promise<{ affectedCount: number; auditLog: CommentGovernanceAuditLog }> {
    const resp = await apiFetch('/api/admin/comments/batch', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow(resp, '批量治理操作失败');
  },

  // ---- Member-Facing Company Annotation CRUD ----
  async listCompanyAnnotations(companySlug: string): Promise<{ annotations: CompanyAnnotation[] }> {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/annotations`);
    return parseJsonOrThrow(resp, '获取公司批注失败');
  },

  async createCompanyAnnotation(
    companySlug: string,
    payload: {
      anchorId: string;
      anchorLabel: string;
      quoteText: string;
      comment: string;
      annotationKind?: 'HIGHLIGHT' | 'COMMENT';
      syncToTopic?: boolean;
    },
  ): Promise<{ annotation: CompanyAnnotation; linkedTopic?: CompanyDiscussionTopic | null }> {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/annotations`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow(resp, '发布批注评论失败');
  },

  async replyCompanyAnnotation(
    annotationId: string,
    content: string,
  ): Promise<{ annotation: CompanyAnnotation }> {
    const resp = await apiFetch(`/api/annotations/${encodeURIComponent(annotationId)}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    return parseJsonOrThrow(resp, '回复批注失败');
  },

  async deleteCompanyAnnotation(annotationId: string): Promise<{ ok: boolean }> {
    const resp = await apiFetch(`/api/annotations/${encodeURIComponent(annotationId)}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow(resp, '删除批注失败');
  },

  // ---- Member-Facing Company Discussion CRUD ----
  async listCompanyDiscussions(companySlug: string): Promise<{ topics: CompanyDiscussionTopic[] }> {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/discussions`);
    return parseJsonOrThrow(resp, '获取公司讨论失败');
  },

  async createCompanyDiscussion(
    companySlug: string,
    payload: { tag: DiscussionTag; title: string; content: string },
  ): Promise<{ topic: CompanyDiscussionTopic }> {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/discussions`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow(resp, '发布讨论话题失败');
  },

  async replyCompanyDiscussion(
    topicId: string,
    content: string,
  ): Promise<{ topic: CompanyDiscussionTopic }> {
    const resp = await apiFetch(`/api/discussions/${encodeURIComponent(topicId)}/replies`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
    return parseJsonOrThrow(resp, '回复话题失败');
  },

  async deleteCompanyDiscussion(topicId: string): Promise<{ ok: boolean }> {
    const resp = await apiFetch(`/api/discussions/${encodeURIComponent(topicId)}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow(resp, '删除讨论话题失败');
  },
};

export const bpsApi = {
  async listCompanyBps(companySlug: string) {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/bps`);
    return parseJsonOrThrow<{
      bps: import('../types/starace').CompanyBpRecord[];
      canUpload: boolean;
      uploadRequirement: string;
    }>(resp, '加载公司 BP 档案失败');
  },

  async uploadCompanyBp(
    companySlug: string,
    payload: {
      title: string;
      versionLabel?: string;
      fundingTarget?: string;
      highlights?: string;
      visibility: 'MEMBERS_ONLY' | 'VERIFIED_INVESTORS_ONLY';
      externalUrl?: string;
      fileName?: string;
      fileMime?: string;
      fileDataBase64?: string;
    },
  ) {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/bps`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return parseJsonOrThrow<{ bp: import('../types/starace').CompanyBpRecord }>(
      resp,
      '上传公司 BP 失败',
    );
  },

  async deleteCompanyBp(companySlug: string, bpId: string) {
    const resp = await apiFetch(
      `/api/companies/${encodeURIComponent(companySlug)}/bps/${encodeURIComponent(bpId)}`,
      { method: 'DELETE' },
    );
    return parseJsonOrThrow<{ ok: boolean }>(resp, '删除 BP 档案失败');
  },
};

export const techRagApi = {
  async getCompanyTechAssessment(companySlug: string) {
    const resp = await apiFetch(`/api/companies/${encodeURIComponent(companySlug)}/tech-assessment`);
    return parseJsonOrThrow<{ assessment: import('../types/starace').CompanyTechAssessment }>(
      resp,
      '加载技术 RAG 评估失败',
    );
  },

  async applyTaxonomyOverride(
    companySlug: string,
    macroDomain: string,
    subSector: string,
    reason?: string,
  ) {
    const resp = await apiFetch(
      `/api/admin/companies/${encodeURIComponent(companySlug)}/taxonomy-review/apply`,
      {
        method: 'POST',
        body: JSON.stringify({ macroDomain, subSector, reason }),
      },
    );
    return parseJsonOrThrow<{
      ok: boolean;
      override: { macroDomain: string; subSector: string };
    }>(resp, '应用知识树分类复核失败');
  },
};

export const siteAgentsApi = {
  async getStatus() {
    const resp = await apiFetch('/api/admin/agents/status');
    return parseJsonOrThrow<import('../types/starace').SiteOrchestratorPayload>(
      resp,
      '加载多 Agent 编排中枢状态失败',
    );
  },

  async updateConfig(config: Partial<import('../types/starace').SiteOrchestratorConfig>) {
    const resp = await apiFetch('/api/admin/agents/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
    return parseJsonOrThrow<{ config: import('../types/starace').SiteOrchestratorConfig }>(
      resp,
      '保存模型适配与 Agent 配置失败',
    );
  },

  async pingModel(slotId: import('../types/starace').ModelAdapterSlotId) {
    const resp = await apiFetch('/api/admin/agents/model-ping', {
      method: 'POST',
      body: JSON.stringify({ slotId }),
    });
    return parseJsonOrThrow<{
      slotId: import('../types/starace').ModelAdapterSlotId;
      status: 'OK' | 'UNCONFIGURED' | 'ERROR';
      latencyMs: number;
      message: string;
    }>(resp, '模型 API 连通性自检失败');
  },

  async runOrchestrator(input: {
    mode?: import('../types/starace').OrchestratorRunMode;
    targetSubAgent?: import('../types/starace').SubAgentId;
  }) {
    const resp = await apiFetch('/api/admin/agents/run', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      run: import('../types/starace').SiteAgentRunRecord;
      telemetry: import('../types/starace').SiteOrchestratorPayload['telemetry'];
    }>(resp, '执行站点总控 Agent 失败');
  },

  async saveProvider(input: {
    id?: string;
    name: string;
    protocol: import('../types/starace').ModelProviderProtocol;
    baseUrl: string;
    defaultModel: string;
    apiKeyEnvVar: string;
    enabled?: boolean;
    notes?: string;
  }) {
    const resp = await apiFetch('/api/admin/agents/providers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{ provider: import('../types/starace').CustomModelProviderRecord }>(
      resp,
      '保存自定义模型供应商失败',
    );
  },

  async deleteProvider(id: string) {
    const resp = await apiFetch(`/api/admin/agents/providers/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow<{ ok: boolean }>(resp, '删除自定义模型供应商失败');
  },

  async pingProvider(id: string) {
    const resp = await apiFetch(`/api/admin/agents/providers/${encodeURIComponent(id)}/ping`, {
      method: 'POST',
    });
    return parseJsonOrThrow<{
      providerId: string;
      status: 'OK' | 'UNCONFIGURED' | 'ERROR';
      latencyMs: number;
      message: string;
    }>(resp, '供应商连通性测试失败');
  },

  async toggleAutopilot(enabled: boolean, intervalMinutes?: number) {
    const resp = await apiFetch('/api/admin/agents/autopilot', {
      method: 'POST',
      body: JSON.stringify({
        enabled,
        ...(typeof intervalMinutes === 'number' ? { intervalMinutes } : {}),
      }),
    });
    return parseJsonOrThrow<{
      config: import('../types/starace').SiteOrchestratorConfig;
      autopilotStatus: import('../types/starace').SiteOrchestratorPayload['autopilotStatus'];
    }>(resp, '切换 Autopilot 巡检调度失败');
  },

  async runAutoHumanize() {
    const resp = await apiFetch('/api/admin/editorial/auto-humanize', {
      method: 'POST',
    });
    return parseJsonOrThrow<{
      polishedCompanies: number;
      polishedClaims: number;
      polishedSignals: number;
      beforeHealth: { avgScore: number; passRatePct: number; sampledCount: number; passedCount: number };
      afterHealth: { avgScore: number; passRatePct: number; sampledCount: number; passedCount: number };
      sampleChanges: Array<{ companyName: string; before: string; after: string }>;
    }>(resp, '执行全库去 AI 味自动润色失败');
  },
};

export const collectTelemetryApi = {
  async get() {
    const resp = await apiFetch('/api/admin/collect/module-telemetry');
    return parseJsonOrThrow<import('../types/starace').CollectModuleTelemetryPayload>(
      resp,
      '加载底层采集模块运行监控失败',
    );
  },
};

export const adminPermissionsApi = {
  async list() {
    const resp = await apiFetch('/api/admin/permissions/accounts');
    return parseJsonOrThrow<{
      accounts: import('../types/starace').AdminAccountSummary[];
      auditLogs: import('../types/starace').AdminPermissionAuditLog[];
    }>(resp, '加载后台管理账号与权限矩阵失败');
  },

  async create(input: {
    displayName: string;
    email: string;
    phone?: string;
    password: string;
    rolePreset?: import('../lib/adminPermissions').AdminRolePreset;
    permissions?: import('../lib/adminPermissions').AdminPermissionKey[];
    note?: string;
  }) {
    const resp = await apiFetch('/api/admin/permissions/accounts', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      account: import('../types/starace').AdminAccountSummary;
      auditLog: import('../types/starace').AdminPermissionAuditLog;
    }>(resp, '开通后台管理账号失败');
  },

  async update(
    id: string,
    patch: {
      displayName?: string;
      rolePreset?: import('../lib/adminPermissions').AdminRolePreset;
      permissions?: import('../lib/adminPermissions').AdminPermissionKey[];
      disabled?: boolean;
      note?: string;
      resetPassword?: string;
    },
  ) {
    const resp = await apiFetch(`/api/admin/permissions/accounts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    return parseJsonOrThrow<{
      account: import('../types/starace').AdminAccountSummary;
      auditLog: import('../types/starace').AdminPermissionAuditLog;
    }>(resp, '更新管理账号权限失败');
  },

  async remove(id: string) {
    const resp = await apiFetch(`/api/admin/permissions/accounts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow<{
      ok: boolean;
      auditLog: import('../types/starace').AdminPermissionAuditLog;
    }>(resp, '删除管理账号失败');
  },

  async auditLogs() {
    const resp = await apiFetch('/api/admin/permissions/audit-logs');
    return parseJsonOrThrow<{
      auditLogs: import('../types/starace').AdminPermissionAuditLog[];
    }>(resp, '加载权限变更审计日志失败');
  },
};

export const userNotesApi = {
  async list(): Promise<{ notes: CompanyAnnotation[] }> {
    const resp = await apiFetch('/api/user/notes');
    return parseJsonOrThrow(resp, '加载我的笔记失败');
  },
};

export const workflowsApi = {
  async repairRun(runId: string) {
    const resp = await apiFetch(`/api/workflows/runs/${encodeURIComponent(runId)}/repair`, {
      method: 'POST',
    });
    return parseJsonOrThrow<{
      run: import('../types/starace').WorkflowRunRecord;
      repairedNodeCount: number;
      report: string;
    }>(resp, '工作流卡点自检修复失败');
  },
};



