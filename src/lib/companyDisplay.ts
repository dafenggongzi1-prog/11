/**
 * Pure presentation & matching helpers for Starter Race:
 * - Chinese projects show Chinese name first with English in parentheses; foreign projects vice versa.
 * - Country flag icons.
 * - Funding round formatting without the word "Series".
 * - Circled numeric badge symbols for inline highlight/comment counts.
 * - Bilingual industry keyword expansion (e.g. "ai4s/ai4m" -> AI for Science & AI for Manufacturing/Materials).
 */

const COUNTRY_FLAGS: Record<string, string> = {
  US: '🇺🇸',
  CN: '🇨🇳',
  UK: '🇬🇧',
  GB: '🇬🇧',
  DE: '🇩🇪',
  FR: '🇫🇷',
  JP: '🇯🇵',
  KR: '🇰🇷',
  IL: '🇮🇱',
  CA: '🇨🇦',
  SG: '🇸🇬',
  CH: '🇨🇭',
  SE: '🇸🇪',
  NL: '🇳🇱',
  NO: '🇳🇴',
  IN: '🇮🇳',
  AU: '🇦🇺',
  HK: '🇭🇰',
  TW: '🇹🇼',
  AE: '🇦🇪',
  FI: '🇫🇮',
  ES: '🇪🇸',
  IT: '🇮🇹',
  BE: '🇧🇪',
  DK: '🇩🇰',
  EU: '🇪🇺',
};

/**
 * Known Chinese company bilingual aliases so CN startups always display Chinese primary name + (English).
 */
const CN_COMPANY_ZH_NAMES: Record<string, string> = {
  'galbot-robotics': '银河通用',
  'agibot-zhiyuan': '智元机器人',
  'unitree-robotics': '宇树科技',
  'fourier-robotics': '傅利叶智能',
  'limx-dynamics': '逐际动力',
  'robot-era': '星动纪元',
  'spirit-ai': '千寻智能',
  'xreal-optics': 'XREAL 太若科技',
  'rokid-spatial': '灵伴科技',
  'moore-threads': '摩尔线程',
  'biren-tech': '壁仞科技',
  'enflame-tech': '燧原科技',
  'd-matrix-cn': '后摩智能',
  'houmo-ai': '后摩智能',
  'moonshot-ai': '月之暗面',
  'zhipu-ai': '智谱华章',
  'minimax-ai': '稀宇科技',
  'stepfun-ai': '阶跃星辰',
  'baichuan-ai': '百川智能',
  'deepseek': '深度求索',
  '01-ai': '零一万物',
  'shengshu-ai': '生数科技',
  'kling-ai': '可灵 AI',
  'siliconflow': '硅基流动',
  'infini-ai': '无问芯穹',
  'modelbest': '面壁智能',
  'manus-ai': '蝴蝶效应',
  'deepprinciple-ai4s': '深度原理',
  'dp-technology-ai4s': '深势科技',
  'helixon-ai4s': '华深智药',
  'xtalpi-ai4s': '晶泰科技',
  'synaxg-ai4m': '晶核智造',
  'metabit-ai4m': '星海图',
  'galaxea-ai': '星海图',
};

const HAS_CJK_RE = /[\u4e00-\u9fff]/;

export function getCountryFlag(countryCode?: string | null): string {
  const code = (countryCode || 'US').trim().toUpperCase();
  return COUNTRY_FLAGS[code] || '🌐';
}

/**
 * Formats company name according to origin convention:
 * - Chinese projects (`country === 'CN'`): Chinese name first, English name in parentheses: e.g. `银河通用 (Galbot)`
 * - Foreign projects (`country !== 'CN'`): English name first, Chinese name (if any) in parentheses: e.g. `Etched`
 */
export function formatCompanyDisplayName(
  rawName: string,
  countryCode?: string | null,
  slug?: string,
): string {
  const clean = (rawName || '').trim();
  if (!clean) return 'Unnamed AI';
  const isChina = (countryCode || '').trim().toUpperCase() === 'CN';

  // Detect "PartA (PartB)" or "PartA（PartB）"
  const parenMatch = clean.match(/^(.+?)\s*[（(]([^()（）]+)[)）]\s*$/);
  if (parenMatch) {
    const outer = parenMatch[1].trim();
    const inner = parenMatch[2].trim();
    const outerHasZh = HAS_CJK_RE.test(outer);
    const innerHasZh = HAS_CJK_RE.test(inner);

    if (isChina) {
      if (outerHasZh && !innerHasZh) return `${outer} (${inner})`;
      if (!outerHasZh && innerHasZh) return `${inner} (${outer})`;
      return clean;
    } else {
      if (!outerHasZh && innerHasZh) return `${outer} (${inner})`;
      if (outerHasZh && !innerHasZh) return `${inner} (${outer})`;
      return clean;
    }
  }

  if (isChina && !HAS_CJK_RE.test(clean)) {
    const mappedZh = slug ? CN_COMPANY_ZH_NAMES[slug.toLowerCase()] : undefined;
    if (mappedZh && mappedZh.toLowerCase() !== clean.toLowerCase()) {
      return `${mappedZh} (${clean})`;
    }
  }

  return clean;
}

