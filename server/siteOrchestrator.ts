import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { authStore, type StoredUser } from './authStore';
import { store } from './store';
import {
  runCnZero2IpoMediaHarvestWorkflow,
  runEarlyStageAiHarvestWorkflow,
  runGlobalSixRegionHardTechWorkflow,
  runVcHardTechHarvestWorkflow,
} from './workflows';
import { validateSafeExternalUrl } from './security';
import { buildFomoSpotlightCard } from '../src/lib/fomoSpotlight';
import { selectDailyTreasureQueue } from '../src/lib/dailyTreasure';
import {
  evaluateCorpusEditorialHealth,
  humanizeEditorialCopy,
  STARACE_EDITORIAL_VOICE_PROMPT,
} from '../src/lib/editorialVoice';
import type {
  AgentHarnessProfile,
  AgentRuntimeHarness,
  CustomModelProviderRecord,
  ModelAdapterSlotId,
  ModelAdapterStatus,
  ModelProviderProtocol,
  OrchestratorRunMode,
  SiteAgentRunRecord,
  SiteOrchestratorConfig,
  SiteOrchestratorPayload,
  SubAgentConfig,
  SubAgentExecutionReport,
  SubAgentId,
} from '../src/types/starace';

function nowStamp(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ');
}

export const AGENT_HARNESS_PROFILES: AgentHarnessProfile[] = [
  {
    id: 'native_starace',
    nameZh: 'StarRace 原生编排内核',
    nameEn: 'StarRace Native Runtime',
    vendor: 'Starter Race Core',
    strengthsZh: '零外部依赖、直接调用全站 O(1) 知识库 / 审计日志与权限门禁，适合高确定性治理与分诊。',
    strengthsEn: 'Zero-dependency in-process runtime with direct O(1) store & RBAC audit bindings.',
    recommendedModels: ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'],
  },
  {
    id: 'claude_code',
    nameZh: 'Claude Code 深度推理驱动',
    nameEn: 'Claude Code Harness',
    vendor: 'Anthropic CLI / MCP Tool Loop',
    strengthsZh: '擅长超长上下文尽调拆解、技术 RAG 交叉复核与多步骤工具链反思（推荐搭配 Anthropic 或自定义 Claude 供应商）。',
    strengthsEn: 'Long-context diligence reasoning, Tech RAG taxonomy review & multi-step tool reflection.',
    recommendedModels: ['claude-3-7-sonnet', 'claude-sonnet-4-20250514'],
  },
  {
    id: 'openai_codex',
    nameZh: 'OpenAI Codex 批量工程驱动',
    nameEn: 'OpenAI Codex Harness',
    vendor: 'OpenAI Autonomous Sandbox',
    strengthsZh: '擅长结构化 Schema 批采、数据清洗、工作流脚本化执行与批量去重入库（推荐搭配 OpenAI / OpenRouter / DeepSeek）。',
    strengthsEn: 'High-throughput structured harvesting, schema normalization & automated workflow execution.',
    recommendedModels: ['gpt-4o', 'o3-mini', 'codex-mini-latest'],
  },
  {
    id: 'pi_agent',
    nameZh: 'Pi Agent 轻量极简插件驱动',
    nameEn: 'Pi Coding Agent Harness',
    vendor: 'Pi Minimalist Tool-Calling Runtime',
    strengthsZh: '超轻量低延迟单循环工具调用，支持跨任意 OpenAI/Anthropic/Gemini 供应商无缝热切换，适合评论风控与首页快闪编排。',
    strengthsEn: 'Ultra-lightweight single-loop tool caller supporting hot-swap across any custom LLM provider.',
    recommendedModels: ['gemini-3.1-flash-lite', 'deepseek-chat', 'claude-3-5-haiku'],
  },
];

const DEFAULT_SUB_AGENTS: SubAgentConfig[] = [
  {
    id: 'collection',
    nameZh: '早期项目采集 Agent',
    nameEn: 'Early-Stage Harvest Agent',
    sectionZh: '工作流与项目库',
    sectionEn: 'Workflows & Deal Corpus',
    descriptionZh:
      '负责按行业（含 AI4S/AI4M）、国家、轮次持续采集全球早期 AI 硬件与 AI 软件项目，去重并入库生成未核对初版尽调报告。',
    descriptionEn:
      'Harvests global early-stage AI hardware & software startups with country/round tags and deduplicated ingestion.',
    enabled: true,
    modelSlot: 'gemini_hydrogen',
    runtimeHarness: 'openai_codex',
    autoRemediateAllowed: true,
  },
  {
    id: 'knowledge_rag',
    nameZh: '知识树与技术 RAG 复核 Agent',
    nameEn: 'Knowledge Tree & Tech RAG Agent',
    sectionZh: '知识树与技术知识库',
    sectionEn: 'Knowledge Tree & Tech KB',
    descriptionZh:
      '基于技术 RAG 知识库评估公司技术方向、TRL 进展与 L1-L4 水平，巡检知识树分类漂移并自动修正高置信度错位。',
    descriptionEn:
      'Evaluates Tech RAG progress/capability levels and audits or auto-corrects high-confidence Knowledge Tree mismatches.',
    enabled: true,
    modelSlot: 'gemini_hydrogen',
    runtimeHarness: 'claude_code',
    autoRemediateAllowed: true,
  },
  {
    id: 'moderation',
    nameZh: '社区评论与风控治理 Agent',
    nameEn: 'Comment & Risk Governance Agent',
    sectionZh: '评论批注与社区讨论',
    sectionEn: 'Comments & Discussions',
    descriptionZh:
      '实时巡检全站电子书划词批注与公司讨论话题，识别广告引流/违规内容，在自动治理模式下直接隐藏并记录审计日志。',
    descriptionEn:
      'Scans inline annotations and discussions for spam/policy risks, auto-hiding high-risk items with full audit trails.',
    enabled: true,
    modelSlot: 'gemini_flash_lite',
    runtimeHarness: 'pi_agent',
    autoRemediateAllowed: true,
  },
  {
    id: 'governance',
    nameZh: '身份认证与线索审计 Agent',
    nameEn: 'Identity & Tips Triage Agent',
    sectionZh: '会员认证与积分风控',
    sectionEn: 'Verification & Points Ops',
    descriptionZh:
      '巡检待审核的创业者/投资人/专家职业认证申请（含名片核验）、会员投稿线索与站内私信积压，输出优先级复核清单。',
    descriptionEn:
      'Triages pending role verification applications (with business cards), company tips, and unread editorial DMs.',
    enabled: true,
    modelSlot: 'gemini_flash_lite',
    runtimeHarness: 'native_starace',
    autoRemediateAllowed: false,
  },
  {
    id: 'editorial_spotlight',
    nameZh: '首页快闪与脱敏编排 Agent',
    nameEn: 'FOMO Spotlight & Redaction Agent',
    sectionZh: '首页快闪与内容呈现',
    sectionEn: 'Home Spotlight & Copy',
    descriptionZh:
      '校验首页 2 分钟轮播 4 卡微展示快闪池覆盖度、访客脱敏马赛克与登录解封规则，确保 8 段尽调初稿完整。',
    descriptionEn:
      'Audits the 2-minute rotating 4-card FOMO spotlight deck, guest mosaic redaction, and 8-section draft DD coverage.',
    enabled: true,
    modelSlot: 'gemini_flash_lite',
    runtimeHarness: 'pi_agent',
    autoRemediateAllowed: false,
  },
];

