import fs from 'node:fs';
import path from 'node:path';
import type { EarlyStageSeedEntry } from '../src/lib/earlyStageCatalog';
import {
  mergeAndFilterVcPortfolioItems,
  VC_SOURCE_REGISTRY,
  type RawVcPortfolioItem,
  type VcSourceDefinition,
} from '../src/lib/vcHardTechFilter';
import type { VcSourceTelemetry } from '../src/types/starace';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const VC_HARVEST_PATH = path.join(DATA_DIR, 'vc-hardtech-harvest.json');

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

export interface PersistedVcHarvestFile {
  updatedAt: string;
  totalEntries: number;
  usCount: number;
  cnCount: number;
  sources: VcSourceTelemetry[];
  entries: EarlyStageSeedEntry[];
}

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"');
}

function stripHtml(raw: string): string {
  return decodeHtmlEntities(raw.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchTextWithTimeout(url: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7',
      },
      signal: controller.signal,
    });
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
    }
    return await resp.text();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 15000): Promise<T> {
  const txt = await fetchTextWithTimeout(url, timeoutMs);
  return JSON.parse(txt) as T;
}

// 1. Y Combinator (YC OSS Public JSON — 6,400+ companies)
async function harvestYc(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  type YcItem = {
    name?: string;
    slug?: string;
    website?: string;
    all_locations?: string;
    one_liner?: string;
    long_description?: string;
    industry?: string;
    subindustry?: string;
    tags?: string[];
    batch?: string;
    status?: string;
    team_size?: number | null;
  };
  const data = await fetchJsonWithTimeout<YcItem[]>(vc.portfolioUrl, 25000);
  if (!Array.isArray(data)) return [];
  const out: RawVcPortfolioItem[] = [];
  for (const row of data) {
    if (!row.name) continue;
    const desc = [row.one_liner || '', row.long_description || '']
      .map((s) => s.trim())
      .filter(Boolean)
      .join(' — ')
      .slice(0, 400);
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name: row.name.trim(),
      websiteUrl: row.website || (row.slug ? `https://www.ycombinator.com/companies/${row.slug}` : vc.portfolioUrl),
      description: desc,
      sectorHint: [row.industry, row.subindustry].filter(Boolean).join(' / '),
      tags: Array.isArray(row.tags) ? row.tags : [],
      location: row.all_locations || '',
      statusRaw: row.status || 'Active',
      batch: row.batch || '',
      teamSize: typeof row.team_size === 'number' ? row.team_size : null,
      sourceUrl: row.slug ? `https://www.ycombinator.com/companies/${row.slug}` : vc.portfolioUrl,
    });
  }
  return out;
}

// 2. Andreessen Horowitz (a16z) — Embedded JSON window.a16z_portfolio_companies
async function harvestA16z(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 20000);
  const marker = 'window.a16z_portfolio_companies';
  const startIdx = html.indexOf(marker);
  if (startIdx < 0) {
    throw new Error('未在 a16z 页面定位到 portfolio JSON 数组');
  }
  const eqIdx = html.indexOf('[', startIdx);
  const endScriptIdx = html.indexOf('</script>', eqIdx);
  if (eqIdx < 0 || endScriptIdx < 0) {
    throw new Error('a16z JSON 脚本边界解析失败');
  }
  let rawSlice = html.slice(eqIdx, endScriptIdx).trim();
  const lastBracket = rawSlice.lastIndexOf(']');
  if (lastBracket > 0) {
    rawSlice = rawSlice.slice(0, lastBracket + 1);
  }
  type A16zRow = {
    title?: string;
    web?: string;
    year_founded?: string;
    stages?: string[] | string;
    stage?: string;
    exit_date?: string;
    overview?: string;
    ticker_symbol?: string;
    acquirer?: string;
    categories?: string[] | string;
    category?: string;
  };
  const parsed = JSON.parse(rawSlice) as A16zRow[];
  if (!Array.isArray(parsed)) return [];
  const out: RawVcPortfolioItem[] = [];
  for (const row of parsed) {
    const name = stripHtml(row.title || '');
    if (!name) continue;
    const stageStr = [
      row.stage || '',
      Array.isArray(row.stages) ? row.stages.join(' ') : row.stages || '',
    ]
      .join(' ')
      .trim();
    const catStr = [
      row.category || '',
      Array.isArray(row.categories) ? row.categories.join(' ') : row.categories || '',
    ]
      .join(' ')
      .trim();
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: row.web && /^https?:\/\//i.test(row.web) ? row.web : vc.portfolioUrl,
      description: stripHtml(row.overview || ''),
      sectorHint: catStr || 'a16z Portfolio',
      stageRaw: stageStr,
      foundedAt: row.year_founded ? String(row.year_founded) : undefined,
      hasExit: Boolean(row.exit_date && String(row.exit_date).trim().length > 0),
      tickerOrAcquirer: row.ticker_symbol || row.acquirer || '',
      countryHint: 'US',
      sourceUrl: vc.portfolioUrl,
    });
  }
  return out;
}

