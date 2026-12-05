import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  GitBranch,
  Globe,
  Layers,
  Microscope,
  Play,
  Radio,
  Wrench,
} from 'lucide-react';
import { apiFetch, techRagApi, workflowsApi } from '../lib/apiClient';
import {
  parseCompanyNameBatch,
  resolveCompanyTargets,
} from '../lib/batchCompanyParser';
import {
  formatCleanRound,
  formatCompanyDisplayName,
  getCountryFlag,
} from '../lib/companyDisplay';
import {
  BM_MODULE_LABELS,
  FUNDING_STAGE_LABELS,
  type FundingStageBucket,
} from '../lib/companyMetrics';
import { COUNTRY_LABELS, useLocale } from '../lib/i18n';
import type {
  GlobalHardTechRegion,
  GlobalInstitutionCoverageGraph,
  RootCauseComparisonItem,
} from '../lib/globalHardTechInstitutions';
import { VC_SOURCE_REGISTRY } from '../lib/vcHardTechFilter';
import type {
  AiCategory,
  CollectionCandidate,
  CompanyTechAssessment,
  KnowledgeCompanyNode,
  ResearchSynthesis,
  RetrievalHit,
  VcSourceTelemetry,
  WorkflowKind,
  WorkflowRunRecord,
} from '../types/starace';

interface AdminWorkflowsViewProps {
  companies: KnowledgeCompanyNode[];
  domains: Array<{ id: string; name: string; companyCount: number }>;
  onOpenCompany: (slug: string) => void;
  onDataUpdated: () => Promise<void>;
}

const WORKFLOW_CARDS: Array<{
  kind: WorkflowKind;
  code: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    kind: 'GLOBAL_6REGION_HARDTECH_HARVEST',
    code: 'WF-07',
    title: '全球 6 大区域 × 300 机构硬科技跨越式采集（中美欧日韩以色列）',
    desc: '打通 300 家 VC/CVC/主权国资/PE 双向图谱、6 币种折算、33 项 IPO/并购/破产过闸与多区域实时硬科技 RSS，一键补齐欧日韩以色列盲区。',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    kind: 'CN_ZERO2IPO_MEDIA_HARVEST',
    code: 'WF-06',
    title: '清科 Top50 VC 与中文自媒体渠道补采（微信/小红书/视频号）',
    desc: '直连清科中国早期/VC 前50强机构矩阵、投融资公众号、小红书创业笔记与视频号路演源，破解反爬与 RSS 缺口并持久化入库。',
    icon: <Radio className="w-4 h-4" />,
  },
  {
    kind: 'VC_HARDTECH_HARVEST',
    code: 'WF-05',
    title: '中美早期知名 VC 硬科技协同采集（1000-3000+）',
    desc: '实时抓取 YC、a16z、启明创投、DCVC、BEV、红杉中国、Khosla、顺为等 13 家顶级 VC 官网组合，严选 C 轮前硬科技并合并合投机构入库。',
    icon: <Globe className="w-4 h-4" />,
  },
  {
    kind: 'AI_EARLY_STAGE_HARVEST',
    code: 'WF-00',
    title: '早期 AI 软硬件全行业采集（国家×轮次）',
    desc: '直连底层语料入库管线，按行业覆盖全球 Pre-Seed~B 轮 AI 硬件与 AI 软件早期项目，自动标记国家/轮次并生成 8 段未核对初版尽调。',
    icon: <Cpu className="w-4 h-4" />,
  },
  {
    kind: 'SECTOR_STAGE_COLLECTION',
    code: 'WF-01',
    title: '赛道 × 融资阶段批量信息采集',
    desc: '按宏观域与融资轮次筛选目标公司群，扫描 BM-DNA 证据缺口并对高优先级标的执行联网补采与去重。',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    kind: 'COMPANY_COLLECTION',
    code: 'WF-02',
    title: '单/批量公司定向证据采集',
    desc: '支持单公司选择，或直接粘贴多个公司名称一键批量采集定价、融资、合规等定向证据，库外新公司自动建档并输出去重候选。',
    icon: <Building2 className="w-4 h-4" />,
  },
  {
    kind: 'TECH_RAG_KB',
    code: 'WF-03',
    title: '专项技术知识库 RAG 与分类复核',
    desc: '围绕关键技术方向召回技术 RAG 知识库，评估公司技术进展与水平，并自动复核知识树分类漂移。',
    icon: <BookOpen className="w-4 h-4" />,
  },
  {
    kind: 'COMPANY_DEEP_RESEARCH',
    code: 'WF-04',
    title: '单公司端到端深度研究',
    desc: '联动档案、BM-DNA、中美对标与公司级 Hybrid RAG，自动产出含 [E#] 证据引用与补采清单的深度研报。',
    icon: <Microscope className="w-4 h-4" />,
  },
];

const HARD_TECH_DIRECTION_OPTIONS = [
  'ALL',
  'AI Silicon & Photonics',
  'Embodied AI & Robotics',
  'Aerospace, Space & Defense',
  'Nuclear Fusion & Clean Energy',
  'Advanced Materials & Manufacturing',
  'Quantum & Frontier Compute',
  'Biotech, MedTech & Synthetic Bio',
  'Edge AI & Spatial Hardware',
  'Autonomous & Mobility Tech',
  'AI Infrastructure & Deep Software',
];

const FOCUS_DIMENSION_OPTIONS = [
  '最新融资与估值披露',
  '定价分层与商业化变现',
  '企业级客户与大单案例',
  'SOC2/ISO 合规与安全信任',
  '算力成本结构与毛利表现',
];