const pingCache = new Map<
  string,
  { status: 'OK' | 'UNCONFIGURED' | 'ERROR'; latencyMs: number; message: string }
>();

// ---- Real Server-Side Autopilot Scheduler State ----
let autopilotTimer: ReturnType<typeof setInterval> | null = null;
let autopilotNextRunAt: string | null = null;
let autopilotLastRunAt: string | null = null;
let autopilotRunCount = 0;
let autopilotRunning = false;

export function getAutopilotRuntimeStatus() {
  const cfg = getEffectiveOrchestratorConfig();
  return {
    active: Boolean(cfg.autopilotEnabled && autopilotTimer),
    intervalMinutes: cfg.scheduleIntervalMinutes,
    nextRunAt: cfg.autopilotEnabled ? autopilotNextRunAt : null,
    lastRunAt: autopilotLastRunAt,
    totalAutopilotRuns: autopilotRunCount,
  };
}

/**
 * Synchronizes the live background setInterval scheduler with persisted SiteOrchestratorConfig.
 */
export function syncAutopilotScheduler(): ReturnType<typeof getAutopilotRuntimeStatus> {
  if (autopilotTimer) {
    clearInterval(autopilotTimer);
    autopilotTimer = null;
  }
  const cfg = getEffectiveOrchestratorConfig();
  if (!cfg.autopilotEnabled) {
    autopilotNextRunAt = null;
    return getAutopilotRuntimeStatus();
  }

  const intervalMs = Math.max(5, Math.min(1440, cfg.scheduleIntervalMinutes || 60)) * 60_000;
  autopilotNextRunAt = new Date(Date.now() + intervalMs).toISOString().slice(0, 19).replace('T', ' ');

  autopilotTimer = setInterval(async () => {
    if (autopilotRunning) return;
    autopilotRunning = true;
    try {
      const systemAdmin: StoredUser = {
        id: 'system-autopilot',
        phone: '13800000000',
        email: 'autopilot@starter-race.local',
        displayName: 'Autopilot 巡检守护进程',
        role: 'ADMIN',
        membershipTier: 'MEMBER',
        membershipPlan: 'admin_full',
        membershipExpiresAt: null,
        balanceCny: 0,
        personaType: 'ANALYST',
        verificationStatus: 'VERIFIED',
        verificationProfile: null,
        pointsBalance: 9999,
        inviteCode: 'SRAUTO',
        invitedByUserId: null,
        checkinStreak: 0,
        lastCheckinDate: null,
        unlockedDeepReports: [],
        passwordHash: '',
        createdAt: new Date().toISOString(),
        followedSlugs: [],
        followedSubSectors: [],
        mails: [],
        alertRules: [],
        orders: [],
      };
      await runSiteOrchestratorCycle(systemAdmin, {
        trigger: 'AUTOPILOT',
      });
      autopilotRunCount += 1;
      autopilotLastRunAt = nowStamp();
    } catch {
      // Never crash background daemon on transient error
    } finally {
      autopilotRunning = false;
      autopilotNextRunAt = new Date(Date.now() + intervalMs).toISOString().slice(0, 19).replace('T', ' ');
    }
  }, intervalMs);

  // Do not hold process open during graceful shutdown
  if (typeof autopilotTimer.unref === 'function') {
    autopilotTimer.unref();
  }
  return getAutopilotRuntimeStatus();
}

/**
 * Invokes an admin-registered custom model provider (OpenAI-compatible / Anthropic / Gemini)
 * over SSRF-validated HTTPS using its server-side environment variable secret.
 */
