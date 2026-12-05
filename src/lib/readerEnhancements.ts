import type { CompanyComparisonMatrix } from './companyCompare';
import type {
  CompanyAnnotation,
  CompanyDossier,
  KnowledgeCompanyNode,
  SignalRecord,
} from '../types/starace';

export const TIER1_VC_PATTERNS: Array<{ label: string; pattern: RegExp }> = [
  { label: 'Sequoia', pattern: /sequoia|红杉/i },
  { label: 'a16z', pattern: /a16z|andreessen\s*horowitz/i },
  { label: 'Benchmark', pattern: /benchmark/i },
  { label: 'Thrive Capital', pattern: /thrive\s*capital/i },
  { label: 'Founders Fund', pattern: /founders\s*fund/i },
  { label: 'Lightspeed', pattern: /lightspeed|光速/i },
  { label: 'Khosla Ventures', pattern: /khosla/i },
  { label: 'Index Ventures', pattern: /index\s*ventures/i },
  { label: 'Coatue', pattern: /coatue/i },
  { label: 'Greylock', pattern: /greylock/i },
  { label: 'Accel', pattern: /\baccel\b/i },
  { label: 'General Catalyst', pattern: /general\s*catalyst/i },
  { label: 'Tiger Global', pattern: /tiger\s*global/i },
  { label: 'Y Combinator', pattern: /y\s*combinator|\byc\b/i },
];

export interface WeeklyGuestSampleResult {
  company: KnowledgeCompanyNode;
  weekKey: string;
  reasonZh: string;
  reasonEn: string;
}

export interface GlobalPaletteSubSectorHit {
  subSector: string;
  macroDomain: string;
  companyCount: number;
  avgScore: number | null;
}

export interface GlobalPaletteInvestorHit {
  investor: string;
  companyCount: number;
  topSlugs: string[];
}

export interface GlobalPaletteSearchResult {
  companies: KnowledgeCompanyNode[];
  subSectors: GlobalPaletteSubSectorHit[];
  investors: GlobalPaletteInvestorHit[];
}

export interface SmartCollectionFilterPreset {
  only2026?: boolean;
  onlyPreSeriesC?: boolean;
  domain?: string;
  subSector?: string;
  investor?: string;
  sortBy?: 'score' | 'recent' | 'claims' | 'bm' | 'signals';
}

export interface SmartCollection {
  id: 'y2026-high-score' | 'tier1-vc-backed' | 'signal-pulse' | 'cn-gap-opportunity';
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  ruleBadgeZh: string;
  ruleBadgeEn: string;
  totalCount: number;
  avgScore: number | null;
  topCompanies: KnowledgeCompanyNode[];
  filterPreset: SmartCollectionFilterPreset;
}

export interface SavedCompanyFilterView {
  id: string;
  name: string;
  createdAt: string;
  filters: {
    query: string;
    domain: string;
    subSector: string;
    region: string;
    aiCategory: string;
    round: string;
    investor: string;
    sortBy: 'score' | 'recent' | 'claims' | 'bm' | 'signals';
    onlyFollowed: boolean;
    only2026: boolean;
    onlyPreSeriesC: boolean;
  };
}

export const SAVED_VIEWS_STORAGE_KEY = 'sr_saved_company_views_v1';
export const MAX_SAVED_VIEWS = 6;