export const AdminWorkflowsView: React.FC<AdminWorkflowsViewProps> = ({
  companies,
  domains,
  onOpenCompany,
  onDataUpdated,
}) => {
  const { t } = useLocale();
  const [selectedKind, setSelectedKind] = useState<WorkflowKind>('GLOBAL_6REGION_HARDTECH_HARVEST');
  const [runs, setRuns] = useState<WorkflowRunRecord[]>([]);
  const [activeRun, setActiveRun] = useState<WorkflowRunRecord | null>(null);
  const [selectedNodeIdx, setSelectedNodeIdx] = useState<number>(0);
  const [running, setRunning] = useState(false);
  const [repairing, setRepairing] = useState(false);
  const [repairNotice, setRepairNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [committedKeys, setCommittedKeys] = useState<Record<string, boolean>>({});
  const [appliedOverrides, setAppliedOverrides] = useState<Record<string, boolean>>({});

  // WF-07 state (Global 6-Region x 300-Institution Hard-Tech Leapfrog Harvest)
  const [wf7Regions, setWf7Regions] = useState<GlobalHardTechRegion[]>([
    'CN',
    'US',
    'EU',
    'JP',
    'KR',
    'IL',
  ]);
  const [wf7IncludeLiveFeeds, setWf7IncludeLiveFeeds] = useState<boolean>(true);
  const [wf7Diag, setWf7Diag] = useState<{
    coverageGraph: GlobalInstitutionCoverageGraph;
    rootCauses: RootCauseComparisonItem[];
    exclusionLedgerCount: number;
    feedChannels: Array<{ id: string; region: GlobalHardTechRegion; name: string }>;
    benchmarkCatalogCounts?: { total: number; main: number; supplementary: number };
    registryVerificationMatrix?: Array<{
      countryCode: string;
      countryZh: string;
      registrySystem: string;
      disclosesLabelZh: string;
      auditConclusionZh: string;
    }>;
    lastHarvest: { updatedAt: string; totalEntries: number; blockedExitCount: number } | null;
  } | null>(null);

  // WF-05 state (US & China Iconic Early VC Hard Tech Harvest)
  const [wf5CountryMode, setWf5CountryMode] = useState<'US_CN' | 'US' | 'CN'>('US_CN');
  const [wf5SelectedVcs, setWf5SelectedVcs] = useState<string[]>(
    VC_SOURCE_REGISTRY.map((v) => v.id),
  );
  const [wf5Direction, setWf5Direction] = useState<string>('ALL');
  const [wf5StrictPreC, setWf5StrictPreC] = useState<boolean>(true);
  const [wf5MaxCount, setWf5MaxCount] = useState<number>(2200);

  // WF-06 state (Zero2IPO Top 50 VC & CN Self-Media Harvest)
  const [wf6Channels, setWf6Channels] = useState<string[]>([
    'WECHAT_MP',
    'XIAOHONGSHU',
    'WECHAT_CHANNELS',
    'CN_VC_MEDIA',
  ]);
  const [wf6CustomText, setWf6CustomText] = useState<string>('');
  const [wf6MinYear, setWf6MinYear] = useState<number>(2026);
  const [wf6Diag, setWf6Diag] = useState<{
    zero2ipoVcCount: number;
    rootCauses: string[];
    activeChannels: number;
  } | null>(null);

  // Compact top-220 list for single-company <select> controls so 2000+ startups stay snappy
  const dropdownCompanies = React.useMemo(
    () =>
      [...companies]
        .sort((a, b) => {
          const av = a.verificationTier === 'VERIFIED_CORPUS' ? 1 : 0;
          const bv = b.verificationTier === 'VERIFIED_CORPUS' ? 1 : 0;
          if (bv !== av) return bv - av;
          return b.claimCount - a.claimCount;
        })
        .slice(0, 220),
    [companies],
  );

  // WF-00 state (Early-Stage Global AI Hardware & Software Harvest)
  const [wf0AiCategory, setWf0AiCategory] = useState<AiCategory | 'ALL'>('ALL');
  const [wf0Round, setWf0Round] = useState<string>('ALL');
  const [wf0Country, setWf0Country] = useState<string>('ALL');
  const [wf0Sector, setWf0Sector] = useState<string>('');

  // WF-01 state
  const [wf1Domain, setWf1Domain] = useState<string>('ALL');
  const [wf1Stage, setWf1Stage] = useState<FundingStageBucket | 'ALL'>('GROWTH');
  const [wf1Topic, setWf1Topic] = useState('最新融资、企业定价模式与商业模式缺口');
  const [wf1LiveTopN, setWf1LiveTopN] = useState<number>(0);

  // WF-02 state (supports single company OR multi-company batch paste)
  const [wf2Mode, setWf2Mode] = useState<'SINGLE' | 'BATCH'>('SINGLE');
  const [wf2Slug, setWf2Slug] = useState<string>(companies[0]?.slug || 'cursor');
  const [wf2BatchText, setWf2BatchText] = useState<string>('');
  const [wf2Dims, setWf2Dims] = useState<string[]>([
    '定价分层与商业化变现',
    'SOC2/ISO 合规与安全信任',
  ]);
  const [wf2Url, setWf2Url] = useState('');
  const [batchIngesting, setBatchIngesting] = useState(false);

  const parsedBatchPreview = React.useMemo(() => {
    const names = parseCompanyNameBatch(wf2BatchText, 20);
    if (names.length === 0) return [];
    return resolveCompanyTargets(
      names,
      companies.map((c) => ({
        slug: c.slug,
        name: c.name,
        country: c.country,
        subSector: c.subSector,
      })),
    );
  }, [wf2BatchText, companies]);

  // WF-03 state
  const [wf3Topic, setWf3Topic] = useState('AI 推理芯片 ASIC、具身智能与 AI Coding Agent');
  const [wf3Domain, setWf3Domain] = useState<string>('ALL');

  // WF-04 state
  const [wf4Slug, setWf4Slug] = useState<string>('cursor');
  const [wf4Angle, setWf4Angle] = useState('核心产品壁垒、分层定价演进与对中国开发工具团队的启示');

  const loadRuns = async () => {
    const resp = await apiFetch('/api/workflows/runs');
    if (resp.ok) {
      const data = await resp.json();
      const list = (data.runs || []) as WorkflowRunRecord[];
      setRuns(list);
      if (!activeRun && list.length > 0) {
        setActiveRun(list[0]);
      }
    }
  };

  const loadWf7Diagnostics = async () => {
    try {
      const r = await apiFetch('/api/admin/global-hardtech/diagnostics');
      if (r.ok) {
        const d = await r.json();
        if (d?.coverageGraph) {
          setWf7Diag({
            coverageGraph: d.coverageGraph,
            rootCauses: Array.isArray(d.rootCauses) ? d.rootCauses : [],
            exclusionLedgerCount: Number(d.exclusionLedgerCount ?? 33),
            feedChannels: Array.isArray(d.feedChannels) ? d.feedChannels : [],
            benchmarkCatalogCounts: d.benchmarkCatalogCounts,
            registryVerificationMatrix: Array.isArray(d.registryVerificationMatrix)
              ? d.registryVerificationMatrix
              : [],
            lastHarvest: d.lastHarvest ?? null,
          });
        }
      }
    } catch {
      // ignore optional diagnostics fetch error
    }
  };

  useEffect(() => {
    void loadRuns();
    void loadWf7Diagnostics();
    apiFetch('/api/admin/channels/cn-zero2ipo-diagnostics')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setWf6Diag({
            zero2ipoVcCount: d.zero2ipoVcCount ?? 50,
            rootCauses: d.rootCauses ?? [],
            activeChannels: Array.isArray(d.channels) ? d.channels.length : 6,
          });
        }
      })
      .catch(() => null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeRun || activeRun.steps.length === 0) {
      setSelectedNodeIdx(0);
      return;
    }
    const blockerIdx = activeRun.steps.findIndex(
      (s) => s.status === 'FAILED' || s.status === 'WARN',
    );
    setSelectedNodeIdx(blockerIdx >= 0 ? blockerIdx : activeRun.steps.length - 1);
  }, [activeRun?.id]);

  const toggleFocusDim = (dim: string) => {
    setWf2Dims((prev) => (prev.includes(dim) ? prev.filter((d) => d !== dim) : [...prev, dim]));
  };

  const handleExecuteWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setRunning(true);

    let payload: Record<string, unknown> = { kind: selectedKind };
    if (selectedKind === 'GLOBAL_6REGION_HARDTECH_HARVEST') {
      payload = {
        kind: selectedKind,
        regions: wf7Regions.length > 0 ? wf7Regions : ['CN', 'US', 'EU', 'JP', 'KR', 'IL'],
        includeLiveFeeds: wf7IncludeLiveFeeds,
      };
    } else if (selectedKind === 'CN_ZERO2IPO_MEDIA_HARVEST') {
      payload = {
        kind: selectedKind,
        platforms: wf6Channels,
        minYear: wf6MinYear,
        customPostsText: wf6CustomText.trim() || undefined,
      };
    } else if (selectedKind === 'VC_HARDTECH_HARVEST') {
      const countries =
        wf5CountryMode === 'US' ? ['US'] : wf5CountryMode === 'CN' ? ['CN'] : ['US', 'CN'];
      payload = {
        kind: selectedKind,
        countries,
        vcIds: wf5SelectedVcs,
        strictPreSeriesC: wf5StrictPreC,
        hardTechDirectionFilter: wf5Direction,
        maxCount: wf5MaxCount,
      };
    } else if (selectedKind === 'AI_EARLY_STAGE_HARVEST') {
      payload = {
        kind: selectedKind,
        aiCategory: wf0AiCategory,
        roundFilter: wf0Round,
        countryFilter: wf0Country,
        sectorFilter: wf0Sector.trim() || undefined,
      };
    } else if (selectedKind === 'SECTOR_STAGE_COLLECTION') {
      payload = {
        kind: selectedKind,
        macroDomain: wf1Domain,
        stage: wf1Stage,
        topic: wf1Topic,
        liveVerifyTopN: wf1LiveTopN,
      };
    } else if (selectedKind === 'COMPANY_COLLECTION') {
      if (wf2Mode === 'BATCH') {
        const parsed = parseCompanyNameBatch(wf2BatchText, 20);
        if (parsed.length === 0) {
          setErrorMsg('请先粘贴至少 1 个公司名称（支持换行、逗号、顿号或编号列表分隔）');
          setRunning(false);
          return;
        }
        payload = {
          kind: selectedKind,
          mode: 'BATCH',
          batchNamesText: wf2BatchText,
          companyNames: parsed,
          focusDimensions: wf2Dims,
        };
      } else {
        payload = {
          kind: selectedKind,
          mode: 'SINGLE',
          companySlug: wf2Slug,
          focusDimensions: wf2Dims,
          targetUrl: wf2Url.trim() || undefined,
        };
      }
    } else if (selectedKind === 'TECH_RAG_KB') {
      payload = {
        kind: selectedKind,
        techTopic: wf3Topic,
        macroDomain: wf3Domain,
      };
    } else if (selectedKind === 'COMPANY_DEEP_RESEARCH') {
      payload = {
        kind: selectedKind,
        companySlug: wf4Slug,
        researchAngle: wf4Angle,
      };
    }

    try {
      const resp = await apiFetch('/api/workflows/run', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '工作流执行失败');
        return;
      }
      const created = data.run as WorkflowRunRecord;
      setRuns((prev) => [created, ...prev]);
      setActiveRun(created);
      setRepairNotice(null);
      if (
        selectedKind === 'GLOBAL_6REGION_HARDTECH_HARVEST' ||
        selectedKind === 'CN_ZERO2IPO_MEDIA_HARVEST' ||
        selectedKind === 'VC_HARDTECH_HARVEST' ||
        selectedKind === 'AI_EARLY_STAGE_HARVEST' ||
        (selectedKind === 'COMPANY_COLLECTION' && wf2Mode === 'BATCH')
      ) {
        await onDataUpdated();
        if (selectedKind === 'GLOBAL_6REGION_HARDTECH_HARVEST') {
          await loadWf7Diagnostics();
        }
      }
    } catch {
      setErrorMsg('工作流请求中断，请检查网络或服务端状态。');
    } finally {
      setRunning(false);
    }
  };

  const handleRepairActiveRun = async () => {
    if (!activeRun || repairing) return;
    setRepairing(true);
    setErrorMsg(null);
    setRepairNotice(null);
    try {
      const res = await workflowsApi.repairRun(activeRun.id);
      setActiveRun(res.run);
      setRuns((prev) => prev.map((item) => (item.id === res.run.id ? res.run : item)));
      setRepairNotice(
        res.report ||
          res.run.repairActionLog ||
          '系统自检完成，已自动修复卡点并重新亮灯交付。',
      );
      await onDataUpdated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '自动修复执行失败');
    } finally {
      setRepairing(false);
    }
  };

  const handleApplyTaxonomyOverride = async (
    slug: string,
    macroDomain: string,
    subSector: string,
    rationale: string,
  ) => {
    try {
      await techRagApi.applyTaxonomyOverride(slug, macroDomain, subSector, rationale);
      setAppliedOverrides((prev) => ({ ...prev, [slug]: true }));
      await onDataUpdated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '分类复核应用失败');
    }
  };

  const handleIngestCandidate = async (cand: CollectionCandidate, key: string) => {
    const resp = await apiFetch('/api/collect/structured', {
      method: 'POST',
      body: JSON.stringify({
        companySlug: cand.companySlug,
        recordKind: cand.recordKind,
        claimType: cand.claimType,
        signalType: cand.signalType,
        sourceClass: 'NEWSROOM',
        title: cand.title,
        text: cand.text,
        quoteVerbatim: cand.quoteVerbatim,
        sourceUrl: cand.sourceUrl,
        confidence: cand.confidence,
      }),
    });
    if (resp.ok) {
      setCommittedKeys((prev) => ({ ...prev, [key]: true }));
      await onDataUpdated();
    }
  };

  const handleBatchIngestAll = async (
    items: Array<{ cand: CollectionCandidate; key: string }>,
  ) => {
    if (batchIngesting || items.length === 0) return;
    setBatchIngesting(true);
    setErrorMsg(null);
    let succeeded = 0;
    try {
      for (const { cand, key } of items) {
        if (committedKeys[key] || cand.isDuplicate) continue;
        const resp = await apiFetch('/api/collect/structured', {
          method: 'POST',
          body: JSON.stringify({
            companySlug: cand.companySlug,
            recordKind: cand.recordKind,
            claimType: cand.claimType,
            signalType: cand.signalType,
            sourceClass: 'NEWSROOM',
            title: cand.title,
            text: cand.text,
            quoteVerbatim: cand.quoteVerbatim,
            sourceUrl: cand.sourceUrl,
            confidence: cand.confidence,
          }),
        });
        if (resp.ok) {
          succeeded += 1;
          setCommittedKeys((prev) => ({ ...prev, [key]: true }));
        }
      }
      if (succeeded > 0) {
        await onDataUpdated();
      }
    } finally {
      setBatchIngesting(false);
    }
  };

  // Extract typed sections from activeRun.resultPayload
  const synthesis = (activeRun?.resultPayload?.synthesis as ResearchSynthesis | null) ?? null;
  const ragHits = (activeRun?.resultPayload?.hits as RetrievalHit[] | undefined) ?? [];
  const directCandidates =
    (activeRun?.resultPayload?.candidates as CollectionCandidate[] | undefined) ?? [];
  const batchCollected =
    (activeRun?.resultPayload?.collectedCandidates as
      | Array<{
          companySlug: string;
          companyName: string;
          candidates: CollectionCandidate[];
          collectionMode?: 'LIVE_WEB' | 'LOCAL_FALLBACK';
          error?: string;
        }>
      | undefined) ?? [];
  const batchCompanyMatrix =
    (activeRun?.resultPayload?.batchCompanyMatrix as
      | Array<{
          companySlug: string;
          companyName: string;
          rawInput: string;
          country: string;
          matchKind: 'EXISTING_CORPUS' | 'EARLY_CATALOG_SEED' | 'NEW_EXTERNAL';
          newlyCreated: boolean;
          candidateCount: number;
          duplicateCount: number;
          groundingSourceCount: number;
          collectionMode: 'LIVE_WEB' | 'LOCAL_FALLBACK';
          status: 'READY' | 'FALLBACK';
          note?: string;
        }>
      | undefined) ?? [];
  const gapTargets =
    (activeRun?.resultPayload?.gapTargets as
      | Array<{
          slug: string;
          name: string;
          subSector: string;
          bmCoveragePct: number;
          missingModules: string[];
          fundingRound: string;
        }>
      | undefined) ?? [];
  const vcSourceTelemetry =
    (activeRun?.resultPayload?.vcSourceTelemetry as VcSourceTelemetry[] | undefined) ?? [];
  const vcHarvestStats =
    (activeRun?.resultPayload?.vcHarvestStats as
      | {
          totalRaw: number;
          mergedUnique: number;
          usCount: number;
          cnCount: number;
          multiVcOverlapCount: number;
          addedCount?: number;
          totalCompaniesAfter?: number;
          rebuildMs?: number;
          byDirection?: Record<string, number>;
        }
      | undefined) ?? null;
  const ingestedPreview =
    (activeRun?.resultPayload?.ingestedPreview as
      | Array<{
          slug: string;
          name: string;
          country: string;
          fundingRound?: string;
          round?: string;
          aiCategory: AiCategory;
          subSector?: string;
          sector?: string;
          investors?: string[];
        }>
      | undefined) ?? [];

  type RawTaxonomyMismatch = {
    companySlug: string;
    companyName: string;
    country?: string;
    aiCategory?: AiCategory;
    capabilityLevel?: string;
    progressLabelZh?: string;
    currentMacroDomain?: string;
    currentSubSector?: string;
    recommendedMacroDomain?: string;
    recommendedSubSector?: string;
    confidencePct?: number;
    rationale?: string;
    taxonomyReview?: CompanyTechAssessment['taxonomyReview'];
  };

  const rawTaxonomyMismatches =
    (activeRun?.resultPayload?.taxonomyMismatches as RawTaxonomyMismatch[] | undefined) ?? [];
  const taxonomyMismatches = rawTaxonomyMismatches
    .filter((item) => Boolean(item && item.companySlug))
    .map((item) => ({
      companySlug: item.companySlug,
      companyName: item.companyName || item.companySlug,
      capabilityLevel: item.capabilityLevel || 'L2',
      progressLabelZh: item.progressLabelZh || (item.aiCategory === 'AI_HARDWARE' ? 'AI 硬件' : '技术复核'),
      confidencePct: item.taxonomyReview?.confidencePct ?? item.confidencePct ?? 82,
      currentMacroDomain: item.taxonomyReview?.currentMacroDomain ?? item.currentMacroDomain ?? '未归类',
      currentSubSector: item.taxonomyReview?.currentSubSector ?? item.currentSubSector ?? '待复核',
      recommendedMacroDomain:
        item.taxonomyReview?.recommendedMacroDomain ?? item.recommendedMacroDomain ?? 'AI 基础设施与基础模型',
      recommendedSubSector:
        item.taxonomyReview?.recommendedSubSector ?? item.recommendedSubSector ?? '推理云、算力调度与集群运维',
      rationale: item.taxonomyReview?.rationale ?? item.rationale ?? '技术 RAG 知识库推荐归类',
    }));

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] space-y-2">
        <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
          {t(
            'Inkstone 自动化研究与采集编排引擎 · 7 类标准研究与全球 6 区域 × 300 机构硬科技采集工作流',
            'Inkstone Workflow Orchestrator · 7 Automated Research & Global 6-Region Hard-Tech Pipelines',
          )}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
          {t('自动化工作流编排中心', 'Automated Workflow Orchestration Hub')}
        </h1>
        <p className="text-sm text-[#555555] max-w-3xl">
          {t(
            '直连全球中美欧日韩以色列 300 家硬科技机构图谱与底层统一知识库：一键运行 WF-07 跨区域实时采集与 33 项 IPO/并购过闸，亦支持中美 VC 批采、单/批量定向补采与深度研究。',
            'Connected to 300 global hard-tech institutions across CN/US/EU/JP/KR/IL: run WF-07 for multi-region harvesting with a 33-entity exit gate, plus VC batch harvests & Deep Research.',
          )}
        </p>
      </div>

      {/* 6 Workflow Kind Cards (Balanced 3x2 Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {WORKFLOW_CARDS.map((card) => {
          const active = selectedKind === card.kind;
          return (
            <button
              key={card.kind}
              type="button"
              onClick={() => {
                setSelectedKind(card.kind);
                setErrorMsg(null);
              }}
              className={`text-left p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-2.5 ${
                active
                  ? 'bg-[#131327] text-white border-[#131327] border-t-[3px] border-t-[#e3120b]'
                  : 'bg-[#f7f5f0] text-[#121212] border-[#dcd8cf] hover:border-[#121212]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-data text-xs font-bold ${
                    active ? 'text-[#ff8d88]' : 'text-[#e3120b]'
                  }`}
                >
                  {card.code}
                </span>
                <span className={active ? 'text-white/80' : 'text-[#6f6f6f]'}>{card.icon}</span>
              </div>
              <div>
                <h2 className="font-editorial text-[17px] font-bold leading-snug">{card.title}</h2>
                <p
                  className={`text-xs leading-relaxed mt-1.5 ${
                    active ? 'text-white/75' : 'text-[#555555]'
                  }`}
                >
                  {card.desc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Layout: Left 5 cols Config & History / Right 7 cols Execution Trace & Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-6">
          {/* Parameter Form */}
          <form
            onSubmit={handleExecuteWorkflow}
            className="p-6 border border-[#121212] bg-white space-y-4"
          >
            <div className="pb-2.5 border-b border-[#dcd8cf]">
              <h2 className="font-editorial text-xl font-bold text-[#121212]">
                {WORKFLOW_CARDS.find((c) => c.kind === selectedKind)?.title}
              </h2>
            </div>

            {selectedKind === 'GLOBAL_6REGION_HARDTECH_HARVEST' && (
              <div className="space-y-4" data-testid="wf7-config-panel">
                {/* Live 6-Region x 300-Institution Coverage Matrix */}
                {wf7Diag && (
                  <div className="p-3.5 bg-[#f6f7f9] border border-[#dce0e6] space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#dce0e6]">
                      <div>
                        <p className="text-[11px] font-bold tracking-wider uppercase text-[#e3120b]">
                          全球 300 机构双向覆盖图谱（实时审计）
                        </p>
                        <p className="font-data text-lg font-bold text-[#0b0d12] mt-0.5">
                          {wf7Diag.coverageGraph.coveredInstitutions} / {wf7Diag.coverageGraph.totalInstitutions} 家机构已命中（{wf7Diag.coverageGraph.coveragePct}%）
                        </p>
                      </div>
                      <div className="text-right font-data text-[11px] text-[#555d6d]">
                        <div>活跃硬科技标的：{wf7Diag.coverageGraph.totalHardTechProjects} 家</div>
                        <div>退出/破产过闸台账：{wf7Diag.exclusionLedgerCount} 项</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {wf7Diag.coverageGraph.byRegion.map((reg) => (
                        <div
                          key={reg.region}
                          className="p-2 bg-white border border-[#dce0e6] text-[11px] space-y-0.5"
                        >
                          <div className="flex items-center justify-between font-bold text-[#0b0d12]">
                            <span>
                              {reg.flag} {reg.labelZh}
                            </span>
                            <span className="font-data text-[#0f6e6a]">{reg.coveragePct}%</span>
                          </div>
                          <div className="font-data text-[#555d6d]">
                            机构 {reg.coveredInstitutions}/{reg.totalInstitutions} · 项目 {reg.projectCount}
                          </div>
                        </div>
                      ))}
                    </div>

                    {wf7Diag.benchmarkCatalogCounts && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-[#dce0e6] text-[11px] font-data text-[#0b0d12]">
                        <span>
                          PDF 对齐基准清单：<strong>{wf7Diag.benchmarkCatalogCounts.total} 家</strong>（主清单 {wf7Diag.benchmarkCatalogCounts.main} + 补充 {wf7Diag.benchmarkCatalogCounts.supplementary}）
                        </span>
                        <span className="text-[#0f6e6a] font-bold">
                          8 国工商注册核验协议已挂载
                        </span>
                      </div>
                    )}

                    <p className="text-[11px] text-[#555d6d] leading-relaxed">
                      {wf7Diag.coverageGraph.registryBoundaryNoteZh}
                    </p>

                    {wf7Diag.registryVerificationMatrix &&
                      wf7Diag.registryVerificationMatrix.length > 0 && (
                        <details className="bg-white border border-[#dce0e6] p-2.5 text-[11px]">
                          <summary className="font-bold text-[#0b0d12] cursor-pointer">
                            查看 8 国企业工商注册与融资核验通道矩阵（{wf7Diag.registryVerificationMatrix.length} 国）
                          </summary>
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {wf7Diag.registryVerificationMatrix.map((reg) => (
                              <div
                                key={reg.countryCode}
                                className="p-2 bg-[#f8f9fb] border border-[#e6e9ef] space-y-0.5"
                              >
                                <div className="flex items-center justify-between gap-1 font-bold text-[#0b0d12]">
                                  <span>
                                    {reg.countryZh} · {reg.registrySystem}
                                  </span>
                                  <span className="font-data text-[10px] text-[#0f6e6a] shrink-0">
                                    股东披露：{reg.disclosesLabelZh}
                                  </span>
                                </div>
                                <div className="text-[#555d6d]">{reg.auditConclusionZh}</div>
                              </div>
                            ))}
                          </div>
                        </details>
                      )}
                  </div>
                )}

                {/* Region selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#121212]">选择目标采集区域（6 大硬科技核心区）</span>
                    <button
                      type="button"
                      onClick={() => setWf7Regions(['CN', 'US', 'EU', 'JP', 'KR', 'IL'])}
                      className="text-[11px] text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                    >
                      全选 6 区
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {(
                      [
                        { id: 'CN', label: '🇨🇳 中国 (Top50)' },
                        { id: 'US', label: '🇺🇸 美国 (Top50)' },
                        { id: 'EU', label: '🇪🇺 欧洲 (Top50)' },
                        { id: 'JP', label: '🇯🇵 日本 (Top50)' },
                        { id: 'KR', label: '🇰🇷 韩国 (Top50)' },
                        { id: 'IL', label: '🇮🇱 以色列 (Top50)' },
                      ] as Array<{ id: GlobalHardTechRegion; label: string }>
                    ).map((reg) => {
                      const checked = wf7Regions.includes(reg.id);
                      return (
                        <label
                          key={reg.id}
                          className={`flex items-center gap-2 px-2.5 py-2 border cursor-pointer ${
                            checked
                              ? 'bg-[#f6f7f9] border-[#0b0d12] font-semibold text-[#0b0d12]'
                              : 'bg-white border-[#dce0e6] text-[#6a7384]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setWf7Regions((prev) =>
                                prev.includes(reg.id)
                                  ? prev.filter((x) => x !== reg.id)
                                  : [...prev, reg.id],
                              )
                            }
                            className="accent-[#e3120b]"
                          />
                          <span>{reg.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wf7IncludeLiveFeeds}
                    onChange={(e) => setWf7IncludeLiveFeeds(e.target.checked)}
                    className="accent-[#e3120b]"
                  />
                  <span>同时联网拉取 7 条多区域硬科技 RSS（Tech.eu / EU-Startups / CTech / 日韩新闻 / 36Kr）</span>
                </label>

                {wf7Diag && wf7Diag.rootCauses.length > 0 && (
                  <details className="border border-[#dce0e6] bg-[#fafbfc] p-3 text-xs">
                    <summary className="font-bold text-[#0b0d12] cursor-pointer">
                      查看 6 大底层采集盲区根因诊断与跨越式升级对照（已全部落盘）
                    </summary>
                    <div className="mt-2.5 space-y-2">
                      {wf7Diag.rootCauses.map((rc) => (
                        <div key={rc.id} className="p-2 bg-white border border-[#e6e9ef] space-y-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0b0d12]">{rc.titleZh}</span>
                            <span className="font-data text-[10.5px] font-bold text-[#0f6e6a] shrink-0">
                              {rc.impactMetric}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#555d6d]">{rc.upgradedCapabilityZh}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            )}

            {selectedKind === 'CN_ZERO2IPO_MEDIA_HARVEST' && (
              <div className="space-y-4" data-testid="wf6-config-panel">
                <div className="p-3 bg-[#fff9e6] border border-[#e0b84c] text-xs space-y-1.5">
                  <p className="font-bold text-[#7a5200]">
                    清科 Top{wf6Diag?.zero2ipoVcCount ?? 50} 中国 VC 与中文自媒体渠道诊断（已修复接入底层自动化）
                  </p>
                  <p className="text-[#5e4200] leading-relaxed">
                    原采集链路仅覆盖海外英文官网及 3 家中资站，缺失公众号、小红书、视频号反爬镜像与中文实体抽取。现已内置 50 家清科机构别名词典与多渠道 RSS/镜像抓取引擎，实时抽取融资项目并合并合投机构。
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#121212] block">启用中文自媒体与创投采集渠道</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      { id: 'WECHAT_MP', label: '投融资公众号 / 订阅号' },
                      { id: 'XIAOHONGSHU', label: '小红书创业与融资笔记' },
                      { id: 'WECHAT_CHANNELS', label: '微信视频号 / 机构路演' },
                      { id: 'CN_VC_MEDIA', label: '清科 Top50 官微与创投媒体' },
                    ].map((ch) => {
                      const checked = wf6Channels.includes(ch.id);
                      return (
                        <label
                          key={ch.id}
                          className={`flex items-center gap-2 px-2.5 py-2 border cursor-pointer ${
                            checked
                              ? 'bg-[#faf9f6] border-[#121212] font-semibold text-[#121212]'
                              : 'bg-white border-[#dcd8cf] text-[#6f6f6f]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setWf6Channels((prev) =>
                                prev.includes(ch.id)
                                  ? prev.filter((x) => x !== ch.id)
                                  : [...prev, ch.id],
                              )
                            }
                            className="accent-[#e3120b]"
                          />
                          <span>{ch.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>时间窗口过滤</span>
                  <select
                    value={wf6MinYear}
                    onChange={(e) => setWf6MinYear(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    <option value={2026}>2026 年以来最新融资快讯（推荐）</option>
                    <option value={2025}>2025–2026 近两年项目</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>粘贴公众号 / 小红书 / 视频号原始快讯（选填，自动抽取入库）</span>
                  <textarea
                    rows={3}
                    value={wf6CustomText}
                    onChange={(e) => setWf6CustomText(e.target.value)}
                    placeholder="选填：粘贴任意清科 Top50 机构公众号文章、小红书融资帖或视频号字幕，工作流将自动识别公司、轮次、金额与投资机构并入库..."
                    className="w-full px-3 py-2 text-xs font-normal border border-[#cccccc] bg-white"
                  />
                </label>
              </div>
            )}

            {selectedKind === 'VC_HARDTECH_HARVEST' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>采集国家范围</span>
                    <select
                      value={wf5CountryMode}
                      onChange={(e) => setWf5CountryMode(e.target.value as 'US_CN' | 'US' | 'CN')}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="US_CN">🇺🇸 + 🇨🇳 中美两国联合采集（推荐）</option>
                      <option value="US">🇺🇸 仅美国早期硬科技项目</option>
                      <option value="CN">🇨🇳 仅中国早期硬科技项目</option>
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>目标采集规模上限</span>
                    <select
                      value={wf5MaxCount}
                      onChange={(e) => setWf5MaxCount(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value={1500}>1,500 家（极速全量）</option>
                      <option value={2200}>2,200 家（中美主力推荐）</option>
                      <option value={3000}>3,000 家（最大配额）</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>硬科技细分方向筛选（10 大赛道）</span>
                  <select
                    value={wf5Direction}
                    onChange={(e) => setWf5Direction(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    {HARD_TECH_DIRECTION_OPTIONS.map((dir) => (
                      <option key={dir} value={dir}>
                        {dir === 'ALL' ? '全部 10 大硬科技方向（芯片/具身/航天/核聚变/新材料/量子/生物计算等）' : dir}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#121212]">
                      已选顶级 VC 机构源（{wf5SelectedVcs.length}/{VC_SOURCE_REGISTRY.length}）
                    </span>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setWf5SelectedVcs(VC_SOURCE_REGISTRY.map((v) => v.id))}
                        className="text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                      >
                        全选 13 家
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setWf5SelectedVcs(
                            VC_SOURCE_REGISTRY.filter((v) => v.region !== 'CN').map((v) => v.id),
                          )
                        }
                        className="text-[#555555] hover:text-[#121212] cursor-pointer"
                      >
                        仅美资
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setWf5SelectedVcs(
                            VC_SOURCE_REGISTRY.filter((v) => v.region !== 'US').map((v) => v.id),
                          )
                        }
                        className="text-[#555555] hover:text-[#121212] cursor-pointer"
                      >
                        仅中资
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-[168px] overflow-y-auto p-2 bg-[#f7f5f0] border border-[#dcd8cf]">
                    {VC_SOURCE_REGISTRY.map((vc) => {
                      const checked = wf5SelectedVcs.includes(vc.id);
                      return (
                        <label
                          key={vc.id}
                          className={`flex items-center gap-1.5 px-2 py-1 text-[11px] border cursor-pointer ${
                            checked
                              ? 'bg-white border-[#121212] text-[#121212] font-semibold'
                              : 'bg-transparent border-transparent text-[#6f6f6f]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setWf5SelectedVcs((prev) =>
                                prev.includes(vc.id)
                                  ? prev.filter((id) => id !== vc.id)
                                  : [...prev, vc.id],
                              )
                            }
                            className="accent-[#e3120b]"
                          />
                          <span className="truncate">
                            {vc.region === 'CN' ? '🇨🇳' : vc.region === 'US' ? '🇺🇸' : '🌐'}{' '}
                            {vc.nameZh.split(' (')[0]}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#121212] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wf5StrictPreC}
                    onChange={(e) => setWf5StrictPreC(e.target.checked)}
                    className="accent-[#e3120b]"
                  />
                  <span>严格限定 C 轮前早期项目（自动排除 IPO / 已收购 / Growth / C 轮+ 及大团队）</span>
                </label>

                <p className="text-[11.5px] text-[#0f6e6a] bg-[#ebf5f4] px-3 py-2 border-l-2 border-[#0f6e6a]">
                  实时并发请求 13 家顶级 VC 官网组合接口，自动提取真实项目、识别多机构合投背书、持久化写入 data/vc-hardtech-harvest.json 并同步刷新知识树与 Hybrid RAG 索引。
                </p>
              </>
            )}

            {selectedKind === 'AI_EARLY_STAGE_HARVEST' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>{t('AI 软硬件品类', 'AI Category')}</span>
                    <select
                      value={wf0AiCategory}
                      onChange={(e) => setWf0AiCategory(e.target.value as AiCategory | 'ALL')}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="ALL">{t('全部（AI 硬件 + AI 软件 + 软硬一体）', 'All (Hardware + Software + Hybrid)')}</option>
                      <option value="AI_HARDWARE">{t('AI 硬件（芯片 / 具身 / 光互联 / 端侧）', 'AI Hardware')}</option>
                      <option value="AI_SOFTWARE">{t('AI 软件（模型 / Coding / 行业垂直）', 'AI Software')}</option>
                      <option value="HYBRID">{t('软硬一体（机器人 / 工业视觉）', 'AI Hybrid')}</option>
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>{t('早期融资轮次', 'Early-Stage Round')}</span>
                    <select
                      value={wf0Round}
                      onChange={(e) => setWf0Round(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="ALL">{t('全部早期轮次 (Pre-Seed ~ B轮)', 'All Early Rounds')}</option>
                      <option value="Pre-Seed">Pre-Seed</option>
                      <option value="Seed">Seed</option>
                      <option value="Series A">A 轮</option>
                      <option value="Series B">B 轮</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>{t('国家 / 地区', 'Country / Region')}</span>
                    <select
                      value={wf0Country}
                      onChange={(e) => setWf0Country(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="ALL">{t('全球 14 国全采', 'All 14 Countries')}</option>
                      {Object.entries(COUNTRY_LABELS).map(([code, labels]) => (
                        <option key={code} value={code}>
                          {getCountryFlag(code)} {code} · {labels.zh}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>{t('行业关键字过滤（支持 ai4s/ai4m 等缩写）', 'Industry Keyword (e.g. ai4s/ai4m)')}</span>
                    <input
                      type="text"
                      value={wf0Sector}
                      onChange={(e) => setWf0Sector(e.target.value)}
                      placeholder={t('例如：ai4s/ai4m、芯片、机器人、医疗', 'e.g. ai4s/ai4m, Silicon, Robotics')}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc]"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-[#6f6f6f] font-semibold">快捷赛道预设：</span>
                  {[
                    { label: 'ai4s/ai4m', value: 'ai4s/ai4m' },
                    { label: '芯片/光互联', value: '芯片/光互联' },
                    { label: '具身机器人', value: '具身机器人' },
                    { label: 'Coding/Agent', value: 'coding/agent' },
                    { label: '全部全采', value: '' },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setWf0Sector(preset.value)}
                      className={`px-2 py-0.5 border font-semibold transition-colors cursor-pointer ${
                        wf0Sector === preset.value
                          ? 'bg-[#131327] text-white border-[#131327]'
                          : 'bg-[#f7f5f0] text-[#3f3f3f] border-[#dcd8cf] hover:border-[#121212]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <p className="text-[11.5px] text-[#0f6e6a] bg-[#ebf5f4] px-3 py-2 border-l-2 border-[#0f6e6a]">
                  {t(
                    '执行后将自动去重写入持久化语料库（data/runtime-state.json），重建知识树与 RAG 索引，并为每家新项目生成 8 段未核对初版尽调报告。',
                    'Automatically deduplicates and persists newly harvested startups into runtime-state.json, rebuilds Knowledge Tree & RAG, and generates 8-section Draft DD reports.',
                  )}
                </p>
              </>
            )}

            {selectedKind === 'SECTOR_STAGE_COLLECTION' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>目标宏观赛道</span>
                    <select
                      value={wf1Domain}
                      onChange={(e) => setWf1Domain(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="ALL">全部 5 大宏观域</option>
                      {domains.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name} ({d.companyCount})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1 text-xs font-bold text-[#121212]">
                    <span>目标融资阶段</span>
                    <select
                      value={wf1Stage}
                      onChange={(e) => setWf1Stage(e.target.value as FundingStageBucket | 'ALL')}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                    >
                      <option value="ALL">全部融资阶段</option>
                      {(Object.keys(FUNDING_STAGE_LABELS) as FundingStageBucket[]).map((st) => (
                        <option key={st} value={st}>
                          {FUNDING_STAGE_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>采集关注重点</span>
                  <input
                    type="text"
                    value={wf1Topic}
                    onChange={(e) => setWf1Topic(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>自动联网补采标的数量</span>
                  <select
                    value={wf1LiveTopN}
                    onChange={(e) => setWf1LiveTopN(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    <option value={0}>0 家（快速扫描赛道×阶段缺口并生成批采工单）</option>
                    <option value={1}>1 家（扫描缺口 + 对最缺口标的执行 Gemini 联网核验）</option>
                    <option value={2}>2 家（扫描缺口 + 对前 2 家标的执行 Gemini 联网核验）</option>
                  </select>
                </label>
              </>
            )}

            {selectedKind === 'COMPANY_COLLECTION' && (
              <>
                {/* Mode Toggle: Single Company vs Multi-Company Batch Paste */}
                <div className="grid grid-cols-2 border border-[#121212] text-xs font-bold">
                  <button
                    type="button"
                    data-testid="wf2-mode-single"
                    onClick={() => {
                      setWf2Mode('SINGLE');
                      setErrorMsg(null);
                    }}
                    className={`py-2 transition-colors cursor-pointer ${
                      wf2Mode === 'SINGLE'
                        ? 'bg-[#131327] text-white'
                        : 'bg-[#f7f5f0] text-[#3f3f3f] hover:text-[#121212]'
                    }`}
                  >
                    单公司模式
                  </button>
                  <button
                    type="button"
                    data-testid="wf2-mode-batch"
                    onClick={() => {
                      setWf2Mode('BATCH');
                      setErrorMsg(null);
                    }}
                    className={`py-2 border-l border-[#121212] transition-colors cursor-pointer ${
                      wf2Mode === 'BATCH'
                        ? 'bg-[#e3120b] text-white'
                        : 'bg-[#f7f5f0] text-[#3f3f3f] hover:text-[#121212]'
                    }`}
                  >
                    批量贴入多公司（最多20家）
                  </button>
                </div>

                {wf2Mode === 'SINGLE' ? (
                  <>
                    <label className="block space-y-1 text-xs font-bold text-[#121212]">
                      <span>目标公司</span>
                      <select
                        value={wf2Slug}
                        onChange={(e) => setWf2Slug(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                      >
                        {dropdownCompanies.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {formatCompanyDisplayName(c.name, c.country, c.slug)} ({c.subSector} · BM {c.bmCoveragePct}%)
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1 text-xs font-bold text-[#121212]">
                      <span>指定公开页面 URL（选填，自动做安全域名校验）</span>
                      <input
                        type="url"
                        value={wf2Url}
                        onChange={(e) => setWf2Url(e.target.value)}
                        placeholder="https://example.com/pricing"
                        className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc]"
                      />
                    </label>
                  </>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="wf2-batch-names"
                        className="text-xs font-bold text-[#121212]"
                      >
                        粘贴多家公司名称（每行一个，或用逗号/顿号/分号分隔）
                      </label>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() =>
                            setWf2BatchText('Cursor\nModal\n宇树科技\nPerplexity AI')
                          }
                          className="text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                        >
                          填入示例 4 家
                        </button>
                        {wf2BatchText.trim() && (
                          <button
                            type="button"
                            onClick={() => setWf2BatchText('')}
                            className="text-[#6f6f6f] hover:text-[#e3120b] cursor-pointer"
                          >
                            清空
                          </button>
                        )}
                      </div>
                    </div>

                    <textarea
                      id="wf2-batch-names"
                      data-testid="wf2-batch-textarea"
                      rows={5}
                      value={wf2BatchText}
                      onChange={(e) => setWf2BatchText(e.target.value)}
                      placeholder={'支持直接从表格或名单整段粘贴，例如：\n1. Cursor\n2. Modal\n3. 宇树科技、深度求索\n4. Perplexity AI'}
                      className="w-full px-3 py-2 text-sm font-normal border border-[#121212] bg-white leading-relaxed focus:outline-none focus:ring-1 focus:ring-[#e3120b]"
                    />

                    {/* Real-time Parsed Companies Preview */}
                    <div
                      data-testid="wf2-batch-preview"
                      className="p-2.5 bg-[#f7f5f0] border border-[#dcd8cf] space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#121212]">
                          实时识别：{parsedBatchPreview.length} / 20 家公司
                        </span>
                        <span className="text-[#6f6f6f]">
                          库内已有{' '}
                          <strong className="text-[#0f6e6a]">
                            {parsedBatchPreview.filter((x) => x.kind === 'EXISTING_CORPUS').length}
                          </strong>{' '}
                          · 自动建档{' '}
                          <strong className="text-[#b45f06]">
                            {parsedBatchPreview.filter((x) => x.kind !== 'EXISTING_CORPUS').length}
                          </strong>
                        </span>
                      </div>

                      {parsedBatchPreview.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-h-[96px] overflow-y-auto pt-0.5">
                          {parsedBatchPreview.map((item) => {
                            const inDb = item.kind === 'EXISTING_CORPUS';
                            return (
                              <span
                                key={item.slug}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] border ${
                                  inDb
                                    ? 'bg-[#ebf5f4] border-[#0f6e6a]/40 text-[#0c4f4c]'
                                    : 'bg-[#fff7e6] border-[#d97706]/50 text-[#92400e]'
                                }`}
                              >
                                <span className="font-semibold">
                                  {getCountryFlag(item.country)} {item.matchedCompanyName}
                                </span>
                                <span className="font-data text-[10px] opacity-80">
                                  {inDb ? '库内' : '新建'}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#6f6f6f]">
                          粘贴公司名单后将自动去重并识别库内已有项目，库外新公司会自动生成 8 段未核对尽调档案并同步采集。
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#121212]">重点采集维度</span>
                  <div className="flex flex-wrap gap-1.5">
                    {FOCUS_DIMENSION_OPTIONS.map((dim) => {
                      const on = wf2Dims.includes(dim);
                      return (
                        <button
                          key={dim}
                          type="button"
                          onClick={() => toggleFocusDim(dim)}
                          className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                            on
                              ? 'bg-[#121212] text-white border-[#121212]'
                              : 'bg-[#f7f5f0] text-[#3f3f3f] border-[#dcd8cf]'
                          }`}
                        >
                          {dim}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {selectedKind === 'TECH_RAG_KB' && (
              <>
                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>技术主题 / 架构方向</span>
                  <input
                    type="text"
                    required
                    value={wf3Topic}
                    onChange={(e) => setWf3Topic(e.target.value)}
                    placeholder="例如：Serverless GPU 推理优化、Voice AI 实时语音、企业 RAG 合规"
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc]"
                  />
                </label>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>限定知识域（可选）</span>
                  <select
                    value={wf3Domain}
                    onChange={(e) => setWf3Domain(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    <option value="ALL">跨全部 5 大宏观域</option>
                    {domains.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}

            {selectedKind === 'COMPANY_DEEP_RESEARCH' && (
              <>
                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>研究目标公司</span>
                  <select
                    value={wf4Slug}
                    onChange={(e) => setWf4Slug(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc] bg-white"
                  >
                    {dropdownCompanies.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.subSector} · {c.claimCount} 论断)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs font-bold text-[#121212]">
                  <span>研究切入角度</span>
                  <textarea
                    rows={3}
                    value={wf4Angle}
                    onChange={(e) => setWf4Angle(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-normal border border-[#cccccc]"
                  />
                </label>
              </>
            )}

            {errorMsg && (
              <div role="alert" className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs text-[#b80e08]">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={running}
              className="w-full py-2.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? '工作流执行中，请稍候...' : '启动工作流'}</span>
            </button>
          </form>

          {/* Persisted Execution History */}
          <section className="border border-[#dcd8cf] bg-[#fcfbf8]">
            <div className="px-4 py-3 border-b border-[#dcd8cf] flex items-center justify-between text-xs font-bold text-[#121212]">
              <span>历史执行记录 ({runs.length})</span>
              <span className="font-data text-[#6f6f6f]">持久化存储</span>
            </div>
            {runs.length === 0 ? (
              <p className="p-5 text-xs text-[#6f6f6f]">
                暂无工作流运行记录，在上方选择工作流并点击「启动工作流」。
              </p>
            ) : (
              <div className="divide-y divide-[#efede7] max-h-[340px] overflow-y-auto">
                {runs.map((r) => {
                  const selected = activeRun?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setActiveRun(r)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-white border-l-[3px] border-l-[#e3120b]'
                          : 'hover:bg-[#f7f5f0]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-[#121212] truncate">{r.title}</span>
                        <span
                          className={`font-data text-[10.5px] font-bold shrink-0 ${
                            r.status === 'COMPLETED'
                              ? 'text-[#0f6e6a]'
                              : r.status === 'PARTIAL'
                                ? 'text-[#b45f06]'
                                : 'text-[#e3120b]'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#6f6f6f] line-clamp-1 mt-0.5">{r.summary}</p>
                      <p className="font-data text-[10.5px] text-[#888888] mt-1">
                        {r.createdAt} · {(r.durationMs / 1000).toFixed(2)}s · {r.createdBy}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 7 Cols: Live Step Pipeline & Structured Output */}
        <section className="lg:col-span-7 border border-[#dcd8cf] bg-white p-6 space-y-6">
          {!activeRun ? (
            <div className="py-16 text-center space-y-3">
              <p className="font-editorial text-xl font-bold text-[#121212]">工作流运行结果看板</p>
              <p className="text-sm text-[#6f6f6f] max-w-md mx-auto">
                在左侧配置并执行任意一项工作流，此处将实时展示各步骤耗时日志、匹配公司缺口清单、去重采集候选或 RAG 深度研报。
              </p>
            </div>
          ) : (
            <>
              <div className="pb-4 border-b border-[#121212] flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-data text-xs text-[#e3120b] font-bold">{activeRun.id}</p>
                  <h2 className="font-editorial text-2xl font-bold text-[#121212] mt-0.5">
                    {activeRun.title}
                  </h2>
                  <p className="text-sm text-[#3f3f3f] mt-1">{activeRun.summary}</p>
                </div>
                <div className="text-right font-data text-xs text-[#6f6f6f]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {(activeRun.durationMs / 1000).toFixed(2)}s
                  </span>
                  <p className="mt-1">{activeRun.createdAt}</p>
                </div>
              </div>

              {/* Visual Node-by-Node Light-Up Construction Board */}
              {(() => {
                const steps = activeRun.steps || [];
                const hasRedLight = steps.some(
                  (s) => s.status === 'FAILED' || s.status === 'WARN',
                );
                const safeIdx = Math.min(selectedNodeIdx, Math.max(0, steps.length - 1));
                const inspectedStep = steps[safeIdx];

                return (
                  <div className="space-y-3.5" data-testid="workflow-light-board">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                          工作流节点施工亮灯看板
                        </h3>
                        <span className="text-[11px] text-[#6f6f6f]">
                          （点击任意节点查看工具调用与具体交付）
                        </span>
                      </div>

                      {hasRedLight && (
                        <button
                          type="button"
                          disabled={repairing}
                          onClick={() => void handleRepairActiveRun()}
                          data-testid="workflow-auto-repair-btn"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Wrench className={`w-3.5 h-3.5 ${repairing ? 'animate-spin' : ''}`} />
                          <span>
                            {repairing ? '正在自检并自动修复卡点...' : '系统自检并自动修复卡点'}
                          </span>
                        </button>
                      )}
                    </div>

                    {repairNotice && (
                      <div
                        role="status"
                        className="p-3 bg-[#ebf5f4] border-l-4 border-[#0f6e6a] text-xs text-[#0c4f4c] font-medium"
                      >
                        {repairNotice}
                      </div>
                    )}

                    {/* Node Stepper Light Strip */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {steps.map((step, i) => {
                        const isRed = step.status === 'FAILED' || step.status === 'WARN';
                        const isRepaired = step.status === 'REPAIRED';
                        const selected = i === safeIdx;
                        return (
                          <button
                            key={step.nodeId || `${i}-${step.name}`}
                            type="button"
                            onClick={() => setSelectedNodeIdx(i)}
                            className={`text-left p-3 border transition-all cursor-pointer space-y-1.5 ${
                              selected
                                ? isRed
                                  ? 'bg-[#fdeceb] border-[#e3120b] ring-1 ring-[#e3120b]'
                                  : 'bg-[#ebf5f4] border-[#0f6e6a] ring-1 ring-[#0f6e6a]'
                                : isRed
                                  ? 'bg-[#fff7f7] border-[#e3120b]/60 hover:border-[#e3120b]'
                                  : 'bg-[#fcfbf8] border-[#dcd8cf] hover:border-[#121212]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold">
                                <span
                                  aria-hidden="true"
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    isRed
                                      ? 'bg-[#e3120b] animate-pulse shadow-[0_0_8px_rgba(227,18,11,0.75)]'
                                      : 'bg-[#10b981] shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                                  }`}
                                />
                                <span
                                  className={
                                    isRed
                                      ? 'text-[#e3120b]'
                                      : isRepaired
                                        ? 'text-[#0c6b3a]'
                                        : 'text-[#0f6e6a]'
                                  }
                                >
                                  {isRed
                                    ? '卡点红灯'
                                    : isRepaired
                                      ? '已自愈亮灯'
                                      : '已亮灯交付'}
                                </span>
                              </span>
                              <span className="font-data text-[10px] text-[#6f6f6f]">
                                N{i + 1} · {step.durationMs}ms
                              </span>
                            </div>
                            <p className="text-xs font-bold text-[#121212] line-clamp-1">
                              {step.name}
                            </p>
                            <p className="text-[11px] text-[#6f6f6f] font-data truncate">
                              {(step.toolsUsed?.length ?? 0) > 0
                                ? `工具 ×${step.toolsUsed!.length}`
                                : '标准执行节点'}
                              {(step.deliverables?.length ?? 0) > 0
                                ? ` · 交付 ×${step.deliverables!.length}`
                                : ''}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Clicked Node Inspector Drawer */}
                    {inspectedStep && (
                      <div
                        data-testid="workflow-node-inspector"
                        className={`p-4 border space-y-3 ${
                          inspectedStep.status === 'FAILED' || inspectedStep.status === 'WARN'
                            ? 'bg-[#fff9f9] border-[#e3120b]'
                            : 'bg-[#f7f5f0] border-[#121212]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#dcd8cf]">
                          <div className="flex items-center gap-2">
                            {inspectedStep.status === 'FAILED' || inspectedStep.status === 'WARN' ? (
                              <AlertTriangle className="w-4 h-4 text-[#e3120b]" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-[#0f6e6a]" />
                            )}
                            <span className="font-editorial text-base font-bold text-[#121212]">
                              节点 {safeIdx + 1}：{inspectedStep.name}
                            </span>
                            <span className="font-data text-[11px] px-1.5 py-0.5 bg-white border border-[#dcd8cf] text-[#555555]">
                              {inspectedStep.status}
                            </span>
                          </div>
                          <span className="font-data text-xs text-[#6f6f6f]">
                            耗时 {inspectedStep.durationMs}ms
                          </span>
                        </div>

                        <p className="text-xs text-[#222222] leading-relaxed">
                          {inspectedStep.detail}
                        </p>

                        {/* Tools Used */}
                        {inspectedStep.toolsUsed && inspectedStep.toolsUsed.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-[#6f6f6f]">
                              调用工具与管线接口：
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {inspectedStep.toolsUsed.map((tool) => (
                                <span
                                  key={tool}
                                  className="px-2 py-0.5 font-data text-[11px] bg-[#131327] text-white"
                                >
                                  {tool}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Deliverables */}
                        {inspectedStep.deliverables && inspectedStep.deliverables.length > 0 && (
                          <div className="space-y-1">
                            <span className="text-[11px] font-bold text-[#6f6f6f]">
                              本节点交付清单：
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              {inspectedStep.deliverables.map((del) => (
                                <div
                                  key={del.label}
                                  className="px-2.5 py-1.5 bg-white border border-[#dcd8cf] text-xs"
                                >
                                  <span className="text-[10.5px] text-[#6f6f6f] block">
                                    {del.label}
                                  </span>
                                  <span className="font-data font-bold text-[#121212]">
                                    {del.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Red-light Blocker Diagnostic + Hint */}
                        {(inspectedStep.blockerReason || inspectedStep.repairHint) && (
                          <div className="p-3 bg-[#fdeceb] border border-[#e3120b] text-xs space-y-1">
                            {inspectedStep.blockerReason && (
                              <p className="font-bold text-[#b80e08]">
                                卡点诊断：{inspectedStep.blockerReason}
                              </p>
                            )}
                            {inspectedStep.repairHint && (
                              <p className="text-[#5c1614]">
                                自检修复策略：{inspectedStep.repairHint}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Completed Self-Healing Log */}
                        {activeRun.repairedAt && activeRun.repairActionLog && (
                          <div className="p-3 bg-[#ebf5f4] border border-[#0f6e6a] text-xs text-[#0c4f4c]">
                            <strong className="font-bold">
                              自检修复已通过（{activeRun.repairedAt}）：
                            </strong>
                            <span>{activeRun.repairActionLog}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Live Multi-VC Portfolio Telemetry Table (WF-05) */}
              {vcSourceTelemetry.length > 0 && (
                <div className="space-y-3" data-testid="wf5-vc-telemetry">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#131327]">
                      中美早期知名 VC 机构实时抓取明细（{vcSourceTelemetry.length} 家官方源）
                    </h3>
                    {vcHarvestStats && (
                      <span className="font-data text-xs text-[#0f6e6a] font-bold">
                        净留存 {vcHarvestStats.mergedUnique.toLocaleString()} 家 · 🇺🇸 {vcHarvestStats.usCount} / 🇨🇳 {vcHarvestStats.cnCount} · 多机构合投 {vcHarvestStats.multiVcOverlapCount} 家
                      </span>
                    )}
                  </div>

                  {vcHarvestStats?.byDirection && Object.keys(vcHarvestStats.byDirection).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(vcHarvestStats.byDirection)
                        .sort((a, b) => b[1] - a[1])
                        .map(([dir, cnt]) => (
                          <span
                            key={dir}
                            className="px-2 py-0.5 text-[11px] font-data bg-[#f7f5f0] border border-[#dcd8cf] text-[#121212]"
                          >
                            {dir} <strong>{cnt}</strong>
                          </span>
                        ))}
                    </div>
                  )}

                  <div className="overflow-x-auto border-t border-[#121212]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#dcd8cf] text-[#6f6f6f]">
                          <th className="py-2 pr-2">VC 机构源</th>
                          <th className="py-2 px-2">区域</th>
                          <th className="py-2 px-2">连通状态</th>
                          <th className="py-2 px-2 text-right">原始组合数</th>
                          <th className="py-2 px-2 text-right">C轮前硬科技留存</th>
                          <th className="py-2 pl-2 text-right">耗时</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efede7]">
                        {vcSourceTelemetry.map((src) => (
                          <tr key={src.vcId}>
                            <td className="py-1.5 pr-2 font-bold text-[#121212]">{src.vcNameZh || src.vcName}</td>
                            <td className="py-1.5 px-2 font-data text-[11px]">{src.region}</td>
                            <td className="py-1.5 px-2 font-data text-[11px]">
                              <span
                                className={
                                  src.status === 'OK'
                                    ? 'text-[#0f6e6a] font-bold'
                                    : src.status === 'PARTIAL'
                                      ? 'text-[#b45f06] font-bold'
                                      : 'text-[#e3120b] font-bold'
                                }
                              >
                                {src.status}
                              </span>
                            </td>
                            <td className="py-1.5 px-2 font-data text-right">{src.rawFetched.toLocaleString()}</td>
                            <td className="py-1.5 px-2 font-data text-right font-bold text-[#0f6e6a]">
                              {src.preSeriesCEligible.toLocaleString()}
                            </td>
                            <td className="py-1.5 pl-2 font-data text-right text-[#6f6f6f]">
                              {src.durationMs}ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Newly Ingested Early-Stage Companies Preview (WF-00 / WF-05) */}
              {ingestedPreview.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f6e6a]">
                    {t(
                      `本次批采入库早期项目样本 (${ingestedPreview.length})`,
                      `Harvested Early-Stage Companies Preview (${ingestedPreview.length})`,
                    )}
                  </h3>
                  <div className="overflow-x-auto border-t border-[#121212]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#dcd8cf] text-[#6f6f6f]">
                          <th className="py-2 pr-2">{t('公司', 'Company')}</th>
                          <th className="py-2 px-2">{t('国家', 'Country')}</th>
                          <th className="py-2 px-2">{t('轮次', 'Round')}</th>
                          <th className="py-2 px-2">{t('投资机构', 'Backing VCs')}</th>
                          <th className="py-2 pl-2">{t('硬科技方向 / 细分行业', 'Hard Tech Direction')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efede7]">
                        {ingestedPreview.slice(0, 18).map((item) => (
                          <tr key={item.slug}>
                            <td className="py-2 pr-2 font-bold">
                              <button
                                type="button"
                                onClick={() => onOpenCompany(item.slug)}
                                className="text-[#121212] hover:text-[#e3120b] cursor-pointer text-left"
                              >
                                {formatCompanyDisplayName(item.name, item.country)}
                              </button>
                            </td>
                            <td className="py-2 px-2 font-data whitespace-nowrap">
                              {getCountryFlag(item.country)} {item.country}
                            </td>
                            <td className="py-2 px-2 font-data text-[#e3120b] font-semibold whitespace-nowrap">
                              {formatCleanRound(item.fundingRound || item.round || 'Seed')}
                            </td>
                            <td className="py-2 px-2 text-[11px] text-[#0f6e6a] font-medium">
                              {(item.investors || []).slice(0, 2).join(' · ') || item.aiCategory}
                            </td>
                            <td className="py-2 pl-2 text-[#555555]">
                              {item.subSector || item.sector || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tech RAG Knowledge Tree Taxonomy Review Mismatches */}
              {taxonomyMismatches.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#b45f06]">
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>
                      {t(
                        `技术 RAG 知识树分类复核建议 (${taxonomyMismatches.length})`,
                        `Tech RAG Taxonomy Review Suggestions (${taxonomyMismatches.length})`,
                      )}
                    </span>
                  </h3>
                  <div className="divide-y divide-[#efede7] border border-[#dcd8cf] bg-[#fcfbf8]">
                    {taxonomyMismatches.slice(0, 8).map((item) => {
                      const done = Boolean(appliedOverrides[item.companySlug]);
                      return (
                        <div
                          key={item.companySlug}
                          className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => onOpenCompany(item.companySlug)}
                                className="font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                              >
                                {item.companyName}
                              </button>
                              <span className="font-data text-[10.5px] text-[#0f6e6a]">
                                {item.capabilityLevel} · {item.progressLabelZh}
                              </span>
                              <span className="font-data text-[10.5px] text-[#b45f06]">
                                置信度 {item.confidencePct}%
                              </span>
                            </div>
                            <p className="text-[#555555]">
                              {item.currentMacroDomain} / {item.currentSubSector}{' '}
                              → <strong className="text-[#121212]">{item.recommendedMacroDomain} / {item.recommendedSubSector}</strong>
                            </p>
                          </div>
                          {done ? (
                            <span className="text-[#0f6e6a] font-bold shrink-0">✓ 已应用</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void handleApplyTaxonomyOverride(
                                  item.companySlug,
                                  item.recommendedMacroDomain,
                                  item.recommendedSubSector,
                                  item.rationale,
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-bold bg-[#131327] text-white hover:bg-[#e3120b] shrink-0 cursor-pointer"
                            >
                              {t('采纳推荐分类', 'Apply Taxonomy')}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Matched Companies / Gap Targets */}
              {gapTargets.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#6f6f6f]">
                      高优先补采目标清单 ({gapTargets.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setWf2BatchText(gapTargets.map((g) => g.name).join('\n'));
                        setWf2Mode('BATCH');
                        setSelectedKind('COMPANY_COLLECTION');
                      }}
                      className="text-xs font-bold text-[#0f6e6a] hover:text-[#e3120b] cursor-pointer"
                    >
                      全部带入 WF-02 批量采集 →
                    </button>
                  </div>
                  <div className="overflow-x-auto border-t border-[#121212]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#dcd8cf] text-[#6f6f6f]">
                          <th className="py-2 pr-3">公司</th>
                          <th className="py-2 px-2">阶段</th>
                          <th className="py-2 px-2">BM 覆盖</th>
                          <th className="py-2 px-2">缺失商业模式维度</th>
                          <th className="py-2 pl-2 text-right">快捷调度</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efede7]">
                        {gapTargets.map((gt) => (
                          <tr key={gt.slug}>
                            <td className="py-2.5 pr-3 font-bold">
                              <button
                                type="button"
                                onClick={() => onOpenCompany(gt.slug)}
                                className="text-[#121212] hover:text-[#e3120b] cursor-pointer"
                              >
                                {gt.name}
                              </button>
                            </td>
                            <td className="py-2.5 px-2 font-data text-[#555555] whitespace-nowrap">
                              {gt.fundingRound || '未披露'}
                            </td>
                            <td className="py-2.5 px-2 font-data text-[#e3120b] font-bold">
                              {gt.bmCoveragePct}%
                            </td>
                            <td className="py-2.5 px-2 text-[#555555]">
                              {gt.missingModules
                                .map((m) => BM_MODULE_LABELS[m] || m)
                                .join(' · ') || '已全覆盖'}
                            </td>
                            <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setWf2Mode('SINGLE');
                                  setWf2Slug(gt.slug);
                                  setSelectedKind('COMPANY_COLLECTION');
                                }}
                                className="text-[#0f6e6a] font-semibold hover:underline mr-2 cursor-pointer"
                              >
                                定向采集
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setWf4Slug(gt.slug);
                                  setSelectedKind('COMPANY_DEEP_RESEARCH');
                                }}
                                className="text-[#e3120b] font-semibold hover:underline cursor-pointer"
                              >
                                深度研究
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Batch Targeted Company Collection Delivery Matrix (WF-02 Batch) */}
              {batchCompanyMatrix.length > 0 && (
                <div className="space-y-2.5" data-testid="wf2-batch-results-table">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                      批量定向采集公司汇总表 ({batchCompanyMatrix.length} 家)
                    </h3>
                    <span className="font-data text-[11px] text-[#6f6f6f]">
                      新入库建档 {batchCompanyMatrix.filter((r) => r.newlyCreated).length} 家
                    </span>
                  </div>
                  <div className="overflow-x-auto border-t border-[#121212]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#dcd8cf] text-[#6f6f6f]">
                          <th className="py-2 pr-2">公司</th>
                          <th className="py-2 px-2">档案状态</th>
                          <th className="py-2 px-2">采集模式</th>
                          <th className="py-2 px-2">候选条目</th>
                          <th className="py-2 pl-2 text-right">操作</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#efede7]">
                        {batchCompanyMatrix.map((row) => (
                          <tr key={row.companySlug}>
                            <td className="py-2 pr-2 font-bold">
                              <button
                                type="button"
                                onClick={() => onOpenCompany(row.companySlug)}
                                className="text-[#121212] hover:text-[#e3120b] cursor-pointer text-left"
                              >
                                {getCountryFlag(row.country)}{' '}
                                {formatCompanyDisplayName(row.companyName, row.country, row.companySlug)}
                              </button>
                            </td>
                            <td className="py-2 px-2">
                              <span
                                className={`font-data text-[10.5px] px-1.5 py-0.5 border ${
                                  row.newlyCreated
                                    ? 'bg-[#fff7e6] border-[#d97706]/50 text-[#92400e]'
                                    : 'bg-[#ebf5f4] border-[#0f6e6a]/40 text-[#0c4f4c]'
                                }`}
                              >
                                {row.newlyCreated ? '自动新建档案' : '库内已有'}
                              </span>
                            </td>
                            <td className="py-2 px-2 font-data text-[11px] text-[#555555]">
                              {row.collectionMode === 'LIVE_WEB'
                                ? `联网核验 (${row.groundingSourceCount} 源)`
                                : '库内语料补全'}
                            </td>
                            <td className="py-2 px-2 font-data font-bold text-[#121212]">
                              {row.candidateCount} 条
                              {row.duplicateCount > 0 && (
                                <span className="text-[10.5px] text-[#b45f06] font-normal ml-1">
                                  ({row.duplicateCount} 重)
                                </span>
                              )}
                            </td>
                            <td className="py-2 pl-2 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onOpenCompany(row.companySlug)}
                                className="text-[#0f6e6a] font-semibold hover:underline cursor-pointer"
                              >
                                查看尽调 →
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Direct or Batch Collected Candidates with 1-Click Ingest */}
              {(() => {
                const flatCandidates = [
                  ...directCandidates,
                  ...batchCollected.flatMap((b) => b.candidates || []),
                ].map((cand, idx) => ({ cand, key: `${activeRun.id}-${idx}` }));

                if (flatCandidates.length === 0) return null;

                const pendingNonDup = flatCandidates.filter(
                  ({ cand, key }) => !committedKeys[key] && !cand.isDuplicate,
                );

                return (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f6e6a]">
                        去重校验后的候选采集条目 ({flatCandidates.length} 条，可一键写入统一库与 RAG 索引)
                      </h3>
                      {pendingNonDup.length > 1 && (
                        <button
                          type="button"
                          disabled={batchIngesting}
                          data-testid="wf2-approve-all-btn"
                          onClick={() => void handleBatchIngestAll(pendingNonDup)}
                          className="px-3 py-1 text-xs font-bold bg-[#0f6e6a] text-white hover:bg-[#0b524f] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          {batchIngesting
                            ? '正在批量入库...'
                            : `一键全部批准入库 (${pendingNonDup.length} 条)`}
                        </button>
                      )}
                    </div>
                    <div className="divide-y divide-[#dcd8cf] border-t border-[#121212]">
                      {flatCandidates.map(({ cand, key }) => {
                        const done = Boolean(committedKeys[key]);
                        return (
                          <div key={key} className="py-3.5 flex items-start justify-between gap-4">
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-2 text-[11px] font-data text-[#6f6f6f]">
                                <button
                                  type="button"
                                  onClick={() => onOpenCompany(cand.companySlug)}
                                  className="font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                                >
                                  {cand.companySlug}
                                </button>
                                <span>·</span>
                                <span className="text-[#0f6e6a]">{cand.claimType}</span>
                                {cand.isDuplicate && (
                                  <span className="text-[#b45f06] font-bold">
                                    ({cand.duplicateReason})
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-bold text-[#121212]">{cand.title}</p>
                              <p className="text-xs text-[#3f3f3f] leading-relaxed">{cand.text}</p>
                            </div>
                            {done ? (
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0f6e6a] shrink-0">
                                <Check className="w-4 h-4" />
                                已入库
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleIngestCandidate(cand, key)}
                                className="px-3 py-1.5 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] shrink-0 cursor-pointer"
                              >
                                批准入库
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Gemini Synthesis Output (WF-03 & WF-04) */}
              {synthesis && (
                <div className="space-y-4 pt-2 border-t border-[#dcd8cf]">
                  <div className="bg-[#f7f5f0] border-l-4 border-[#e3120b] p-4 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                      研究核心摘要 ({synthesis.model})
                    </p>
                    <p className="font-editorial text-[16px] leading-relaxed text-[#121212]">
                      {synthesis.executiveSummary}
                    </p>
                  </div>

                  <div className="space-y-3">
                    {synthesis.keyFindings.map((f, idx) => (
                      <div key={idx} className="pb-3 border-b border-[#efede7] space-y-1">
                        <h4 className="text-sm font-bold text-[#121212]">
                          {String(idx + 1).padStart(2, '0')}. {f.headline}
                        </h4>
                        <p className="text-xs text-[#3f3f3f] leading-relaxed">{f.analysis}</p>
                        <p className="font-data text-[11px] text-[#0f6e6a]">
                          证据引用：{f.citations.map((c) => `[${c}]`).join(' ')}
                        </p>
                      </div>
                    ))}
                  </div>

                  {synthesis.chinaMarketOpportunity && (
                    <div className="p-4 bg-[#fcfbf8] border border-[#dcd8cf] text-xs leading-relaxed text-[#222222]">
                      <strong className="block text-[#121212] mb-1">中国市场切入与可复制判断：</strong>
                      {synthesis.chinaMarketOpportunity}
                    </div>
                  )}
                </div>
              )}

              {/* RAG Evidence Hits Summary */}
              {ragHits.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#dcd8cf]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#6f6f6f]">
                    关联召回证据切片 ({ragHits.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ragHits.slice(0, 6).map((hit) => (
                      <div
                        key={hit.chunk.chunkId}
                        className="p-3 bg-[#fcfbf8] border border-[#dcd8cf] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2 font-data">
                          <button
                            type="button"
                            onClick={() => onOpenCompany(hit.chunk.companySlug)}
                            className="font-bold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                          >
                            [{hit.citationKey}] {hit.chunk.companyName}
                          </button>
                          <span className="text-[#0f6e6a]">RRF {hit.rrfScore}</span>
                        </div>
                        <p className="text-[#444444] line-clamp-2">{hit.chunk.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
