import type { AiCategory } from '../types/starace';
import type { EarlyStageSeedEntry } from './earlyStageCatalog';
import { classifyHardTechDirection, normalizeCompanyDedupeKey } from './vcHardTechFilter';

export interface Raw2026FundingArticle {
  sourceId: string;
  sourceName: string;
  title: string;
  excerpt: string;
  date: string; // ISO date string e.g. 2026-11-28T09:52:28
  link: string;
  defaultCountry?: string;
}

export interface RawYc2026Item {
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
}

export interface Parsed2026StartupCandidate {
  name: string;
  websiteUrl: string;
  sourceUrl: string;
  sourceName: string;
  country: string;
  hq: string;
  sector: string;
  aiCategory: AiCategory;
  techStack: string[];
  foundedAt: string;
  announcedAt: string;
  round: string;
  amountUsd: number;
  investors: string[];
  oneLiner: string;
  batch?: string;
}

export function decodeHtmlEntities2026(raw: string): string {
  return raw
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&hellip;/g, '…')
    .replace(/&#8230;/g, '…');
}

export function cleanPlainText(raw: string): string {
  return decodeHtmlEntities2026(raw.replace(/<[^>]+>/g, ' '))
    .replace(/\[\s*(?:…|\.{2,3}|&hellip;)\s*\]/gi, '')
    .replace(/\[&hellip\b[^\]\s]*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function is2026DateOrBatch(dateStr?: string, batchStr?: string, foundedAt?: string): boolean {
  if (dateStr && /^2026[-/]/.test(dateStr.trim())) return true;
  if (foundedAt && /^2026/.test(foundedAt.trim())) return true;
  if (batchStr && /(?:^|\b)(?:2026|[WSFX]26)(?:\b|$)/i.test(batchStr.trim())) return true;
  return false;
}

// Reject non-startup articles: VC/PE funds raising their own fund, government awards, roundups, public giants, price hikes
const NON_STARTUP_TITLE_RE =
  /\b(week in review|daily funding report|weekly notable|funding report|roundup|launches new fund|new fund|venture fund|buyout fund|private equity fund|second fund|third fund|fourth fund|fifth fund|inaugural fund|flagship fund|closes\s+(?:\$|€|£)?[\d.,]+[mb]?\s+(?:fund|vehicle)|for its\s+(?:first|second|third|fourth|fifth|new|latest|debut|inaugural|flagship)?\s*(?:[\w-]+\s+){0,3}fund\b|to back\s+(?:early|seed|startups|founders)|to fund\s+(?:europe|startups|founders|early)|federal awards?|government contract|pentagon contract|task order|raises\s+(?:pocket|camera|subscription|tier|plan|monthly|product)?\s*prices?|price hike|interest rates?|debt facility|credit facility|post-ipo|files for ipo|goes public|how\s+.+\s+bet big|report links|returns,\s+but|clears\s+spacex|acquires\b|acquired by|merger with|lays off|shuts down|winds down|bankruptcy|sec charges|lawsuit|antitrust)\b/i;

const NON_STARTUP_ENTITY_BLOCKLIST = new Set([
  'nvidia',
  'spacex',
  'openai',
  'anthropic',
  'google',
  'alphabet',
  'apple',
  'microsoft',
  'amazon',
  'meta',
  'tesla',
  'byd',
  'dji',
  'alibaba',
  'tencent',
  'baidu',
  'bytedance',
  'huawei',
  'xiaomi',
  'intel',
  'amd',
  'tsmc',
  'oracle',
  'salesforce',
  'ibm',
  'cisco',
  'uber',
  'airbnb',
  'stripe',
  'databricks',
  'snowflake',
  'palantir',
  'coinbase',
  'robinhood',
  'netflix',
  'spotify',
  'snap',
  'reddit',
  'discord',
  'xai',
  'amentum',
  'plural',
  'celero capital',
  'starfire ventures',
  'a16z',
  'sequoia',
  'sequoia capital',
  'lightspeed',
  'benchmark',
  'founders fund',
  'khosla ventures',
  'general catalyst',
  'accel',
  'index ventures',
  'greylock',
  'insight partners',
  'tiger global',
  'coatue',
  'softbank',
  'thrive capital',
]);

// Must contain a raise/funding verb in headline
const FUNDING_VERB_RE =
  /\b(raises?|raised|secures?|secured|closes?|closed|lands?|landed|bags?|nabs?|nets?|snags?|scores?|hauls?|collects?|announces?\s+(?:a\s+)?(?:\$|€|£)[\d.,]+|emerges?\s+from\s+stealth\s+with\s+(?:\$|€|£)[\d.,]+|comes?\s+out\s+of\s+stealth\s+with\s+(?:\$|€|£)[\d.,]+|launches?\s+with\s+(?:\$|€|£)[\d.,]+)\b/i;

// Must show VC / venture / institutional startup investment context (not pure government grant or product price)
const VC_INVESTMENT_SIGNAL_RE =
  /\b(venture|ventures|capital|partners|seed\s+round|pre-seed|series\s+[a-f]\b|seed\s+funding|funding\s+round|led\s+by|co-led\s+by|backed\s+by|investors?\b|participat(?:ing|ion)\s+from|y\s+combinator|a16z|sequoia|accel|bessemer|lightspeed|khosla|founders\s+fund|general\s+catalyst|greylock|benchmark|index\s+ventures|kleiner|nea\b|coatue|thrive|insight\s+partners|gv\b|google\s+ventures|first\s+round|felicis|lux\s+capital|dcvc|hongshan|qiming|matrix\s+partners|idg|shunwei|angel\s+investors?|valuation)\b/i;

const LEADING_QUALIFIER_PATTERNS: RegExp[] = [
  /^(?:exclusive|breaking|report|update)\s*:\s*/i,
  /^(?:[\w-]+\s+){0,4}?(?:startup|company|platform|firm|maker|developer|provider|builder|creator|specialist|innovator|pioneer|venture|app|tool|engine|network|protocol|marketplace|fintech|biotech|medtech|healthtech|insurtech|proptech|edtech|climate\s*tech|deep\s*tech|legal\s*tech|cybersecurity\s+firm)\s+/i,
  /^(?:ex-[\w-]+\s+(?:chief|founder|ceo|cto|exec|leader|engineer|researcher)(?:'s|’s)?\s+)/i,
  /^(?:former\s+[\w-]+\s+(?:exec|ceo|cto|engineer|leader|researcher)(?:'s|’s)?\s+)/i,
  /^(?:yc-backed|a16z-backed|sequoia-backed|ai-powered|ai-native|ai-driven|cloud-native|open-source|london-based|nyc-based|new\s+york-based|sf-based|san\s+francisco-based|boston-based|austin-based|seattle-based|berlin-based|paris-based|israel-based|israeli|chinese|german|french|british|uk-based|indian|singapore-based|canadian|australian|european|us-based|silicon\s+valley)\s+/i,
];

export function extractStartupNameFromHeadline(rawTitle: string): string {
  const title = cleanPlainText(rawTitle);
  // Split right before the funding verb
  const verbMatch = title.match(
    /^(.+?)\s+(?:reportedly\s+|quietly\s+|officially\s+|just\s+|has\s+)?(?:raises?|raised|secures?|secured|closes?|closed|lands?|landed|bags?|nabs?|nets?|snags?|scores?|hauls?|collects?|announces?\s+(?:a\s+)?(?:\$|€|£)|emerges?\s+from\s+stealth|comes?\s+out\s+of\s+stealth|launches?\s+with)\b/i,
  );
  if (!verbMatch) return '';

  let subject = verbMatch[1].trim();
  // Remove trailing appositive commas like "Archer, the AI recruiting platform,"
  if (subject.includes(',')) {
    const firstPart = subject.split(',')[0].trim();
    if (firstPart.length >= 2 && firstPart.split(/\s+/).length <= 5) {
      subject = firstPart;
    }
  }

  // Iteratively strip descriptive prefixes ("Formal verification startup Sequent" -> "Sequent")
  for (let pass = 0; pass < 3; pass += 1) {
    let changed = false;
    for (const pat of LEADING_QUALIFIER_PATTERNS) {
      const next = subject.replace(pat, '').trim();
      if (next && next !== subject && next.length >= 2) {
        subject = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Strip stray leading articles/quotes/punctuation
  subject = subject
    .replace(/^['"“‘(\[]+|['"”’)\]:,–—-]+$/g, '')
    .replace(/^(?:the|a|an)\s+/i, '')
    .trim();

  // Reject subjects that look like generic sentences, VC firms, or overly long clauses
  if (!subject || subject.length < 2 || subject.length > 48) return '';
  if (subject.split(/\s+/).length > 5) return '';
  if (/\b(capital|ventures|partners|fund|holdings|bank|government|ministry|report|study|how|why|what|when|who)\b$/i.test(subject)) {
    return '';
  }
  if (/^\d+$/.test(subject)) return '';

  return subject;
}

export function extractFundingAmountUsd(text: string): number {
  const normalized = cleanPlainText(text);
  // Match USD/EUR/GBP amounts like $5.5M, $277 million, €40M, £12 million, $1.2B
  const m = normalized.match(
    /(?:US)?([\$€£])\s*(\d+(?:[.,]\d+)?)\s*(billion|million|thousand|bn|mn|b|m|k)\b/i,
  );
  if (m) {
    const sym = m[1];
    const num = parseFloat(m[2].replace(/,/g, ''));
    const unit = m[3].toLowerCase();
    if (!Number.isFinite(num) || num <= 0) return 0;
    let mult = 1;
    if (unit === 'b' || unit === 'bn' || unit === 'billion') mult = 1_000_000_000;
    else if (unit === 'm' || unit === 'mn' || unit === 'million') mult = 1_000_000;
    else if (unit === 'k' || unit === 'thousand') mult = 1_000;
    const fx = sym === '€' ? 1.08 : sym === '£' ? 1.27 : 1;
    return Math.round(num * mult * fx);
  }

  // Match RMB / Yuan phrasing (e.g. "hundreds of millions of yuan" or "RMB 200 million")
  const rmbNum = normalized.match(/(?:RMB|CNY|¥)\s*(\d+(?:[.,]\d+)?)\s*(billion|million|b|m)\b/i);
  if (rmbNum) {
    const num = parseFloat(rmbNum[1].replace(/,/g, ''));
    const unit = rmbNum[2].toLowerCase();
    const mult = unit.startsWith('b') ? 1_000_000_000 : 1_000_000;
    return Math.round((num * mult) / 7.2);
  }
  if (/hundreds of millions of yuan|数亿元/i.test(normalized)) {
    return 30_000_000;
  }
  return 0;
}

export function extractFundingRound(text: string, amountUsd: number): string {
  const t = cleanPlainText(text);
  if (/\bpre[\s-]*seed\b/i.test(t)) return 'Pre-Seed';
  if (/\bseed\s*(?:round|funding|extension|\+)?\b/i.test(t) && !/\bseries\s+[a-f]\b/i.test(t)) {
    return 'Seed';
  }
  const seriesMatch = t.match(/\bseries\s+([a-f])(?:\d)?\b/i);
  if (seriesMatch) {
    return `Series ${seriesMatch[1].toUpperCase()}`;
  }
  if (/\bangel\s+round\b/i.test(t)) return 'Pre-Seed';
  if (/\bgrowth\s+(?:round|equity|funding)\b/i.test(t)) return 'Growth';

  // Sensible fallback based on check size when round label is omitted in excerpt
  if (amountUsd > 0) {
    if (amountUsd <= 2_500_000) return 'Pre-Seed';
    if (amountUsd <= 12_000_000) return 'Seed';
    if (amountUsd <= 40_000_000) return 'Series A';
    if (amountUsd <= 100_000_000) return 'Series B';
    return 'Series C';
  }
  return 'Seed';
}

const KNOWN_VC_FIRMS = [
  'Y Combinator',
  'Sequoia Capital',
  'Sequoia',
  'Andreessen Horowitz',
  'a16z',
  'Accel',
  'Lightspeed Venture Partners',
  'Lightspeed',
  'Bessemer Venture Partners',
  'Bessemer',
  'Founders Fund',
  'Khosla Ventures',
  'General Catalyst',
  'Index Ventures',
  'Benchmark',
  'Greylock',
  'Thrive Capital',
  'Altimeter',
  'Emergence Capital',
  'Coatue',
  'Insight Partners',
  'Kleiner Perkins',
  'NEA',
  'GV',
  'Google Ventures',
  'First Round Capital',
  'First Round',
  'Felicis',
  'Lux Capital',
  'DCVC',
  'Menlo Ventures',
  'Redpoint',
  'Battery Ventures',
  'Craft Ventures',
  'Bain Capital Ventures',
  'Battery',
  'Spark Capital',
  'Union Square Ventures',
  'Ribbit Capital',
  'QED Investors',
  'IVP',
  'Iconiq',
  'Greenoaks',
  'Dragoneer',
  'Tiger Global',
  'SoftBank',
  'Point72 Ventures',
  'Volition Capital',
  'AVP',
  'Robinhood',
  'Tandem',
  'Offchain Labs',
  'Manara Ventures',
  'Next Ventures',
  'Orange Ventures',
  'HongShan',
  'Qiming Venture Partners',
  'Shunwei Capital',
  'IDG Capital',
  'Matrix Partners',
  'Source Code Capital',
  '5Y Capital',
  'Hillhouse',
  'Midea',
  'Antler',
  'Techstars',
  '500 Global',
  'Breakthrough Energy Ventures',
  'Lowercarbon Capital',
  'Playground Global',
  'Radical Ventures',
  'Air Street Capital',
  'Balderton Capital',
  'Atomico',
  'Creandum',
  'Northzone',
  'Point Nine',
  'Cherry Ventures',
  'Seedcamp',
  'LocalGlobe',
  'HV Capital',
  'Earlybird',
  'Peak XV',
  'Vertex Ventures',
  'Norwest',
  'Mayfield',
  'Canaan',
  'CRV',
  'Scale Venture Partners',
  'Sapphire Ventures',
  'Madrona',
  'Work-Bench',
  'Primary Venture Partners',
  'Lerer Hippeau',
  'Greycroft',
  'BoxGroup',
  'Initialized Capital',
  'Floodgate',
  'Forerunner',
  'Amplify Partners',
  'Unusual Ventures',
  'Quiet Capital',
  'Wing Venture Capital',
  'Eclipse',
  '8VC',
  'Shield Capital',
  'B Capital',
  'Fidelity',
  'T. Rowe Price',
  'NVIDIA',
  'Intel Capital',
  'Salesforce Ventures',
  'M12',
  'Amazon Industrial Innovation Fund',
];

function cleanInvestorName(raw: string): string {
  const cleaned = raw
    .replace(/\[[^\]]*$/g, '')
    .replace(/\[[^\]]*\]/g, '')
    .replace(/&hellip;?/gi, '')
    .replace(/…/g, '')
    .replace(/^(?:existing\s+investors?|new\s+investors?|lead\s+investors?|the\s+venture\s+capital\s+arm\s+of|venture\s+capital\s+firm|vc\s+firm|global\s+investment\s+firm|investment\s+firm|including|such\s+as|with|and|the)\s+/gi, '')
    .replace(/\s+(?:led\s+the\s+round|co-led\s+the\s+round|participated|joined|also\s+participated|among\s+others).*$/i, '')
    .replace(/^['"“‘(\[\s]+|['"”’)\]\s.,;:]+$/g, '')
    .trim();

  if (!cleaned || cleaned.length < 2 || cleaned.length > 44) return '';
  if (/[\[\]{}<>]/.test(cleaned)) return '';
  if (/^(?:a\s+number\s+of|several|other|undisclosed|unnamed|existing|new|angel|strategic|institutional|family\s+offices?|the\s+company|its\s+|this\s+|that\s+|smes?\b|medium\s+enterprises?|innovative\s+startups?)/i.test(cleaned)) {
    return '';
  }
  if (cleaned.split(/\s+/).length > 4) return '';
  return cleaned;
}

export function extractVcInvestors(text: string): string[] {
  const clean = cleanPlainText(text);
  const found: string[] = [];
  const seen = new Set<string>();

  const add = (name: string) => {
    const c = cleanInvestorName(name);
    if (!c) return;
    const key = c.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    found.push(c);
  };

  // 1. Match explicit "led by X, Y, and Z" / "participation from X and Y" / "backed by X"
  const clauses = [
    ...clean.matchAll(
      /\b(?:co-?led\s+by|led\s+by|backed\s+by|with\s+participation\s+from|joined\s+by|with\s+backing\s+from)\s+([^.;]{3,140})/gi,
    ),
  ];
  for (const m of clauses) {
    const chunk = m[1]
      .replace(/\s+to\s+(?:expand|build|scale|grow|launch|accelerate|develop|fund|support)\b.*$/i, '')
      .replace(/\s+alongside\s+/gi, ', ')
      .replace(/\s+with\s+participation\s+from\s+/gi, ', ')
      .replace(/\s+and\s+/gi, ', ');
    for (const part of chunk.split(',')) {
      add(part);
    }
  }

  // 2. Match known global & China VC firms mentioned anywhere in text
  for (const firm of KNOWN_VC_FIRMS) {
    const escaped = firm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[^a-zA-Z0-9])${escaped}(?:$|[^a-zA-Z0-9])`, 'i');
    if (re.test(clean)) {
      add(firm);
    }
  }

  return found.slice(0, 6);
}

export function inferGlobalCountryAndHq(
  text: string,
  defaultCountry = 'US',
): { country: string; hq: string } {
  const t = cleanPlainText(text);
  const cityRules: Array<{ re: RegExp; country: string; hq: string }> = [
    { re: /\b(?:beijing|北京)\b/i, country: 'CN', hq: 'Beijing, China' },
    { re: /\b(?:shanghai|上海)\b/i, country: 'CN', hq: 'Shanghai, China' },
    { re: /\b(?:shenzhen|深圳)\b/i, country: 'CN', hq: 'Shenzhen, China' },
    { re: /\b(?:hangzhou|杭州)\b/i, country: 'CN', hq: 'Hangzhou, China' },
    { re: /\b(?:suzhou|苏州|hefei|合肥|guangzhou|广州|chengdu|成都|chinese|china-based|china)\b/i, country: 'CN', hq: 'China' },
    { re: /\b(?:san\s+francisco|sf-based)\b/i, country: 'US', hq: 'San Francisco, CA' },
    { re: /\b(?:new\s+york|nyc|brooklyn|manhattan)\b/i, country: 'US', hq: 'New York, NY' },
    { re: /\b(?:boston|cambridge,\s*ma)\b/i, country: 'US', hq: 'Boston, MA' },
    { re: /\b(?:austin)\b/i, country: 'US', hq: 'Austin, TX' },
    { re: /\b(?:seattle)\b/i, country: 'US', hq: 'Seattle, WA' },
    { re: /\b(?:palo\s+alto|menlo\s+park|mountain\s+view|san\s+mateo|silicon\s+valley|san\s+jose|sunnyvale)\b/i, country: 'US', hq: 'Silicon Valley, CA' },
    { re: /\b(?:los\s+angeles|santa\s+monica|culver\s+city|el\s+segundo)\b/i, country: 'US', hq: 'Los Angeles, CA' },
    { re: /\b(?:chicago)\b/i, country: 'US', hq: 'Chicago, IL' },
    { re: /\b(?:miami|denver|atlanta|washington,?\s*d\.?c\.?|dallas|houston|san\s+diego|pittsburgh)\b/i, country: 'US', hq: 'United States' },
    { re: /\b(?:london|uk-based|united\s+kingdom|british|cambridge,\s*uk|oxford)\b/i, country: 'UK', hq: 'London, UK' },
    { re: /\b(?:paris|french|france)\b/i, country: 'FR', hq: 'Paris, France' },
    { re: /\b(?:berlin|munich|german|germany)\b/i, country: 'DE', hq: 'Germany' },
    { re: /\b(?:tel\s+aviv|israeli|israel)\b/i, country: 'IL', hq: 'Tel Aviv, Israel' },
    { re: /\b(?:toronto|vancouver|montreal|canadian|canada)\b/i, country: 'CA', hq: 'Canada' },
    { re: /\b(?:singapore)\b/i, country: 'SG', hq: 'Singapore' },
    { re: /\b(?:bengaluru|bangalore|mumbai|delhi|indian|india)\b/i, country: 'IN', hq: 'India' },
    { re: /\b(?:sydney|melbourne|australia|australian)\b/i, country: 'AU', hq: 'Australia' },
    { re: /\b(?:tokyo|japanese|japan)\b/i, country: 'JP', hq: 'Tokyo, Japan' },
    { re: /\b(?:seoul|korean|south\s+korea)\b/i, country: 'KR', hq: 'Seoul, South Korea' },
    { re: /\b(?:stockholm|swedish|sweden|zurich|swiss|switzerland|amsterdam|dutch|netherlands|dublin|irish|ireland|madrid|spain|milan|italy)\b/i, country: 'EU', hq: 'Europe' },
  ];

  for (const r of cityRules) {
    if (r.re.test(t)) return { country: r.country, hq: r.hq };
  }
  const fallbackHq = defaultCountry === 'CN' ? 'China' : 'United States';
  return { country: defaultCountry, hq: fallbackHq };
}

export function classify2026StartupSector(
  name: string,
  description: string,
  sectorHint = '',
  tags: string[] = [],
): { sector: string; aiCategory: AiCategory; techStack: string[] } {
  // First check hard-tech / deep-tech classifier
  const hardTech = classifyHardTechDirection({ name, description, sectorHint, tags });
  if (hardTech.isHardTech) {
    return {
      sector: hardTech.direction,
      aiCategory: hardTech.aiCategory,
      techStack: hardTech.techStack,
    };
  }

  const hay = `${name} ${sectorHint} ${tags.join(' ')} ${description}`.toLowerCase();
  if (/security|cyber|identity|auth|fraud|compliance|risk|governance|trust|zero[\s-]*trust|soc\b/i.test(hay)) {
    return { sector: 'Cybersecurity & Compliance', aiCategory: 'AI_SOFTWARE', techStack: ['Security', 'Enterprise Trust', 'AI Defense'] };
  }
  if (/fintech|payment|banking|treasury|invoic|billing|trading|wealth|insurance|insurtech|credit|lending|payroll|accounting|expense|tax|crypto|stablecoin|stock\s+token/i.test(hay)) {
    return { sector: 'Fintech & Financial Infra', aiCategory: 'AI_SOFTWARE', techStack: ['Fintech', 'Payments', 'Financial AI'] };
  }
  if (/health|clinical|hospital|patient|medical|care|therapy|pharma|wellness|nursing|ehr|diagnostics|telehealth/i.test(hay)) {
    return { sector: 'Healthcare & Digital Health', aiCategory: 'AI_SOFTWARE', techStack: ['Healthcare AI', 'Clinical Workflows', 'Digital Health'] };
  }
  if (/coding|developer|devops|sdk|api\b|ide\b|software\s+engineering|testing|verification|ci\/cd|observability|code\s+review|agent\s+framework/i.test(hay)) {
    return { sector: 'AI Coding & Developer Tools', aiCategory: 'AI_SOFTWARE', techStack: ['Developer Tools', 'AI Agents', 'Cloud Infra'] };
  }
  if (/database|data\s+warehouse|lakehouse|analytics|bi\b|sql\b|etl\b|data\s+pipeline|search\s+engine|knowledge\s+graph/i.test(hay)) {
    return { sector: 'Data Stack & Analytics', aiCategory: 'AI_SOFTWARE', techStack: ['Data Infrastructure', 'Analytics', 'AI Data'] };
  }
  if (/voice|audio|video|speech|media|creative|design|3d\b|gaming|entertainment|music|dubbing/i.test(hay)) {
    return { sector: 'Multimodal & Creative AI', aiCategory: 'AI_SOFTWARE', techStack: ['Multimodal AI', 'Generative Media', 'Voice/Video'] };
  }
  if (/legal|law\b|contract|recruiting|hiring|hr\b|sales|crm\b|marketing|customer\s+support|supply\s+chain|logistics|procurement|commerce|retail|real\s+estate|construction|education|edtech/i.test(hay)) {
    return { sector: 'Vertical AI & Enterprise SaaS', aiCategory: 'AI_SOFTWARE', techStack: ['Vertical AI', 'Enterprise SaaS', 'Workflow Automation'] };
  }
  if (/agent|autonomous|llm|model|inference|gpu|compute|cloud/i.test(hay)) {
    return { sector: 'Agent & Workflow Platforms', aiCategory: 'AI_SOFTWARE', techStack: ['AI Agents', 'LLM Workflows', 'Cloud SaaS'] };
  }

  return {
    sector: sectorHint ? sectorHint.split('/')[0].trim().slice(0, 40) : 'Vertical AI & Enterprise SaaS',
    aiCategory: 'AI_SOFTWARE',
    techStack: tags.filter((t) => t.length >= 2 && t.length <= 24).slice(0, 3).length > 0
      ? tags.filter((t) => t.length >= 2 && t.length <= 24).slice(0, 3)
      : ['AI Software', 'Early-Stage Venture'],
  };
}

export function parseFundingNewsArticle(
  article: Raw2026FundingArticle,
): Parsed2026StartupCandidate | null {
  if (!is2026DateOrBatch(article.date)) return null;

  const title = cleanPlainText(article.title);
  const excerpt = cleanPlainText(article.excerpt);
  if (!title || title.length < 12) return null;
  if (NON_STARTUP_TITLE_RE.test(title)) return null;
  if (!FUNDING_VERB_RE.test(title)) return null;

  const combined = `${title} ${excerpt}`;
  if (!VC_INVESTMENT_SIGNAL_RE.test(combined)) return null;

  const name = extractStartupNameFromHeadline(title);
  if (!name) return null;
  if (NON_STARTUP_ENTITY_BLOCKLIST.has(name.toLowerCase())) return null;

  const amountUsd = extractFundingAmountUsd(combined);
  const investors = extractVcInvestors(combined);
  const hasExplicitRound = /\b(?:pre[\s-]*seed|seed|series\s+[a-f])\b/i.test(combined);
  // Require at least an explicit VC investor OR (explicit venture round + funding amount)
  if (investors.length === 0 && !(hasExplicitRound && amountUsd > 0)) {
    return null;
  }

  const round = extractFundingRound(combined, amountUsd);
  const { country, hq } = inferGlobalCountryAndHq(combined, article.defaultCountry || 'US');
  const { sector, aiCategory, techStack } = classify2026StartupSector(name, combined);
  const announcedAt = article.date.slice(0, 10);

  const cleanExcerpt = excerpt.replace(/\s*\[\u2026\]|\s*\[\.\.\.\]/g, '').trim();
  const oneLiner =
    cleanExcerpt.length >= 24
      ? cleanExcerpt.slice(0, 240)
      : title.slice(0, 220);

  return {
    name,
    websiteUrl: article.link,
    sourceUrl: article.link,
    sourceName: article.sourceName,
    country,
    hq,
    sector,
    aiCategory,
    techStack,
    foundedAt: '2026',
    announcedAt,
    round,
    amountUsd,
    investors: investors.length > 0 ? investors : ['Venture Investors'],
    oneLiner,
  };
}

export function parseYc2026Company(row: RawYc2026Item): Parsed2026StartupCandidate | null {
  if (!row.name || !row.batch) return null;
  if (!is2026DateOrBatch(undefined, row.batch)) return null;
  if (row.status && /inactive|dead|acquired|public/i.test(row.status)) return null;

  const name = row.name.trim();
  if (!name || NON_STARTUP_ENTITY_BLOCKLIST.has(name.toLowerCase())) return null;

  const batchLower = row.batch.toLowerCase();
  let announcedAt = '2026-06-15';
  if (/winter|w26/i.test(batchLower)) announcedAt = '2026-02-15';
  else if (/spring|x26/i.test(batchLower)) announcedAt = '2026-05-15';
  else if (/summer|s26/i.test(batchLower)) announcedAt = '2026-08-15';
  else if (/fall|f26/i.test(batchLower)) announcedAt = '2026-10-15';

  const desc = [row.one_liner || '', row.long_description || '']
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' — ')
    .slice(0, 260);
  const sectorHint = [row.industry, row.subindustry].filter(Boolean).join(' / ');
  const tags = Array.isArray(row.tags) ? row.tags : [];
  const { country, hq } = inferGlobalCountryAndHq(row.all_locations || '', 'US');
  const { sector, aiCategory, techStack } = classify2026StartupSector(name, desc, sectorHint, tags);

  const ycProfileUrl = row.slug
    ? `https://www.ycombinator.com/companies/${row.slug}`
    : 'https://www.ycombinator.com/companies';

  return {
    name,
    websiteUrl: row.website && /^https?:\/\//i.test(row.website) ? row.website : ycProfileUrl,
    sourceUrl: ycProfileUrl,
    sourceName: 'Y Combinator 2026',
    country,
    hq: row.all_locations?.trim() || hq,
    sector,
    aiCategory,
    techStack,
    foundedAt: '2026',
    announcedAt,
    round: 'Seed',
    amountUsd: 500_000, // Standard YC 2026 deal ($500K)
    investors: ['Y Combinator'],
    oneLiner: desc || `${name} (${row.batch}): ${sectorHint || sector} startup backed by Y Combinator.`,
    batch: row.batch,
  };
}

function slugify2026Startup(name: string, idx: number): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44);
  if (ascii.length >= 2) return ascii;
  let hash = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `st26-${(hash >>> 0).toString(16)}-${idx}`;
}

export function mergeAndDedupe2026Startups(
  candidates: Parsed2026StartupCandidate[],
): {
  entries: EarlyStageSeedEntry[];
  stats: {
    totalCandidates: number;
    uniqueCount: number;
    bySource: Record<string, number>;
    byCountry: Record<string, number>;
    byMonth: Record<string, number>;
  };
} {
  interface MergedGroup {
    best: Parsed2026StartupCandidate;
    investors: Set<string>;
    sources: Set<string>;
  }

  const groups = new Map<string, MergedGroup>();
  const isNewsHost = (u: string) =>
    /pulse2\.com|siliconangle\.com|techcrunch\.com|alleywatch\.com|technode\.com|ycombinator\.com|hongshan\.com|foundersfund\.com/i.test(u);

  for (const item of candidates) {
    const key = normalizeCompanyDedupeKey(item.name, item.websiteUrl);
    if (!key) continue;
    const existing = groups.get(key);
    if (!existing) {
      groups.set(key, {
        best: { ...item },
        investors: new Set(item.investors.filter((v) => v && v !== 'Venture Investors')),
        sources: new Set([item.sourceName]),
      });
      continue;
    }

    existing.sources.add(item.sourceName);
    for (const inv of item.investors) {
      if (inv && inv !== 'Venture Investors') existing.investors.add(inv);
    }
    // Prefer direct company website over news URL
    if (!isNewsHost(item.websiteUrl) && isNewsHost(existing.best.websiteUrl)) {
      existing.best.websiteUrl = item.websiteUrl;
    }
    // Prefer larger disclosed amount
    if (item.amountUsd > existing.best.amountUsd) {
      existing.best.amountUsd = item.amountUsd;
      existing.best.round = item.round;
    }
    // Prefer richer description
    if (item.oneLiner.length > existing.best.oneLiner.length && item.oneLiner.length <= 280) {
      existing.best.oneLiner = item.oneLiner;
    }
    // Keep most recent 2026 announcement date
    if (item.announcedAt > existing.best.announcedAt) {
      existing.best.announcedAt = item.announcedAt;
    }
    if (item.batch && !existing.best.batch) {
      existing.best.batch = item.batch;
    }
  }

  const usedSlugs = new Set<string>();
  const entries: EarlyStageSeedEntry[] = [];
  const bySource: Record<string, number> = {};
  const byCountry: Record<string, number> = {};
  const byMonth: Record<string, number> = {};

  let idx = 0;
  const sortedGroups = Array.from(groups.values()).sort((a, b) => {
    if (b.best.announcedAt !== a.best.announcedAt) {
      return b.best.announcedAt.localeCompare(a.best.announcedAt);
    }
    return b.best.amountUsd - a.best.amountUsd;
  });

  for (const grp of sortedGroups) {
    idx += 1;
    const c = grp.best;
    let slug = slugify2026Startup(c.name, idx);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-2026-${idx}`;
    }
    usedSlugs.add(slug);

    const investorList =
      grp.investors.size > 0 ? Array.from(grp.investors) : ['Venture Investors'];
    const isCn = c.country === 'CN';
    const monthKey = c.announcedAt.slice(0, 7);
    byMonth[monthKey] = (byMonth[monthKey] || 0) + 1;
    byCountry[c.country] = (byCountry[c.country] || 0) + 1;
    for (const s of grp.sources) {
      bySource[s] = (bySource[s] || 0) + 1;
    }

    entries.push({
      slug,
      name: c.name,
      legalEntity: isCn ? `${c.name}` : `${c.name}, Inc.`,
      websiteUrl: c.websiteUrl,
      hq: c.hq,
      country: c.country,
      aiCategory: c.aiCategory,
      sector: c.sector,
      foundedAt: c.foundedAt,
      round: c.round,
      amountUsd: c.amountUsd,
      announcedAt: c.announcedAt,
      investors: investorList,
      oneLiner: c.oneLiner,
      techStack: c.techStack,
      productSummary: c.oneLiner,
      pricingHypothesis:
        c.aiCategory === 'AI_HARDWARE'
          ? '硬件系统/核心器件直销 + 行业大客户定制开发与维保服务。'
          : '企业级订阅制（SaaS Seat / Enterprise License）与按用量弹性计费。',
      tractionNote: `2026 年获得 ${investorList.join('、')} 投资${c.batch ? `（${c.batch}）` : ''}，聚焦「${c.sector}」赛道快速扩张。`,
    });
  }

  return {
    entries,
    stats: {
      totalCandidates: candidates.length,
      uniqueCount: entries.length,
      bySource,
      byCountry,
      byMonth,
    },
  };
}