function getIsoWeekKey(now: Date): string {
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministically picks 1 flagship high-evidence company per ISO week as a full-access guest sample.
 * Guests can read this single dossier end-to-end (verbatim claims, deep research, comparables)
 * while all other companies remain behind the membership gate.
 */
export function selectWeeklyGuestSampleCompany(
  companies: KnowledgeCompanyNode[],
  now: Date = new Date(),
): WeeklyGuestSampleResult | null {
  if (!companies || companies.length === 0) return null;
  const weekKey = getIsoWeekKey(now);

  // Strict pool: rich evidence + business model coverage + solid score
  let pool = companies.filter(
    (c) =>
      c.claimCount >= 12 &&
      c.bmCoveragePct >= 65 &&
      (c.avgScore ?? 0) >= 75,
  );

  if (pool.length === 0) {
    pool = companies.filter((c) => c.claimCount >= 5 && c.bmCoveragePct >= 40);
  }
  if (pool.length === 0) {
    pool = [...companies];
  }

  // Sort deterministically by evidence richness & score before weekly rotation
  const ranked = [...pool].sort(
    (a, b) =>
      (b.avgScore ?? 0) * 1.2 + b.claimCount * 1.5 + b.bmCoveragePct * 0.5 -
      ((a.avgScore ?? 0) * 1.2 + a.claimCount * 1.5 + a.bmCoveragePct * 0.5) ||
      a.slug.localeCompare(b.slug),
  );
  const topCandidates = ranked.slice(0, Math.min(12, ranked.length));
  const idx = stableHash(`weekly-guest-sample:${weekKey}`) % topCandidates.length;
  const chosen = topCandidates[idx];

  return {
    company: chosen,
    weekKey,
    reasonZh: `本周限时全解样板 · ${chosen.claimCount} 条逐字证据 · 商业模式覆盖 ${chosen.bmCoveragePct}%`,
    reasonEn: `Weekly Full-Access Sample · ${chosen.claimCount} verbatim claims · ${chosen.bmCoveragePct}% BM coverage`,
  };
}

/**
 * Cross-entity instant search for Global ⌘K Command Palette.
 */
export function searchGlobalPalette(
  rawQuery: string,
  companies: KnowledgeCompanyNode[],
  limits: { companies?: number; subSectors?: number; investors?: number } = {},
): GlobalPaletteSearchResult {
  const maxCompanies = limits.companies ?? 8;
  const maxSubSectors = limits.subSectors ?? 5;
  const maxInvestors = limits.investors ?? 5;
  const q = rawQuery.trim().toLowerCase();

  // Aggregate sub-sectors & investors
  const subSectorMap = new Map<
    string,
    { macroDomain: string; count: number; scoreSum: number; scoreCnt: number }
  >();
  const investorMap = new Map<string, { count: number; slugs: string[] }>();

  for (const c of companies) {
    const ss = c.subSector || '未归类';
    const curSs = subSectorMap.get(ss) || {
      macroDomain: c.macroDomain || '',
      count: 0,
      scoreSum: 0,
      scoreCnt: 0,
    };
    curSs.count += 1;
    if (typeof c.avgScore === 'number') {
      curSs.scoreSum += c.avgScore;
      curSs.scoreCnt += 1;
    }
    subSectorMap.set(ss, curSs);

    for (const inv of c.investors || []) {
      const clean = inv.trim();
      if (!clean || clean === '待核验投资方') continue;
      const curInv = investorMap.get(clean) || { count: 0, slugs: [] };
      curInv.count += 1;
      if (curInv.slugs.length < 3) curInv.slugs.push(c.slug);
      investorMap.set(clean, curInv);
    }
  }

  // Score companies
  const scoredCompanies: Array<{ company: KnowledgeCompanyNode; rank: number }> = [];
  for (const c of companies) {
    if (!q) {
      scoredCompanies.push({
        company: c,
        rank: (c.avgScore ?? 65) + c.claimCount * 0.6 + c.signalCount * 0.8,
      });
      continue;
    }
    const nameL = c.name.toLowerCase();
    const slugL = c.slug.toLowerCase();
    const subL = (c.subSector || '').toLowerCase();
    const domL = (c.macroDomain || '').toLowerCase();
    const oneL = (c.oneLiner || '').toLowerCase();
    const invL = (c.investors || []).join(' ').toLowerCase();

    let score = 0;
    if (nameL === q || slugL === q) score += 200;
    else if (nameL.startsWith(q) || slugL.startsWith(q)) score += 140;
    else if (nameL.includes(q) || slugL.includes(q)) score += 100;
    if (subL.includes(q)) score += 60;
    if (domL.includes(q)) score += 40;
    if (invL.includes(q)) score += 55;
    if (oneL.includes(q)) score += 30;

    if (score > 0) {
      scoredCompanies.push({
        company: c,
        rank: score + (c.avgScore ?? 60) * 0.2 + c.claimCount * 0.15,
      });
    }
  }

  const companyHits = scoredCompanies
    .sort((a, b) => b.rank - a.rank || a.company.name.localeCompare(b.company.name))
    .slice(0, maxCompanies)
    .map((x) => x.company);

  const subSectorHits: GlobalPaletteSubSectorHit[] = Array.from(subSectorMap.entries())
    .filter(([ss, info]) => !q || ss.toLowerCase().includes(q) || info.macroDomain.toLowerCase().includes(q))
    .map(([subSector, info]) => ({
      subSector,
      macroDomain: info.macroDomain,
      companyCount: info.count,
      avgScore: info.scoreCnt > 0 ? Math.round((info.scoreSum / info.scoreCnt) * 10) / 10 : null,
    }))
    .sort((a, b) => b.companyCount - a.companyCount || a.subSector.localeCompare(b.subSector))
    .slice(0, maxSubSectors);

  const investorHits: GlobalPaletteInvestorHit[] = Array.from(investorMap.entries())
    .filter(([inv]) => !q || inv.toLowerCase().includes(q))
    .map(([investor, info]) => ({
      investor,
      companyCount: info.count,
      topSlugs: info.slugs,
    }))
    .sort((a, b) => b.companyCount - a.companyCount || a.investor.localeCompare(b.investor))
    .slice(0, maxInvestors);

  return {
    companies: companyHits,
    subSectors: subSectorHits,
    investors: investorHits,
  };
}

export function countTier1Vcs(investors?: string[]): number {
  if (!investors || investors.length === 0) return 0;
  const matched = new Set<string>();
  for (const inv of investors) {
    for (const spec of TIER1_VC_PATTERNS) {
      if (spec.pattern.test(inv)) {
        matched.add(spec.label);
      }
    }
  }
  return matched.size;
}

function avgScoreOf(list: KnowledgeCompanyNode[]): number | null {
  const scored = list.filter((c) => typeof c.avgScore === 'number');
  if (scored.length === 0) return null;
  const sum = scored.reduce((acc, c) => acc + (c.avgScore ?? 0), 0);
  return Math.round((sum / scored.length) * 10) / 10;
}

/**
 * Transparent rule-based Smart Collections for Discover ("Curated Intelligence").
 */
export function buildSmartCollections(companies: KnowledgeCompanyNode[]): SmartCollection[] {
  const is2026 = (c: KnowledgeCompanyNode): boolean =>
    Boolean(
      (c.fundingAnnouncedAt && c.fundingAnnouncedAt.startsWith('2026')) ||
        (c.foundedAt && c.foundedAt.startsWith('2026')) ||
        (c.batch && c.batch.includes('2026')),
    );

  // 1. 2026 New High-Score Deals
  const y2026List = companies
    .filter((c) => is2026(c))
    .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0) || b.claimCount - a.claimCount);

  // 2. Tier-1 VC Co-Backed
  const tier1List = companies
    .filter((c) => countTier1Vcs(c.investors) >= 1)
    .sort(
      (a, b) =>
        countTier1Vcs(b.investors) - countTier1Vcs(a.investors) ||
        (b.avgScore ?? 0) - (a.avgScore ?? 0) ||
        (b.fundingAmountUsd ?? 0) - (a.fundingAmountUsd ?? 0),
    );

  // 3. High Signal Pulse
  const signalList = companies
    .filter((c) => c.signalCount >= 2)
    .sort((a, b) => b.signalCount - a.signalCount || b.claimCount - a.claimCount);

  // 4. Overseas High-Score × CN Benchmark Opportunity
  const overseasGapList = companies
    .filter(
      (c) =>
        (c.country || 'US').toUpperCase() !== 'CN' &&
        (c.avgScore ?? 0) >= 75 &&
        c.comparableCount <= 2,
    )
    .sort((a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0) || b.bmCoveragePct - a.bmCoveragePct);

  return [
    {
      id: 'y2026-high-score',
      titleZh: '2026 新近融资高分标的',
      titleEn: '2026 Fresh High-Score Deals',
      subtitleZh: '锁定 2026 年新公布融资或新成立、且综合投研评分领先的早期硬科技项目。',
      subtitleEn: 'Newly funded or founded 2026 hard-tech companies ranked by composite score.',
      ruleBadgeZh: '规则：2026 新近标的 × 综合评分排序',
      ruleBadgeEn: 'Rule: 2026 cohort × Composite score',
      totalCount: y2026List.length,
      avgScore: avgScoreOf(y2026List),
      topCompanies: y2026List.slice(0, 4),
      filterPreset: { only2026: true, sortBy: 'score' },
    },
    {
      id: 'tier1-vc-backed',
      titleZh: '一线机构联合押注清单',
      titleEn: 'Tier-1 VC Backed Radar',
      subtitleZh: '由 Sequoia、a16z、Benchmark、Thrive、Founders Fund、Lightspeed 等头部基金参投。',
      subtitleEn: 'Backed by Sequoia, a16z, Benchmark, Thrive, Founders Fund, or Lightspeed.',
      ruleBadgeZh: '规则：头部 VC 名录命中 × 联合领投数',
      ruleBadgeEn: 'Rule: Tier-1 VC match × Co-investor depth',
      totalCount: tier1List.length,
      avgScore: avgScoreOf(tier1List),
      topCompanies: tier1List.slice(0, 4),
      filterPreset: { investor: 'Sequoia', sortBy: 'score' },
    },
    {
      id: 'signal-pulse',
      titleZh: '高频商业与融资异动脉冲',
      titleEn: 'High-Frequency Signal Pulse',
      subtitleZh: '近期定价调整、产品发布、大额融资等公开证据信号最密集的活跃公司。',
      subtitleEn: 'Companies with the densest recent pricing, launch, and funding signal activity.',
      ruleBadgeZh: '规则：公开信号 ≥ 2 条 × 信号密度排序',
      ruleBadgeEn: 'Rule: Verified signals ≥ 2 × Density sort',
      totalCount: signalList.length,
      avgScore: avgScoreOf(signalList),
      topCompanies: signalList.slice(0, 4),
      filterPreset: { sortBy: 'signals' },
    },
    {
      id: 'cn-gap-opportunity',
      titleZh: '海外高分 × 国内对标空白',
      titleEn: 'Global High-Score × Low CN Overlap',
      subtitleZh: '海外已获高分验证、但国内直接对标标的 ≤ 2 家的蓝海商业模式切口。',
      subtitleEn: 'High-scoring global startups with ≤ 2 direct China comparables — white-space thesis candidates.',
      ruleBadgeZh: '规则：非中国主体 × 评分 ≥ 75 × 对标 ≤ 2',
      ruleBadgeEn: 'Rule: Global × Score ≥ 75 × Comparables ≤ 2',
      totalCount: overseasGapList.length,
      avgScore: avgScoreOf(overseasGapList),
      topCompanies: overseasGapList.slice(0, 4),
      filterPreset: { onlyPreSeriesC: true, sortBy: 'bm' },
    },
  ];
}

