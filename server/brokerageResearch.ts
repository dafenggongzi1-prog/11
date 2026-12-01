import type {
  BrokerageResearchLivePayload,
  CompanyDossier,
  LiveBrokerageHeadline,
} from '../src/types/starace';

/**
 * Live Institutional & Brokerage Research Fetcher (SSRF-safe hardcoded public RSS endpoint).
 * Queries recent sell-side brokerage research summaries (CICC, CITIC, Huatai, GTJA, Morgan Stanley, Goldman Sachs)
 * for the company's atomic sub-sector with 30-min caching and clean graceful fallback.
 */

const GOOGLE_NEWS_RSS = 'https://news.google.com/rss/search';
const CACHE_TTL_MS = 30 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  payload: BrokerageResearchLivePayload;
}

const brokerageCache = new Map<string, CacheEntry>();

const KNOWN_BROKERS = [
  '中金',
  '中信证券',
  '中信建投',
  '华泰证券',
  '国泰君安',
  '招商证券',
  '海通证券',
  '广发证券',
  '申万宏源',
  '兴业证券',
  '天风证券',
  '摩根士丹利',
  '高盛',
  '瑞银',
  '摩根大通',
  'Morgan Stanley',
  'Goldman Sachs',
  'UBS',
  'Bernstein',
  'CICC',
];

function decodeXml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectBrokerName(title: string, source: string): string {
  const hay = `${title} ${source}`;
  for (const name of KNOWN_BROKERS) {
    if (hay.toLowerCase().includes(name.toLowerCase())) {
      return name;
    }
  }
  return source || '券商研报';
}

export function parseBrokerageRssXml(xml: string, subSector: string): LiveBrokerageHeadline[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  const results: LiveBrokerageHeadline[] = [];
  const seenTitles = new Set<string>();

  for (const item of items) {
    const titleRaw = item.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '';
    const linkRaw = item.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '';
    const pubDateRaw = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] || '';
    const sourceRaw = item.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] || '';
    const descRaw = item.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || '';

    const fullTitle = decodeXml(titleRaw);
    const source = decodeXml(sourceRaw);
    const title = source && fullTitle.endsWith(`- ${source}`)
      ? fullTitle.slice(0, -(source.length + 2)).trim()
      : fullTitle;
    const url = decodeXml(linkRaw);

    if (!title || !url || !/^https?:\/\//i.test(url)) continue;
    const dedupeKey = title.toLowerCase().slice(0, 42);
    if (seenTitles.has(dedupeKey)) continue;
    seenTitles.add(dedupeKey);

    let publishedAt = new Date().toISOString().slice(0, 10);
    if (pubDateRaw) {
      const parsedDate = new Date(pubDateRaw);
      if (!Number.isNaN(parsedDate.getTime())) {
        publishedAt = parsedDate.toISOString().slice(0, 10);
      }
    }

    const cleanDesc = decodeXml(descRaw);
    const summary =
      cleanDesc && cleanDesc.length > 18 && !cleanDesc.startsWith(title.slice(0, 16))
        ? cleanDesc.slice(0, 180)
        : `聚焦「${subSector}」细分赛道的卖方机构观点与产业链最新动态跟踪。`;

    results.push({
      id: `live-brk-${results.length + 1}-${publishedAt}`,
      institution: detectBrokerName(title, source),
      title,
      publishedAt,
      source: source || '公开研报资讯',
      summary,
      url,
    });

    if (results.length >= 6) break;
  }

  return results;
}

export async function fetchLiveBrokerageResearchForCompany(
  dossier: CompanyDossier,
): Promise<BrokerageResearchLivePayload> {
  const subSector = dossier.subSector || dossier.company.sector;
  const cacheKey = `${dossier.company.slug}:${subSector}`;
  const cached = brokerageCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const coreTerm = subSector.replace(/[、与及和/]/g, ' ').trim();
  const queryUsed = `"${coreTerm.split(/\s+/)[0] || subSector}" (研报 OR 券商 OR 中金 OR 中信证券 OR 华泰证券 OR 摩根士丹利)`;
  const rssUrl = `${GOOGLE_NEWS_RSS}?q=${encodeURIComponent(queryUsed)}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;

  let headlines: LiveBrokerageHeadline[] = [];
  let source: BrokerageResearchLivePayload['source'] = 'CURATED_KB_ONLY';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(rssUrl, {
      headers: {
        'User-Agent': 'StarterRace-BrokerageResearch/1.0',
        Accept: 'application/rss+xml,application/xml,text/xml;q=0.9',
      },
      signal: controller.signal,
    });
    if (res.ok) {
      const xml = await res.text();
      const parsed = parseBrokerageRssXml(xml, subSector);
      if (parsed.length > 0) {
        headlines = parsed;
        source = 'LIVE_RSS_BROKERAGE';
      }
    }
  } catch {
    // Graceful fallback to curated brokerage KB
  } finally {
    clearTimeout(timer);
  }

  const payload: BrokerageResearchLivePayload = {
    companySlug: dossier.company.slug,
    subSector,
    queryUsed,
    source,
    fetchedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    liveCount: headlines.length,
    headlines,
  };

  brokerageCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });

  return payload;
}
