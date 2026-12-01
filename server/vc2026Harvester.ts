import fs from 'node:fs';
import path from 'node:path';
import type { EarlyStageSeedEntry } from '../src/lib/earlyStageCatalog';
import {
  classify2026StartupSector,
  cleanPlainText,
  inferGlobalCountryAndHq,
  mergeAndDedupe2026Startups,
  parseFundingNewsArticle,
  parseYc2026Company,
  type Parsed2026StartupCandidate,
  type RawYc2026Item,
} from '../src/lib/vc2026StartupParser';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const VC_2026_HARVEST_PATH = path.join(DATA_DIR, 'vc-2026-startups.json');

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export interface Vc2026SourceTelemetry {
  sourceId: string;
  sourceName: string;
  status: 'OK' | 'PARTIAL' | 'ERROR';
  rawFetched: number;
  accepted2026: number;
  durationMs: number;
  error?: string;
}

export interface PersistedVc2026File {
  updatedAt: string;
  sinceDate: string;
  totalEntries: number;
  sources: Vc2026SourceTelemetry[];
  byMonth: Record<string, number>;
  byCountry: Record<string, number>;
  entries: EarlyStageSeedEntry[];
}

interface WpPostLite {
  id?: number;
  date?: string;
  link?: string;
  title?: { rendered?: string };
  excerpt?: { rendered?: string };
  content?: { rendered?: string };
}

async function fetchWithTimeout(url: string, timeoutMs = 15000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json,text/html;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,zh-CN;q=0.8',
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    }
    return resp;
  } finally {
    clearTimeout(timer);
  }
}

async function harvestWpPaginatedFundingFeed(config: {
  sourceId: string;
  sourceName: string;
  baseUrl: string;
  maxPages: number;
  batchConcurrency?: number;
  defaultCountry?: string;
}): Promise<{ candidates: Parsed2026StartupCandidate[]; rawFetched: number }> {
  const fields = '_fields=id,date,title,excerpt,link';
  const sep = config.baseUrl.includes('?') ? '&' : '?';
  const firstUrl = `${config.baseUrl}${sep}per_page=100&page=1&${fields}`;
  const firstResp = await fetchWithTimeout(firstUrl, 18000);
  const totalPagesHeader = Number(firstResp.headers.get('x-wp-totalpages') || '1');
  const totalPages = Math.min(Math.max(1, totalPagesHeader), config.maxPages);
  const page1Posts = (await firstResp.json()) as WpPostLite[];

  const allPosts: WpPostLite[] = Array.isArray(page1Posts) ? [...page1Posts] : [];
  const concurrency = config.batchConcurrency ?? 4;

  for (let start = 2; start <= totalPages; start += concurrency) {
    const batchPages: number[] = [];
    for (let p = start; p < start + concurrency && p <= totalPages; p += 1) {
      batchPages.push(p);
    }
    const settled = await Promise.allSettled(
      batchPages.map(async (page) => {
        const url = `${config.baseUrl}${sep}per_page=100&page=${page}&${fields}`;
        const r = await fetchWithTimeout(url, 18000);
        const rows = (await r.json()) as WpPostLite[];
        return Array.isArray(rows) ? rows : [];
      }),
    );
    for (const res of settled) {
      if (res.status === 'fulfilled') {
        allPosts.push(...res.value);
      }
    }
  }

  const candidates: Parsed2026StartupCandidate[] = [];
  for (const post of allPosts) {
    const parsed = parseFundingNewsArticle({
      sourceId: config.sourceId,
      sourceName: config.sourceName,
      title: post.title?.rendered || '',
      excerpt: post.excerpt?.rendered || '',
      date: post.date || '',
      link: post.link || config.baseUrl,
      defaultCountry: config.defaultCountry,
    });
    if (parsed) candidates.push(parsed);
  }

  return { candidates, rawFetched: allPosts.length };
}

async function harvestYc2026Batches(): Promise<{
  candidates: Parsed2026StartupCandidate[];
  rawFetched: number;
}> {
  const resp = await fetchWithTimeout('https://yc-oss.github.io/api/companies/all.json', 25000);
  const rows = (await resp.json()) as RawYc2026Item[];
  if (!Array.isArray(rows)) return { candidates: [], rawFetched: 0 };

  const candidates: Parsed2026StartupCandidate[] = [];
  let raw2026 = 0;
  for (const row of rows) {
    if (row.batch && /2026|\b[WSFX]26\b/i.test(row.batch)) {
      raw2026 += 1;
    }
    const parsed = parseYc2026Company(row);
    if (parsed) candidates.push(parsed);
  }
  return { candidates, rawFetched: raw2026 };
}