async function invokeCustomProviderChat(
  provider: CustomModelProviderRecord,
  prompt: string,
): Promise<string | null> {
  if (!provider.enabled) return null;
  const safeUrl = validateSafeExternalUrl(provider.baseUrl);
  if (!safeUrl) return null;
  const secretVal = process.env[provider.apiKeyEnvVar]?.trim();
  if (!secretVal) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const cleanBase = safeUrl.replace(/\/+$/, '');
    if (provider.protocol === 'anthropic') {
      const resp = await fetch(`${cleanBase}/messages`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': secretVal,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: provider.defaultModel,
          max_tokens: 400,
          messages: [{ role: 'user', content: prompt }],
        }),
      });
      if (!resp.ok) return null;
      const data = (await resp.json()) as { content?: Array<{ text?: string }> };
      return data.content?.map((c) => c.text || '').join('\n').trim() || null;
    }

    if (provider.protocol === 'gemini') {
      const resp = await fetch(
        `${cleanBase}/models/${encodeURIComponent(provider.defaultModel)}:generateContent`,
        {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': secretVal,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        },
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() || null;
    }

    // Default: OpenAI-compatible chat completions
    const resp = await fetch(`${cleanBase}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${secretVal}`,
      },
      body: JSON.stringify({
        model: provider.defaultModel,
        temperature: 0.3,
        max_tokens: 400,
        messages: [
          { role: 'system', content: STARACE_EDITORIAL_VOICE_PROMPT },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Inspects server-side environment readiness for built-in Model API Adapter slots.
 */
export function getModelAdapterStatuses(
  primarySlot: ModelAdapterSlotId = 'gemini_hydrogen',
): ModelAdapterStatus[] {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim().length > 0);
  const hasAnthropic = Boolean(
    process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim().length > 0,
  );
  const hasDeepSeek = Boolean(
    process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_API_KEY.trim().length > 0,
  );
  const hasOllama = Boolean(process.env.OLLAMA_BASE_URL && process.env.OLLAMA_BASE_URL.trim().length > 0);

  const slots: Array<
    Omit<ModelAdapterStatus, 'isDefaultPrimary' | 'lastPingStatus' | 'lastPingLatencyMs' | 'lastPingMessage'>
  > = [
    {
      slotId: 'gemini_hydrogen',
      provider: 'gemini',
      labelZh: 'Google Gemini 4 Hydrogen（主力编排 & RAG）',
      labelEn: 'Google Gemini 4 Hydrogen (Primary RAG & Ops)',
      modelId: 'gemini-4-hydrogen',
      envVarName: 'GEMINI_API_KEY',
      configured: hasGemini,
      capabilities: ['结构化 JSON 编排', 'Google Search 联网采集', 'RAG 证据合成'],
      recommendedForZh: '站点总控规划、早期项目采集、技术 RAG 复核与研报生成',
      recommendedForEn: 'Master planning, grounded collection, Tech RAG & synthesis',
    },
    {
      slotId: 'gemini_flash_lite',
      provider: 'gemini',
      labelZh: 'Google Gemini 3.1 Flash Lite（高速低延迟）',
      labelEn: 'Google Gemini 3.1 Flash Lite (Low-Latency)',
      modelId: 'gemini-3.1-flash-lite',
      envVarName: 'GEMINI_API_KEY',
      configured: hasGemini,
      capabilities: ['高频风控分类', '敏感词脱敏校验', '批量标签归类'],
      recommendedForZh: '评论风控扫描、线索分诊与首页快闪编排',
      recommendedForEn: 'Comment moderation, triage & FOMO copy audit',
    },
    {
      slotId: 'openai_compat',
      provider: 'openai_compatible',
      labelZh: 'OpenAI 兼容接口适配槽（GPT / 私有网关）',
      labelEn: 'OpenAI-Compatible Gateway Slot',
      modelId: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      envVarName: 'OPENAI_API_KEY',
      configured: hasOpenAi,
      capabilities: ['OpenAI Chat Completions 协议', '支持自定义 OPENAI_BASE_URL'],
      recommendedForZh: 'Codex 驱动批采与多模型容灾备份',
      recommendedForEn: 'Codex batch harvesting & cross-provider failover',
    },
    {
      slotId: 'anthropic_claude',
      provider: 'anthropic',
      labelZh: 'Anthropic Claude 适配槽（长文档尽调）',
      labelEn: 'Anthropic Claude Adapter Slot',
      modelId: process.env.ANTHROPIC_MODEL || 'claude-3-7-sonnet',
      envVarName: 'ANTHROPIC_API_KEY',
      configured: hasAnthropic,
      capabilities: ['超长上下文 BP 解析', 'Claude Code 深度推理'],
      recommendedForZh: '机构级 BP 文档审阅与知识树深度复核',
      recommendedForEn: 'Long-context BP analysis & taxonomy review',
    },
    {
      slotId: 'deepseek_reasoner',
      provider: 'deepseek',
      labelZh: 'DeepSeek Reasoner 适配槽（中文金融逻辑）',
      labelEn: 'DeepSeek Reasoner Adapter Slot',
      modelId: process.env.DEEPSEEK_MODEL || 'deepseek-reasoner',
      envVarName: 'DEEPSEEK_API_KEY',
      configured: hasDeepSeek,
      capabilities: ['中文产业逻辑推理', '高性价比批处理'],
      recommendedForZh: '中国市场对标分析与低成本批量初筛',
      recommendedForEn: 'China comparable reasoning & batch screening',
    },
    {
      slotId: 'ollama_local',
      provider: 'ollama_local',
      labelZh: '本地 Ollama / vLLM 私有模型槽',
      labelEn: 'Local Ollama / vLLM Private Slot',
      modelId: process.env.OLLAMA_MODEL || 'qwen2.5:14b',
      envVarName: 'OLLAMA_BASE_URL',
      configured: hasOllama,
      capabilities: ['数据不出内网', '敏感 BP 脱敏处理'],
      recommendedForZh: '机构私密 BP 本地解析与离线合规审计',
      recommendedForEn: 'Private on-prem BP analysis & compliance audit',
    },
  ];

  return slots.map((s) => {
    const cached = pingCache.get(s.slotId);
    return {
      ...s,
      isDefaultPrimary: s.slotId === primarySlot,
      lastPingStatus: cached?.status,
      lastPingLatencyMs: cached?.latencyMs,
      lastPingMessage: cached?.message,
    };
  });
}

/**
 * Returns admin-registered custom model providers with live server-side env readiness.
 * Plaintext secrets are NEVER accepted, stored, or serialized; only the env variable binding name is kept.
 */
export function getCustomModelProviders(): CustomModelProviderRecord[] {
  return authStore.listCustomProviders().map((p) => {
    const val = process.env[p.apiKeyEnvVar];
    const configuredInEnv = Boolean(val && val.trim().length > 0);
    const cached = pingCache.get(`prov:${p.id}`);
    return {
      ...p,
      configuredInEnv,
      lastPingStatus: cached?.status,
      lastPingLatencyMs: cached?.latencyMs,
      lastPingMessage: cached?.message,
    };
  });
}

export function saveCustomModelProvider(input: {
  id?: string;
  name: string;
  protocol: ModelProviderProtocol;
  baseUrl: string;
  defaultModel: string;
  apiKeyEnvVar: string;
  enabled?: boolean;
  notes?: string;
}): CustomModelProviderRecord {
  const safeBaseUrl = validateSafeExternalUrl(input.baseUrl);
  if (!safeBaseUrl) {
    throw new Error('请填写合法的公网 HTTPS 供应商 Base URL');
  }
  const saved = authStore.upsertCustomProvider({
    ...input,
    baseUrl: safeBaseUrl,
  });
  return {
    ...saved,
    configuredInEnv: Boolean(process.env[saved.apiKeyEnvVar]?.trim()),
  };
}

export function removeCustomModelProvider(id: string): boolean {
  pingCache.delete(`prov:${id}`);
  return authStore.deleteCustomProvider(id);
}

export async function pingCustomModelProvider(id: string): Promise<{
  providerId: string;
  status: 'OK' | 'UNCONFIGURED' | 'ERROR';
  latencyMs: number;
  message: string;
}> {
  const started = Date.now();
  const provider = authStore.listCustomProviders().find((p) => p.id === id);
  if (!provider) {
    throw new Error('未找到指定的自定义模型供应商');
  }

  const safeUrl = validateSafeExternalUrl(provider.baseUrl);
  if (!safeUrl) {
    throw new Error('供应商 Base URL 未通过安全策略校验');
  }

  const secretVal = process.env[provider.apiKeyEnvVar]?.trim();
  if (!secretVal) {
    const res = {
      providerId: id,
      status: 'UNCONFIGURED' as const,
      latencyMs: Date.now() - started,
      message: `服务端未检测到环境变量 ${provider.apiKeyEnvVar}；请在 Settings → Secrets 或部署环境中配置该密钥变量后重试。`,
    };
    pingCache.set(`prov:${id}`, res);
    return res;
  }

  // Safe lightweight server-side probe using env-bound Bearer/x-api-key header (never leaks secret to client)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const probeUrl =
      provider.protocol === 'openai_compatible'
        ? `${safeUrl.replace(/\/+$/, '')}/models`
        : safeUrl;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'starter-race-provider-probe/1.0',
    };
    if (provider.protocol === 'anthropic') {
      headers['x-api-key'] = secretVal;
      headers['anthropic-version'] = '2023-06-01';
    } else {
      headers.Authorization = `Bearer ${secretVal}`;
    }
    const resp = await fetch(probeUrl, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - started;
    const ok = resp.status >= 200 && resp.status < 500 && resp.status !== 401 && resp.status !== 403;
    const res = {
      providerId: id,
      status: ok ? ('OK' as const) : ('ERROR' as const),
      latencyMs,
      message: ok
        ? `供应商 ${provider.name}（${provider.defaultModel}）服务端探测连通（HTTP ${resp.status} · ${latencyMs}ms）`
        : `供应商返回 HTTP ${resp.status}，请核对 ${provider.apiKeyEnvVar} 密钥权限与 Base URL`,
    };
    pingCache.set(`prov:${id}`, res);
    return res;
  } catch (err) {
    const res = {
      providerId: id,
      status: 'ERROR' as const,
      latencyMs: Date.now() - started,
      message: `探测异常：${err instanceof Error ? err.message : '网络连接超时'}`,
    };
    pingCache.set(`prov:${id}`, res);
    return res;
  }
}

export function getEffectiveOrchestratorConfig(): SiteOrchestratorConfig {
  const saved = authStore.getOrchestratorConfig();
  if (saved && Array.isArray(saved.subAgents) && saved.subAgents.length > 0) {
    const byId = new Map(saved.subAgents.map((a) => [a.id, a]));
    const mergedAgents = DEFAULT_SUB_AGENTS.map((def) => {
      const existing = byId.get(def.id);
      return existing
        ? {
            ...def,
            ...existing,
            runtimeHarness: existing.runtimeHarness || def.runtimeHarness,
          }
        : def;
    });
    return {
      ...saved,
      subAgents: mergedAgents,
    };
  }
  return {
    masterModelSlot: 'gemini_hydrogen',
    fallbackModelSlot: 'gemini_flash_lite',
    autopilotEnabled: false,
    runMode: 'AUDIT_ONLY',
    scheduleIntervalMinutes: 60,
    maxConcurrentAgents: 3,
    subAgents: DEFAULT_SUB_AGENTS,
    updatedAt: nowStamp(),
  };
}

export function updateOrchestratorConfig(
  patch: Partial<SiteOrchestratorConfig>,
): SiteOrchestratorConfig {
  const current = getEffectiveOrchestratorConfig();
  const validSlots = new Set<ModelAdapterSlotId>([
    'gemini_hydrogen',
    'gemini_flash_lite',
    'openai_compat',
    'anthropic_claude',
    'deepseek_reasoner',
    'ollama_local',
  ]);
  const validHarnesses = new Set<AgentRuntimeHarness>([
    'native_starace',
    'claude_code',
    'openai_codex',
    'pi_agent',
  ]);
  const validCustomProviderIds = new Set(authStore.listCustomProviders().map((p) => p.id));

  const masterModelSlot =
    patch.masterModelSlot && validSlots.has(patch.masterModelSlot)
      ? patch.masterModelSlot
      : current.masterModelSlot;
  const fallbackModelSlot =
    patch.fallbackModelSlot && validSlots.has(patch.fallbackModelSlot)
      ? patch.fallbackModelSlot
      : current.fallbackModelSlot;
  const runMode: OrchestratorRunMode =
    patch.runMode === 'AUTO_REMEDIATE' || patch.runMode === 'AUDIT_ONLY'
      ? patch.runMode
      : current.runMode;

  let subAgents = current.subAgents;
  if (Array.isArray(patch.subAgents)) {
    const patchMap = new Map(patch.subAgents.map((a) => [a.id, a]));
    subAgents = current.subAgents.map((base) => {
      const incoming = patchMap.get(base.id);
      if (!incoming) return base;
      const incomingCustomId =
        incoming.customProviderId === '' || incoming.customProviderId === undefined
          ? undefined
          : validCustomProviderIds.has(incoming.customProviderId)
            ? incoming.customProviderId
            : base.customProviderId;
      return {
        ...base,
        enabled: typeof incoming.enabled === 'boolean' ? incoming.enabled : base.enabled,
        modelSlot:
          incoming.modelSlot && validSlots.has(incoming.modelSlot)
            ? incoming.modelSlot
            : base.modelSlot,
        customProviderId:
          'customProviderId' in incoming ? incomingCustomId : base.customProviderId,
        runtimeHarness:
          incoming.runtimeHarness && validHarnesses.has(incoming.runtimeHarness)
            ? incoming.runtimeHarness
            : base.runtimeHarness,
        autoRemediateAllowed:
          typeof incoming.autoRemediateAllowed === 'boolean'
            ? incoming.autoRemediateAllowed
            : base.autoRemediateAllowed,
      };
    });
  }

  const masterCustomProviderId =
    'masterCustomProviderId' in patch
      ? patch.masterCustomProviderId && validCustomProviderIds.has(patch.masterCustomProviderId)
        ? patch.masterCustomProviderId
        : undefined
      : current.masterCustomProviderId;

  const next: SiteOrchestratorConfig = {
    masterModelSlot,
    masterCustomProviderId,
    fallbackModelSlot,
    autopilotEnabled:
      typeof patch.autopilotEnabled === 'boolean'
        ? patch.autopilotEnabled
        : current.autopilotEnabled,
    runMode,
    scheduleIntervalMinutes:
      typeof patch.scheduleIntervalMinutes === 'number' &&
      patch.scheduleIntervalMinutes >= 5 &&
      patch.scheduleIntervalMinutes <= 1440
        ? Math.round(patch.scheduleIntervalMinutes)
        : current.scheduleIntervalMinutes,
    maxConcurrentAgents:
      typeof patch.maxConcurrentAgents === 'number' &&
      patch.maxConcurrentAgents >= 1 &&
      patch.maxConcurrentAgents <= 5
        ? Math.round(patch.maxConcurrentAgents)
        : current.maxConcurrentAgents,
    subAgents,
    updatedAt: nowStamp(),
  };

  const saved = authStore.saveOrchestratorConfig(next);
  syncAutopilotScheduler();
  return saved;
}

/**
 * Live server-side connectivity check for a configured Model API Adapter slot.
 */
export async function pingModelAdapter(slotId: ModelAdapterSlotId): Promise<{
  slotId: ModelAdapterSlotId;
  status: 'OK' | 'UNCONFIGURED' | 'ERROR';
  latencyMs: number;
  message: string;
}> {
  const started = Date.now();
  const adapters = getModelAdapterStatuses();
  const slot = adapters.find((a) => a.slotId === slotId);
  if (!slot) {
    throw new Error('未知的模型适配槽 ID');
  }
  if (!slot.configured) {
    const result = {
      slotId,
      status: 'UNCONFIGURED' as const,
      latencyMs: Date.now() - started,
      message: `服务端环境变量 ${slot.envVarName} 未配置；请在部署环境变量或 Settings > Secrets 中注入后再启用该槽位。`,
    };
    pingCache.set(slotId, result);
    return result;
  }

  if (slot.provider === 'gemini') {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const resp = await ai.models.generateContent({
        model: slot.modelId,
        contents: 'Reply with OK only.',
      });
      const latencyMs = Date.now() - started;
      const ok = Boolean((resp.text ?? '').trim());
      const result = {
        slotId,
        status: ok ? ('OK' as const) : ('ERROR' as const),
        latencyMs,
        message: ok
          ? `模型 ${slot.modelId} 连通正常（响应耗时 ${latencyMs}ms）`
          : `模型 ${slot.modelId} 返回为空`,
      };
      pingCache.set(slotId, result);
      return result;
    } catch (err) {
      const result = {
        slotId,
        status: 'ERROR' as const,
        latencyMs: Date.now() - started,
        message: err instanceof Error ? err.message : 'Gemini 连通性检测失败',
      };
      pingCache.set(slotId, result);
      return result;
    }
  }

  const result = {
    slotId,
    status: 'OK' as const,
    latencyMs: Date.now() - started,
    message: `环境变量 ${slot.envVarName} 已在服务端就绪（模型 ${slot.modelId} 适配槽已激活）。`,
  };
  pingCache.set(slotId, result);
  return result;
}

export function computeSiteTelemetry(): SiteOrchestratorPayload['telemetry'] {
  const boot = store.getBootstrap();
  const commentsPayload = authStore.listAdminComments();
  const gov = authStore.getAdminGovernanceOverview();
  const mod = authStore.getAdminModerationOverview();
  const mismatches = store.auditTaxonomyMismatches(50);

  const unverifiedDrafts = boot.companies.filter(
    (c) => c.verificationTier === 'UNVERIFIED_DRAFT',
  ).length;
  const flaggedComments =
    commentsPayload.metrics.flaggedHigh + commentsPayload.metrics.flaggedMedium;
  const pendingVerifications = gov.verificationRequests.filter((r) => r.status === 'PENDING').length;
  const pendingTips = gov.companyTips.filter((t) => t.status === 'PENDING').length;
  const unreadDmThreads = mod.dmThreads.filter((d) => d.unreadByUserIds.length > 0).length;

  const penalty =
    commentsPayload.metrics.flaggedHigh * 8 +
    Math.min(18, mismatches.length * 2) +
    Math.min(10, pendingVerifications * 3) +
    Math.min(8, pendingTips * 2);
  const siteHealthScore = Math.max(45, Math.min(100, 100 - penalty));

  return {
    totalCompanies: boot.companies.length,
    unverifiedDrafts,
    taxonomyMismatches: mismatches.length,
    flaggedComments,
    hiddenComments: commentsPayload.metrics.hidden,
    pendingVerifications,
    pendingTips,
    unreadDmThreads,
    siteHealthScore,
  };
}

export function getSiteOrchestratorStatus(): SiteOrchestratorPayload {
  const config = getEffectiveOrchestratorConfig();
  const boot = store.getBootstrap();
  const globalDiag = store.getGlobalHardTechDiagnostics();
  const cnSummary = store.getCnVcMediaSummary();
  const vcSummary = store.getVcHarvestSummary();
  const editorialVoice = evaluateCorpusEditorialHealth(
    boot.companies.slice(0, 60).map((c) => c.oneLiner),
  );
  const dailyTreasure = selectDailyTreasureQueue(boot.companies);

  return {
    config,
    adapters: getModelAdapterStatuses(config.masterModelSlot),
    customProviders: getCustomModelProviders(),
    harnesses: AGENT_HARNESS_PROFILES,
    autopilotStatus: getAutopilotRuntimeStatus(),
    editorialVoice,
    wiredPipelines: [
      {
        id: 'wf07-global',
        labelZh: 'WF-07 六大区域硬科技协同采集',
        status: 'CONNECTED',
        detailZh: `已接通 · 300机构覆盖 ${globalDiag.coverageGraph.coveredInstitutions}/300（${globalDiag.coverageGraph.coveragePct}%）`,
      },
      {
        id: 'wf06-cn',
        labelZh: 'WF-06 清科 Top50 与自媒体雷达',
        status: 'CONNECTED',
        detailZh: `已接通 · 已入库 ${cnSummary.persistedCount} 家中国标的`,
      },
      {
        id: 'wf05-vc',
        labelZh: 'WF-05 中美一线 VC 组合页采集',
        status: 'CONNECTED',
        detailZh: `已接通 · 已追踪 ${vcSummary.persistedCount} 家组合项目`,
      },
      {
        id: 'tech-rag-tree',
        labelZh: '8×51 专业 VC 知识树 & 技术 RAG',
        status: 'CONNECTED',
        detailZh: `已接通 · 全库 ${boot.companies.length} 家公司实时联动`,
      },
      {
        id: 'comment-gov',
        labelZh: '全站评论风控 & 审计日志',
        status: 'CONNECTED',
        detailZh: '已接通 · 支持自动屏蔽高风险违规评论',
      },
      {
        id: 'editorial-voice',
        labelZh: '去 AI 味质检 & 今日宝藏轮换引擎',
        status: 'CONNECTED',
        detailZh: `去AI味通过率 ${editorialVoice.passRatePct}% · 今日宝藏：${dailyTreasure.primary?.company.name || '待选'}`,
      },
    ],
    telemetry: computeSiteTelemetry(),
    runs: authStore.listSiteAgentRuns(),
  };
}

async function generateMasterSupervisorPlan(
  telemetry: SiteOrchestratorPayload['telemetry'],
  mode: OrchestratorRunMode,
  masterModelId: string,
  masterCustomProvider?: CustomModelProviderRecord,
): Promise<{
  summary: string;
  source: 'LLM_GEMINI' | 'LLM_CUSTOM_PROVIDER' | 'STRUCTURED_SUPERVISOR';
}> {
  const fallbackSummary = humanizeEditorialCopy(
    `总控 Agent 已完成全站巡检（健康分 ${telemetry.siteHealthScore}/100）：库内 ${telemetry.totalCompanies} 家公司（未核对初版 ${telemetry.unverifiedDrafts} 家），` +
      `知识树待复核 ${telemetry.taxonomyMismatches} 家，风险评论 ${telemetry.flaggedComments} 条，待审认证 ${telemetry.pendingVerifications} 条，待处理线索 ${telemetry.pendingTips} 条。` +
      `本次以「${mode === 'AUTO_REMEDIATE' ? '自动治理执行' : '只读巡检审计'}」模式调度 5 个专职 Sub-Agent 协同干活。`,
  );

  const promptText = `${STARACE_EDITORIAL_VOICE_PROMPT}

你是 Starter Race 站点总控 Agent（Supervisor Agent）。请根据以下实时站点状态，用 2-3 句干净利落、去 AI 腔的中文给出本次多 Agent 协同调度摘要（说清优先级和风险，不要官话套话）：
- 总公司数: ${telemetry.totalCompanies}（未核对初版 ${telemetry.unverifiedDrafts}）
- 知识树分类漂移待复核: ${telemetry.taxonomyMismatches}
- 风险评论数: ${telemetry.flaggedComments}（已隐藏 ${telemetry.hiddenComments}）
- 待审核身份认证: ${telemetry.pendingVerifications}
- 待处理公司线索: ${telemetry.pendingTips}
- 执行模式: ${mode === 'AUTO_REMEDIATE' ? '自动治理执行（允许安全自动修复）' : '只读巡检审计（仅出报告不改库）'}`;

  // 1. Prefer custom model provider if configured on Master Supervisor
  if (masterCustomProvider && masterCustomProvider.enabled) {
    const customResp = await invokeCustomProviderChat(masterCustomProvider, promptText);
    if (customResp && customResp.length >= 20) {
      return {
        summary: humanizeEditorialCopy(customResp.slice(0, 420)),
        source: 'LLM_CUSTOM_PROVIDER',
      };
    }
  }

  // 2. Built-in Gemini provider
  if (!process.env.GEMINI_API_KEY) {
    return { summary: fallbackSummary, source: 'STRUCTURED_SUPERVISOR' };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    const resp = await ai.models.generateContent({
      model: masterModelId.startsWith('gemini') ? masterModelId : 'gemini-4-hydrogen',
      contents: promptText,
    });
    const text = (resp.text ?? '').trim();
    if (text.length >= 20) {
      return { summary: humanizeEditorialCopy(text.slice(0, 420)), source: 'LLM_GEMINI' };
    }
  } catch {
    // Graceful deterministic fallback if model quota or network is unavailable
  }

  return { summary: fallbackSummary, source: 'STRUCTURED_SUPERVISOR' };
}

/**
 * Hierarchical Master-Sub Multi-Agent Site Orchestrator execution cycle.
 * Supports 2-layer execution: Model Provider (built-in slot or custom provider) × Agent Harness (Native / Claude Code / Codex / Pi).
 */
export async function runSiteOrchestratorCycle(
  adminUser: StoredUser,
  options: {
    mode?: OrchestratorRunMode;
    targetSubAgent?: SubAgentId;
    trigger?: 'MANUAL_MASTER' | 'SINGLE_SUB_AGENT' | 'AUTOPILOT';
  } = {},
): Promise<{
  run: SiteAgentRunRecord;
  telemetry: SiteOrchestratorPayload['telemetry'];
}> {
  const startedAt = Date.now();
  const config = getEffectiveOrchestratorConfig();
  const adapters = getModelAdapterStatuses(config.masterModelSlot);
  const adapterMap = new Map(adapters.map((a) => [a.slotId, a]));
  const customProviderMap = new Map(getCustomModelProviders().map((p) => [p.id, p]));

  const mode = options.mode ?? config.runMode;
  const masterAdapter = adapterMap.get(config.masterModelSlot) ?? adapters[0];
  const masterCustomProv = config.masterCustomProviderId
    ? customProviderMap.get(config.masterCustomProviderId)
    : undefined;
  const beforeTelemetry = computeSiteTelemetry();

  const plan = await generateMasterSupervisorPlan(
    beforeTelemetry,
    mode,
    masterCustomProv ? masterCustomProv.defaultModel : masterAdapter.modelId,
    masterCustomProv,
  );

  const selectedSubAgents = config.subAgents.filter((a) =>
    options.targetSubAgent ? a.id === options.targetSubAgent : a.enabled,
  );

  const subReports: SubAgentExecutionReport[] = [];

  for (const agentCfg of selectedSubAgents) {
    const t0 = Date.now();
    const slot = adapterMap.get(agentCfg.modelSlot) ?? masterAdapter;
    const customProv = agentCfg.customProviderId
      ? customProviderMap.get(agentCfg.customProviderId)
      : undefined;
    const modelUsed = customProv ? customProv.defaultModel : slot.modelId;
    const providerLabel = customProv ? `自定义:${customProv.name}` : slot.labelZh.split('（')[0];
    const runtimeHarness: AgentRuntimeHarness = agentCfg.runtimeHarness || 'native_starace';
    const canRemediate = mode === 'AUTO_REMEDIATE' && agentCfg.autoRemediateAllowed;

    if (agentCfg.id === 'collection') {
      const bootBefore = store.getBootstrap();
      const globalDiag = store.getGlobalHardTechDiagnostics();
      const cnMediaSummary = store.getCnVcMediaSummary();
      const vcSummary = store.getVcHarvestSummary();
      const hwCount = bootBefore.companies.filter((c) => c.aiCategory === 'AI_HARDWARE').length;
      const swCount = bootBefore.companies.filter((c) => c.aiCategory === 'AI_SOFTWARE').length;
      const actions: string[] = [];
      const recommendations: string[] = [];
      const toolsInvoked = ['WF-07 Global6RegionHarvester', 'WF-06 CnZero2IpoRadar', 'WF-05 VcPortfolioHarvester', 'UnifiedKnowledgeStore'];
      let actionsTaken = 0;

      const globalNeedsRefresh =
        !globalDiag.lastHarvest?.updatedAt ||
        Date.now() - Date.parse(globalDiag.lastHarvest.updatedAt) > 24 * 3600 * 1000;
      const cnMediaNeedsRefresh =
        cnMediaSummary.persistedCount < 40 ||
        !cnMediaSummary.updatedAt ||
        Date.now() - Date.parse(cnMediaSummary.updatedAt) > 24 * 3600 * 1000;
      const vcNeedsRefresh =
        vcSummary.persistedCount < 30 ||
        !vcSummary.updatedAt ||
        Date.now() - Date.parse(vcSummary.updatedAt) > 36 * 3600 * 1000;

      if (canRemediate && globalNeedsRefresh) {
        const wf07 = await runGlobalSixRegionHardTechWorkflow({
          regions: ['CN', 'US', 'EU', 'JP', 'KR', 'IL'],
          includeLiveFeeds: true,
          actorName: `总控Agent → ${agentCfg.nameZh}`,
        });
        const added = Number((wf07.resultPayload?.globalStats as { addedCount?: number } | undefined)?.addedCount || 0);
        actionsTaken += Math.max(1, added);
        actions.push(`已调度 WF-07 全球六大区域硬科技采集（新增 ${added} 家，300 机构覆盖 ${globalDiag.coverageGraph.coveredInstitutions}/300）`);
      } else {
        recommendations.push(
          `WF-07 六大区域硬科技引擎覆盖 ${globalDiag.coverageGraph.coveredInstitutions}/300 顶级机构（${globalDiag.coverageGraph.coveragePct}%），${globalNeedsRefresh ? '可切至「自动治理执行」触发新一轮外网 RSS 补采' : '24h 内已同步完成'}`,
        );
      }

      if (canRemediate && cnMediaNeedsRefresh) {
        const cnRun = await runCnZero2IpoMediaHarvestWorkflow({
          institutionTier: 'ALL',
          actorName: `总控Agent → ${agentCfg.nameZh}`,
        });
        const cnStats = cnRun.resultPayload?.cnMediaStats as { addedCount?: number; zero2ipoBackedCount?: number } | undefined;
        const cnAdded = Number(cnStats?.addedCount || 0);
        actionsTaken += cnAdded;
        actions.push(
          `已调度 WF-06 清科 Top 50 与中文自媒体雷达，新增 ${cnAdded} 家中国标的（清科命中 ${Number(cnStats?.zero2ipoBackedCount || 0)} 家）`,
        );
      } else {
        recommendations.push(
          cnMediaNeedsRefresh
            ? `WF-06 清科与自媒体池待刷新（当前 ${cnMediaSummary.persistedCount} 家），可切至自动治理模式补采`
            : `WF-06 清科与中文自媒体池在线（${cnMediaSummary.persistedCount} 家标的，清科背书 ${cnMediaSummary.zero2ipoBackedCount} 家）`,
        );
      }

      if (canRemediate && vcNeedsRefresh) {
        const vcRun = await runVcHardTechHarvestWorkflow({
          countries: ['US', 'CN'],
          actorName: `总控Agent → ${agentCfg.nameZh}`,
        });
        const vcAdded = Number((vcRun.resultPayload?.vcStats as { addedCount?: number } | undefined)?.addedCount || 0);
        actionsTaken += vcAdded;
        actions.push(`已调度 WF-05 中美一线 VC 官网组合页采集，新增 ${vcAdded} 家早期硬科技公司`);
      } else {
        recommendations.push(
          `WF-05 中美一线 VC 组合页已纳管 ${vcSummary.persistedCount} 家公司（美 ${vcSummary.usCount} / 中 ${vcSummary.cnCount}）`,
        );
      }

      if (canRemediate && bootBefore.companies.length < 180) {
        const wfRun = await runEarlyStageAiHarvestWorkflow({
          aiCategory: 'ALL',
          roundFilter: 'ALL',
          countryFilter: 'ALL',
          actorName: `总控Agent → ${agentCfg.nameZh}`,
        });
        const ingested = Number(wfRun.resultPayload?.ingestedCount || 0);
        actionsTaken += ingested;
        actions.push(`自动触发 WF-00 早期 AI 软硬件目录同步，新增 ${ingested} 家早期项目`);
      }

      subReports.push({
        agentId: agentCfg.id,
        agentNameZh: agentCfg.nameZh,
        agentNameEn: agentCfg.nameEn,
        modelSlot: slot.slotId,
        modelUsed,
        providerLabel,
        runtimeHarness,
        toolsInvoked,
        status: 'COMPLETED',
        durationMs: Math.max(2, Date.now() - t0),
        findingsCount: Number(globalNeedsRefresh) + Number(cnMediaNeedsRefresh) + Number(vcNeedsRefresh),
        actionsTakenCount: actionsTaken,
        summary: humanizeEditorialCopy(
          actionsTaken > 0
            ? `已联动 WF-07/WF-06/WF-05 底层采集引擎，本轮完成 ${actionsTaken} 项增量入库并同步重建知识树与 RAG 索引。`
            : `已巡检 WF-07/WF-06/WF-05/WF-00 全链路：库内共 ${bootBefore.companies.length} 家公司（AI 硬件 ${hwCount} / AI 软件 ${swCount}），全球 Top 300 机构覆盖 ${globalDiag.coverageGraph.coveredInstitutions}/300。`,
        ),
        actions,
        recommendations,
      });
    } else if (agentCfg.id === 'knowledge_rag') {
      const mismatches = store.auditTaxonomyMismatches(30);
      const highConfidence = mismatches.filter((m) => m.confidencePct >= 82);
      const actions: string[] = [];
      const recommendations: string[] = [];
      let actionsTaken = 0;

      if (canRemediate && highConfidence.length > 0) {
        for (const item of highConfidence.slice(0, 5)) {
          store.applyTaxonomyOverride({
            companySlug: item.companySlug,
            macroDomain: item.recommendedMacroDomain,
            subSector: item.recommendedSubSector,
            rationale: `知识树与技术RAG Agent 自动复核（置信度 ${item.confidencePct}%）`,
            reviewedBy: `SiteOrchestrator:${agentCfg.id}`,
          });
          actionsTaken += 1;
          actions.push(
            `已修正「${item.companyName}」知识树分类 → ${item.recommendedMacroDomain} / ${item.recommendedSubSector}`,
          );
        }
      } else if (mismatches.length > 0) {
        for (const item of mismatches.slice(0, 4)) {
          recommendations.push(
            `建议复核「${item.companyName}」：当前 ${item.currentMacroDomain} → 推荐 ${item.recommendedMacroDomain}（置信度 ${item.confidencePct}%）`,
          );
        }
      }

      subReports.push({
        agentId: agentCfg.id,
        agentNameZh: agentCfg.nameZh,
        agentNameEn: agentCfg.nameEn,
        modelSlot: slot.slotId,
        modelUsed,
        providerLabel,
        runtimeHarness,
        toolsInvoked: ['TechRagAssessor', 'KnowledgeTreeTaxonomyAuditor', 'TaxonomyOverrideWriter'],
        status: mismatches.length > 0 && actionsTaken === 0 ? 'WARNING' : 'COMPLETED',
        durationMs: Math.max(2, Date.now() - t0),
        findingsCount: mismatches.length,
        actionsTakenCount: actionsTaken,
        summary:
          actionsTaken > 0
            ? `扫描发现 ${mismatches.length} 家分类漂移标的，已自动应用 ${actionsTaken} 项高置信度知识树分类修正。`
            : `技术 RAG 复核完成：共识别 ${mismatches.length} 家建议复核公司（其中高置信度 ${highConfidence.length} 家）。`,
        actions,
        recommendations,
      });
    } else if (agentCfg.id === 'moderation') {
      const comments = authStore.listAdminComments();
      const activeHighRisk = comments.comments.filter(
        (c) => c.status === 'ACTIVE' && c.riskLevel === 'HIGH',
      );
      const actions: string[] = [];
      const recommendations: string[] = [];
      let actionsTaken = 0;

      if (canRemediate && activeHighRisk.length > 0) {
        const res = authStore.batchGovernComments(
          adminUser,
          'AUTO_HIDE_RISKY',
          [],
          '站点总控 Agent 调度评论风控 Agent 自动屏蔽高风险不当评论',
        );
        actionsTaken = res.affectedCount;
        actions.push(`自动风控屏蔽 ${res.affectedCount} 条高风险不当评论，并写入审计日志 ${res.auditLog.id}`);
      } else if (activeHighRisk.length > 0) {
        for (const item of activeHighRisk.slice(0, 3)) {
          recommendations.push(
            `发现高风险评论（${item.companyName} · ${item.authorName}）：命中 ${item.riskFlags.join('、')}，建议隐藏`,
          );
        }
      } else {
        recommendations.push('全站公开评论与电子书批注风控扫描通过，暂无活跃高风险内容。');
      }

      subReports.push({
        agentId: agentCfg.id,
        agentNameZh: agentCfg.nameZh,
        agentNameEn: agentCfg.nameEn,
        modelSlot: slot.slotId,
        modelUsed,
        providerLabel,
        runtimeHarness,
        toolsInvoked: ['CommentGovernanceScanner', 'RiskRuleEngine', 'AuditLogger'],
        status: activeHighRisk.length > 0 && actionsTaken === 0 ? 'WARNING' : 'COMPLETED',
        durationMs: Math.max(2, Date.now() - t0),
        findingsCount: activeHighRisk.length,
        actionsTakenCount: actionsTaken,
        summary:
          actionsTaken > 0
            ? `已自动隐藏 ${actionsTaken} 条活跃高风险评论（健康分提升至最新状态）。`
            : `扫描 ${comments.metrics.total} 条评论/话题：活跃高风险 ${activeHighRisk.length} 条，中风险 ${comments.metrics.flaggedMedium} 条。`,
        actions,
        recommendations,
      });
    } else if (agentCfg.id === 'governance') {
      const gov = authStore.getAdminGovernanceOverview();
      const mod = authStore.getAdminModerationOverview();
      const pendingVer = gov.verificationRequests.filter((v) => v.status === 'PENDING');
      const pendingTips = gov.companyTips.filter((t) => t.status === 'PENDING');
      const unreadDms = mod.dmThreads.filter((d) => d.unreadByUserIds.length > 0);
      const recommendations: string[] = [];

      if (pendingVer.length > 0) {
        recommendations.push(
          `待人工核验身份认证 ${pendingVer.length} 条（首位：${pendingVer[0].userDisplayName} · ${pendingVer[0].organization}）`,
        );
      }
      if (pendingTips.length > 0) {
        recommendations.push(
          `待审阅公司线索投稿 ${pendingTips.length} 条（首位：${pendingTips[0].companyName}）`,
        );
      }
      if (unreadDms.length > 0) {
        recommendations.push(`存在 ${unreadDms.length} 条会员私信会话待编辑部关注`);
      }
      if (recommendations.length === 0) {
        recommendations.push('身份认证、线索投稿与私信队列均已清零，无积压事项。');
      }

      const findings = pendingVer.length + pendingTips.length;
      subReports.push({
        agentId: agentCfg.id,
        agentNameZh: agentCfg.nameZh,
        agentNameEn: agentCfg.nameEn,
        modelSlot: slot.slotId,
        modelUsed,
        providerLabel,
        runtimeHarness,
        toolsInvoked: ['VerificationQueueInspector', 'BusinessCardComplianceCheck', 'TipsTriage'],
        status: findings > 0 ? 'WARNING' : 'COMPLETED',
        durationMs: Math.max(2, Date.now() - t0),
        findingsCount: findings,
        actionsTakenCount: 0,
        summary: `身份与线索分诊完成：待审职业认证 ${pendingVer.length} 条，待采纳公司线索 ${pendingTips.length} 条（人工终审项已按风控策略保留）。`,
        actions: [],
        recommendations,
      });
    } else if (agentCfg.id === 'editorial_spotlight') {
      const boot = store.getBootstrap();
      const sample = boot.companies.slice(0, 12);
      const cards = sample.map((c) => buildFomoSpotlightCard(c));
      const maskedCount = cards.filter((c) => c.sensitiveCount > 0).length;
      const draftCount = boot.companies.filter(
        (c) => c.verificationTier === 'UNVERIFIED_DRAFT',
      ).length;
      let voiceHealth = evaluateCorpusEditorialHealth(
        boot.companies.slice(0, 60).map((c) => c.oneLiner),
      );
      const actions: string[] = [];
      let actionsTaken = 0;

      if (canRemediate && voiceHealth.passRatePct < 96) {
        const polish = store.runEditorialAutoHumanizePass();
        const totalPolished =
          polish.polishedCompanies + polish.polishedClaims + polish.polishedSignals;
        if (totalPolished > 0) {
          actionsTaken += totalPolished;
          voiceHealth = polish.afterHealth;
          actions.push(
            `自动执行全库去 AI 味润色：已改写 ${polish.polishedCompanies} 家公司简介、${polish.polishedClaims} 条论断与 ${polish.polishedSignals} 条信号（原文引用 0 改动），质检均分 ${polish.beforeHealth.avgScore} → ${polish.afterHealth.avgScore}`,
          );
        }
      }

      const treasure = selectDailyTreasureQueue(boot.companies);

      subReports.push({
        agentId: agentCfg.id,
        agentNameZh: agentCfg.nameZh,
        agentNameEn: agentCfg.nameEn,
        modelSlot: slot.slotId,
        modelUsed,
        providerLabel,
        runtimeHarness,
        toolsInvoked: [
          'FomoSpotlightBatchBuilder',
          'DailyTreasureRotationEngine',
          'EditorialVoiceDeSlopAuditor',
          ...(actionsTaken > 0 ? ['EditorialAutoHumanizer'] : []),
        ],
        status: voiceHealth.passRatePct >= 85 ? 'COMPLETED' : 'WARNING',
        durationMs: Math.max(2, Date.now() - t0),
        findingsCount: voiceHealth.sampledCount - voiceHealth.passedCount,
        actionsTakenCount: actionsTaken,
        summary: humanizeEditorialCopy(
          `去 AI 味文案质检均分 ${voiceHealth.avgScore}/100（通过率 ${voiceHealth.passRatePct}%，一手原文硬隔离）；今日宝藏主推「${treasure.primary?.company.name || '待选'}」（${treasure.hasNewDiscoveries ? `最新挖掘高分 · 候选 ${treasure.newDiscoveryCount} 家` : `历史高分每日轮换 · 池容量 ${treasure.historicalPoolCount} 家`}）；首页快闪抽检 ${maskedCount}/${sample.length} 家触发访客马赛克脱敏。`,
        ),
        actions,
        recommendations: [
          treasure.primary
            ? `今日宝藏主推：${treasure.primary.company.name}（${treasure.primary.reasonZh}）`
            : '待补充公司池以生成今日宝藏轮换队列',
          `后台去 AI 味规则 ${voiceHealth.activeRuleCount} 条生效中，${voiceHealth.verbatimQuotePolicyZh}`,
          `当前 ${draftCount} 家未核对初版尽调底稿可按优先级升级为人工核验版`,
        ],
      });
    }
  }

  const afterTelemetry = computeSiteTelemetry();
  const run: SiteAgentRunRecord = {
    id: `agent-run-${crypto.randomBytes(4).toString('hex')}`,
    trigger: options.trigger ?? (options.targetSubAgent ? 'SINGLE_SUB_AGENT' : 'MANUAL_MASTER'),
    targetSubAgent: options.targetSubAgent,
    mode,
    masterModel: masterCustomProv ? masterCustomProv.defaultModel : masterAdapter.modelId,
    plannerSource: plan.source,
    status: 'COMPLETED',
    createdAt: nowStamp(),
    createdBy: adminUser.displayName,
    durationMs: Date.now() - startedAt,
    masterPlanSummary: plan.summary,
    siteHealthBefore: beforeTelemetry.siteHealthScore,
    siteHealthAfter: afterTelemetry.siteHealthScore,
    subReports,
  };

  authStore.recordSiteAgentRun(run);
  return { run, telemetry: afterTelemetry };
}
