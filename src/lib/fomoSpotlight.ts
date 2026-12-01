import {
  formatCleanRound,
  formatCompanyDisplayName,
  getCountryFlag,
} from './companyDisplay';
import { computeCompositeScore, formatUsd } from './companyMetrics';
import type { KnowledgeCompanyNode } from '../types/starace';

export interface MaskedSegment {
  text: string;
  masked: boolean;
  reason?: 'COMPANY_NAME' | 'SENSITIVE_TERM';
}

export interface FomoSpotlightCard {
  companySlug: string;
  displayName: string;
  maskedNameSegments: MaskedSegment[];
  maskedNamePlain: string;
  roundLabel: string;
  roundLabelEn: string;
  countryCode: string;
  countryFlag: string;
  aiCategoryLabelZh: string;
  aiCategoryLabelEn: string;
  subSector: string;
  headlineZh: string;
  headlineEn: string;
  briefPlainZh: string;
  briefPlainEn: string;
  briefSegmentsZh: MaskedSegment[];
  briefSegmentsEn: MaskedSegment[];
  basicProfilePlainZh: string;
  basicProfilePlainEn: string;
  basicProfileSegmentsZh: MaskedSegment[];
  basicProfileSegmentsEn: MaskedSegment[];
  coreHighlightsPlainZh: string[];
  coreHighlightsPlainEn: string[];
  coreHighlightsSegmentsZh: MaskedSegment[][];
  coreHighlightsSegmentsEn: MaskedSegment[][];
  fomoHookZh: string;
  fomoHookEn: string;
  compositeScore: number;
  claimCount: number;
  fundingAmountLabel: string | null;
  sensitiveCount: number;
}

/**
 * Automatic sensitive-word lexicon (entity suffixes, prominent brands, VC funds,
 * sensitive funding/valuation/person tokens) detected and pixel-mosaic redacted automatically.
 */
const SENSITIVE_TERM_PATTERNS: RegExp[] = [
  /\b(OpenAI|Anthropic|Google|DeepMind|Meta|Microsoft|Amazon|AWS|NVIDIA|Apple|Tesla|Sequoia|a16z|Andreessen Horowitz|Benchmark|Founders Fund|Accel|Lightspeed|Greylock|Index Ventures|Thrive|YC|Y Combinator|Khosla Ventures|Khosla|DCVC|Lux Capital|Breakthrough Energy|Lowercarbon|Playground Global|Qiming|HongShan|Shunwei|IDG|SoftBank|ByteDance|Tencent|Alibaba|Huawei|Baidu|TSMC|ASML)\b/gi,
  /(红杉中国|红杉|高瓴|腾讯|字节跳动|阿里巴巴|华为|百度|英伟达|微软|谷歌|亚马逊|苹果|台积电|清流|真格|经纬|启明创投|启明|顺为资本|顺为|五源|源码)/g,
  /\$\d+(?:\.\d+)?\s?(?:B|M|K|billion|million)?/gi,
  /\b(?:Series\s+[A-F]\+?|Pre-Seed|Seed)\b/gi,
];

const ENTITY_SUFFIX_RE = /\b(Inc\.?|Corp\.?|LLC|Ltd\.?|PBC|AI|Labs?|Systems?|Robotics|Technologies|Tech|Bio|Cloud|Health|Networks?|Photonics|Semiconductor)\b/i;

export function maskSensitiveCompanyName(companyName: string): {
  segments: MaskedSegment[];
  plain: string;
  sensitiveCount: number;
} {
  const clean = (companyName || 'Stealth AI').trim();
  if (!clean) {
    return {
      segments: [{ text: '██████', masked: true, reason: 'COMPANY_NAME' }],
      plain: '██████',
      sensitiveCount: 1,
    };
  }

  const tokens = clean.split(/(\s+)/);
  const segments: MaskedSegment[] = [];
  let sensitiveCount = 0;
  let maskedAtLeastOne = false;

  tokens.forEach((tok, idx) => {
    if (!tok) return;
    if (/^\s+$/.test(tok)) {
      segments.push({ text: tok, masked: false });
      return;
    }

    if (idx > 0 && ENTITY_SUFFIX_RE.test(tok) && maskedAtLeastOne) {
      segments.push({ text: tok, masked: false });
      return;
    }

    const chars = Array.from(tok);
    if (chars.length >= 2) {
      segments.push({ text: chars[0], masked: false });
      segments.push({
        text: chars.slice(1).join(''),
        masked: true,
        reason: 'COMPANY_NAME',
      });
      sensitiveCount += 1;
      maskedAtLeastOne = true;
    } else {
      segments.push({ text: tok, masked: true, reason: 'COMPANY_NAME' });
      sensitiveCount += 1;
      maskedAtLeastOne = true;
    }
  });

  const plain = segments
    .map((s) => (s.masked ? '▓'.repeat(Math.max(2, s.text.length)) : s.text))
    .join('');

  return { segments, plain, sensitiveCount };
}