async function harvestHongShan2026(): Promise<{
  candidates: Parsed2026StartupCandidate[];
  rawFetched: number;
}> {
  const resp = await fetchWithTimeout(
    'https://www.hongshan.com/wp-json/wp/v2/company?after=2026-01-01T00:00:00&per_page=100&_fields=id,date,title,excerpt,content,link',
    15000,
  );
  const rows = (await resp.json()) as WpPostLite[];
  if (!Array.isArray(rows)) return { candidates: [], rawFetched: 0 };

  const candidates: Parsed2026StartupCandidate[] = [];
  for (const r of rows) {
    const name = cleanPlainText(r.title?.rendered || '');
    if (!name || name.length < 2) continue;
    const desc = cleanPlainText(r.excerpt?.rendered || r.content?.rendered || '').slice(0, 260);
    const { country, hq } = inferGlobalCountryAndHq(`${name} ${desc}`, 'CN');
    const { sector, aiCategory, techStack } = classify2026StartupSector(name, desc);
    candidates.push({
      name,
      websiteUrl: r.link || 'https://www.hongshan.com/companies/',
      sourceUrl: r.link || 'https://www.hongshan.com/companies/',
      sourceName: 'HongShan (红杉中国) 2026',
      country,
      hq: country === 'CN' ? '中国' : hq,
      sector,
      aiCategory,
      techStack,
      foundedAt: '2026',
      announcedAt: (r.date || '2026-06-01').slice(0, 10),
      round: 'Series A',
      amountUsd: 0,
      investors: ['HongShan (红杉中国)'],
      oneLiner: desc || `${name}：2026 年获红杉中国投资的「${sector}」赛道初创企业。`,
    });
  }
  return { candidates, rawFetched: rows.length };
}

async function harvestFoundersFund2026(): Promise<{
  candidates: Parsed2026StartupCandidate[];
  rawFetched: number;
}> {
  const resp = await fetchWithTimeout(
    'https://foundersfund.com/wp-json/wp/v2/company?after=2026-01-01T00:00:00&per_page=100&_fields=id,date,title,content,link',
    15000,
  );
  const rows = (await resp.json()) as WpPostLite[];
  if (!Array.isArray(rows)) return { candidates: [], rawFetched: 0 };

  const candidates: Parsed2026StartupCandidate[] = [];
  for (const r of rows) {
    const name = cleanPlainText(r.title?.rendered || '');
    if (!name || name.length < 2) continue;
    const desc = cleanPlainText(r.content?.rendered || '').slice(0, 260);
    const { sector, aiCategory, techStack } = classify2026StartupSector(name, desc);
    candidates.push({
      name,
      websiteUrl: r.link || 'https://foundersfund.com/portfolio/',
      sourceUrl: r.link || 'https://foundersfund.com/portfolio/',
      sourceName: 'Founders Fund 2026',
      country: 'US',
      hq: 'United States',
      sector,
      aiCategory,
      techStack,
      foundedAt: '2026',
      announcedAt: (r.date || '2026-06-01').slice(0, 10),
      round: 'Series A',
      amountUsd: 0,
      investors: ['Founders Fund'],
      oneLiner: desc || `${name}: 2026 portfolio startup backed by Founders Fund in ${sector}.`,
    });
  }
  return { candidates, rawFetched: rows.length };
}

