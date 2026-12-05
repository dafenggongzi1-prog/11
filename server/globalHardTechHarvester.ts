import fs from 'node:fs';
import path from 'node:path';
import type { EarlyStageSeedEntry } from '../src/lib/earlyStageCatalog';
import {
  buildGlobalInstitutionCoverageGraph,
  evaluateExitExclusion,
  GLOBAL_EXIT_EXCLUSION_LEDGER,
  GLOBAL_REGISTRY_VERIFICATION_MATRIX,
  gradeDealConfidence,
  HARVEST_ROOT_CAUSE_DIAGNOSTICS,
  matchGlobalTop300Institutions,
  normalizeGlobalStage,
  parseMultiCurrencyAmountToUsd,
  type CoverageInputCompany,
  type GlobalHardTechRegion,
  type GlobalInstitutionCoverageGraph,
} from '../src/lib/globalHardTechInstitutions';
import {
  convertGlobalCatalogEntryToSeedEntry,
  GLOBAL_HARDTECH_BENCHMARK_CATALOG,
} from '../src/lib/globalHardTechCatalog';
import { humanizeEditorialCopy } from '../src/lib/editorialVoice';

export interface GlobalFeedChannelSpec {
  id: string;
  region: GlobalHardTechRegion;
  name: string;
  url: string;
  language: 'en' | 'zh' | 'ja' | 'ko';
}

export interface GlobalFeedTelemetry {
  channelId: string;
  region: GlobalHardTechRegion;
  name: string;
  status: 'OK' | 'PARTIAL' | 'ERROR';
  rawItems: number;
  acceptedDeals: number;
  blockedExits: number;
  durationMs: number;
  note?: string;
}

export interface PersistedGlobalHardTechFile {
  updatedAt: string;
  totalEntries: number;
  byRegion: Record<GlobalHardTechRegion, number>;
  blockedExitCount: number;
  confidenceBreakdown: { A: number; B: number; C: number };
  feedTelemetry: GlobalFeedTelemetry[];
  entries: EarlyStageSeedEntry[];
}