export function maskSensitiveText(
  text: string,
  companyName: string,
): { segments: MaskedSegment[]; sensitiveCount: number } {
  const input = (text || '').trim();
  if (!input) return { segments: [], sensitiveCount: 0 };

  const brandWords = companyName
    .split(/[\s\-_/·()（）]+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !ENTITY_SUFFIX_RE.test(w));

  const escapedBrandWords = brandWords.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  const ranges: Array<{ start: number; end: number; reason: 'COMPANY_NAME' | 'SENSITIVE_TERM' }> = [];

  if (escapedBrandWords.length > 0) {
    const brandRe = new RegExp(`(${escapedBrandWords.join('|')})`, 'gi');
    let m: RegExpExecArray | null;
    while ((m = brandRe.exec(input)) !== null) {
      ranges.push({ start: m.index, end: m.index + m[0].length, reason: 'COMPANY_NAME' });
    }
  }

  for (const re of SENSITIVE_TERM_PATTERNS) {
    const cloned = new RegExp(re.source, re.flags);
    let m: RegExpExecArray | null;
    while ((m = cloned.exec(input)) !== null) {
      ranges.push({ start: m.index, end: m.index + m[0].length, reason: 'SENSITIVE_TERM' });
    }
  }

  if (ranges.length === 0) {
    return { segments: [{ text: input, masked: false }], sensitiveCount: 0 };
  }

  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: typeof ranges = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (!last || r.start >= last.end) {
      merged.push({ ...r });
    } else if (r.end > last.end) {
      last.end = r.end;
    }
  }

  const segments: MaskedSegment[] = [];
  let cursor = 0;
  for (const r of merged) {
    if (r.start > cursor) {
      segments.push({ text: input.slice(cursor, r.start), masked: false });
    }
    segments.push({
      text: input.slice(r.start, r.end),
      masked: true,
      reason: r.reason,
    });
    cursor = r.end;
  }
  if (cursor < input.length) {
    segments.push({ text: input.slice(cursor), masked: false });
  }

  return { segments, sensitiveCount: merged.length };
}