async function harvestA16z2026(): Promise<{
  candidates: Parsed2026StartupCandidate[];
  rawFetched: number;
}> {
  const resp = await fetchWithTimeout('https://a16z.com/portfolio/', 20000);
  const html = await resp.text();
  const marker = 'window.a16z_portfolio_companies';
  const startIdx = html.indexOf(marker);
  if (startIdx < 0) return { candidates: [], rawFetched: 0 };
  const eqIdx = html.indexOf('[', startIdx);
  const endScriptIdx = html.indexOf('</script>', eqIdx);
  if (eqIdx < 0 || endScriptIdx < 0) return { candidates: [], rawFetched: 0 };
  let rawSlice = html.slice(eqIdx, endScriptIdx).trim();
  const lastBracket = rawSlice.lastIndexOf(']');
  if (lastBracket > 0) rawSlice = rawSlice.slice(0, lastBracket + 1);

  type A16zRow = {
    title?: string;
    web?: string;
    year_founded?: string;
    stages?: string[] | string;
    stage?: string;
    exit_date?: string;
    overview?: string;
    categories?: string[] | string;
    category?: string;
  };
  const parsed = JSON.parse(rawSlice) as A16zRow[];
  if (!Array.isArray(parsed)) return { candidates: [], rawFetched: 0 };

  const candidates: Parsed2026StartupCandidate[] = [];
  let matched2026 = 0;
  for (const row of parsed) {
    if (String(row.year_founded || '').trim() !== '2026') continue;
    if (row.exit_date && String(row.exit_date).trim().length > 0) continue;
    matched2026 += 1;
    const name = cleanPlainText(row.title || '');
    if (!name) continue;
    const desc = cleanPlainText(row.overview || '').slice(0, 260);
    const catStr = [
      row.category || '',
      Array.isArray(row.categories) ? row.categories.join(' ') : row.categories || '',
    ]
      .join(' ')
      .trim();
    const { sector, aiCategory, techStack } = classify2026StartupSector(name, desc, catStr);
    const stageStr = `${row.stage || ''} ${Array.isArray(row.stages) ? row.stages.join(' ') : row.stages || ''}`;
    const round = /seed/i.test(stageStr) ? 'Seed' : /series\s*b/i.test(stageStr) ? 'Series B' : 'Series A';
    candidates.push({
      name,
      websiteUrl: row.web && /^https?:\/\//i.test(row.web) ? row.web : 'https://a16z.com/portfolio/',
      sourceUrl: 'https://a16z.com/portfolio/',
      sourceName: 'a16z 2026',
      country: 'US',
      hq: 'United States',
      sector,
      aiCategory,
      techStack,
      foundedAt: '2026',
      announcedAt: '2026-06-01',
      round,
      amountUsd: 0,
      investors: ['Andreessen Horowitz (a16z)'],
      oneLiner: desc || `${name}: 2026 startup backed by Andreessen Horowitz (a16z) in ${sector}.`,
    });
  }
  return { candidates, rawFetched: matched2026 };
}

