import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { store } from './server/store';
import { partnerStore } from './server/partnerStore';
import { PARTNER_CATEGORIES } from './src/lib/partnerEcosystem';
import {
  authStore,
  type BbsCategory,
  type DiscussionTag,
  type StoredUser,
  type UserAlertRule,
  type WorkflowKind,
} from './server/authStore';
import {
  issueSessionToken,
  revokeSessionToken,
  validateSafeExternalUrl,
  verifySessionToken,
} from './server/security';
import {
  repairWorkflowRun,
  runBatchCompanyCollectionWorkflow,
  runCnZero2IpoMediaHarvestWorkflow,
  runCompanyDeepResearchWorkflow,
  runEarlyStageAiHarvestWorkflow,
  runGlobalSixRegionHardTechWorkflow,
  runSectorStageCollectionWorkflow,
  runSingleCompanyCollectionWorkflow,
  runTechRagWorkflow,
  runVcHardTechHarvestWorkflow,
} from './server/workflows';
import type { GlobalHardTechRegion } from './src/lib/globalHardTechInstitutions';
import { VC_SOURCE_REGISTRY } from './src/lib/vcHardTechFilter';
import { harvestLive2026VcStartups } from './server/vc2026Harvester';
import { getCnChannelDiagnosticOverview } from './server/cnVcMediaHarvester';
import { fetchLiveBrokerageResearchForCompany } from './server/brokerageResearch';
import { CN_SELF_MEDIA_CHANNELS, type CnMediaChannelType } from './src/lib/cnZero2IpoRegistry';
import {
  getAutopilotRuntimeStatus,
  getCustomModelProviders,
  getSiteOrchestratorStatus,
  pingCustomModelProvider,
  pingModelAdapter,
  removeCustomModelProvider,
  runSiteOrchestratorCycle,
  saveCustomModelProvider,
  syncAutopilotScheduler,
  updateOrchestratorConfig,
} from './server/siteOrchestrator';
import {
  hasAdminPermission,
  type AdminPermissionKey,
  type AdminRolePreset,
} from './src/lib/adminPermissions';
import { selectDailyTreasureQueue } from './src/lib/dailyTreasure';
import { selectWeeklyGuestSampleCompany } from './src/lib/readerEnhancements';
import { collectLiveIntelligence, synthesizeRagResearch } from './server/gemini';
import { runLiveScienceResearchForCompany } from './server/scienceResearch';
import { buildSeededCompanyDiscussions } from './src/lib/companyDiscussionSeeder';
import { SUB_SECTOR_BY_NAME } from './src/lib/vcTaxonomy';
import {
  DEEP_REPORT_UNLOCK_COST,
  hasUnlimitedDeepReportAccess,
} from './src/lib/pointsRules';
import type {
  AdminCommentKind,
  AiCategory,
  BatchCommentGovernanceAction,
  ModelAdapterSlotId,
  ModelProviderProtocol,
  OrchestratorRunMode,
  PersonaType,
  RagSourceType,
  SubAgentId,
} from './src/types/starace';
import type { FundingStageBucket } from './src/lib/companyMetrics';

const BP_UPLOAD_DIR = path.resolve(process.cwd(), 'data', 'bp-uploads');
const BP_MAX_FILE_BYTES = 8 * 1024 * 1024;
const BP_ALLOWED_EXT_MIME: Record<string, string[]> = {
  '.pdf': ['application/pdf'],
  '.ppt': ['application/vnd.ms-powerpoint'],
  '.pptx': ['application/vnd.openxmlformats-officedocument.presentationml.presentation'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.md': ['text/markdown', 'text/plain'],
  '.txt': ['text/plain'],
};

function resolveSafeBpPath(storedFileKey: string): string {
  const cleanKey = path.basename(storedFileKey);
  if (!/^[a-f0-9-]+\.(pdf|ppt|pptx|doc|docx|md|txt)$/i.test(cleanKey)) {
    throw new Error('非法的 BP 存储文件名');
  }
  const resolved = path.resolve(BP_UPLOAD_DIR, cleanKey);
  if (!resolved.startsWith(BP_UPLOAD_DIR + path.sep)) {
    throw new Error('拒绝越界文件路径访问');
  }
  return resolved;
}

const BUSINESS_CARD_DIR = path.resolve(process.cwd(), 'data', 'business-cards');
const BUSINESS_CARD_MAX_BYTES = 5 * 1024 * 1024;
const BUSINESS_CARD_ALLOWED_EXT_MIME: Record<string, string[]> = {
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
  '.pdf': ['application/pdf'],
};

function resolveSafeBusinessCardPath(storedFileKey: string): string {
  const cleanKey = path.basename(storedFileKey);
  if (!/^[a-f0-9-]+\.(png|jpg|jpeg|webp|pdf)$/i.test(cleanKey)) {
    throw new Error('非法的名片存储文件名');
  }
  const resolved = path.resolve(BUSINESS_CARD_DIR, cleanKey);
  if (!resolved.startsWith(BUSINESS_CARD_DIR + path.sep)) {
    throw new Error('拒绝越界名片路径访问');
  }
  return resolved;
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
  authToken?: string;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

function attachOptionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      const user = authStore.getUserById(payload.uid);
      if (user) {
        req.authUser = user;
        req.authToken = token;
      }
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: '请先登录后继续访问', code: 'AUTH_REQUIRED' });
    return;
  }
  next();
}

function requireMember(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: '请先登录并开通会员后查看完整内容', code: 'AUTH_REQUIRED' });
    return;
  }
  if (req.authUser.role !== 'ADMIN' && req.authUser.membershipTier !== 'MEMBER') {
    res.status(403).json({
      error: '当前账号为非会员，仅可浏览首页公开摘要。请前往右上角「会员中心」开通会员。',
      code: 'MEMBERSHIP_REQUIRED',
    });
    return;
  }
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: '请先以管理员身份登录', code: 'AUTH_REQUIRED' });
    return;
  }
  if (req.authUser.role !== 'ADMIN') {
    res.status(403).json({ error: '仅管理员可访问 Inkstone 后台工作台', code: 'ADMIN_REQUIRED' });
    return;
  }
  if (req.authUser.adminDisabled) {
    res.status(403).json({ error: '该管理员账号已被停用，请联系超级管理员', code: 'ADMIN_DISABLED' });
    return;
  }
  next();
}