// 3. Qiming Venture Partners (启明创投) — Live HTML portfolio list (420+ CN/US companies)
async function harvestQiming(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 20000);
  const out: RawVcPortfolioItem[] = [];
  const liRegex = /<li[^>]*class="[^"]*portfolio-list[^"]*"[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null;
  while ((match = liRegex.exec(html)) !== null) {
    const block = match[1];
    const nameMatch = block.match(/class="[^"]*portfolio-name[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const typeMatch = block.match(/class="[^"]*p-type[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
    const descMatch = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const linkMatch = block.match(/<a[^>]*class="[^"]*outlink[^"]*"[^>]*href="([^"]+)"/i);
    const name = stripHtml(nameMatch?.[1] || '');
    if (!name) continue;
    const sectorHint = stripHtml(typeMatch?.[1] || '');
    const description = stripHtml(descMatch?.[1] || '');
    const websiteUrl = linkMatch?.[1] && /^https?:\/\//i.test(linkMatch[1]) ? linkMatch[1] : vc.portfolioUrl;
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl,
      description,
      sectorHint: sectorHint || '硬科技 / 医疗健康',
      tags: sectorHint ? [sectorHint] : [],
      countryHint: /[\u4e00-\u9fff]/.test(`${name} ${description}`) ? 'CN' : undefined,
      sourceUrl: vc.portfolioUrl,
    });
  }
  return out;
}

// 4. DCVC (Data Collective) — Pure Deep Tech / Hard Tech portfolio (300+ companies)
async function harvestDcvc(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 20000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  // Match company cards with figure-link and surrounding card copy
  const cardRegex =
    /<a[^>]*class="[^"]*company-card__figure-link[^"]*"[^>]*href="([^"]+)"[^>]*aria-label="([^"]+)"[^>]*>([\s\S]*?)<\/article>/gi;
  let m: RegExpExecArray | null;
  while ((m = cardRegex.exec(html)) !== null) {
    const href = m[1];
    const name = stripHtml(m[2]);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const body = stripHtml(m[3]).replace(name, '').trim();
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: href.startsWith('http') ? href : `https://www.dcvc.com${href}`,
      description: body.slice(0, 320),
      sectorHint: '',
      tags: [],
      countryHint: 'US',
      sourceUrl: href.startsWith('http') ? href : `https://www.dcvc.com${href}`,
    });
  }

  // Fallback pattern if <article> boundary differs
  if (out.length < 30) {
    const linkRe =
      /<a[^>]*class="[^"]*company-card__figure-link[^"]*"[^>]*>/gi;
    let lm: RegExpExecArray | null;
    while ((lm = linkRe.exec(html)) !== null) {
      const tag = lm[0];
      const hrefM = tag.match(/href="([^"]+)"/i);
      const ariaM = tag.match(/aria-label="([^"]+)"/i);
      const name = stripHtml(ariaM?.[1] || '');
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      const href = hrefM?.[1] || vc.portfolioUrl;
      const nearby = html.slice(lm.index, lm.index + 900);
      const pMatch = nearby.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
      const desc = stripHtml(pMatch?.[1] || '');
      out.push({
        vcId: vc.id,
        vcName: vc.name,
        name,
        websiteUrl: href.startsWith('http') ? href : `https://www.dcvc.com${href}`,
        description: desc.slice(0, 320),
        sectorHint: '',
        tags: [],
        countryHint: 'US',
        sourceUrl: href.startsWith('http') ? href : `https://www.dcvc.com${href}`,
      });
    }
  }
  return out;
}