export function loadPersistedVc2026Harvest(): PersistedVc2026File | null {
  try {
    if (!fs.existsSync(VC_2026_HARVEST_PATH)) return null;
    const raw = fs.readFileSync(VC_2026_HARVEST_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedVc2026File>;
    if (!Array.isArray(parsed.entries)) return null;
    return {
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      sinceDate: parsed.sinceDate || '2026-01-01',
      totalEntries: parsed.entries.length,
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      byMonth: parsed.byMonth || {},
      byCountry: parsed.byCountry || {},
      entries: parsed.entries,
    };
  } catch {
    return null;
  }
}

export function savePersistedVc2026Harvest(payload: PersistedVc2026File): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${VC_2026_HARVEST_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf-8');
  fs.renameSync(tmpPath, VC_2026_HARVEST_PATH);
}

export async function harvestLive2026VcStartups(): Promise<PersistedVc2026File> {
  const tasks: Array<{
    sourceId: string;
    sourceName: string;
    run: () => Promise<{ candidates: Parsed2026StartupCandidate[]; rawFetched: number }>;
  }> = [
    {
      sourceId: 'yc-2026',
      sourceName: 'Y Combinator 2026 Batches (W26/X26/S26/F26)',
      run: harvestYc2026Batches,
    },
    {
      sourceId: 'pulse2-2026-q1',
      sourceName: 'Pulse 2.0 (2026 Q1–Apr)',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'pulse2',
          sourceName: 'Pulse 2.0',
          baseUrl:
            'https://pulse2.com/wp-json/wp/v2/posts?search=raises&after=2026-01-01T00:00:00&before=2026-05-01T00:00:00',
          maxPages: 6,
          batchConcurrency: 3,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'pulse2-2026-h2',
      sourceName: 'Pulse 2.0 (2026 May–Nov)',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'pulse2',
          sourceName: 'Pulse 2.0',
          baseUrl: 'https://pulse2.com/wp-json/wp/v2/posts?search=raises&after=2026-05-01T00:00:00',
          maxPages: 25,
          batchConcurrency: 5,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'siliconangle-2026-h1',
      sourceName: 'SiliconANGLE (2026 Jan–May)',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'siliconangle',
          sourceName: 'SiliconANGLE',
          baseUrl:
            'https://siliconangle.com/wp-json/wp/v2/posts?search=raises&after=2026-01-01T00:00:00&before=2026-06-01T00:00:00',
          maxPages: 6,
          batchConcurrency: 3,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'siliconangle-2026-h2',
      sourceName: 'SiliconANGLE (2026 Jun–Nov)',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'siliconangle',
          sourceName: 'SiliconANGLE',
          baseUrl:
            'https://siliconangle.com/wp-json/wp/v2/posts?search=raises&after=2026-06-01T00:00:00',
          maxPages: 7,
          batchConcurrency: 3,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'techcrunch-2026',
      sourceName: 'TechCrunch Venture 2026',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'techcrunch',
          sourceName: 'TechCrunch Venture',
          baseUrl:
            'https://techcrunch.com/wp-json/wp/v2/posts?categories=577030455&search=raises&after=2026-01-01T00:00:00',
          maxPages: 5,
          batchConcurrency: 3,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'alleywatch-2026',
      sourceName: 'AlleyWatch NYC 2026 VC Deals',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'alleywatch',
          sourceName: 'AlleyWatch',
          baseUrl: 'https://www.alleywatch.com/wp-json/wp/v2/posts?search=raises&after=2026-01-01T00:00:00',
          maxPages: 2,
          batchConcurrency: 2,
          defaultCountry: 'US',
        }),
    },
    {
      sourceId: 'technode-2026',
      sourceName: 'TechNode China 2026 VC Deals',
      run: () =>
        harvestWpPaginatedFundingFeed({
          sourceId: 'technode',
          sourceName: 'TechNode China',
          baseUrl: 'https://technode.com/wp-json/wp/v2/posts?search=raises&after=2026-01-01T00:00:00',
          maxPages: 2,
          batchConcurrency: 2,
          defaultCountry: 'CN',
        }),
    },
    {
      sourceId: 'hongshan-2026',
      sourceName: 'HongShan (红杉中国) 2026 Portfolio',
      run: harvestHongShan2026,
    },
    {
      sourceId: 'foundersfund-2026',
      sourceName: 'Founders Fund 2026 Portfolio',
      run: harvestFoundersFund2026,
    },
    {
      sourceId: 'a16z-2026',
      sourceName: 'a16z 2026 Founded Portfolio',
      run: harvestA16z2026,
    },
  ];

  const allCandidates: Parsed2026StartupCandidate[] = [];
  const sources: Vc2026SourceTelemetry[] = [];

  const settled = await Promise.allSettled(
    tasks.map(async (task) => {
      const t0 = Date.now();
      try {
        const res = await task.run();
        return { task, res, durationMs: Date.now() - t0 };
      } catch (err) {
        return {
          task,
          res: { candidates: [] as Parsed2026StartupCandidate[], rawFetched: 0 },
          durationMs: Date.now() - t0,
          error: err instanceof Error ? err.message : '抓取失败',
        };
      }
    }),
  );

  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      const { task, res, durationMs, error } = outcome.value;
      allCandidates.push(...res.candidates);
      sources.push({
        sourceId: task.sourceId,
        sourceName: task.sourceName,
        status: error ? 'ERROR' : res.candidates.length > 0 ? 'OK' : 'PARTIAL',
        rawFetched: res.rawFetched,
        accepted2026: res.candidates.length,
        durationMs,
        error,
      });
    }
  }

  const merged = mergeAndDedupe2026Startups(allCandidates);

  const payload: PersistedVc2026File = {
    updatedAt: new Date().toISOString(),
    sinceDate: '2026-01-01',
    totalEntries: merged.entries.length,
    sources,
    byMonth: merged.stats.byMonth,
    byCountry: merged.stats.byCountry,
    entries: merged.entries,
  };

  savePersistedVc2026Harvest(payload);
  return payload;
}