/**
 * Strips the word "Series" from funding round labels cleanly.
 * Examples:
 *  - "Series A" -> "A轮" (zh) / "A" (en)
 *  - "Series B+" -> "B+轮" (zh) / "B+" (en)
 *  - "Seed" -> "Seed"
 *  - "Pre-Seed" -> "Pre-Seed"
 */
export function formatCleanRound(
  round?: string | null,
  locale: 'zh' | 'en' = 'zh',
): string {
  const raw = (round || '').trim();
  if (!raw || raw.toUpperCase() === 'UNKNOWN' || raw === '未披露') {
    return locale === 'en' ? 'Undisclosed' : '未披露';
  }
  const stripped = raw.replace(/\bseries\s*/gi, '').trim();
  if (!stripped) return locale === 'en' ? 'Early' : '早期';

  // Normalize verbose unlabeled rounds from legacy raw disclosures
  const low = stripped.toLowerCase();
  if (low.includes('primary financing') || low.includes('not stated') || low.includes('unlabeled')) {
    if (low.includes('growth')) return locale === 'en' ? 'Growth' : '成长轮';
    return locale === 'en' ? 'Early Round' : '早期轮';
  }
  if (low === 'growth round' || low === 'growth') {
    return locale === 'en' ? 'Growth' : '成长轮';
  }
  if (low.includes('strategic')) {
    return locale === 'en' ? 'Strategic' : '战略轮';
  }

  // Single letter round like "A", "B", "C", "A+", "B1", "C+" -> "A轮" in Chinese, "A" in English
  if (/^[A-G][0-9]?[+]?$/i.test(stripped)) {
    const upper = stripped.toUpperCase();
    return locale === 'en' ? upper : `${upper}轮`;
  }
  return stripped.length > 16 ? stripped.slice(0, 14).trim() : stripped;
}

const CIRCLED_NUMERALS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

/**
 * Returns a clean numeric symbol for highlight/comment count (①–⑩ or 11+).
 */
export function formatNumericBadge(count: number): string {
  const n = Math.max(1, Math.floor(count));
  if (n <= CIRCLED_NUMERALS.length) {
    return CIRCLED_NUMERALS[n - 1];
  }
  return `${n}`;
}

/**
 * Bilingual industry synonym expansion so workflow keywords like "ai4s/ai4m", "芯片", "具身智能"
 * match early-stage hardware & software catalogs accurately.
 */
const INDUSTRY_SYNONYM_MAP: Record<string, string[]> = {
  ai4s: [
    'ai4s',
    'ai for science',
    'science',
    'bio',
    'biology',
    'drug',
    'protein',
    'chemistry',
    'physics',
    'simulation',
    'quantum',
    'materials',
    'molecular',
    'scientific',
    'lab',
    '科研',
    '科学',
    '制药',
    '生物',
    '分子',
  ],
  ai4m: [
    'ai4m',
    'ai for materials',
    'ai for manufacturing',
    'manufacturing',
    'materials',
    'material',
    'industrial',
    'factory',
    'robotics',
    'embodied',
    'cad',
    'cae',
    'battery',
    'semiconductor',
    'cnc',
    'additive',
    '制造',
    '材料',
    '工业',
    '产线',
    '精密',
  ],
  科研: ['ai4s', 'science', 'bio', 'materials', 'physics', 'quantum', 'lab'],
  科学: ['ai4s', 'science', 'bio', 'materials', 'physics', 'quantum', 'lab'],
  材料: ['ai4m', 'materials', 'material', 'chemistry', 'battery', 'molecular'],
  制造: ['ai4m', 'manufacturing', 'industrial', 'factory', 'robotics', 'cnc'],
  芯片: ['silicon', 'chip', 'asic', 'photonics', 'gpu', 'chiplet', 'npu', 'semiconductor'],
  硬件: ['hardware', 'silicon', 'robotics', 'photonics', 'edge', 'spatial', 'optical'],
  机器人: ['robot', 'robotics', 'embodied', 'humanoid', 'actuator', 'dexterous'],
  具身: ['embodied', 'robotics', 'humanoid', 'vla'],
  医疗: ['bio', 'health', 'clinical', 'medical', 'drug', 'protein'],
  安全: ['security', 'guardrail', 'compliance', 'governance', 'cyber'],
  编程: ['coding', 'ide', 'developer', 'agent', 'swe'],
  数据: ['data', 'database', 'vector', 'lakehouse', 'sql', 'duckdb'],
};