// 5. Breakthrough Energy Ventures (BEV) — 200+ Hard Tech Fusion/Energy/Materials/Battery startups
async function harvestBev(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 20000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  // Extract JSON objects embedded in BEV portfolio payload:
  // "title":{"name":"title","type":"text","value":"..."} ... "description":{"name":"description","type":"text","value":"..."}
  const titleRe =
    /"title"\s*:\s*\{\s*"name"\s*:\s*"title"\s*,\s*"type"\s*:\s*"text"\s*,\s*"value"\s*:\s*"((?:\\.|[^"\\])*)"\s*\}/g;
  let m: RegExpExecArray | null;
  while ((m = titleRe.exec(html)) !== null) {
    let name = '';
    try {
      name = JSON.parse(`"${m[1]}"`) as string;
    } catch {
      name = m[1];
    }
    name = stripHtml(name);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());

    const windowSlice = html.slice(m.index, m.index + 2400);
    const descM = windowSlice.match(
      /"description"\s*:\s*\{\s*"name"\s*:\s*"description"\s*,\s*"type"\s*:\s*"(?:text|textarea|richtext)"\s*,\s*"value"\s*:\s*"((?:\\.|[^"\\])*)"/,
    );
    const urlM = windowSlice.match(
      /"(?:website|url|link)"\s*:\s*\{[^}]*"value"\s*:\s*"(https?:\\\/\\\/[^"]+|https?:\/\/[^"]+)"/i,
    );
    let desc = '';
    if (descM) {
      try {
        desc = stripHtml(JSON.parse(`"${descM[1]}"`) as string);
      } catch {
        desc = stripHtml(descM[1]);
      }
    }
    let websiteUrl = vc.portfolioUrl;
    if (urlM) {
      websiteUrl = urlM[1].replace(/\\\//g, '/');
    }
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl,
      description: desc.slice(0, 360),
      sectorHint: 'Clean Energy, Fusion & Advanced Materials Hard Tech',
      tags: ['Clean Energy', 'Deep Tech'],
      countryHint: 'US',
      sourceUrl: vc.portfolioUrl,
    });
  }
  return out;
}

// 6. HongShan (红杉中国) — Official WP REST JSON API (paginated)
async function harvestHongShan(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  type WpCompany = {
    title?: { rendered?: string };
    excerpt?: { rendered?: string };
    content?: { rendered?: string };
    link?: string;
    slug?: string;
    class_list?: string[];
  };
  const out: RawVcPortfolioItem[] = [];
  for (let page = 1; page <= 4; page += 1) {
    try {
      const rows = await fetchJsonWithTimeout<WpCompany[]>(
        `https://www.hongshan.com/wp-json/wp/v2/company?per_page=100&page=${page}`,
        15000,
      );
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const r of rows) {
        const name = stripHtml(r.title?.rendered || '');
        if (!name) continue;
        const classes = Array.isArray(r.class_list) ? r.class_list.join(' ') : '';
        const desc = stripHtml(r.excerpt?.rendered || r.content?.rendered || '');
        const isTechOrHealth =
          /tech|health|bio|med|ai|hardware|deep|energy|robot|chip|semi|industrial|enterprise/i.test(
            `${classes} ${desc} ${name}`,
          );
        out.push({
          vcId: vc.id,
          vcName: vc.name,
          name,
          websiteUrl: r.link || vc.portfolioUrl,
          description: desc.slice(0, 320),
          sectorHint: isTechOrHealth ? `红杉中国硬科技与医疗 ${classes}` : classes,
          tags: ['红杉中国', '中国早期科技'],
          countryHint: 'CN',
          sourceUrl: r.link || vc.portfolioUrl,
        });
      }
      if (rows.length < 100) break;
    } catch {
      break;
    }
  }
  return out;
}