/**
 * Saved Filter Views localStorage helpers (safe in SSR / restricted storage environments).
 */
export function loadSavedFilterViews(storage?: Pick<Storage, 'getItem'>): SavedCompanyFilterView[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return [];
  try {
    const raw = store.getItem(SAVED_VIEWS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedCompanyFilterView =>
          Boolean(item && typeof item.id === 'string' && typeof item.name === 'string' && item.filters),
      )
      .slice(0, MAX_SAVED_VIEWS);
  } catch {
    return [];
  }
}

export function saveFilterView(
  name: string,
  filters: SavedCompanyFilterView['filters'],
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): SavedCompanyFilterView[] {
  const cleanName = name.trim().slice(0, 28);
  const current = loadSavedFilterViews(storage);
  if (!cleanName) return current;

  const entry: SavedCompanyFilterView = {
    id: `sv-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    createdAt: new Date().toISOString().slice(0, 10),
    filters: { ...filters },
  };
  const deduped = current.filter((v) => v.name.toLowerCase() !== cleanName.toLowerCase());
  const next = [entry, ...deduped].slice(0, MAX_SAVED_VIEWS);

  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (store) {
    try {
      store.setItem(SAVED_VIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function deleteFilterView(
  id: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): SavedCompanyFilterView[] {
  const next = loadSavedFilterViews(storage).filter((v) => v.id !== id);
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (store) {
    try {
      store.setItem(SAVED_VIEWS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

/**
 * Exports Side-by-Side Comparison Matrix to IC-Memo-ready Markdown.
 */
export function formatComparisonMarkdown(
  matrix: CompanyComparisonMatrix,
  locale: 'zh' | 'en' = 'zh',
): string {
  if (!matrix.rows || matrix.rows.length === 0) return '';
  const names = matrix.rows.map((r) => r.displayName);
  const header =
    locale === 'en'
      ? `| Dimension | ${names.join(' | ')} |`
      : `| 对比维度 | ${names.join(' | ')} |`;
  const sep = `| --- | ${names.map(() => '---').join(' | ')} |`;

  const row = (label: string, vals: string[]) =>
    `| ${label} | ${vals.map((v) => v.replace(/\|/g, '/').replace(/\n/g, ' ')).join(' | ')} |`;

  const lines = [
    locale === 'en'
      ? `# Starter Race Side-by-Side Comparison (${names.join(' vs ')})`
      : `# Starter Race 横向对标矩阵（${names.join(' vs ')}）`,
    '',
    `> ${matrix.editorialTakeawayZh}`,
    '',
    header,
    sep,
    row(locale === 'en' ? 'Composite Score' : '综合对标分', matrix.rows.map((r) => `${r.compositeScore} / 100`)),
    row(locale === 'en' ? 'Atomic Sub-Sector' : '细分赛道', matrix.rows.map((r) => r.subSector || '—')),
    row(locale === 'en' ? 'Macro Domain' : '宏观领域', matrix.rows.map((r) => r.macroDomain || '—')),
    row(locale === 'en' ? 'Funding Round' : '最新轮次', matrix.rows.map((r) => r.roundLabel || '—')),
    row(locale === 'en' ? 'Disclosed Funding' : '披露融资额', matrix.rows.map((r) => r.fundingLabel || '—')),
    row(locale === 'en' ? 'Valuation' : '参考估值', matrix.rows.map((r) => r.valuationLabel || '—')),
    row(locale === 'en' ? 'Country' : '国家/区域', matrix.rows.map((r) => r.country || '—')),
    row(locale === 'en' ? 'BM Coverage' : '商业模式覆盖', matrix.rows.map((r) => `${r.bmCoveragePct}%`)),
    row(locale === 'en' ? 'Verified Claims' : '逐字论断数', matrix.rows.map((r) => `${r.claimCount}`)),
    row(locale === 'en' ? 'Recent Signals' : '商业信号数', matrix.rows.map((r) => `${r.signalCount}`)),
    row(
      locale === 'en' ? 'Key Investors' : '核心投资方',
      matrix.rows.map((r) => {
        const inv = (r.investors || []).filter((x: string) => x && x !== '待核验投资方').slice(0, 3);
        return inv.length > 0 ? inv.join(', ') : '—';
      }),
    ),
    row(locale === 'en' ? 'One-Liner' : '一句话定位', matrix.rows.map((r) => r.oneLiner || '—')),
  ];
  return lines.join('\n');
}

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Exports Side-by-Side Comparison Matrix to RFC-4180 CSV with UTF-8 BOM for Excel/Numbers.
 */