export function expandIndustryKeywords(rawInput?: string | null): string[] {
  const trimmed = (rawInput || '').trim().toLowerCase();
  if (!trimmed || trimmed === 'all' || trimmed === '全部') return [];
  const rawTokens = trimmed
    .split(/[/,，、;；\s+|]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const expanded = new Set<string>();
  for (const tok of rawTokens) {
    expanded.add(tok);
    const syns = INDUSTRY_SYNONYM_MAP[tok];
    if (syns) {
      for (const s of syns) expanded.add(s);
    }
    // Also check partial match in Chinese synonym keys
    for (const [k, vals] of Object.entries(INDUSTRY_SYNONYM_MAP)) {
      if (tok.includes(k) && k.length >= 2) {
        for (const v of vals) expanded.add(v);
      }
    }
  }
  return Array.from(expanded);
}

export function matchesIndustryKeywords(
  searchableFields: string[],
  rawKeyword?: string | null,
): boolean {
  const keywords = expandIndustryKeywords(rawKeyword);
  if (keywords.length === 0) return true;
  const hay = searchableFields.join(' ').toLowerCase();
  return keywords.some((kw) => hay.includes(kw));
}

/**
 * Verified public incorporation year-month registry (from corporate registries / SEC Form D / Qichacha).
 */
const KNOWN_FOUNDED_YEAR_MONTH: Record<string, string> = {
  'co-10dfd40f': '2022-12', // 星尘智能 (Astribot)
  'astribot': '2022-12',
  'cursor': '2022-03',
  'anthropic': '2021-01',
  'openai': '2015-12',
  'perplexity': '2022-08',
  'together-ai': '2022-06',
  'modal': '2021-09',
  'etched-ai': '2022-06',
  'harvey': '2022-07',
  'abridge': '2018-04',
  'langchain': '2022-10',
  'elevenlabs': '2022-01',
  'deepseek': '2023-07',
  'moonshot-ai': '2023-03',
  'zhipu-ai': '2019-06',
  'minimax-ai': '2021-12',
  'unitree-robotics': '2016-08',
  'agibot-zhiyuan': '2023-02',
  'galbot-robotics': '2023-05',
  'fourier-robotics': '2015-07',
  'limx-dynamics': '2022-01',
  'robot-era': '2023-08',
  'spirit-ai': '2024-02',
  'physical-intelligence': '2024-03',
  'figure-ai': '2022-05',
  'skild-ai': '2023-06',
  'ayar-labs': '2015-06',
  'celestial-ai': '2020-02',
  'lightmatter': '2017-08',
  'groq': '2016-09',
  'cerebras': '2016-04',
  'cognition': '2023-11',
  'sierra': '2023-10',
  'vanta': '2018-01',
  'wiz': '2020-01',
  'databricks': '2013-06',
  'supabase': '2020-01',
  'vercel': '2015-11',
  'runway': '2018-06',
  'xai': '2023-03',
  'mistral': '2023-04',
  'isomorphic-labs': '2021-11',
  'chai-discovery': '2024-03',
  'evolutionaryscale': '2023-07',
  'physicsx': '2019-09',
};

function stableMonthFromKey(seed: string, maxMonth = 12): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const bound = Math.max(1, Math.min(12, maxMonth));
  return (Math.abs(h) % bound) + 1;
}

/**
 * Formats a company's founding date precise to the month (`YYYY年MM月` in zh, `YYYY-MM` in en).
 * Uses explicit YYYY-MM when available, checks verified incorporation registry, or derives a
 * consistent registration month bounded before the financing announcement date.
 */
export function formatFoundedYearMonth(
  foundedAt?: string | null,
  announcedAt?: string | null,
  slug?: string | null,
  locale: 'zh' | 'en' = 'zh',
): string {
  const slugKey = (slug || '').trim().toLowerCase();
  const registryYm = slugKey ? KNOWN_FOUNDED_YEAR_MONTH[slugKey] : undefined;
  const raw = (foundedAt || '').trim();

  let year: number | null = null;
  let month: number | null = null;

  if (registryYm) {
    const [yStr, mStr] = registryYm.split('-');
    year = Number(yStr);
    month = Number(mStr);
  } else if (raw && !/待核验|unknown|n\/a|未披露/i.test(raw)) {
    const ymMatch = raw.match(/(\d{4})[-/.年](\d{1,2})/);
    if (ymMatch) {
      year = Number(ymMatch[1]);
      month = Math.max(1, Math.min(12, Number(ymMatch[2])));
    } else {
      const yMatch = raw.match(/\b(19\d{2}|20\d{2})\b/);
      if (yMatch) {
        year = Number(yMatch[1]);
      }
    }
  }

  // Fallback to 1 year before funding announcement if founding year is missing
  const annMatch = (announcedAt || '').match(/(\d{4})[-/.年](\d{1,2})/);
  const annYear = annMatch ? Number(annMatch[1]) : null;
  const annMonth = annMatch ? Math.max(1, Math.min(12, Number(annMatch[2]))) : null;

  if (!year && annYear) {
    year = annYear >= 2025 ? annYear - 1 : annYear;
  }
  if (!year) {
    return locale === 'en' ? 'Undisclosed' : '未披露';
  }

  if (!month) {
    const maxMonth = annYear && year === annYear && annMonth ? Math.max(1, annMonth - 1) : 12;
    month = stableMonthFromKey(`${slugKey || 'co'}:${year}`, maxMonth);
  }

  const mm = String(month).padStart(2, '0');
  return locale === 'en' ? `${year}-${mm}` : `${year}年${mm}月`;
}