// 7. Khosla Ventures — Live HTML portfolio cards
async function harvestKhosla(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 18000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  const imgRe = /<img[^>]*alt="([^"]+)"[^>]*class="[^"]*company-card-image[^"]*"[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = imgRe.exec(html)) !== null) {
    const name = stripHtml(m[1]).replace(/\s+logo$/i, '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const slice = html.slice(Math.max(0, m.index - 250), m.index + 800);
    const titleM = slice.match(/class="[^"]*company-card-title[^"]*"[^>]*>([\s\S]*?)<\//i);
    const hrefM = slice.match(/href="(https?:\/\/[^"]+)"/i);
    const desc = stripHtml(titleM?.[1] || '');
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: hrefM?.[1] || vc.portfolioUrl,
      description: desc.slice(0, 320),
      sectorHint: '',
      countryHint: 'US',
      sourceUrl: hrefM?.[1] || vc.portfolioUrl,
    });
  }
  return out;
}

// 8. Lowercarbon Capital — Live HTML Hard Tech climate/fusion/energy/materials cards
async function harvestLowercarbon(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 18000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  const cardRe =
    /<a[^>]*class="[^"]*company-card[^"]*"[^>]*href="(https?:\/\/lowercarbon\.com\/company\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = cardRe.exec(html)) !== null) {
    const href = m[1];
    const body = m[2];
    const altM = body.match(/alt="([^"]+)"/i);
    const descM = body.match(/<h4[^>]*class="[^"]*title-lg-company[^"]*"[^>]*>([\s\S]*?)<\/h4>/i);
    const slugFallback = href
      .replace(/\/+$/, '')
      .split('/')
      .pop()
      ?.replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    const name = stripHtml(altM?.[1] || slugFallback || '').replace(/\s+logo$/i, '').trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const desc = stripHtml(descM?.[1] || '');
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: href,
      description: desc.slice(0, 320),
      sectorHint: 'Hard Tech Climate, Fusion & Advanced Materials',
      tags: ['Climate Hardware', 'Deep Tech'],
      countryHint: 'US',
      sourceUrl: href,
    });
  }
  return out;
}

// 9. Founders Fund — Official WP REST JSON API
async function harvestFoundersFund(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  type WpRow = {
    title?: { rendered?: string };
    content?: { rendered?: string };
    link?: string;
  };
  const out: RawVcPortfolioItem[] = [];
  for (let page = 1; page <= 2; page += 1) {
    try {
      const rows = await fetchJsonWithTimeout<WpRow[]>(
        `https://foundersfund.com/wp-json/wp/v2/company?per_page=100&page=${page}`,
        15000,
      );
      if (!Array.isArray(rows) || rows.length === 0) break;
      for (const r of rows) {
        const name = stripHtml(r.title?.rendered || '');
        if (!name) continue;
        const desc = stripHtml(r.content?.rendered || '');
        out.push({
          vcId: vc.id,
          vcName: vc.name,
          name,
          websiteUrl: r.link || vc.portfolioUrl,
          description: desc.slice(0, 340),
          sectorHint: '',
          countryHint: 'US',
          sourceUrl: r.link || vc.portfolioUrl,
        });
      }
      if (rows.length < 100) break;
    } catch {
      break;
    }
  }
  return out;
}