export function formatComparisonCsv(matrix: CompanyComparisonMatrix): string {
  if (!matrix.rows || matrix.rows.length === 0) return '';
  const headers = [
    '公司名称',
    'Slug',
    '综合对标分',
    '宏观领域',
    '细分赛道',
    '最新轮次',
    '披露融资额(USD)',
    '国家',
    '商业模式覆盖(%)',
    '逐字论断数',
    '信号数',
    '核心投资方',
    '一句话定位',
  ];
  const rows = matrix.rows.map((r) => {
    const investors = (r.investors || []).filter((x: string) => x && x !== '待核验投资方').join(' / ');
    return [
      r.displayName,
      r.slug,
      r.compositeScore,
      r.macroDomain,
      r.subSector,
      r.roundLabel,
      r.fundingAmountUsd ?? '',
      r.country || '',
      r.bmCoveragePct,
      r.claimCount,
      r.signalCount,
      investors,
      r.oneLiner,
    ].map(escapeCsvCell).join(',');
  });
  return `\uFEFF${headers.map(escapeCsvCell).join(',')}\n${rows.join('\n')}`;
}

/**
 * Formats a verbatim evidence claim into a clean, attributed quote block for research notes/PPTs.
 */
export function formatVerbatimQuoteCitation(input: {
  companyName: string;
  claimText: string;
  quoteVerbatim?: string;
  sourceTitle?: string;
  sourceUrl?: string;
  date?: string;
}): string {
  const quote = (input.quoteVerbatim || input.claimText || '').trim();
  const sourceLabel = (input.sourceTitle || '公开披露来源').trim();
  const datePart = input.date ? `（${input.date}）` : '';
  const lines = [
    `> "${quote}"`,
    `> —— ${input.companyName} · 论断：${input.claimText.trim()}`,
    `> 来源：${sourceLabel}${datePart}${input.sourceUrl ? ` | ${input.sourceUrl}` : ''}`,
    `> 整理自 Starter Race 逐字证据库`,
  ];
  return lines.join('\n');
}