export function buildFomoSpotlightCard(company: KnowledgeCompanyNode): FomoSpotlightCard {
  const countryCode = (company.country || 'US').toUpperCase();
  const displayName = formatCompanyDisplayName(company.name, countryCode, company.slug);
  const nameMask = maskSensitiveCompanyName(displayName);
  const score = computeCompositeScore(company);
  const roundLabel =
    company.fundingRound && company.fundingRound !== 'UNKNOWN' && company.fundingRound !== '未披露'
      ? formatCleanRound(company.fundingRound, 'zh')
      : '早期隐身轮';
  const roundLabelEn =
    company.fundingRound && company.fundingRound !== 'UNKNOWN' && company.fundingRound !== '未披露'
      ? formatCleanRound(company.fundingRound, 'en')
      : 'Stealth';
  const aiCat = company.aiCategory || 'AI_SOFTWARE';

  const aiCategoryLabelZh =
    aiCat === 'AI_HARDWARE' ? 'AI 硬件' : aiCat === 'HYBRID' ? '软硬一体' : 'AI 软件';
  const aiCategoryLabelEn =
    aiCat === 'AI_HARDWARE' ? 'AI Hardware' : aiCat === 'HYBRID' ? 'AI Hybrid' : 'AI Software';

  const fundingAmountLabel =
    company.fundingAmountUsd && company.fundingAmountUsd > 0
      ? formatUsd(company.fundingAmountUsd)
      : null;

  const shortSector = company.subSector.split('&')[0].trim();
  const compactOneLiner =
    company.oneLiner.length > 76 ? `${company.oneLiner.slice(0, 74)}…` : company.oneLiner;
  const hqClean = (company.hq || '').split(',')[0].trim();

  const basicProfilePlainZh = `${shortSector}${hqClean ? ` · ${hqClean}` : ''}：${compactOneLiner}`;
  const basicProfilePlainEn = `${shortSector}${hqClean ? ` (${hqClean})` : ''}: ${compactOneLiner}`;

  const topInvestors = (company.investors || []).filter(Boolean).slice(0, 2);
  const topTech = (company.techStack || []).filter(Boolean).slice(0, 3);

  const highlight1Zh =
    topInvestors.length > 0
      ? `顶级机构背书：${topInvestors.join('、')}${fundingAmountLabel ? `（${fundingAmountLabel}）` : ''}`
      : topTech.length > 0
        ? `核心技术栈：${topTech.join(' / ')}`
        : `${aiCategoryLabelZh}赛道早期标的，切入「${shortSector}」高壁垒环节`;

  const highlight2Zh = fundingAmountLabel
    ? `最新披露融资 ${fundingAmountLabel} · 商业复刻分 ${score}/100`
    : topTech.length > 0 && topInvestors.length > 0
      ? `核心技术栈：${topTech.join(' / ')} · 复刻分 ${score}/100`
      : `商业复刻分 ${score}/100 · ${roundLabel}阶段聚焦「${shortSector}」落地`;

  const highlight1En =
    topInvestors.length > 0
      ? `Backed by ${topInvestors.join(', ')}${fundingAmountLabel ? ` (${fundingAmountLabel})` : ''}`
      : topTech.length > 0
        ? `Core stack: ${topTech.join(' / ')}`
        : `Early ${aiCategoryLabelEn} contender in ${shortSector}`;

  const highlight2En = fundingAmountLabel
    ? `Disclosed ${fundingAmountLabel} round · Composite score ${score}/100`
    : topTech.length > 0 && topInvestors.length > 0
      ? `Core stack: ${topTech.join(' / ')} · Score ${score}/100`
      : `Score ${score}/100 · ${roundLabelEn} execution in ${shortSector}`;

  const coreHighlightsPlainZh = [highlight1Zh, highlight2Zh];
  const coreHighlightsPlainEn = [highlight1En, highlight2En];

  const nameContext = `${displayName} ${company.name}`;
  const basicMaskedZh = maskSensitiveText(basicProfilePlainZh, nameContext);
  const basicMaskedEn = maskSensitiveText(basicProfilePlainEn, nameContext);
  const hlMaskedZh = coreHighlightsPlainZh.map((line) => maskSensitiveText(line, nameContext));
  const hlMaskedEn = coreHighlightsPlainEn.map((line) => maskSensitiveText(line, nameContext));

  const briefZh = `${compactOneLiner} 切入「${shortSector}」，商业复制力 ${score}/100。`;
  const briefEn = `Targeting ${shortSector} (${countryCode}) · Score ${score}/100.`;

  const briefMaskedZh = maskSensitiveText(briefZh, nameContext);
  const briefMaskedEn = maskSensitiveText(briefEn, nameContext);

  const headlineZh =
    aiCat === 'AI_HARDWARE'
      ? `正在「${shortSector}」抢占算力与物理层卡位`
      : `正在「${shortSector}」撕开高毛利替代窗口`;
  const headlineEn =
    aiCat === 'AI_HARDWARE'
      ? `Locking down early edge in ${shortSector}`
      : `Breaking out fast in ${shortSector}`;

  const fomoHookZh = fundingAmountLabel
    ? `${roundLabel} · 融资 ${fundingAmountLabel}`
    : `${roundLabel} · ${shortSector}`;
  const fomoHookEn = fundingAmountLabel
    ? `${roundLabelEn} · ${fundingAmountLabel}`
    : `${roundLabelEn} · ${shortSector}`;

  const hlSensitiveSum = hlMaskedZh.reduce((acc, item) => acc + item.sensitiveCount, 0);

  return {
    companySlug: company.slug,
    displayName,
    maskedNameSegments: nameMask.segments,
    maskedNamePlain: nameMask.plain,
    roundLabel,
    roundLabelEn,
    countryCode,
    countryFlag: getCountryFlag(countryCode),
    aiCategoryLabelZh,
    aiCategoryLabelEn,
    subSector: shortSector,
    headlineZh,
    headlineEn,
    briefPlainZh: briefZh,
    briefPlainEn: briefEn,
    briefSegmentsZh: briefMaskedZh.segments,
    briefSegmentsEn: briefMaskedEn.segments,
    basicProfilePlainZh,
    basicProfilePlainEn,
    basicProfileSegmentsZh: basicMaskedZh.segments,
    basicProfileSegmentsEn: basicMaskedEn.segments,
    coreHighlightsPlainZh,
    coreHighlightsPlainEn,
    coreHighlightsSegmentsZh: hlMaskedZh.map((x) => x.segments),
    coreHighlightsSegmentsEn: hlMaskedEn.map((x) => x.segments),
    fomoHookZh,
    fomoHookEn,
    compositeScore: score,
    claimCount: company.claimCount,
    fundingAmountLabel,
    sensitiveCount: nameMask.sensitiveCount + basicMaskedZh.sensitiveCount + hlSensitiveSum,
  };
}

/**
 * Builds a batch of 3–5 distinct FOMO micro-showcase cards starting from startIdx.
 */
export function buildFomoSpotlightBatch(
  companies: KnowledgeCompanyNode[],
  startIdx: number,
  count = 4,
): FomoSpotlightCard[] {
  if (companies.length === 0) return [];
  const limit = Math.min(Math.max(1, count), companies.length);
  const picked: FomoSpotlightCard[] = [];
  const seen = new Set<string>();
  const step = Math.max(1, Math.floor(companies.length / (limit + 1)));

  for (let i = 0; i < companies.length && picked.length < limit; i++) {
    const idx = (startIdx + i * step) % companies.length;
    const item = companies[idx];
    if (!item || seen.has(item.slug)) continue;
    seen.add(item.slug);
    picked.push(buildFomoSpotlightCard(item));
  }
  return picked;
}

export function pickNextSpotlightIndex(
  total: number,
  currentIdx: number,
  randomFn: () => number = Math.random,
): number {
  if (total <= 1) return 0;
  const candidate = Math.floor(randomFn() * total) % total;
  if (candidate === currentIdx) {
    return (currentIdx + 1) % total;
  }
  return candidate;
}