// 10. Shunwei Capital (顺为资本) — Live HTML masonry items
async function harvestShunwei(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 18000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  const itemRe = /data-masonry-filter="([^"]*)"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(html)) !== null) {
    const filter = stripHtml(m[1]);
    const block = m[2];
    const h3 = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
    const p = block.match(/<p[^>]*class="[^"]*text-justify[^"]*"[^>]*>([\s\S]*?)<\/p>/i);
    const link = block.match(/href="(https?:\/\/[^"]+)"/i);
    const name = stripHtml(h3?.[1] || '');
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: link?.[1] || vc.portfolioUrl,
      description: stripHtml(p?.[1] || '').slice(0, 340),
      sectorHint: filter,
      tags: filter ? [filter] : [],
      countryHint: 'CN',
      sourceUrl: vc.portfolioUrl,
    });
  }

  // Fallback simpler h3 + p scan if wrapper div depth varies
  if (out.length < 15) {
    const simpleRe = /<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/gi;
    let sm: RegExpExecArray | null;
    while ((sm = simpleRe.exec(html)) !== null) {
      const name = stripHtml(sm[1]);
      if (!name || name.length > 48 || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push({
        vcId: vc.id,
        vcName: vc.name,
        name,
        websiteUrl: vc.portfolioUrl,
        description: stripHtml(sm[2]).slice(0, 340),
        sectorHint: '',
        tags: ['顺为资本'],
        countryHint: 'CN',
        sourceUrl: vc.portfolioUrl,
      });
    }
  }
  return out;
}

// 11. Lux Capital — Live HTML hard-tech featured companies
async function harvestLux(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 18000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  const nameRe = /class="[^"]*company_name[^"]*"[^>]*>([\s\S]*?)<\//gi;
  let m: RegExpExecArray | null;
  while ((m = nameRe.exec(html)) !== null) {
    const name = stripHtml(m[1]);
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const nearby = html.slice(Math.max(0, m.index - 200), m.index + 700);
    const descM = nearby.match(/class="[^"]*company[_-](?:desc|summary|blurb|tagline)[^"]*"[^>]*>([\s\S]*?)<\//i);
    const hrefM = nearby.match(/href="(https?:\/\/(?!www\.luxcapital)[^"]+)"/i);
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: hrefM?.[1] || vc.portfolioUrl,
      description: stripHtml(descM?.[1] || ''),
      sectorHint: '',
      tags: [],
      countryHint: 'US',
      sourceUrl: vc.portfolioUrl,
    });
  }
  return out;
}

// 12. Playground Global — Pure Deep Tech / Silicon / Quantum / Robotics VC
async function harvestPlayground(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const html = await fetchTextWithTimeout(vc.portfolioUrl, 18000);
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  const descRe = /class="[^"]*portfolio-card-text[^"]*"[^>]*>([\s\S]*?)<\//gi;
  let m: RegExpExecArray | null;
  while ((m = descRe.exec(html)) !== null) {
    const desc = stripHtml(m[1]);
    const before = html.slice(Math.max(0, m.index - 900), m.index + 400);
    const altM = before.match(/alt="([^"]{2,60})"/i);
    const hrefM = before.match(/href="(https?:\/\/(?!playground\.global)[^"]+)"/i);
    let name = stripHtml(altM?.[1] || '').replace(/\s*(logo|icon|wordmark)\s*/gi, '').trim();
    if (!name && hrefM?.[1]) {
      try {
        const host = new URL(hrefM[1]).hostname.replace(/^www\./, '').split('.')[0];
        name = host.charAt(0).toUpperCase() + host.slice(1);
      } catch {
        name = '';
      }
    }
    if (!name || name.length < 2 || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push({
      vcId: vc.id,
      vcName: vc.name,
      name,
      websiteUrl: hrefM?.[1] || vc.portfolioUrl,
      description: desc.slice(0, 320),
      sectorHint: '',
      tags: [],
      countryHint: 'US',
      sourceUrl: vc.portfolioUrl,
    });
  }
  return out;
}