function requireAdminPermission(permission: AdminPermissionKey) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: '请先以管理员身份登录', code: 'AUTH_REQUIRED' });
      return;
    }
    if (req.authUser.role !== 'ADMIN') {
      res.status(403).json({ error: '仅管理员可访问 Inkstone 后台工作台', code: 'ADMIN_REQUIRED' });
      return;
    }
    if (req.authUser.adminDisabled) {
      res.status(403).json({ error: '该管理员账号已被停用', code: 'ADMIN_DISABLED' });
      return;
    }
    if (!hasAdminPermission(req.authUser, permission)) {
      res.status(403).json({
        error: `当前管理账号缺少「${permission}」模块权限，请联系超级管理员在「权限管理」中授权`,
        code: 'ADMIN_PERMISSION_DENIED',
        requiredPermission: permission,
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use(attachOptionalAuth);

  // ---- Health & Public Home Preview ----
  app.get('/api/health', (_req, res) => {
    const boot = store.getBootstrap();
    res.json({
      status: 'ready',
      branch: boot.meta.branch,
      companies: boot.meta.totalCompanies,
      chunks: boot.meta.totalRagChunks,
      storeHealth: store.getStoreHealthMetrics(),
    });
  });

  const FLAGSHIP_SLUGS = [
    'cursor',
    'anthropic',
    'together-ai',
    'modal',
    'elevenlabs',
    'databricks',
    'cognition',
    'linear',
    'vercel',
    'harvey',
    'abridge',
    'supabase',
    'scale-ai',
    'langchain',
    'perplexity',
    'sierra',
    'temporal',
    'fireworks',
  ];

  app.get('/api/public/home', (_req, res) => {
    const boot = store.getBootstrap();
    // Guest / Non-member public summary: include Daily Treasure high-score newly-mined & rotated candidates first
    const dailyTreasure = selectDailyTreasureQueue(boot.companies, { queueLimit: 18 });
    const treasureSlugs = new Set(dailyTreasure.queue.map((item) => item.company.slug));
    const rankMap = new Map(FLAGSHIP_SLUGS.map((slug, idx) => [slug, idx]));
    const remainingPrioritized = boot.companies
      .filter((c) => !treasureSlugs.has(c.slug))
      .sort((a, b) => {
        const ra = rankMap.has(a.slug) ? rankMap.get(a.slug)! : 999;
        const rb = rankMap.has(b.slug) ? rankMap.get(b.slug)! : 999;
        if (ra !== rb) return ra - rb;
        return b.claimCount - a.claimCount;
      });
    const combined = [
      ...dailyTreasure.queue.map((item) => item.company),
      ...remainingPrioritized,
    ].slice(0, 36);

    const teaserCompanies = combined.map((c) => ({
      slug: c.slug,
      name: c.name,
      sector: c.sector,
      macroDomain: c.macroDomain,
      subSector: c.subSector,
      hq: c.hq,
      country: c.country,
      aiCategory: c.aiCategory,
      verificationTier: c.verificationTier,
      techStack: c.techStack || [],
      oneLiner: c.oneLiner,
      fundingRound: c.fundingRound,
      fundingAmountUsd: c.fundingAmountUsd,
      foundedAt: c.foundedAt,
      fundingAnnouncedAt: c.fundingAnnouncedAt,
      investors: c.investors || [],
      batch: c.batch,
      bmCoveragePct: c.bmCoveragePct,
      coveredModules: c.coveredModules,
      missingModules: [],
      claimCount: c.claimCount,
      signalCount: c.signalCount,
      comparableCount: c.comparableCount,
      avgScore: c.avgScore,
    }));

    const weeklySamplePick = selectWeeklyGuestSampleCompany(boot.companies);
    const weeklySample = weeklySamplePick
      ? {
          slug: weeklySamplePick.company.slug,
          name: weeklySamplePick.company.name,
          subSector: weeklySamplePick.company.subSector,
          macroDomain: weeklySamplePick.company.macroDomain,
          fundingRound: weeklySamplePick.company.fundingRound,
          fundingAmountUsd: weeklySamplePick.company.fundingAmountUsd,
          oneLiner: weeklySamplePick.company.oneLiner,
          claimCount: weeklySamplePick.company.claimCount,
          bmCoveragePct: weeklySamplePick.company.bmCoveragePct,
          avgScore: weeklySamplePick.company.avgScore,
          weekKey: weeklySamplePick.weekKey,
          reasonZh: weeklySamplePick.reasonZh,
          reasonEn: weeklySamplePick.reasonEn,
        }
      : null;

    res.json({
      meta: {
        totalCompanies: boot.meta.totalCompanies,
        totalClaims: boot.meta.totalClaims,
        totalSignals: boot.meta.totalSignals,
        totalComparables: boot.meta.totalComparables,
        avgBmCoveragePct: boot.meta.avgBmCoveragePct,
      },
      domains: boot.domains.map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        companyCount: d.companyCount,
      })),
      teaserCompanies,
      weeklySample,
      pricing: boot.pricing,
      hasAdminConfigured: authStore.hasAdminConfigured(),
    });
  });

  app.get('/api/public/sample-company/:slug', (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug 格式' });
      return;
    }
    const boot = store.getBootstrap();
    const weeklySamplePick = selectWeeklyGuestSampleCompany(boot.companies);
    if (!weeklySamplePick || weeklySamplePick.company.slug !== slug) {
      res.status(403).json({
        error: '仅本周限时全解样板档案支持游客免费全文查阅，其余 4,200+ 家公司需登录并开通会员后查看。',
      });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到本周样板公司档案' });
      return;
    }
    res.json({
      ...dossier,
      deepReportLocked: false,
      deepReportCostPoints: DEEP_REPORT_UNLOCK_COST,
      deepReportTotalSections: dossier.article?.sections.length ?? 0,
      deepReportFreeUnlimited: true,
      isGuestWeeklySample: true,
      weeklySampleWeekKey: weeklySamplePick.weekKey,
    });
  });

  // ---- Authentication & Membership Billing ----
  app.get('/api/auth/status', (_req, res) => {
    res.json({ hasAdminConfigured: authStore.hasAdminConfigured() });
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const phone = String(req.body?.phone || '');
      const password = String(req.body?.password || '');
      const email = req.body?.email ? String(req.body.email) : undefined;
      const displayName = req.body?.displayName ? String(req.body.displayName) : undefined;
      const inviteCode = req.body?.inviteCode ? String(req.body.inviteCode) : undefined;
      const user = authStore.registerMember({ phone, password, email, displayName, inviteCode });
      const token = issueSessionToken(user.id, user.role);
      res.status(201).json({
        token,
        user: authStore.toPublicUser(user),
        mails: user.mails,
        alertRules: user.alertRules,
        orders: user.orders,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '注册失败' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const identifier = String(req.body?.identifier || '');
      const password = String(req.body?.password || '');
      const user = authStore.authenticate(identifier, password);
      const token = issueSessionToken(user.id, user.role);
      res.json({
        token,
        user: authStore.toPublicUser(user),
        mails: user.mails,
        alertRules: user.alertRules,
        orders: user.orders,
      });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : '登录失败' });
    }
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    try {
      const email = String(req.body?.email || '');
      const password = String(req.body?.password || '');
      const displayName = req.body?.displayName ? String(req.body.displayName) : undefined;
      const admin = authStore.claimFirstAdmin({ email, password, displayName });
      const token = issueSessionToken(admin.id, admin.role);
      res.status(201).json({
        token,
        user: authStore.toPublicUser(admin),
        mails: admin.mails,
        alertRules: admin.alertRules,
        orders: admin.orders,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '管理员初始化失败' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    res.json({
      user: authStore.toPublicUser(user),
      mails: user.mails,
      alertRules: user.alertRules,
      orders: user.orders,
    });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.authToken) revokeSessionToken(req.authToken);
    res.json({ ok: true });
  });

  app.post('/api/billing/recharge', requireAuth, (req: AuthedRequest, res) => {
    const planCode = String(req.body?.planCode || '').trim();
    const boot = store.getBootstrap();
    const plan = boot.pricing.plans.find((p) => p.code === planCode);
    if (!plan) {
      res.status(400).json({ error: '无效的会员套餐编码' });
      return;
    }
    const amountCny = Math.round(plan.amount_cents / 100);
    const durationDays = plan.interval === 'year' ? 365 : 30;
    const { user, order, bonusPoints } = authStore.rechargeMembership(
      req.authUser!.id,
      plan.code,
      plan.name,
      amountCny,
      durationDays,
    );
    res.json({
      user: authStore.toPublicUser(user),
      order,
      bonusPoints,
      mails: user.mails,
      orders: user.orders,
    });
  });

  // ---- Points Wallet, Check-in, Verification & Company Tips (All Authenticated Users) ----
  app.get('/api/points/wallet', requireAuth, (req: AuthedRequest, res) => {
    try {
      res.json(authStore.getWalletPayload(req.authUser!.id));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '读取钱包失败' });
    }
  });

  app.post('/api/points/checkin', requireAuth, (req: AuthedRequest, res) => {
    try {
      const result = authStore.dailyCheckin(req.authUser!.id);
      res.json({
        alreadyCheckedIn: result.alreadyCheckedIn,
        pointsAwarded: result.pointsAwarded,
        streakBonusTriggered: result.streakBonusTriggered,
        nextStreak: result.nextStreak,
        user: authStore.toPublicUser(result.user),
        entry: result.entry,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '签到失败' });
    }
  });

  app.post('/api/points/packs/buy', requireAuth, (req: AuthedRequest, res) => {
    const packCode = String(req.body?.packCode || '').trim();
    try {
      const { user, order, entry } = authStore.purchasePointsPack(req.authUser!.id, packCode);
      res.status(201).json({
        user: authStore.toPublicUser(user),
        order,
        entry,
        mails: user.mails,
        orders: user.orders,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '购买积分包失败' });
    }
  });

  app.post('/api/verification/submit', requireAuth, (req: AuthedRequest, res) => {
    try {
      const safeProofUrl = validateSafeExternalUrl(
        req.body?.proofUrl ? String(req.body.proofUrl) : undefined,
      );
      const safeBusinessCardUrl = validateSafeExternalUrl(
        req.body?.businessCardUrl ? String(req.body.businessCardUrl) : undefined,
      );

      let businessCardFileKey: string | undefined;
      let businessCardFileName: string | undefined;
      let businessCardMime: string | undefined;

      const rawBase64 =
        typeof req.body?.businessCardFileDataBase64 === 'string'
          ? req.body.businessCardFileDataBase64.trim()
          : '';
      const rawFileName =
        typeof req.body?.businessCardFileName === 'string'
          ? req.body.businessCardFileName.trim()
          : '';
      const rawFileMime =
        typeof req.body?.businessCardFileMime === 'string'
          ? req.body.businessCardFileMime.trim().toLowerCase()
          : '';

      if (rawBase64) {
        const ext = path.extname(rawFileName).toLowerCase();
        const allowedMimes = BUSINESS_CARD_ALLOWED_EXT_MIME[ext];
        if (!allowedMimes) {
          res.status(400).json({ error: '名片仅支持 PNG / JPG / WEBP / PDF 格式' });
          return;
        }
        const stripped = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
        const buf = Buffer.from(stripped, 'base64');
        if (buf.length === 0 || buf.length > BUSINESS_CARD_MAX_BYTES) {
          res.status(400).json({ error: '名片文件大小须在 1B - 5MB 之间' });
          return;
        }
        const effectiveMime =
          rawFileMime && allowedMimes.includes(rawFileMime) ? rawFileMime : allowedMimes[0];

        fs.mkdirSync(BUSINESS_CARD_DIR, { recursive: true });
        businessCardFileKey = `${crypto.randomUUID()}${ext}`;
        const destPath = resolveSafeBusinessCardPath(businessCardFileKey);
        fs.writeFileSync(destPath, buf);
        businessCardFileName = path
          .basename(rawFileName)
          .replace(/[^\w.\-\u4e00-\u9fa5 ()]/g, '_')
          .slice(0, 120);
        businessCardMime = effectiveMime;
      }

      if (!businessCardFileKey && !safeBusinessCardUrl) {
        res.status(400).json({
          error: '请上传个人名片图片/PDF 或提供有效的电子名片链接（必填）',
        });
        return;
      }

      const { user, request } = authStore.submitVerification(req.authUser!.id, {
        personaType: String(req.body?.personaType || '') as PersonaType,
        organization: String(req.body?.organization || ''),
        title: String(req.body?.title || ''),
        workEmail: req.body?.workEmail ? String(req.body.workEmail) : undefined,
        proofUrl: safeProofUrl,
        businessCardUrl: safeBusinessCardUrl,
        businessCardFileKey,
        businessCardFileName,
        businessCardMime,
        focusTracks: String(req.body?.focusTracks || ''),
        bio: String(req.body?.bio || ''),
      });
      res.status(201).json({
        user: authStore.toPublicUser(user),
        request,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '提交身份认证失败' });
    }
  });

  app.post('/api/tips/submit', requireAuth, (req: AuthedRequest, res) => {
    const tipKind =
      String(req.body?.tipKind || '').toUpperCase() === 'EVIDENCE_CORRECTION'
        ? 'EVIDENCE_CORRECTION'
        : 'NEW_COMPANY';
    try {
      const safeSourceUrl = validateSafeExternalUrl(
        req.body?.sourceUrl ? String(req.body.sourceUrl) : undefined,
      );
      const tip = authStore.submitCompanyTip(req.authUser!, {
        tipKind,
        companyName: String(req.body?.companyName || ''),
        companySlug: req.body?.companySlug ? String(req.body.companySlug) : undefined,
        sourceUrl: safeSourceUrl,
        summary: String(req.body?.summary || ''),
      });
      res.status(201).json({ tip });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '线索提交失败' });
    }
  });

  // ---- Member Center Suggestion Box (+10 Points Immediate Reward) ----
  app.get('/api/suggestions/mine', requireAuth, (req: AuthedRequest, res) => {
    const quota = authStore.getSuggestionQuotaForUser(req.authUser!.id);
    res.json({
      suggestions: authStore.listUserSuggestions(req.authUser!.id),
      quota,
    });
  });

  app.post('/api/suggestions', requireAuth, (req: AuthedRequest, res) => {
    try {
      const result = authStore.submitMemberSuggestion(req.authUser!.id, {
        category: req.body?.category ? String(req.body.category) : 'FEATURE',
        title: String(req.body?.title || ''),
        content: String(req.body?.content || ''),
        pageContext: req.body?.pageContext ? String(req.body.pageContext) : undefined,
      });
      res.status(201).json({
        suggestion: result.suggestion,
        pointsAwarded: result.pointsAwarded,
        remainingRewardedToday: result.remainingRewardedToday,
        entry: result.entry,
        user: authStore.toPublicUser(result.user),
        mails: result.user.mails,
        quota: authStore.getSuggestionQuotaForUser(result.user.id),
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '建议提交失败' });
    }
  });

  // ---- Member-Protected Catalog, Dossier & Personal Workbench ----
  app.get('/api/bootstrap', requireMember, (req: AuthedRequest, res) => {
    const boot = store.getBootstrap();
    if (req.authUser!.role !== 'ADMIN') {
      res.json({
        ...boot,
        auditMetrics: undefined,
        auditReport: [],
      });
      return;
    }
    res.json(boot);
  });

  app.get('/api/companies/:slug', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug 格式' });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }

    const user = req.authUser!;
    const freeUnlimited = hasUnlimitedDeepReportAccess(user);
    const alreadyUnlocked = freeUnlimited || user.unlockedDeepReports.includes(slug);
    const totalSections = dossier.article?.sections.length ?? 0;

    if (!alreadyUnlocked && dossier.article && totalSections > 2) {
      res.json({
        ...dossier,
        article: {
          ...dossier.article,
          sections: dossier.article.sections.slice(0, 2),
        },
        deepReportLocked: true,
        deepReportCostPoints: DEEP_REPORT_UNLOCK_COST,
        deepReportTotalSections: totalSections,
        deepReportFreeUnlimited: false,
      });
      return;
    }

    res.json({
      ...dossier,
      deepReportLocked: false,
      deepReportCostPoints: DEEP_REPORT_UNLOCK_COST,
      deepReportTotalSections: totalSections,
      deepReportFreeUnlimited: freeUnlimited,
    });
  });

  app.post('/api/companies/:slug/unlock-deep-report', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug 格式' });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    try {
      const result = authStore.unlockDeepReport(req.authUser!.id, slug, dossier.company.name);
      res.json({
        alreadyUnlocked: result.alreadyUnlocked,
        costPoints: result.costPoints,
        user: authStore.toPublicUser(result.user),
        dossier: {
          ...dossier,
          deepReportLocked: false,
          deepReportCostPoints: DEEP_REPORT_UNLOCK_COST,
          deepReportTotalSections: dossier.article?.sections.length ?? 0,
          deepReportFreeUnlimited: hasUnlimitedDeepReportAccess(result.user),
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '解锁深度拆解失败' });
    }
  });

  app.post('/api/companies/:slug/custom-rag-report', requireMember, async (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    const userQuery = String(req.body?.query || '').trim();
    const effectiveQuery =
      userQuery ||
      `请基于知识库核验证据，深度分析 ${dossier.company.name} 的商业模式护城河、收费定价演进与中国市场复刻机会。`;

    const eligibility = authStore.checkCustomRagEligibility(req.authUser!.id);
    if (!eligibility.allowed) {
      res.status(400).json({
        error: `积分不足（当前 ${eligibility.balance} 分，生成定制 RAG 研报需要 ${eligibility.costPoints} 积分）。请先签到或购买积分包。`,
        code: 'INSUFFICIENT_POINTS',
      });
      return;
    }

    const hits = store.searchRag(effectiveQuery, { topK: 10, companySlug: slug });
    if (hits.length === 0) {
      res.status(404).json({ error: '该公司知识库中暂未检索到足够证据切片' });
      return;
    }

    try {
      const synthesis = await synthesizeRagResearch(effectiveQuery, hits);
      const saved = authStore.recordCustomRagReport(req.authUser!.id, {
        companySlug: slug,
        companyName: dossier.company.name,
        query: effectiveQuery,
        synthesis,
      });
      res.status(201).json({
        report: saved.report,
        synthesis,
        costPoints: saved.costPoints,
        user: authStore.toPublicUser(saved.user),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '定制 AI RAG 研报合成失败（未扣除积分）',
      });
    }
  });

  // ---- Company Business Plan (BP) Repository (Verified Founder / Investor / Institution / Admin Upload) ----
  app.get('/api/companies/:slug/bps', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const viewer = req.authUser!;
    res.json({
      bps: authStore.listCompanyBps(slug, viewer),
      canUpload: authStore.canUploadCompanyBp(viewer),
      uploadRequirement: '仅「认证创业者」「认证投资人」「认证机构」或管理员可上传公司 BP。',
    });
  });

  app.post('/api/companies/:slug/bps', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const user = req.authUser!;
    if (!authStore.canUploadCompanyBp(user)) {
      res.status(403).json({
        error:
          '仅「认证创业者」「认证投资人」「认证机构」或管理员可上传公司 BP，请先前往会员中心完成实名职业认证。',
        code: 'VERIFIED_ROLE_REQUIRED',
      });
      return;
    }

    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }

    try {
      const safeExternalUrl = validateSafeExternalUrl(
        req.body?.externalUrl ? String(req.body.externalUrl) : undefined,
      );

      let storedFileKey: string | undefined;
      let cleanFileName: string | undefined;
      let cleanMime: string | undefined;
      let fileSizeBytes: number | undefined;

      const rawBase64 = typeof req.body?.fileDataBase64 === 'string' ? req.body.fileDataBase64.trim() : '';
      const rawFileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim() : '';
      const rawFileMime = typeof req.body?.fileMime === 'string' ? req.body.fileMime.trim().toLowerCase() : '';

      if (rawBase64) {
        const ext = path.extname(rawFileName).toLowerCase();
        const allowedMimes = BP_ALLOWED_EXT_MIME[ext];
        if (!allowedMimes) {
          res.status(400).json({
            error: '仅支持上传 PDF / PPT / PPTX / DOC / DOCX / MD / TXT 格式的 BP 文件',
          });
          return;
        }
        const stripped = rawBase64.includes(',') ? rawBase64.split(',').pop() || '' : rawBase64;
        const buf = Buffer.from(stripped, 'base64');
        if (buf.length === 0 || buf.length > BP_MAX_FILE_BYTES) {
          res.status(400).json({ error: 'BP 文件大小须在 1B - 8MB 之间' });
          return;
        }
        const effectiveMime =
          rawFileMime && allowedMimes.includes(rawFileMime) ? rawFileMime : allowedMimes[0];

        fs.mkdirSync(BP_UPLOAD_DIR, { recursive: true });
        storedFileKey = `${crypto.randomUUID()}${ext}`;
        const destPath = resolveSafeBpPath(storedFileKey);
        fs.writeFileSync(destPath, buf);
        cleanFileName = path.basename(rawFileName).replace(/[^\w.\-\u4e00-\u9fa5 ()]/g, '_').slice(0, 120);
        cleanMime = effectiveMime;
        fileSizeBytes = buf.length;
      }

      const bp = authStore.createCompanyBp(user, {
        companySlug: slug,
        companyName: dossier.company.name,
        title: String(req.body?.title || ''),
        versionLabel: req.body?.versionLabel ? String(req.body.versionLabel) : undefined,
        fundingTarget: req.body?.fundingTarget ? String(req.body.fundingTarget) : undefined,
        highlights: req.body?.highlights ? String(req.body.highlights) : undefined,
        visibility:
          req.body?.visibility === 'VERIFIED_INVESTORS_ONLY'
            ? 'VERIFIED_INVESTORS_ONLY'
            : 'MEMBERS_ONLY',
        externalUrl: safeExternalUrl,
        fileName: cleanFileName,
        fileMime: cleanMime,
        fileSizeBytes,
        storedFileKey,
      });
      res.status(201).json({ bp });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '上传公司 BP 失败' });
    }
  });

  app.get('/api/companies/:slug/bps/:bpId/download', requireMember, (req: AuthedRequest, res) => {
    const bpId = String(req.params.bpId || '').trim();
    const bp = authStore.getCompanyBpById(bpId);
    if (!bp || bp.companySlug !== String(req.params.slug || '').trim()) {
      res.status(404).json({ error: '未找到指定 BP 档案' });
      return;
    }
    const viewer = req.authUser!;
    if (
      bp.visibility === 'VERIFIED_INVESTORS_ONLY' &&
      !authStore.canViewInvestorOnlyBp(viewer) &&
      bp.uploaderId !== viewer.id
    ) {
      res.status(403).json({ error: '该 BP 仅对认证投资人/机构与创业者开放下载' });
      return;
    }
    if (!bp.storedFileKey) {
      res.status(404).json({ error: '该 BP 为外部链接记录，无本地文件附件' });
      return;
    }
    try {
      const filePath = resolveSafeBpPath(bp.storedFileKey);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'BP 附件文件不存在或已清理' });
        return;
      }
      const downloadName = encodeURIComponent(bp.fileName || `${bp.companySlug}-bp.pdf`);
      res.setHeader('Content-Type', bp.fileMime || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${downloadName}`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(filePath);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '下载失败' });
    }
  });

  app.delete('/api/companies/:slug/bps/:bpId', requireMember, (req: AuthedRequest, res) => {
    const bpId = String(req.params.bpId || '').trim();
    try {
      const removed = authStore.deleteCompanyBp(req.authUser!, bpId);
      if (!removed) {
        res.status(404).json({ error: '未找到指定 BP 档案' });
        return;
      }
      if (removed.storedFileKey) {
        try {
          const fp = resolveSafeBpPath(removed.storedFileKey);
          if (fs.existsSync(fp)) fs.unlinkSync(fp);
        } catch {
          // Best-effort cleanup
        }
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(403).json({ error: err instanceof Error ? err.message : '无权删除 BP 档案' });
    }
  });

  // ---- Company Tech RAG Knowledge Base & Taxonomy Review ----
  app.get('/api/tech-rag/kb', requireMember, (req, res) => {
    const q = req.query.q ? String(req.query.q) : undefined;
    const aiCategory = req.query.aiCategory ? (String(req.query.aiCategory) as AiCategory | 'ALL') : 'ALL';
    res.json({ docs: store.getTechKnowledgeBase(q, aiCategory) });
  });

  app.get('/api/companies/:slug/tech-assessment', requireMember, (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const assessment = store.getCompanyTechAssessment(slug);
    if (!assessment) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    res.json({ assessment });
  });

  app.get('/api/companies/:slug/science-research', requireMember, async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    try {
      const research = await runLiveScienceResearchForCompany(dossier);
      res.json({ research });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '学术研究文献检索引擎暂不可用',
      });
    }
  });

  app.get('/api/companies/:slug/brokerage-research', requireMember, async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    try {
      const brokerage = await fetchLiveBrokerageResearchForCompany(dossier);
      res.json({ brokerage });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : '券商研究报告自动抓取暂不可用',
      });
    }
  });

  // ---- Member Due Diligence Report Requests & Admin Approval Queue ----
  app.get('/api/dd-requests/mine', requireAuth, (req: AuthedRequest, res) => {
    res.json({ requests: authStore.listUserDdReportRequests(req.authUser!.id) });
  });

  app.post('/api/dd-requests', requireMember, (req: AuthedRequest, res) => {
    const companySlug = String(req.body?.companySlug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(companySlug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const dossier = store.getCompanyDossier(companySlug);
    if (!dossier) {
      res.status(404).json({ error: '未找到目标公司档案' });
      return;
    }
    const rawPurpose =
      typeof req.body?.purpose === 'string'
        ? req.body.purpose.trim()
        : typeof req.body?.note === 'string'
          ? req.body.note.trim()
          : '';
    const note = rawPurpose.slice(0, 600);
    const urgency = req.body?.urgency === 'URGENT' ? 'URGENT' : 'STANDARD';
    const request = authStore.submitDdReportRequest(req.authUser!, {
      companySlug,
      companyName: dossier.company.name,
      subSector: dossier.subSector,
      note,
      purpose: note,
      urgency,
    });
    res.status(201).json({
      request,
      user: authStore.toPublicUser(req.authUser!),
    });
  });

  app.get('/api/admin/dd-requests', requireAdminPermission('members'), (_req, res) => {
    res.json({ requests: authStore.listAllDdReportRequests() });
  });

  app.post('/api/admin/dd-requests/:id/review', requireAdminPermission('members'), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const rawDecision = String(req.body?.decision || '').toUpperCase();
    const decision =
      rawDecision === 'DELIVERED'
        ? 'DELIVERED'
        : rawDecision === 'REJECTED'
          ? 'REJECTED'
          : 'APPROVED';
    const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote : undefined;
    try {
      const request = authStore.reviewDdReportRequest(req.authUser!, id, decision, reviewNote);
      res.json({ request });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '审批尽调申请失败' });
    }
  });

  app.post('/api/admin/companies/:slug/taxonomy-review/apply', requireAdminPermission('tree'), (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    const macroDomain = String(req.body?.macroDomain || '').trim();
    const subSector = String(req.body?.subSector || '').trim();
    const reason = String(req.body?.reason || '基于技术 RAG 知识库复核应用分类调整').trim();
    if (!macroDomain || !subSector) {
      res.status(400).json({ error: '请提供目标宏观域与细分赛道' });
      return;
    }
    try {
      const result = store.applyTaxonomyOverride({
        companySlug: slug,
        macroDomain,
        subSector,
        rationale: reason,
        reviewedBy: req.authUser!.displayName,
      });
      res.json({
        ok: true,
        override: { macroDomain, subSector },
        dossier: result.dossier,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '应用分类复核失败' });
    }
  });

  app.post('/api/admin/taxonomy/reparent-subsector', requireAdminPermission('tree'), (req: AuthedRequest, res) => {
    const subSector = typeof req.body?.subSector === 'string' ? req.body.subSector.trim() : '';
    const targetMacroDomain =
      typeof req.body?.targetMacroDomain === 'string' ? req.body.targetMacroDomain.trim() : '';
    if (!subSector || !targetMacroDomain || subSector.length > 120 || targetMacroDomain.length > 120) {
      res.status(400).json({ error: '请提供有效的细分赛道与目标一级行业' });
      return;
    }
    try {
      const result = store.reparentSubSector({
        subSector,
        targetMacroDomain,
        reviewedBy: req.authUser!.displayName,
      });
      res.json({
        ok: true,
        subSector: result.subSector,
        targetMacroDomain: result.targetMacroDomain,
        movedCompanies: result.movedCompanies,
        overrides: result.overrides,
        tree: result.tree,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '移动细分赛道失败' });
    }
  });

  app.post('/api/admin/taxonomy/reset-reparenting', requireAdminPermission('tree'), (_req: AuthedRequest, res) => {
    const tree = store.resetSubSectorParentOverrides();
    res.json({ ok: true, tree });
  });

  app.get('/api/user/notes', requireAuth, (req: AuthedRequest, res) => {
    res.json({ notes: authStore.listUserNotes(req.authUser!.id) });
  });

  app.post('/api/user/follow', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.body?.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const dossier = store.getCompanyDossier(slug);
    const latestSig = dossier?.signals?.[0];
    const result = authStore.toggleFollow(req.authUser!.id, slug, {
      companyName: dossier?.company.name,
      latestSignalTitle: latestSig?.title,
      latestSignalDate: latestSig?.occurredAt?.slice(0, 10),
    });
    res.json({
      followedSlugs: result.followedSlugs,
      followed: result.followed,
      unreadMailCount: req.authUser!.mails.filter((m) => !m.read).length,
    });
  });

  app.post('/api/user/follow-subsector', requireMember, (req: AuthedRequest, res) => {
    const subSector = typeof req.body?.subSector === 'string' ? req.body.subSector.trim() : '';
    if (
      !subSector ||
      subSector.length > 80 ||
      !Object.prototype.hasOwnProperty.call(SUB_SECTOR_BY_NAME, subSector)
    ) {
      res.status(400).json({ error: '请选择有效的细分行业赛道' });
      return;
    }
    const result = authStore.toggleFollowSubSector(req.authUser!.id, subSector);
    res.json({
      followedSubSectors: result.followedSubSectors,
      followed: result.followed,
      unreadMailCount: req.authUser!.mails.filter((m) => !m.read).length,
    });
  });

  app.post('/api/user/mails/read', requireMember, (req: AuthedRequest, res) => {
    const mailId = req.body?.mailId ? String(req.body.mailId).trim() : undefined;
    const mails = authStore.markMailRead(req.authUser!.id, mailId);
    res.json({ mails, unreadMailCount: mails.filter((m) => !m.read).length });
  });

  app.put('/api/user/alerts', requireMember, (req: AuthedRequest, res) => {
    const rawRules = req.body?.rules;
    if (!Array.isArray(rawRules) || rawRules.length > 30) {
      res.status(400).json({ error: '无效的预警规则列表' });
      return;
    }
    const cleanRules: UserAlertRule[] = rawRules.map((r: Partial<UserAlertRule>, idx: number) => ({
      id: String(r.id || `rule-${idx}`),
      name: String(r.name || '未命名规则').slice(0, 80),
      description: String(r.description || '').slice(0, 240),
      signalFilter: ['ALL', 'FUNDING', 'PRICING_CHANGE', 'PRODUCT_LAUNCH'].includes(
        String(r.signalFilter),
      )
        ? (r.signalFilter as UserAlertRule['signalFilter'])
        : 'ALL',
      enabled: Boolean(r.enabled),
    }));
    const saved = authStore.updateAlertRules(req.authUser!.id, cleanRules);
    res.json({ alertRules: saved });
  });

  // ---- Member-Protected Supply/Demand BBS Forum ----
  app.get('/api/bbs/threads', requireMember, (_req, res) => {
    res.json({ threads: authStore.listBbsThreads() });
  });

  app.get('/api/bbs/threads/:id', requireMember, (req, res) => {
    const thread = authStore.getBbsThread(String(req.params.id || '').trim());
    if (!thread) {
      res.status(404).json({ error: '未找到指定帖子' });
      return;
    }
    res.json({ thread });
  });

  app.post('/api/bbs/threads', requireMember, (req: AuthedRequest, res) => {
    const category = String(req.body?.category || '') as BbsCategory;
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    const track = String(req.body?.track || '').trim();
    const stageOrBudget = req.body?.stageOrBudget ? String(req.body.stageOrBudget) : undefined;
    const relatedCompanySlug = req.body?.relatedCompanySlug
      ? String(req.body.relatedCompanySlug).trim()
      : undefined;

    if (!['找服务', '找合作', '找投资', '找人才'].includes(category)) {
      res.status(400).json({ error: '请选择有效的供需版块' });
      return;
    }
    if (title.length < 4 || title.length > 120) {
      res.status(400).json({ error: '帖子标题需在 4-120 字之间' });
      return;
    }
    if (content.length < 10 || content.length > 4000) {
      res.status(400).json({ error: '帖子正文需在 10-4000 字之间' });
      return;
    }

    const thread = authStore.createBbsThread(req.authUser!, {
      category,
      title,
      content,
      track,
      stageOrBudget,
      relatedCompanySlug,
    });
    res.status(201).json({ thread });
  });

  app.post('/api/bbs/threads/:id/replies', requireMember, (req: AuthedRequest, res) => {
    const content = String(req.body?.content || '').trim();
    if (content.length < 2 || content.length > 2000) {
      res.status(400).json({ error: '回复内容需在 2-2000 字之间' });
      return;
    }
    try {
      const thread = authStore.replyBbsThread(req.authUser!, String(req.params.id || ''), content);
      res.status(201).json({ thread });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '回复失败' });
    }
  });

  app.delete('/api/bbs/threads/:id', requireMember, (req: AuthedRequest, res) => {
    try {
      const removed = authStore.deleteBbsThread(req.authUser!, String(req.params.id || '').trim());
      if (!removed) {
        res.status(404).json({ error: '未找到指定帖子' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(403).json({ error: err instanceof Error ? err.message : '无权删除' });
    }
  });

  // ---- Member-Protected E-Book Company Annotations ----
  app.get('/api/companies/:slug/annotations', requireMember, (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    res.json({ annotations: authStore.listCompanyAnnotations(slug, false) });
  });

  app.post('/api/companies/:slug/annotations', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    const anchorId = String(req.body?.anchorId || 'overview:summary').trim();
    const anchorLabel = String(req.body?.anchorLabel || '正文批注').trim();
    const quoteText = String(req.body?.quoteText || '').trim();
    const comment = String(req.body?.comment || '').trim();
    const annotationKind =
      String(req.body?.annotationKind || 'COMMENT').toUpperCase() === 'HIGHLIGHT'
        ? 'HIGHLIGHT'
        : 'COMMENT';
    const syncToTopic =
      typeof req.body?.syncToTopic === 'boolean'
        ? req.body.syncToTopic
        : annotationKind === 'COMMENT';

    if (annotationKind === 'COMMENT' && (comment.length < 2 || comment.length > 1000)) {
      res.status(400).json({ error: '批注评论需在 2-1000 字之间' });
      return;
    }
    if (annotationKind === 'HIGHLIGHT' && quoteText.length < 2) {
      res.status(400).json({ error: '请先选中至少 2 个字的正文再标记' });
      return;
    }

    const result = authStore.createAnnotation(req.authUser!, {
      companySlug: slug,
      companyName: dossier.company.name,
      anchorId,
      anchorLabel,
      quoteText: quoteText || anchorLabel,
      comment: comment || '已划词标记重点',
      annotationKind,
      syncToTopic,
    });
    res.status(201).json(result);
  });

  app.post('/api/annotations/:id/replies', requireMember, (req: AuthedRequest, res) => {
    const content = String(req.body?.content || '').trim();
    if (content.length < 2 || content.length > 800) {
      res.status(400).json({ error: '回复内容需在 2-800 字之间' });
      return;
    }
    try {
      const annotation = authStore.replyAnnotation(
        req.authUser!,
        String(req.params.id || '').trim(),
        content,
      );
      res.status(201).json({ annotation });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '追评失败' });
    }
  });

  app.post('/api/annotations/:id/upvote', requireMember, (req: AuthedRequest, res) => {
    try {
      const result = authStore.upvoteAnnotation(req.authUser!, String(req.params.id || '').trim());
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '点赞失败' });
    }
  });

  app.delete('/api/annotations/:id', requireMember, (req: AuthedRequest, res) => {
    try {
      const ok = authStore.deleteAnnotation(req.authUser!, String(req.params.id || '').trim());
      if (!ok) {
        res.status(404).json({ error: '未找到对应批注' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(403).json({ error: err instanceof Error ? err.message : '无权删除' });
    }
  });

  // ---- Member-Protected Company Discussion Forum ----
  app.get('/api/companies/:slug/discussions', requireMember, (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      res.status(400).json({ error: '无效的公司 slug' });
      return;
    }
    const persisted = authStore.listCompanyDiscussions(slug, false);
    const persistedIds = new Set(persisted.map((t) => t.id));
    const dossier = store.getCompanyDossier(slug);
    const seeded = dossier
      ? buildSeededCompanyDiscussions(dossier).filter((t) => !persistedIds.has(t.id))
      : [];
    res.json({ topics: [...persisted, ...seeded] });
  });

  app.post('/api/companies/:slug/discussions', requireMember, (req: AuthedRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    const dossier = store.getCompanyDossier(slug);
    if (!dossier) {
      res.status(404).json({ error: '未找到该公司档案' });
      return;
    }
    const tag = String(req.body?.tag || '商业模式') as DiscussionTag;
    const title = String(req.body?.title || '').trim();
    const content = String(req.body?.content || '').trim();
    const allowedTags: DiscussionTag[] = ['商业模式', '定价策略', '中国复刻', '竞品对比', '风险质疑'];
    if (!allowedTags.includes(tag)) {
      res.status(400).json({ error: '请选择有效的讨论标签' });
      return;
    }
    if (title.length < 4 || title.length > 120) {
      res.status(400).json({ error: '话题标题需在 4-120 字之间' });
      return;
    }
    if (content.length < 8 || content.length > 4000) {
      res.status(400).json({ error: '话题内容需在 8-4000 字之间' });
      return;
    }
    const topic = authStore.createCompanyDiscussion(req.authUser!, {
      companySlug: slug,
      companyName: dossier.company.name,
      tag,
      title,
      content,
    });
    res.status(201).json({ topic });
  });

  app.post('/api/discussions/:id/replies', requireMember, (req: AuthedRequest, res) => {
    const content = String(req.body?.content || '').trim();
    if (content.length < 2 || content.length > 2000) {
      res.status(400).json({ error: '跟帖内容需在 2-2000 字之间' });
      return;
    }
    const topicId = String(req.params.id || '').trim();
    try {
      // Materialize bot-seeded topic on first user reply so replies persist cleanly
      if (topicId.startsWith('bot-disc-')) {
        const slugMatch = topicId.match(/^bot-disc-(.+)-(\d+)$/);
        if (slugMatch) {
          const dossier = store.getCompanyDossier(slugMatch[1]);
          const seeded = dossier
            ? buildSeededCompanyDiscussions(dossier).find((t) => t.id === topicId)
            : undefined;
          if (seeded) {
            authStore.ensureDiscussionTopicExists(seeded);
          }
        }
      }
      const topic = authStore.replyCompanyDiscussion(req.authUser!, topicId, content);
      res.status(201).json({ topic });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '回复失败' });
    }
  });

  app.post('/api/discussions/:id/upvote', requireMember, (req: AuthedRequest, res) => {
    const topicId = String(req.params.id || '').trim();
    try {
      if (topicId.startsWith('bot-disc-')) {
        const slugMatch = topicId.match(/^bot-disc-(.+)-(\d+)$/);
        if (slugMatch) {
          const dossier = store.getCompanyDossier(slugMatch[1]);
          const seeded = dossier
            ? buildSeededCompanyDiscussions(dossier).find((t) => t.id === topicId)
            : undefined;
          if (seeded) {
            authStore.ensureDiscussionTopicExists(seeded);
          }
        }
      }
      const result = authStore.upvoteDiscussion(req.authUser!, topicId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '点赞失败' });
    }
  });

  app.delete('/api/discussions/:id', requireMember, (req: AuthedRequest, res) => {
    try {
      const ok = authStore.deleteCompanyDiscussion(req.authUser!, String(req.params.id || '').trim());
      if (!ok) {
        res.status(404).json({ error: '未找到对应讨论话题' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      res.status(403).json({ error: err instanceof Error ? err.message : '无权删除' });
    }
  });

  // ---- Member-Protected Direct Messages (私信) ----
  app.get('/api/dm/threads', requireMember, (req: AuthedRequest, res) => {
    res.json({ threads: authStore.listUserDms(req.authUser!.id) });
  });

  app.post('/api/dm/messages', requireMember, (req: AuthedRequest, res) => {
    const content = String(req.body?.content || '').trim();
    if (content.length < 1 || content.length > 2000) {
      res.status(400).json({ error: '私信内容不能为空且不超过 2000 字' });
      return;
    }
    try {
      const thread = authStore.startOrSendDm(req.authUser!, {
        threadId: req.body?.threadId ? String(req.body.threadId) : undefined,
        peerName: req.body?.peerName ? String(req.body.peerName) : undefined,
        peerBadge: req.body?.peerBadge ? String(req.body.peerBadge) : undefined,
        subject: req.body?.subject ? String(req.body.subject) : undefined,
        content,
      });
      res.status(201).json({ thread });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '私信发送失败' });
    }
  });

  app.post('/api/dm/threads/:id/read', requireMember, (req: AuthedRequest, res) => {
    authStore.markDmRead(req.authUser!.id, String(req.params.id || ''));
    res.json({ ok: true });
  });

  // ---- Admin-Only Community Moderation & Unified Comment Governance CRUD ----
  app.get('/api/admin/moderation', requireAdminPermission('moderation'), (_req, res) => {
    res.json(authStore.getAdminModerationOverview());
  });

  app.get('/api/admin/comments', requireAdminPermission('moderation'), (req, res) => {
    const statusParam = String(req.query.status || 'ALL').toUpperCase();
    const kindParam = String(req.query.kind || 'ALL').toUpperCase();
    const payload = authStore.listAdminComments({
      companySlug: req.query.companySlug ? String(req.query.companySlug) : undefined,
      authorId: req.query.authorId ? String(req.query.authorId) : undefined,
      status:
        statusParam === 'ACTIVE' || statusParam === 'HIDDEN'
          ? statusParam
          : 'ALL',
      kind:
        kindParam === 'ANNOTATION' || kindParam === 'DISCUSSION'
          ? kindParam
          : 'ALL',
      pinnedOnly: req.query.pinnedOnly === '1' || req.query.pinnedOnly === 'true',
      flaggedOnly: req.query.flaggedOnly === '1' || req.query.flaggedOnly === 'true',
      query: req.query.q ? String(req.query.q) : undefined,
    });
    res.json(payload);
  });

  app.post('/api/admin/comments', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const companySlug = String(req.body?.companySlug || '').trim();
    const kind = (String(req.body?.kind || 'ANNOTATION').toUpperCase() === 'DISCUSSION'
      ? 'DISCUSSION'
      : 'ANNOTATION') as AdminCommentKind;
    const dossier = store.getCompanyDossier(companySlug);
    if (!dossier) {
      res.status(404).json({ error: '请选择有效的目标公司' });
      return;
    }
    try {
      const result = authStore.createAdminComment(req.authUser!, {
        companySlug,
        companyName: dossier.company.name,
        kind,
        content: String(req.body?.content || ''),
        title: req.body?.title ? String(req.body.title) : undefined,
        quoteText: req.body?.quoteText ? String(req.body.quoteText) : undefined,
        anchorLabel: req.body?.anchorLabel ? String(req.body.anchorLabel) : undefined,
        tag: req.body?.tag as DiscussionTag | undefined,
        pinned: Boolean(req.body?.pinned),
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '新增评论失败' });
    }
  });

  app.patch('/api/admin/comments/:id', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const kindRaw = req.body?.kind ? String(req.body.kind).toUpperCase() : undefined;
    try {
      const result = authStore.updateAdminComment(req.authUser!, id, {
        kind:
          kindRaw === 'ANNOTATION' || kindRaw === 'DISCUSSION'
            ? (kindRaw as AdminCommentKind)
            : undefined,
        content: typeof req.body?.content === 'string' ? req.body.content : undefined,
        title: typeof req.body?.title === 'string' ? req.body.title : undefined,
        status:
          req.body?.status === 'ACTIVE' || req.body?.status === 'HIDDEN'
            ? req.body.status
            : undefined,
        pinned: typeof req.body?.pinned === 'boolean' ? req.body.pinned : undefined,
        moderationNote:
          typeof req.body?.moderationNote === 'string' ? req.body.moderationNote : undefined,
      });
      res.json(result);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '更新评论失败' });
    }
  });

  app.delete('/api/admin/comments/:id', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const id = String(req.params.id || '').trim();
    const kindRaw = req.query.kind ? String(req.query.kind).toUpperCase() : undefined;
    try {
      const result = authStore.deleteAdminComment(
        req.authUser!,
        id,
        kindRaw === 'ANNOTATION' || kindRaw === 'DISCUSSION'
          ? (kindRaw as AdminCommentKind)
          : undefined,
      );
      res.json(result);
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '删除评论失败' });
    }
  });

  app.post('/api/admin/comments/batch', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const action = String(req.body?.action || '').toUpperCase() as BatchCommentGovernanceAction;
    const validActions: BatchCommentGovernanceAction[] = [
      'HIDE',
      'RESTORE',
      'PIN',
      'UNPIN',
      'DELETE',
      'AUTO_HIDE_RISKY',
    ];
    if (!validActions.includes(action)) {
      res.status(400).json({ error: '无效的批量治理动作' });
      return;
    }
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map((x: unknown) => String(x)) : [];
    const reason = req.body?.reason ? String(req.body.reason) : undefined;
    try {
      const result = authStore.batchGovernComments(req.authUser!, action, ids, reason);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '批量治理失败' });
    }
  });

  app.patch('/api/admin/annotations/:id', requireAdminPermission('moderation'), (req, res) => {
    try {
      const patch: {
        status?: 'ACTIVE' | 'HIDDEN';
        pinned?: boolean;
        comment?: string;
        moderationNote?: string;
      } = {};
      if (req.body?.status === 'ACTIVE' || req.body?.status === 'HIDDEN') {
        patch.status = req.body.status;
      }
      if (typeof req.body?.pinned === 'boolean') {
        patch.pinned = req.body.pinned;
      }
      if (typeof req.body?.comment === 'string') {
        patch.comment = req.body.comment;
      }
      if (typeof req.body?.moderationNote === 'string') {
        patch.moderationNote = req.body.moderationNote;
      }
      const annotation = authStore.updateAnnotationModeration(
        String(req.params.id || '').trim(),
        patch,
      );
      res.json({ annotation });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '操作失败' });
    }
  });

  app.delete('/api/admin/annotations/:id', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const ok = authStore.deleteAnnotation(req.authUser!, String(req.params.id || '').trim());
    if (!ok) {
      res.status(404).json({ error: '未找到批注' });
      return;
    }
    res.json({ ok: true });
  });

  app.patch('/api/admin/discussions/:id', requireAdminPermission('moderation'), (req, res) => {
    try {
      const patch: { status?: 'ACTIVE' | 'HIDDEN'; pinned?: boolean; moderationNote?: string } = {};
      if (req.body?.status === 'ACTIVE' || req.body?.status === 'HIDDEN') {
        patch.status = req.body.status;
      }
      if (typeof req.body?.pinned === 'boolean') {
        patch.pinned = req.body.pinned;
      }
      if (typeof req.body?.moderationNote === 'string') {
        patch.moderationNote = req.body.moderationNote;
      }
      const topic = authStore.updateDiscussionModeration(String(req.params.id || '').trim(), patch);
      res.json({ topic });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '操作失败' });
    }
  });

  app.delete('/api/admin/discussions/:id', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const ok = authStore.deleteCompanyDiscussion(req.authUser!, String(req.params.id || '').trim());
    if (!ok) {
      res.status(404).json({ error: '未找到讨论话题' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/dm/:threadId/reply', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const content = String(req.body?.content || '').trim();
    if (content.length < 1 || content.length > 2000) {
      res.status(400).json({ error: '官方回复内容不能为空且不超过 2000 字' });
      return;
    }
    try {
      const thread = authStore.adminReplyDm(
        req.authUser!,
        String(req.params.threadId || '').trim(),
        content,
      );
      res.status(201).json({ thread });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : '官方回复失败' });
    }
  });

  app.delete('/api/admin/dm/:threadId', requireAdminPermission('moderation'), (req, res) => {
    const ok = authStore.deleteDmThread(String(req.params.threadId || '').trim());
    if (!ok) {
      res.status(404).json({ error: '未找到私信对话' });
      return;
    }
    res.json({ ok: true });
  });

  // ---- Admin-Only Governance (Verifications, Company Tips, Points Adjustment, Editorial Picks) ----
  app.get('/api/admin/governance', requireAdminPermission('members'), (_req, res) => {
    res.json(authStore.getAdminGovernanceOverview());
  });

  app.get('/api/admin/verifications/:id/business-card', requireAdminPermission('members'), (req, res) => {
    const id = String(req.params.id || '').trim();
    const vreq = authStore.getVerificationRequestById(id);
    if (!vreq || !vreq.businessCardFileKey) {
      res.status(404).json({ error: '未找到该申请上传的名片附件' });
      return;
    }
    try {
      const filePath = resolveSafeBusinessCardPath(vreq.businessCardFileKey);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: '名片附件文件不存在或已清理' });
        return;
      }
      const downloadName = encodeURIComponent(vreq.businessCardFileName || `${vreq.id}-card`);
      res.setHeader('Content-Type', vreq.businessCardMime || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${downloadName}`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(filePath);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '读取名片失败' });
    }
  });

  app.post('/api/admin/verifications/:id/review', requireAdminPermission('members'), (req: AuthedRequest, res) => {
    const decision = String(req.body?.decision || '').toUpperCase();
    if (decision !== 'APPROVED' && decision !== 'REJECTED') {
      res.status(400).json({ error: '审批结果须为 APPROVED 或 REJECTED' });
      return;
    }
    try {
      const result = authStore.reviewVerification(
        req.authUser!,
        String(req.params.id || '').trim(),
        decision,
        req.body?.reviewNote ? String(req.body.reviewNote) : undefined,
      );
      res.json({
        request: result.request,
        pointsAwarded: result.pointsAwarded,
        targetUser: result.targetUser ? authStore.toPublicUser(result.targetUser) : null,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '身份认证审批失败' });
    }
  });

  app.post('/api/admin/tips/:id/review', requireAdminPermission('members'), (req: AuthedRequest, res) => {
    const decision = String(req.body?.decision || '').toUpperCase();
    if (decision !== 'ADOPTED' && decision !== 'ARCHIVED') {
      res.status(400).json({ error: '处理状态须为 ADOPTED 或 ARCHIVED' });
      return;
    }
    const autoIngest = req.body?.autoIngest !== false;
    try {
      const result = authStore.reviewCompanyTip(
        req.authUser!,
        String(req.params.id || '').trim(),
        decision,
        req.body?.reviewNote ? String(req.body.reviewNote) : undefined,
      );
      let autoIngested: ReturnType<typeof store.autoIngestAdoptedTip> | null = null;
      if (decision === 'ADOPTED' && autoIngest) {
        autoIngested = store.autoIngestAdoptedTip({
          id: result.tip.id,
          companyName: result.tip.companyName,
          sourceUrl: result.tip.sourceUrl,
          tipKind: result.tip.tipKind,
          summary: result.tip.summary,
        });
      }
      res.json({ ...result, autoIngested });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '线索处理失败' });
    }
  });

  app.post('/api/admin/suggestions/:id/review', requireAdminPermission('members'), (req: AuthedRequest, res) => {
    const status = String(req.body?.status || '').toUpperCase();
    if (status !== 'RECEIVED' && status !== 'PLANNED' && status !== 'SHIPPED') {
      res.status(400).json({ error: '建议状态须为 RECEIVED、PLANNED 或 SHIPPED' });
      return;
    }
    try {
      const result = authStore.reviewMemberSuggestion(
        req.authUser!,
        String(req.params.id || '').trim(),
        status,
        req.body?.editorialReply ? String(req.body.editorialReply) : undefined,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '建议处理失败' });
    }
  });

  app.post('/api/admin/editorial/auto-humanize', requireAdminPermission('agents'), (_req, res) => {
    try {
      const result = store.runEditorialAutoHumanizePass();
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : '全库去 AI 味润色失败' });
    }
  });

  app.post('/api/admin/points/adjust', requireAdminPermission('members'), (req: AuthedRequest, res) => {
    const targetUserId = String(req.body?.targetUserId || '').trim();
    const delta = Number(req.body?.delta);
    const reason = String(req.body?.reason || '').trim();
    try {
      const result = authStore.adminAdjustPoints(req.authUser!, targetUserId, delta, reason);
      res.status(201).json({
        user: authStore.toPublicUser(result.user),
        entry: result.entry,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '积分调账失败' });
    }
  });

  app.post('/api/admin/editorial-pick', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const kind = String(req.body?.kind || '').toUpperCase();
    const id = String(req.body?.id || '').trim();
    if (kind !== 'ANNOTATION' && kind !== 'DISCUSSION') {
      res.status(400).json({ error: '类型须为 ANNOTATION 或 DISCUSSION' });
      return;
    }
    try {
      const result = authStore.toggleEditorialPick(req.authUser!, kind, id);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '精选操作失败' });
    }
  });

  // ---- Admin-Only RBAC & Sub-Admin Account Management ----
  app.get('/api/admin/permissions/accounts', requireAdminPermission('permissions'), (_req, res) => {
    res.json({
      accounts: authStore.listAdminAccounts(),
      auditLogs: authStore.listAdminPermissionAuditLogs(60),
    });
  });

  app.post('/api/admin/permissions/accounts', requireAdminPermission('permissions'), (req: AuthedRequest, res) => {
    try {
      const result = authStore.createAdminAccount(req.authUser!, {
        displayName: String(req.body?.displayName || ''),
        email: String(req.body?.email || ''),
        phone: req.body?.phone ? String(req.body.phone) : undefined,
        password: String(req.body?.password || ''),
        rolePreset: req.body?.rolePreset as AdminRolePreset | undefined,
        permissions: Array.isArray(req.body?.permissions)
          ? (req.body.permissions as AdminPermissionKey[])
          : undefined,
        note: req.body?.note ? String(req.body.note) : undefined,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '开通管理账号失败' });
    }
  });

  app.patch('/api/admin/permissions/accounts/:id', requireAdminPermission('permissions'), (req: AuthedRequest, res) => {
    try {
      const result = authStore.updateAdminAccountPermissions(
        req.authUser!,
        String(req.params.id || '').trim(),
        {
          displayName: typeof req.body?.displayName === 'string' ? req.body.displayName : undefined,
          rolePreset: req.body?.rolePreset as AdminRolePreset | undefined,
          permissions: Array.isArray(req.body?.permissions)
            ? (req.body.permissions as AdminPermissionKey[])
            : undefined,
          disabled: typeof req.body?.disabled === 'boolean' ? req.body.disabled : undefined,
          note: typeof req.body?.note === 'string' ? req.body.note : undefined,
          resetPassword: typeof req.body?.resetPassword === 'string' ? req.body.resetPassword : undefined,
        },
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '更新管理权限失败' });
    }
  });

  app.delete('/api/admin/permissions/accounts/:id', requireAdminPermission('permissions'), (req: AuthedRequest, res) => {
    try {
      const result = authStore.deleteAdminAccount(req.authUser!, String(req.params.id || '').trim());
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '删除管理账号失败' });
    }
  });

  app.get('/api/admin/permissions/audit-logs', requireAdminPermission('permissions'), (_req, res) => {
    res.json({ auditLogs: authStore.listAdminPermissionAuditLogs(100) });
  });

  // ---- Admin-Only Knowledge Tree, RAG, Collection, DB & Workflows ----
  app.get('/api/knowledge-tree', requireAdminPermission('tree'), (_req, res) => {
    res.json(store.getKnowledgeTree());
  });

  app.post('/api/knowledge-tree/reconstruct', requireAdminPermission('tree'), (_req, res) => {
    res.json(store.reconstructTreeWithRag());
  });

  app.post('/api/rag/search', requireAdminPermission('rag'), (req, res) => {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      res.status(400).json({ error: '请输入检索或研究问题' });
      return;
    }
    const topK = Math.min(Math.max(Number(req.body?.topK || 10), 1), 20);
    const companySlug = req.body?.companySlug ? String(req.body.companySlug).trim() : undefined;
    const macroDomain = req.body?.macroDomain ? String(req.body.macroDomain).trim() : undefined;
    const sourceTypes = Array.isArray(req.body?.sourceTypes)
      ? (req.body.sourceTypes as RagSourceType[])
      : undefined;

    const hits = store.searchRag(query, { topK, companySlug, macroDomain, sourceTypes });
    res.json({ query, count: hits.length, hits });
  });

  app.post('/api/rag/research', requireAdminPermission('rag'), async (req, res) => {
    const query = String(req.body?.query || '').trim();
    if (!query) {
      res.status(400).json({ error: '请输入研究问题' });
      return;
    }
    const companySlug = req.body?.companySlug ? String(req.body.companySlug).trim() : undefined;
    const macroDomain = req.body?.macroDomain ? String(req.body.macroDomain).trim() : undefined;
    const sourceTypes = Array.isArray(req.body?.sourceTypes)
      ? (req.body.sourceTypes as RagSourceType[])
      : undefined;

    const hits = store.searchRag(query, { topK: 10, companySlug, macroDomain, sourceTypes });
    if (hits.length === 0) {
      res.status(404).json({ error: '未在知识库中检索到相关核验证据，请放宽筛选条件。', hits: [] });
      return;
    }
    try {
      const synthesis = await synthesizeRagResearch(query, hits);
      res.json(synthesis);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'RAG 合成服务调用失败',
        hits,
      });
    }
  });

  app.post('/api/collect/dedup-check', requireAdmin, (req, res) => {
    const companySlug = String(req.body?.companySlug || '').trim();
    const text = String(req.body?.text || '').trim();
    if (!companySlug || !text) {
      res.status(400).json({ error: '需要提供公司与正文内容' });
      return;
    }
    res.json(store.checkDuplicate(companySlug, text));
  });

  app.post('/api/collect/structured', requireAdmin, (req, res) => {
    const companySlug = String(req.body?.companySlug || '').trim();
    const recordKind = String(req.body?.recordKind || 'CLAIM').toUpperCase() === 'SIGNAL'
      ? 'SIGNAL'
      : 'CLAIM';
    const title = String(req.body?.title || '').trim();
    const text = String(req.body?.text || '').trim();

    if (!companySlug) {
      res.status(400).json({ error: '请选择目标公司' });
      return;
    }
    if (text.length < 6) {
      res.status(400).json({ error: '请填写至少 6 个字符的核验事实或信号内容' });
      return;
    }
    if (recordKind === 'SIGNAL' && title.length < 4) {
      res.status(400).json({ error: '动态信号需要至少 4 个字符的标题' });
      return;
    }

    try {
      const safeSourceUrl = validateSafeExternalUrl(
        req.body?.sourceUrl ? String(req.body.sourceUrl) : undefined,
      );
      const result = store.ingestStructuredRecord({
        companySlug,
        recordKind,
        claimType: req.body?.claimType ? String(req.body.claimType) : 'PRICING',
        signalType: req.body?.signalType ? String(req.body.signalType) : 'PRODUCT_LAUNCH',
        sourceClass: req.body?.sourceClass ? String(req.body.sourceClass) : 'NEWSROOM',
        title: title || `${companySlug} 新核验条目`,
        text,
        quoteVerbatim: req.body?.quoteVerbatim ? String(req.body.quoteVerbatim) : undefined,
        sourceUrl: safeSourceUrl,
        confidence: req.body?.confidence ? String(req.body.confidence) : 'HIGH',
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '入库失败' });
    }
  });

  app.get('/api/admin/collect/module-telemetry', requireAdminPermission('collect'), (_req, res) => {
    res.json(store.getCollectModuleTelemetry(authStore.listWorkflowRuns()));
  });

  app.post('/api/collect/live', requireAdminPermission('collect'), async (req, res) => {
    const startedAt = Date.now();
    const companySlug = String(req.body?.companySlug || '').trim();
    const topic = String(req.body?.topic || '').trim();
    if (!companySlug || !topic) {
      res.status(400).json({ error: '请选择目标公司并输入采集主题' });
      return;
    }
    let safeTargetUrl: string | undefined;
    try {
      safeTargetUrl = validateSafeExternalUrl(
        req.body?.targetUrl ? String(req.body.targetUrl) : undefined,
      );
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '无效的目标网址' });
      return;
    }

    const dossier = store.getCompanyDossier(companySlug);
    if (!dossier) {
      res.status(404).json({ error: '未找到指定公司' });
      return;
    }

    try {
      const result = await collectLiveIntelligence({
        companyName: dossier.company.name,
        companySlug,
        topic,
        targetUrl: safeTargetUrl,
      });

      const candidatesWithDedup = result.candidates.map((cand) => {
        const dup = store.checkDuplicate(companySlug, cand.text);
        return {
          ...cand,
          isDuplicate: dup.isDuplicate,
          duplicateReason: dup.isDuplicate
            ? `与已有论断 ${dup.matchedClaimId} 语义重合度 ${Math.round(dup.similarity * 100)}%`
            : undefined,
        };
      });

      store.recordLiveCollectCall({
        durationMs: Date.now() - startedAt,
        candidates: candidatesWithDedup.length,
        ok: true,
      });

      res.json({
        companySlug,
        companyName: dossier.company.name,
        candidates: candidatesWithDedup,
        groundingSources: result.groundingSources,
      });
    } catch (err) {
      store.recordLiveCollectCall({
        durationMs: Date.now() - startedAt,
        candidates: 0,
        ok: false,
      });
      res.status(502).json({
        error: err instanceof Error ? err.message : '联网采集调用失败',
      });
    }
  });

  app.post('/api/signals/:id/review', requireAdminPermission('collect'), (req, res) => {
    const id = String(req.params.id || '').trim();
    const status = String(req.body?.status || '').toUpperCase();
    if (!['APPROVED', 'REJECTED', 'NEW'].includes(status)) {
      res.status(400).json({ error: '审核状态必须是 APPROVED / REJECTED / NEW' });
      return;
    }
    const updated = store.reviewSignal(id, status as 'APPROVED' | 'REJECTED' | 'NEW');
    if (!updated) {
      res.status(404).json({ error: '未找到指定信号' });
      return;
    }
    res.json(updated);
  });

  app.get('/api/db/query', requireAdminPermission('db'), (req, res) => {
    const table = String(req.query.table || 'companies');
    const q = req.query.q ? String(req.query.q) : undefined;
    const filter = req.query.filter ? String(req.query.filter) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : 30;
    const offset = req.query.offset ? Number(req.query.offset) : 0;

    try {
      res.json(store.queryTable({ table, q, filter, limit, offset }));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '查询失败' });
    }
  });

  // ---- Public Trends Analytics & Admin Automation Workflows ----
  app.get('/api/public/trends', (req, res) => {
    const rawTf = String(req.query.timeframe || '2026').toUpperCase();
    const timeframe =
      rawTf === 'ALL' || rawTf === '2026' || rawTf === 'H2_2026' ? rawTf : '2026';
    const selectedDomain = req.query.domain ? String(req.query.domain) : 'ALL';
    res.json(store.getTrendsAnalytics({ timeframe, selectedDomain }));
  });

  app.get('/api/vc-2026/status', (_req, res) => {
    res.json(store.getVc2026HarvestSummary());
  });

  app.post('/api/workflows/vc-2026-harvest', requireAdminPermission('workflows'), async (_req, res) => {
    try {
      const payload = await harvestLive2026VcStartups();
      const result = store.applyVc2026Harvest(payload);
      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '2026 VC 初创项目实时抓取失败',
      });
    }
  });

  app.get('/api/vc-harvest/sources', requireAdminPermission('workflows'), (_req, res) => {
    res.json({
      registry: VC_SOURCE_REGISTRY,
      summary: store.getVcHarvestSummary(),
    });
  });

  app.get('/api/admin/channels/cn-zero2ipo-diagnostics', requireAdminPermission('workflows'), (_req, res) => {
    res.json(getCnChannelDiagnosticOverview());
  });

  app.get('/api/admin/global-hardtech/diagnostics', requireAdminPermission('workflows'), (_req, res) => {
    res.json(store.getGlobalHardTechDiagnostics());
  });

  app.get('/api/workflows/runs', requireAdminPermission('workflows'), (_req, res) => {
    res.json({ runs: authStore.listWorkflowRuns() });
  });

  app.post('/api/workflows/run', requireAdminPermission('workflows'), async (req: AuthedRequest, res) => {
    const kind = String(req.body?.kind || '') as WorkflowKind;
    const actorName = req.authUser!.displayName;

    try {
      if (kind === 'GLOBAL_6REGION_HARDTECH_HARVEST') {
        const allowedRegions = new Set<GlobalHardTechRegion>(['CN', 'US', 'EU', 'JP', 'KR', 'IL']);
        const rawRegions = Array.isArray(req.body?.regions)
          ? (req.body.regions as string[])
              .map((r) => String(r).toUpperCase() as GlobalHardTechRegion)
              .filter((r) => allowedRegions.has(r))
          : undefined;
        const run = await runGlobalSixRegionHardTechWorkflow({
          regions: rawRegions && rawRegions.length > 0 ? rawRegions : undefined,
          includeLiveFeeds: req.body?.includeLiveFeeds !== false,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'CN_ZERO2IPO_MEDIA_HARVEST') {
        const validChannelIds = new Set(CN_SELF_MEDIA_CHANNELS.map((c) => c.id));
        const rawChannels = Array.isArray(req.body?.channelIds)
          ? (req.body.channelIds as string[])
              .map((id) => String(id).trim())
              .filter((id) => validChannelIds.has(id))
          : undefined;

        const rawTier = String(req.body?.institutionTier || 'ALL');
        const institutionTier =
          rawTier === 'TOP_10' || rawTier === 'TOP_ANGEL' || rawTier === 'CVC_HARDTECH'
            ? rawTier
            : 'ALL';

        const rawMediaType = String(req.body?.selfMediaChannelType || 'WECHAT_OFFICIAL');
        const validMediaTypes = new Set<CnMediaChannelType>([
          'WECHAT_OFFICIAL',
          'WECHAT_SUBSCRIPTION',
          'XIAOHONGSHU',
          'WECHAT_CHANNELS',
          'DIRECT_RSS_DB',
        ]);
        const selfMediaChannelType: CnMediaChannelType = validMediaTypes.has(
          rawMediaType as CnMediaChannelType
        )
          ? (rawMediaType as CnMediaChannelType)
          : 'WECHAT_OFFICIAL';

        const rawCustomFeeds = Array.isArray(req.body?.customFeedUrls)
          ? (req.body.customFeedUrls as string[])
              .map((u) => String(u || '').trim())
              .filter(Boolean)
              .slice(0, 5)
          : [];
        const customFeedUrls: string[] = [];
        for (const u of rawCustomFeeds) {
          const safeUrl = validateSafeExternalUrl(u);
          if (!safeUrl) {
            res.status(400).json({ error: `自定义 RSS 链接未通过安全校验（仅支持公开 HTTP/HTTPS 链接）：${u}` });
            return;
          }
          customFeedUrls.push(safeUrl);
        }

        let selfMediaSourceUrl: string | undefined;
        if (typeof req.body?.selfMediaSourceUrl === 'string' && req.body.selfMediaSourceUrl.trim()) {
          const safeUrl = validateSafeExternalUrl(req.body.selfMediaSourceUrl.trim());
          if (!safeUrl) {
            res.status(400).json({ error: '自媒体来源链接无效，请使用公开 HTTP/HTTPS 链接' });
            return;
          }
          selfMediaSourceUrl = safeUrl;
        }

        const selfMediaText =
          typeof req.body?.selfMediaText === 'string'
            ? req.body.selfMediaText.slice(0, 12000)
            : undefined;

        const run = await runCnZero2IpoMediaHarvestWorkflow({
          channelIds: rawChannels && rawChannels.length > 0 ? rawChannels : undefined,
          institutionTier,
          customFeedUrls,
          selfMediaText,
          selfMediaChannelType,
          selfMediaSourceUrl,
          maxCount: req.body?.maxCount ? Number(req.body.maxCount) : 400,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'VC_HARDTECH_HARVEST') {
        const rawCountries = Array.isArray(req.body?.countries)
          ? (req.body.countries as string[])
              .map((c) => String(c).toUpperCase())
              .filter((c): c is 'US' | 'CN' => c === 'US' || c === 'CN')
          : (['US', 'CN'] as Array<'US' | 'CN'>);
        const rawVcIds = Array.isArray(req.body?.vcIds)
          ? (req.body.vcIds as string[]).map((v) => String(v).trim()).filter(Boolean)
          : undefined;
        const run = await runVcHardTechHarvestWorkflow({
          vcIds: rawVcIds && rawVcIds.length > 0 ? rawVcIds : undefined,
          countries: rawCountries.length > 0 ? rawCountries : ['US', 'CN'],
          strictPreSeriesC: req.body?.strictPreSeriesC !== false,
          hardTechDirectionFilter: req.body?.hardTechDirectionFilter
            ? String(req.body.hardTechDirectionFilter)
            : 'ALL',
          maxCount: req.body?.maxCount ? Number(req.body.maxCount) : 2200,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'AI_EARLY_STAGE_HARVEST') {
        const rawRound = req.body?.roundFilter ? String(req.body.roundFilter) : 'ALL';
        const roundFilter: 'ALL' | 'Pre-Seed' | 'Seed' | 'Series A' | 'Series B' =
          rawRound === 'Pre-Seed' ||
          rawRound === 'Seed' ||
          rawRound === 'Series A' ||
          rawRound === 'Series B'
            ? rawRound
            : 'ALL';
        const run = await runEarlyStageAiHarvestWorkflow({
          aiCategory: (req.body?.aiCategory ? String(req.body.aiCategory) : 'ALL') as
            | AiCategory
            | 'ALL',
          roundFilter,
          countryFilter: req.body?.countryFilter ? String(req.body.countryFilter) : 'ALL',
          sectorFilter: req.body?.sectorFilter ? String(req.body.sectorFilter) : undefined,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'SECTOR_STAGE_COLLECTION') {
        const run = await runSectorStageCollectionWorkflow({
          macroDomain: String(req.body?.macroDomain || 'ALL'),
          stage: (String(req.body?.stage || 'ALL') as FundingStageBucket | 'ALL'),
          topic: String(req.body?.topic || ''),
          liveVerifyTopN: Number(req.body?.liveVerifyTopN ?? 1),
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'COMPANY_COLLECTION') {
        const focusDimensions = Array.isArray(req.body?.focusDimensions)
          ? (req.body.focusDimensions as string[])
          : [];
        const batchMode =
          req.body?.mode === 'BATCH' ||
          (Array.isArray(req.body?.companyNames) && req.body.companyNames.length > 0) ||
          (typeof req.body?.batchNamesText === 'string' && req.body.batchNamesText.trim().length > 0);

        const run = batchMode
          ? await runBatchCompanyCollectionWorkflow({
              companyNames: Array.isArray(req.body?.companyNames)
                ? (req.body.companyNames as string[])
                : undefined,
              batchNamesText:
                typeof req.body?.batchNamesText === 'string' ? req.body.batchNamesText : undefined,
              focusDimensions,
              actorName,
            })
          : await runSingleCompanyCollectionWorkflow({
              companySlug: String(req.body?.companySlug || '').trim(),
              focusDimensions,
              targetUrl: req.body?.targetUrl ? String(req.body.targetUrl) : undefined,
              actorName,
            });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'TECH_RAG_KB') {
        const run = await runTechRagWorkflow({
          techTopic: String(req.body?.techTopic || ''),
          macroDomain: req.body?.macroDomain ? String(req.body.macroDomain) : undefined,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      if (kind === 'COMPANY_DEEP_RESEARCH') {
        const run = await runCompanyDeepResearchWorkflow({
          companySlug: String(req.body?.companySlug || '').trim(),
          researchAngle: req.body?.researchAngle ? String(req.body.researchAngle) : undefined,
          actorName,
        });
        res.status(201).json({ run });
        return;
      }

      res.status(400).json({ error: '不支持的工作流类型' });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '工作流执行失败' });
    }
  });

  app.post('/api/workflows/runs/:id/repair', requireAdminPermission('workflows'), async (req: AuthedRequest, res) => {
    const runId = String(req.params.id || '').trim();
    try {
      const result = await repairWorkflowRun(runId, req.authUser!.displayName);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '工作流卡点自愈失败' });
    }
  });

  // ---- Admin-Only Model API Adapter, Custom Provider Registry & Multi-Agent Site Orchestrator ----
  app.get('/api/admin/agents/status', requireAdminPermission('agents'), (_req, res) => {
    res.json(getSiteOrchestratorStatus());
  });

  app.put('/api/admin/agents/config', requireAdminPermission('agents'), (req, res) => {
    try {
      const config = updateOrchestratorConfig(req.body || {});
      res.json({ config, autopilotStatus: getAutopilotRuntimeStatus() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '保存编排配置失败' });
    }
  });

  app.post('/api/admin/agents/autopilot', requireAdminPermission('agents'), (req, res) => {
    try {
      const enabled = Boolean(req.body?.enabled);
      const intervalMinutes =
        typeof req.body?.intervalMinutes === 'number' ? req.body.intervalMinutes : undefined;
      const config = updateOrchestratorConfig({
        autopilotEnabled: enabled,
        ...(intervalMinutes !== undefined ? { scheduleIntervalMinutes: intervalMinutes } : {}),
      });
      res.json({ config, autopilotStatus: getAutopilotRuntimeStatus() });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '切换 Autopilot 状态失败' });
    }
  });

  app.post('/api/admin/agents/model-ping', requireAdminPermission('agents'), async (req, res) => {
    const slotId = String(req.body?.slotId || 'gemini_hydrogen') as ModelAdapterSlotId;
    try {
      const result = await pingModelAdapter(slotId);
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '模型自检失败' });
    }
  });

  app.get('/api/admin/agents/providers', requireAdminPermission('agents'), (_req, res) => {
    res.json({ providers: getCustomModelProviders() });
  });

  app.post('/api/admin/agents/providers', requireAdminPermission('agents'), (req, res) => {
    try {
      const provider = saveCustomModelProvider({
        id: req.body?.id ? String(req.body.id) : undefined,
        name: String(req.body?.name || ''),
        protocol: String(req.body?.protocol || 'openai_compatible') as ModelProviderProtocol,
        baseUrl: String(req.body?.baseUrl || ''),
        defaultModel: String(req.body?.defaultModel || ''),
        apiKeyEnvVar: String(req.body?.apiKeyEnvVar || ''),
        enabled: typeof req.body?.enabled === 'boolean' ? req.body.enabled : true,
        notes: req.body?.notes ? String(req.body.notes) : undefined,
      });
      res.status(201).json({ provider });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '保存自定义供应商失败' });
    }
  });

  app.delete('/api/admin/agents/providers/:id', requireAdminPermission('agents'), (req, res) => {
    const ok = removeCustomModelProvider(String(req.params.id || '').trim());
    if (!ok) {
      res.status(404).json({ error: '未找到指定的自定义供应商' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/agents/providers/:id/ping', requireAdminPermission('agents'), async (req, res) => {
    try {
      const result = await pingCustomModelProvider(String(req.params.id || '').trim());
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : '供应商连通检测失败' });
    }
  });

  app.post('/api/admin/agents/run', requireAdminPermission('agents'), async (req: AuthedRequest, res) => {
    const modeRaw = req.body?.mode ? String(req.body.mode).toUpperCase() : undefined;
    const mode: OrchestratorRunMode | undefined =
      modeRaw === 'AUTO_REMEDIATE' || modeRaw === 'AUDIT_ONLY' ? modeRaw : undefined;
    const targetSubAgent = req.body?.targetSubAgent
      ? (String(req.body.targetSubAgent) as SubAgentId)
      : undefined;
    try {
      const result = await runSiteOrchestratorCycle(req.authUser!, {
        mode,
        targetSubAgent,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : '总控 Agent 执行失败' });
    }
  });

  // ---- Third-Party Service Provider Ecosystem: Public Portal, Open API v1 & Admin Governance ----
  interface PartnerApiRequest extends Request {
    partnerId?: string;
    partnerName?: string;
  }

  function extractPartnerApiKey(req: Request): string {
    const headerKey = req.header('x-partner-api-key');
    if (headerKey && headerKey.trim()) return headerKey.trim();
    const authHeader = req.header('authorization') || '';
    if (authHeader.toLowerCase().startsWith('bearer srp_live_')) {
      return authHeader.slice(7).trim();
    }
    return '';
  }

  function requirePartnerApiKey(req: PartnerApiRequest, res: Response, next: NextFunction): void {
    const rawKey = extractPartnerApiKey(req);
    if (!rawKey) {
      res.status(401).json({
        error: '缺少三方服务商 API Key（请在 X-Partner-Api-Key 或 Authorization: Bearer srp_live_... 请求头中携带）',
      });
      return;
    }
    const partner = partnerStore.authenticatePartnerApiKey(rawKey);
    if (!partner) {
      res.status(401).json({ error: '三方服务商 API Key 无效或已被平台吊销' });
      return;
    }
    req.partnerId = partner.id;
    req.partnerName = partner.name;
    next();
  }

  // Public Partner Showcase (ONLY approved published snapshots; never exposes drafts or API key hashes)
  app.get('/api/public/partners', (req, res) => {
    const category = req.query.category ? String(req.query.category).trim().toUpperCase() : 'ALL';
    const q = req.query.q ? String(req.query.q).trim() : '';
    res.json({
      categories: PARTNER_CATEGORIES,
      partners: partnerStore.listPublicPartners(category, q),
    });
  });

  app.get('/api/public/partners/:id', (req, res) => {
    const id = String(req.params.id || '').trim();
    const partner = partnerStore.getPublicPartnerById(id);
    if (!partner) {
      res.status(404).json({ error: '未找到对应的已认证服务商' });
      return;
    }
    res.json({ partner });
  });

  // Client SaaS Service Demand Submission & Live Progress Tracking
  app.get('/api/partners/orders', (req: AuthedRequest, res) => {
    const trackingCode = req.query.trackingCode ? String(req.query.trackingCode).trim() : undefined;
    const authHeader = req.header('authorization') || '';
    let userId: string | undefined;
    if (authHeader.startsWith('Bearer ') && !authHeader.startsWith('Bearer srp_live_')) {
      const token = authHeader.slice(7).trim();
      const verified = verifySessionToken(token);
      if (verified) userId = verified.uid;
    }
    const orders = partnerStore.listClientOrders({ userId, trackingCode });
    res.json({ orders });
  });

  app.post('/api/partners/orders', (req: AuthedRequest, res) => {
    const authHeader = req.header('authorization') || '';
    let userId: string | undefined;
    if (authHeader.startsWith('Bearer ') && !authHeader.startsWith('Bearer srp_live_')) {
      const token = authHeader.slice(7).trim();
      const verified = verifySessionToken(token);
      if (verified) userId = verified.uid;
    }
    const result = partnerStore.createClientOrder(req.body, userId);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ order: result.order });
  });

  // Third-Party Open API v1 (Strictly scoped to authenticated partnerId)
  app.get('/api/open/v1/partners/me', requirePartnerApiKey, (req: PartnerApiRequest, res) => {
    const partner = partnerStore.getPartnerSelfForApi(req.partnerId!);
    if (!partner) {
      res.status(404).json({ error: '服务商档案不存在' });
      return;
    }
    res.json({ partner });
  });

  app.put('/api/open/v1/partners/me/profile', requirePartnerApiKey, (req: PartnerApiRequest, res) => {
    const rawProfile = req.body?.profile ?? req.body;
    const result = partnerStore.submitPartnerDraftViaApi(req.partnerId!, rawProfile);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(202).json({
      status: 'PENDING_REVIEW',
      message: '服务档案草稿已通过格式校验并进入安全待审队列，待平台管理员审批后正式上线展示。',
      partner: result.partner,
    });
  });

  app.get('/api/open/v1/partners/me/orders', requirePartnerApiKey, (req: PartnerApiRequest, res) => {
    const orders = partnerStore.listOrdersForPartner(req.partnerId!);
    res.json({
      partnerId: req.partnerId,
      partnerName: req.partnerName,
      count: orders.length,
      orders,
    });
  });

  app.post(
    '/api/open/v1/partners/me/orders/:orderId/sync',
    requirePartnerApiKey,
    (req: PartnerApiRequest, res) => {
      const orderId = String(req.params.orderId || '').trim();
      const result = partnerStore.syncOrderProgressViaPartnerApi(req.partnerId!, orderId, req.body);
      if (!result.ok) {
        res.status(result.statusCode || 400).json({ error: result.error });
        return;
      }
      res.json({
        synced: true,
        order: result.order,
      });
    },
  );

  // Admin Governance for Third-Party Service Providers & Open API Approval Gate
  app.get('/api/admin/partners', requireAdminPermission('moderation'), (_req, res) => {
    res.json(partnerStore.getAdminOverview());
  });

  app.post('/api/admin/partners', requireAdminPermission('moderation'), (req: AuthedRequest, res) => {
    const result = partnerStore.createCuratedPartnerByAdmin(
      (req.body || {}) as Record<string, unknown>,
      req.authUser!.displayName,
    );
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json({ partner: result.partner });
  });

  app.post(
    '/api/admin/partners/:id/review',
    requireAdminPermission('moderation'),
    (req: AuthedRequest, res) => {
      const id = String(req.params.id || '').trim();
      const decisionRaw = String(req.body?.decision || '').toUpperCase();
      if (decisionRaw !== 'APPROVE' && decisionRaw !== 'REJECT') {
        res.status(400).json({ error: 'decision 必须为 APPROVE 或 REJECT' });
        return;
      }
      const reviewNote = typeof req.body?.reviewNote === 'string' ? req.body.reviewNote : undefined;
      const result = partnerStore.reviewPartnerDraft(
        id,
        decisionRaw,
        req.authUser!.displayName,
        reviewNote,
      );
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ partner: result.partner });
    },
  );

  app.post(
    '/api/admin/partners/:id/api-key',
    requireAdminPermission('moderation'),
    (req: AuthedRequest, res) => {
      const id = String(req.params.id || '').trim();
      const result = partnerStore.issueApiKey(id, req.authUser!.displayName);
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      res.status(201).json({
        apiKey: result.apiKey,
        apiKeyPrefix: result.apiKeyPrefix,
        partner: result.partner,
      });
    },
  );

  app.delete(
    '/api/admin/partners/:id/api-key',
    requireAdminPermission('moderation'),
    (req: AuthedRequest, res) => {
      const id = String(req.params.id || '').trim();
      const result = partnerStore.revokeApiKey(id, req.authUser!.displayName);
      if (!result.ok) {
        res.status(404).json({ error: result.error });
        return;
      }
      res.json({ partner: result.partner });
    },
  );

  // Serve frontend (Vite dev middleware in development, static dist/ in production)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    syncAutopilotScheduler();
    console.log(`Starter Race RAG server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