/**
 * Formats a single company dossier into a structured Markdown IC Memo brief.
 */
export function formatCompanyBriefMarkdown(dossier: CompanyDossier): string {
  const c = dossier.company;
  const funding = c.funding;
  const investors = (funding?.investors || []).filter((x: string) => x && x !== '待核验投资方');
  const amount = funding?.amount ?? null;
  const amt =
    amount && amount >= 1e9
      ? `$${(amount / 1e9).toFixed(2)}B`
      : amount && amount >= 1e6
        ? `$${(amount / 1e6).toFixed(1)}M`
        : amount
          ? `$${amount.toLocaleString()}`
          : '未披露';

  const topClaims = (dossier.claims || []).slice(0, 5);
  const bmEntries = Object.entries(dossier.bmProfile?.modules || {}).filter(
    ([, mod]) => mod && mod.status !== 'UNKNOWN',
  );

  const lines = [
    `# ${c.name} · 商业模式与投研简报`,
    '',
    `- **赛道分类**：${dossier.macroDomain} / ${dossier.subSector}`,
    `- **融资轮次与金额**：${funding?.latest_round || '未披露'} · ${amt}`,
    `- **总部区域**：${c.hq || c.country || '—'}`,
    `- **核心投资方**：${investors.length > 0 ? investors.join('、') : '待核验'}`,
    `- **证据资产**：${dossier.claims.length} 条逐字论断 · 商业模式覆盖 ${dossier.bmCoveragePct}% · ${dossier.signals.length} 条动态信号`,
    '',
    `## 一句话核心判断`,
    c.oneLiner || '—',
    '',
  ];

  if (bmEntries.length > 0) {
    lines.push('## 商业模式覆盖维度');
    for (const [key, mod] of bmEntries.slice(0, 6)) {
      lines.push(`- **${key}**：状态 ${mod.status}（${mod.claimCount} 条证据支撑）`);
    }
    lines.push('');
  }

  if (topClaims.length > 0) {
    lines.push('## 核心逐字证据摘录');
    for (const cl of topClaims) {
      lines.push(`- ${cl.claimText}`);
      if (cl.quoteVerbatim) {
        lines.push(`  > "${cl.quoteVerbatim}"${cl.sourceUrl ? ` ([来源](${cl.sourceUrl}))` : ''}`);
      }
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('*由 Starter Race 投研终端导出 · 句句有据*');
  return lines.join('\n');
}

/**
 * Selects Top N direct peer companies in the same atomic subSector (falling back to macroDomain).
 */
export function selectDirectPeers(
  currentSlug: string,
  subSector: string,
  macroDomain: string,
  allCompanies: KnowledgeCompanyNode[],
  limit = 3,
): KnowledgeCompanyNode[] {
  const rank = (c: KnowledgeCompanyNode) =>
    (c.avgScore ?? 65) * 1.1 + c.claimCount * 0.8 + c.signalCount * 1.2 + c.bmCoveragePct * 0.2;

  const sameSub = allCompanies
    .filter((c) => c.slug !== currentSlug && c.subSector === subSector)
    .sort((a, b) => rank(b) - rank(a));

  if (sameSub.length >= limit) {
    return sameSub.slice(0, limit);
  }

  const used = new Set([currentSlug, ...sameSub.map((c) => c.slug)]);
  const sameMacro = allCompanies
    .filter((c) => !used.has(c.slug) && c.macroDomain === macroDomain)
    .sort((a, b) => rank(b) - rank(a));

  return [...sameSub, ...sameMacro].slice(0, limit);
}

/**
 * Formats a Weekly Research Digest Markdown for My Desk (followed companies + signals + user's own notes).
 */
export function formatWeeklyResearchDigestMarkdown(input: {
  userDisplayName: string;
  followedCompanies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  notes: CompanyAnnotation[];
  generatedDate?: string;
}): string {
  const dateStr = input.generatedDate || new Date().toISOString().slice(0, 10);
  const lines = [
    `# Starter Race 个人投研周报 · ${dateStr}`,
    '',
    `> 读者：${input.userDisplayName} · 关注标的 ${input.followedCompanies.length} 家 · 命中信号 ${input.recentSignals.length} 条 · 累计研究批注 ${input.notes.length} 条`,
    '',
    '## 一、本周重点关注标的',
  ];

  if (input.followedCompanies.length === 0) {
    lines.push('- 暂未关注公司，建议在「公司」或「发现」页一键关注重点跟踪标的。');
  } else {
    for (const c of input.followedCompanies.slice(0, 12)) {
      lines.push(
        `- **${c.name}**（${c.subSector} · ${c.fundingRound} · 评分 ${c.avgScore ?? '—'} · 论断 ${c.claimCount} 条）：${c.oneLiner}`,
      );
    }
  }

  lines.push('', '## 二、关注标的近期商业与融资信号');
  if (input.recentSignals.length === 0) {
    lines.push('- 近期暂无新增异动信号。');
  } else {
    for (const s of input.recentSignals.slice(0, 10)) {
      lines.push(`- **[${s.signalType}] ${s.companyName}**（${s.detectedAt}）：${s.summary}`);
    }
  }

  lines.push('', '## 三、我的划词标记与研究批注');
  if (input.notes.length === 0) {
    lines.push('- 暂无划词记录，可在任意公司详情页划选段落快速沉淀批注。');
  } else {
    for (const n of input.notes.slice(0, 12)) {
      const kind = n.annotationKind === 'HIGHLIGHT' ? '划词标记' : '研究批注';
      lines.push(`- **[${kind}] ${n.companyName}**（${n.anchorLabel}）`);
      lines.push(`  > "${n.quoteText}"`);
      if (n.comment && n.comment.trim()) {
        lines.push(`  - 批注：${n.comment.trim()}`);
      }
    }
  }

  lines.push('', '---', '*由 Starter Race「我的工作台」自动汇总导出*');
  return lines.join('\n');
}