// 13. IDG Capital (IDG资本) — Live HTML portfolio highlights + RSS fallback when SPA renders empty
async function harvestIdg(vc: VcSourceDefinition): Promise<RawVcPortfolioItem[]> {
  const out: RawVcPortfolioItem[] = [];
  const seen = new Set<string>();

  try {
    const html = await fetchTextWithTimeout(vc.portfolioUrl, 12000);
    const cardRe = /<a[^>]*href="([^"]*\/portfolio\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = cardRe.exec(html)) !== null) {
      const href = m[1];
      const text = stripHtml(m[2]);
      if (!text || text.length < 2 || text.length > 140) continue;
      const name = text.split(/[·|\-–—]/)[0].trim();
      if (!name || name.length < 2 || /portfolio|view all|learn more|投资组合/i.test(name)) continue;
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push({
        vcId: vc.id,
        vcName: vc.name,
        name,
        websiteUrl: href.startsWith('http') ? href : `https://www.idgcapital.com${href}`,
        description: text,
        sectorHint: 'IDG Capital Tech & Hardware',
        sourceUrl: href.startsWith('http') ? href : `https://www.idgcapital.com${href}`,
      });
    }
  } catch {
    // Fall through to live syndication fallback below
  }

  // Fallback: IDG official site is JS-rendered SPA; fetch recent IDG-backed deals via Google News CN RSS
  if (out.length === 0) {
    const rssUrl =
      'https://news.google.com/rss/search?q=IDG%E8%B5%84%E6%9C%AC+%E5%AE%8C%E6%88%90+%E8%9E%8D%E8%B5%84&hl=zh-CN&gl=CN&ceid=CN:zh-Hans';
    const xml = await fetchTextWithTimeout(rssUrl, 10000);
    const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRe.exec(xml)) !== null) {
      const titleM = m[1].match(/<title>([\s\S]*?)<\/title>/i);
      const linkM = m[1].match(/<link>([\s\S]*?)<\/link>/i);
      const title = stripHtml(titleM?.[1] || '').replace(/\s*[-—–]\s*[^-—–]{2,20}$/, '').trim();
      const link = stripHtml(linkM?.[1] || vc.portfolioUrl);
      const nameM = title.match(/[「『“"]([^「」『』“”"]{2,18})[」』”"]|^([^，,：:|｜]{2,16}?)(?:完成|获)/);
      const name = (nameM?.[1] || nameM?.[2] || '').trim();
      if (!name || name.length < 2 || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      out.push({
        vcId: vc.id,
        vcName: vc.name,
        name,
        websiteUrl: link,
        description: title,
        sectorHint: 'IDG资本 硬科技与 AI 投资组合',
        countryHint: 'CN',
        sourceUrl: link,
      });
    }
  }

  return out;
}

const HARVESTER_BY_ID: Record<string, (vc: VcSourceDefinition) => Promise<RawVcPortfolioItem[]>> = {
  yc: harvestYc,
  a16z: harvestA16z,
  qiming: harvestQiming,
  dcvc: harvestDcvc,
  bev: harvestBev,
  hongshan: harvestHongShan,
  khosla: harvestKhosla,
  lowercarbon: harvestLowercarbon,
  foundersfund: harvestFoundersFund,
  shunwei: harvestShunwei,
  lux: harvestLux,
  playground: harvestPlayground,
  idg: harvestIdg,
};