export interface GlobalHardTechHarvestOptions {
  regions?: GlobalHardTechRegion[];
  includeLiveFeeds?: boolean;
  maxLiveItemsPerFeed?: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const PERSISTED_PATH = path.join(DATA_DIR, 'global-hardtech-6regions.json');

/**
 * Hardcoded SSRF-safe public hard-tech & VC news feeds spanning all 6 regions (CN/US/EU/JP/KR/IL).
 */
export const GLOBAL_6REGION_FEED_CHANNELS: GlobalFeedChannelSpec[] = [
  {
    id: 'eu-techeu',
    region: 'EU',
    name: 'Tech.eu DeepTech & Funding RSS',
    url: 'https://tech.eu/feed/',
    language: 'en',
  },
  {
    id: 'eu-startups',
    region: 'EU',
    name: 'EU-Startups Funding RSS',
    url: 'https://www.eu-startups.com/feed/',
    language: 'en',
  },
  {
    id: 'il-ctech',
    region: 'IL',
    name: 'CTech by Calcalist (Israel Tech)',
    url: 'https://www.calcalistech.com/ctechnews/rss',
    language: 'en',
  },
  {
    id: 'jp-hardtech-gnews',
    region: 'JP',
    name: 'Japan DeepTech / VC Funding News (JP)',
    url: 'https://news.google.com/rss/search?q=%E8%B3%87%E9%87%91%E8%AA%BF%E9%81%94+AI+%E3%83%AD%E3%83%9C%E3%83%83%E3%83%88+%E5%8D%8A%E5%B0%8E%E4%BD%93&hl=ja&gl=JP&ceid=JP:ja',
    language: 'ja',
  },
  {
    id: 'jp-prtimes',
    region: 'JP',
    name: 'PR TIMES Japan HardTech & Startup RSS (JP)',
    url: 'https://prtimes.jp/index.rdf',
    language: 'ja',
  },
  {
    id: 'kr-hardtech-gnews',
    region: 'KR',
    name: 'Korea DeepTech / AI Semiconductor Funding (KR)',
    url: 'https://news.google.com/rss/search?q=%ED%88%AC%EC%9E%90+%EC%9C%A0%EC%B9%98+AI+%EB%B0%98%EB%8F%84%EC%B2%B4+%EB%A1%9C%EB%B4%87&hl=ko&gl=KR&ceid=KR:ko',
    language: 'ko',
  },
  {
    id: 'kr-platum',
    region: 'KR',
    name: 'Platum Korea Startup Funding RSS (KR)',
    url: 'https://platum.kr/feed',
    language: 'ko',
  },
  {
    id: 'us-tfn',
    region: 'US',
    name: 'TechFundingNews AI & HardTech RSS',
    url: 'https://techfundingnews.com/feed/',
    language: 'en',
  },
  {
    id: 'cn-36kr',
    region: 'CN',
    name: '36氪创投快讯 RSS',
    url: 'https://36kr.com/feed',
    language: 'zh',
  },
];

function stripXml(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml: string, limit: number): Array<{ title: string; link: string; desc: string; pubDate: string }> {
  const items: Array<{ title: string; link: string; desc: string; pubDate: string }> = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, limit)) {
    const title = stripXml((raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '');
    const link = stripXml((raw.match(/<link\b[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '');
    const desc = stripXml((raw.match(/<description\b[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '');
    const pubDate = stripXml((raw.match(/<pubDate\b[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '');
    if (title && link) {
      items.push({ title, link, desc, pubDate });
    }
  }
  return items;
}

const HARD_TECH_SIGNAL_RE =
  /(ai|chip|semiconductor|silicon|photonic|robot|humanoid|quantum|fusion|battery|nuclear|space|aerospace|satellite|cyber|biotech|autonomous|drone|lidar|chips|gpu|npu|芯片|半导体|具身|机器人|光刻|量子|可控核聚变|核聚变|低空|商业航天|生物医药|自动驾驶|大模型|算力|半導体|ロボット|量子|반도체|로봇|양자)/i;

const FUNDING_ACTION_RE =
  /(raises|raised|funding|secures|secured|closes|closed|seed|series\s+[a-d]|融资|获投|领投|完成.*轮|資金調達|シリーズ|투자\s*유치|시리즈)/i;

function slugifyName(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 3) return ascii.slice(0, 48);
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return `global-ht-${hash.toString(36)}`;
}

function extractCandidateName(title: string): string | null {
  const cleaned = title.replace(/^【[^】]+】/, '').replace(/^\[[^\]]+\]/, '').trim();
  const enMatch = cleaned.match(
    /^([A-Z][A-Za-z0-9.\-& ]{1,36}?)\s+(?:raises|secures|closes|lands|bags|snags|nabs|announces|gets)\b/i,
  );
  if (enMatch) return enMatch[1].trim();
  const zhMatch = cleaned.match(/^([\u4e00-\u9fffA-Za-z0-9·]{2,18})(?:完成|宣布|获得|获|拿下)/);
  if (zhMatch) return zhMatch[1].trim();
  return null;
}

function defaultCountryForRegion(region: GlobalHardTechRegion): string {
  switch (region) {
    case 'CN':
      return 'CN';
    case 'US':
      return 'US';
    case 'EU':
      return 'EU';
    case 'JP':
      return 'JP';
    case 'KR':
      return 'KR';
    case 'IL':
      return 'IL';
  }
}

function defaultHqForRegion(region: GlobalHardTechRegion): string {
  switch (region) {
    case 'CN':
      return 'Beijing / Shanghai, China';
    case 'US':
      return 'San Francisco, CA, USA';
    case 'EU':
      return 'Munich / Paris / London, Europe';
    case 'JP':
      return 'Tokyo, Japan';
    case 'KR':
      return 'Seoul, South Korea';
    case 'IL':
      return 'Tel Aviv, Israel';
  }
}

async function fetchSingleFeed(
  spec: GlobalFeedChannelSpec,
  maxItems: number,
): Promise<{ entries: EarlyStageSeedEntry[]; telemetry: GlobalFeedTelemetry }> {
  const startedAt = Date.now();
  const entries: EarlyStageSeedEntry[] = [];
  let blockedExits = 0;
  let rawItems = 0;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const resp = await fetch(spec.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'StarterRaceGlobalHarvester/2.0 (+https://starter-race.local)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
    }).finally(() => clearTimeout(timer));

    if (!resp.ok) {
      return {
        entries,
        telemetry: {
          channelId: spec.id,
          region: spec.region,
          name: spec.name,
          status: 'ERROR',
          rawItems: 0,
          acceptedDeals: 0,
          blockedExits: 0,
          durationMs: Date.now() - startedAt,
          note: `HTTP ${resp.status}`,
        },
      };
    }

    const xml = await resp.text();
    const items = parseRssItems(xml, maxItems);
    rawItems = items.length;

    for (const item of items) {
      const combined = `${item.title} ${item.desc}`;
      if (!HARD_TECH_SIGNAL_RE.test(combined) || !FUNDING_ACTION_RE.test(combined)) {
        continue;
      }
      const companyName = extractCandidateName(item.title);
      if (!companyName || companyName.length < 2) continue;

      const exclusion = evaluateExitExclusion(companyName, combined);
      if (exclusion.excluded) {
        blockedExits += 1;
        continue;
      }

      const matchedInst = matchGlobalTop300Institutions([], combined);
      const parsedAmount = parseMultiCurrencyAmountToUsd(combined);
      const stage = normalizeGlobalStage(combined);
      const parsedDate = item.pubDate ? new Date(item.pubDate) : new Date();
      const announcedAt = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString().slice(0, 10)
        : parsedDate.toISOString().slice(0, 10);

      const gradeResult = gradeDealConfidence({
        hasPrimarySource: Boolean(item.link),
        announcedAt,
        amountUsd: parsedAmount.amountUsd,
        matchedTop300Count: matchedInst.length,
        sourceUrl: item.link,
      });

      const investors =
        matchedInst.length > 0
          ? matchedInst.map((inst) => inst.nameZh)
          : [`${spec.region} 硬科技领投机构（待二次核验）`];

      entries.push({
        slug: slugifyName(companyName),
        name: companyName,
        legalEntity: companyName,
        websiteUrl: item.link,
        hq: defaultHqForRegion(spec.region),
        country: defaultCountryForRegion(spec.region),
        aiCategory: /(chip|silicon|robot|hardware|photonic|quantum|fusion|battery|芯片|机器人|硬件|量子|半導体|반도체)/i.test(
          combined,
        )
          ? 'AI_HARDWARE'
          : 'HYBRID',
        sector: '前沿硬科技与AI基础设施',
        oneLiner: item.title.slice(0, 160),
        productSummary: (item.desc || item.title).slice(0, 260),
        pricingHypothesis: '企业级硬科技交付 / NRE 与长期算力或设备合约（待公开定价页复核）',
        tractionNote: `[置信度 ${gradeResult.grade} 级 · ${spec.name}] ${parsedAmount.amountDisplay || '金额未详述'} · ${stage.bucketZh}`,
        techStack: [spec.region, 'Hard Tech', stage.labelEn],
        foundedAt: announcedAt.slice(0, 4),
        round: stage.labelEn,
        amountUsd: parsedAmount.amountUsd ?? 0,
        announcedAt,
        investors,
      });
    }

    return {
      entries,
      telemetry: {
        channelId: spec.id,
        region: spec.region,
        name: spec.name,
        status: entries.length > 0 ? 'OK' : 'PARTIAL',
        rawItems,
        acceptedDeals: entries.length,
        blockedExits,
        durationMs: Date.now() - startedAt,
        note: entries.length > 0 ? `实时捕获 ${entries.length} 条硬科技融资` : '通道可达，当前窗口内多为非融资资讯或已过滤',
      },
    };
  } catch (err) {
    return {
      entries,
      telemetry: {
        channelId: spec.id,
        region: spec.region,
        name: spec.name,
        status: 'ERROR',
        rawItems,
        acceptedDeals: 0,
        blockedExits,
        durationMs: Date.now() - startedAt,
        note: err instanceof Error ? err.message.slice(0, 100) : '网络超时',
      },
    };
  }
}

export function getAuditedGlobalHardTechBaselineEntries(
  regions?: GlobalHardTechRegion[],
): EarlyStageSeedEntry[] {
  const allowed = regions && regions.length > 0 ? new Set(regions) : null;
  const out: EarlyStageSeedEntry[] = [];
  for (const item of GLOBAL_HARDTECH_BENCHMARK_CATALOG) {
    if (allowed && !allowed.has(item.region)) continue;
    const exclusion = evaluateExitExclusion(item.name, `${item.oneLiner} ${item.roundRaw}`);
    if (exclusion.excluded) continue;
    const converted = convertGlobalCatalogEntryToSeedEntry(item);
    if (converted) {
      out.push(converted);
    }
  }
  return out;
}

export async function harvestGlobalSixRegionHardTech(
  options: GlobalHardTechHarvestOptions = {},
): Promise<PersistedGlobalHardTechFile> {
  const targetRegions: GlobalHardTechRegion[] =
    options.regions && options.regions.length > 0
      ? options.regions
      : ['CN', 'US', 'EU', 'JP', 'KR', 'IL'];
  const includeLiveFeeds = options.includeLiveFeeds !== false;
  const maxLiveItemsPerFeed = options.maxLiveItemsPerFeed ?? 20;

  const targetSet = new Set(targetRegions);
  const selectedFeeds = GLOBAL_6REGION_FEED_CHANNELS.filter((c) => targetSet.has(c.region));

  const feedResults = includeLiveFeeds
    ? await Promise.all(selectedFeeds.map((spec) => fetchSingleFeed(spec, maxLiveItemsPerFeed)))
    : selectedFeeds.map((spec) => ({
        entries: [] as EarlyStageSeedEntry[],
        telemetry: {
          channelId: spec.id,
          region: spec.region,
          name: spec.name,
          status: 'PARTIAL' as const,
          rawItems: 0,
          acceptedDeals: 0,
          blockedExits: 0,
          durationMs: 0,
          note: '仅执行基线校核（跳过外网 RSS）',
        },
      }));

  const normKey = (name: string) =>
    name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '').trim();

  const mergedByKey = new Map<string, EarlyStageSeedEntry>();
  const byRegion: Record<GlobalHardTechRegion, number> = {
    CN: 0,
    US: 0,
    EU: 0,
    JP: 0,
    KR: 0,
    IL: 0,
  };
  const confidenceBreakdown = { A: 0, B: 0, C: 0 };
  let blockedExitCount = 0;

  // 1. Seed audited 6-region benchmark catalog first (guaranteed A/B confidence)
  for (const raw of GLOBAL_HARDTECH_BENCHMARK_CATALOG) {
    if (!targetSet.has(raw.region)) continue;
    const ex = evaluateExitExclusion(raw.name, `${raw.oneLiner} ${raw.roundRaw}`);
    if (ex.excluded) {
      blockedExitCount += 1;
      continue;
    }
    const seed = convertGlobalCatalogEntryToSeedEntry(raw);
    if (!seed) {
      blockedExitCount += 1;
      continue;
    }
    const k = normKey(seed.name);
    mergedByKey.set(k, seed);
    byRegion[raw.region] += 1;
    confidenceBreakdown[seed.confidenceGrade] += 1;
  }

  // 2. Merge live RSS captures (deduplicated & exit-gated)
  for (const res of feedResults) {
    blockedExitCount += res.telemetry.blockedExits;
    for (const liveEntry of res.entries) {
      const k = normKey(liveEntry.name);
      if (!k || mergedByKey.has(k)) continue;
      mergedByKey.set(k, liveEntry);
      byRegion[res.telemetry.region] += 1;
      const gradeMatch = liveEntry.tractionNote.match(/置信度\s+([ABC])/);
      const g = (gradeMatch?.[1] as 'A' | 'B' | 'C') || 'B';
      confidenceBreakdown[g] += 1;
    }
  }

  const entries = Array.from(mergedByKey.values());
  return {
    updatedAt: new Date().toISOString().slice(0, 19).replace('T', ' '),
    totalEntries: entries.length,
    byRegion,
    blockedExitCount,
    confidenceBreakdown,
    feedTelemetry: feedResults.map((r) => r.telemetry),
    entries,
  };
}

export function loadPersistedGlobalHardTechHarvest(): PersistedGlobalHardTechFile | null {
  try {
    if (!fs.existsSync(PERSISTED_PATH)) return null;
    const parsed = JSON.parse(fs.readFileSync(PERSISTED_PATH, 'utf-8')) as Partial<PersistedGlobalHardTechFile>;
    if (!Array.isArray(parsed.entries) || parsed.entries.length === 0) return null;
    return {
      updatedAt: String(parsed.updatedAt || ''),
      totalEntries: Number(parsed.totalEntries || parsed.entries.length),
      byRegion: parsed.byRegion || { CN: 0, US: 0, EU: 0, JP: 0, KR: 0, IL: 0 },
      blockedExitCount: Number(parsed.blockedExitCount || 0),
      confidenceBreakdown: parsed.confidenceBreakdown || { A: 0, B: 0, C: 0 },
      feedTelemetry: Array.isArray(parsed.feedTelemetry) ? parsed.feedTelemetry : [],
      entries: parsed.entries,
    };
  } catch {
    return null;
  }
}

export function savePersistedGlobalHardTechHarvest(payload: PersistedGlobalHardTechFile): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(PERSISTED_PATH, JSON.stringify(payload, null, 2), 'utf-8');
}

export function buildGlobalHardTechDiagnosticsSnapshot(
  companies: CoverageInputCompany[],
  lastMeta: Omit<PersistedGlobalHardTechFile, 'entries'> | null,
): {
  coverageGraph: GlobalInstitutionCoverageGraph;
  rootCauses: typeof HARVEST_ROOT_CAUSE_DIAGNOSTICS;
  registryVerificationMatrix: typeof GLOBAL_REGISTRY_VERIFICATION_MATRIX;
  benchmarkCatalogCounts: { total: number; main: number; supplementary: number };
  exclusionLedgerCount: number;
  exclusionSample: typeof GLOBAL_EXIT_EXCLUSION_LEDGER;
  feedChannels: GlobalFeedChannelSpec[];
  lastHarvest: Omit<PersistedGlobalHardTechFile, 'entries'> | null;
} {
  const mainCount = GLOBAL_HARDTECH_BENCHMARK_CATALOG.filter((i) => !i.isSupplementary).length;
  const suppCount = GLOBAL_HARDTECH_BENCHMARK_CATALOG.filter((i) => Boolean(i.isSupplementary)).length;
  return {
    coverageGraph: buildGlobalInstitutionCoverageGraph(companies),
    rootCauses: HARVEST_ROOT_CAUSE_DIAGNOSTICS,
    registryVerificationMatrix: GLOBAL_REGISTRY_VERIFICATION_MATRIX,
    benchmarkCatalogCounts: {
      total: GLOBAL_HARDTECH_BENCHMARK_CATALOG.length,
      main: mainCount,
      supplementary: suppCount,
    },
    exclusionLedgerCount: GLOBAL_EXIT_EXCLUSION_LEDGER.length,
    exclusionSample: GLOBAL_EXIT_EXCLUSION_LEDGER,
    feedChannels: GLOBAL_6REGION_FEED_CHANNELS,
    lastHarvest: lastMeta,
  };
}

export function humanizeHarvesterNote(note: string): string {
  return humanizeEditorialCopy(note);
}