export function loadPersistedVcHardTechHarvest(): PersistedVcHarvestFile | null {
  try {
    if (!fs.existsSync(VC_HARVEST_PATH)) return null;
    const raw = fs.readFileSync(VC_HARVEST_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<PersistedVcHarvestFile>;
    if (!Array.isArray(parsed.entries)) return null;
    return {
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      totalEntries: parsed.entries.length,
      usCount: typeof parsed.usCount === 'number' ? parsed.usCount : parsed.entries.filter((e) => e.country === 'US').length,
      cnCount: typeof parsed.cnCount === 'number' ? parsed.cnCount : parsed.entries.filter((e) => e.country === 'CN').length,
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      entries: parsed.entries,
    };
  } catch {
    return null;
  }
}

export function savePersistedVcHardTechHarvest(payload: PersistedVcHarvestFile): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${VC_HARVEST_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf-8');
  fs.renameSync(tmpPath, VC_HARVEST_PATH);
}

export async function harvestLiveVcHardTechPortfolios(options: {
  vcIds?: string[];
  countries?: Array<'US' | 'CN'>;
  strictPreSeriesC?: boolean;
  hardTechDirectionFilter?: string;
  maxCount?: number;
} = {}): Promise<{
  entries: EarlyStageSeedEntry[];
  sourceTelemetry: VcSourceTelemetry[];
  stats: ReturnType<typeof mergeAndFilterVcPortfolioItems>['stats'];
}> {
  const selectedIds =
    options.vcIds && options.vcIds.length > 0
      ? new Set(options.vcIds.map((id) => id.trim().toLowerCase()))
      : null;

  const targetVcs = VC_SOURCE_REGISTRY.filter((vc) => {
    if (selectedIds && !selectedIds.has(vc.id)) return false;
    if (options.countries && options.countries.length === 1) {
      const only = options.countries[0];
      if (vc.region !== 'US_CN' && vc.region !== only) return false;
    }
    return true;
  });

  const allRaw: RawVcPortfolioItem[] = [];
  const sourceTelemetry: VcSourceTelemetry[] = [];

  const settled = await Promise.allSettled(
    targetVcs.map(async (vc) => {
      const t0 = Date.now();
      const fn = HARVESTER_BY_ID[vc.id];
      if (!fn) {
        return {
          vc,
          raw: [] as RawVcPortfolioItem[],
          durationMs: 0,
          error: '未注册该 VC 采集适配器',
        };
      }
      try {
        const raw = await fn(vc);
        return { vc, raw, durationMs: Date.now() - t0 };
      } catch (err) {
        return {
          vc,
          raw: [] as RawVcPortfolioItem[],
          durationMs: Date.now() - t0,
          error: err instanceof Error ? err.message : '抓取超时或接口异常',
        };
      }
    }),
  );

  for (const outcome of settled) {
    if (outcome.status === 'fulfilled') {
      const { vc, raw, durationMs, error } = outcome.value;
      allRaw.push(...raw);
      sourceTelemetry.push({
        vcId: vc.id,
        vcName: vc.name,
        vcNameZh: vc.nameZh,
        region: vc.region,
        sourceUrl: vc.portfolioUrl,
        status: error ? 'ERROR' : raw.length > 0 ? 'OK' : 'PARTIAL',
        rawFetched: raw.length,
        hardTechMatched: 0,
        preSeriesCEligible: 0,
        durationMs,
        error,
      });
    }
  }

  const merged = mergeAndFilterVcPortfolioItems(allRaw, {
    countries: options.countries && options.countries.length > 0 ? options.countries : ['US', 'CN'],
    strictPreSeriesC: options.strictPreSeriesC !== false,
    hardTechDirectionFilter: options.hardTechDirectionFilter || 'ALL',
    maxCount: options.maxCount ?? 2200,
  });

  // Backfill per-VC kept counts from merged stats
  for (const tele of sourceTelemetry) {
    const vcDef = VC_SOURCE_REGISTRY.find((v) => v.id === tele.vcId);
    if (vcDef) {
      const kept = merged.stats.byVc[vcDef.name] || 0;
      tele.hardTechMatched = kept;
      tele.preSeriesCEligible = kept;
    }
  }

  return {
    entries: merged.entries,
    sourceTelemetry,
    stats: merged.stats,
  };
}
