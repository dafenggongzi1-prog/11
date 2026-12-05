import { computeCompositeScore, formatUsd } from './companyMetrics';
import { formatCleanRound, formatCompanyDisplayName } from './companyDisplay';
import type { KnowledgeCompanyNode } from '../types/starace';

export interface CompanyComparisonRow {
  slug: string;
  displayName: string;
  country: string;
  macroDomain: string;
  subSector: string;
  roundLabel: string;
  fundingAmountUsd: number | null;
  fundingLabel: string;
  valuationUsd: number | null;
  valuationLabel: string;
  compositeScore: number;
  bmCoveragePct: number;
  claimCount: number;
  signalCount: number;
  investors: string[];
  techStack: string[];
  oneLiner: string;
  isTopScore: boolean;
  isTopFunding: boolean;
  isTopCoverage: boolean;
}

export interface CompanyComparisonMatrix {
  rows: CompanyComparisonRow[];
  sharedInvestors: string[];
  sameSubSector: boolean;
  sameMacroDomain: boolean;
  topScoreSlug: string | null;
  topFundingSlug: string | null;
  topCoverageSlug: string | null;
  editorialTakeawayZh: string;
}

export const MAX_COMPARE_COMPANIES = 4;

export function toggleCompareSlug(
  current: string[],
  slug: string,
  maxItems = MAX_COMPARE_COMPANIES,
): string[] {
  if (current.includes(slug)) {
    return current.filter((item) => item !== slug);
  }
  if (current.length >= maxItems) {
    return [...current.slice(1), slug];
  }
  return [...current, slug];
}

export function buildCompanyComparisonMatrix(
  companies: KnowledgeCompanyNode[],
): CompanyComparisonMatrix {
  const unique = companies
    .filter((item, idx, arr) => arr.findIndex((x) => x.slug === item.slug) === idx)
    .slice(0, MAX_COMPARE_COMPANIES);

  if (unique.length === 0) {
    return {
      rows: [],
      sharedInvestors: [],
      sameSubSector: false,
      sameMacroDomain: false,
      topScoreSlug: null,
      topFundingSlug: null,
      topCoverageSlug: null,
      editorialTakeawayZh: '选择 2 至 4 家公司即可生成横向财务、机构背书与商业拆解对比矩阵。',
    };
  }

  const scored = unique.map((c) => ({
    company: c,
    compositeScore: computeCompositeScore(c),
    funding: typeof c.fundingAmountUsd === 'number' && c.fundingAmountUsd > 0 ? c.fundingAmountUsd : 0,
  }));

  const maxScore = Math.max(...scored.map((s) => s.compositeScore));
  const maxFunding = Math.max(...scored.map((s) => s.funding));
  const maxCoverage = Math.max(...scored.map((s) => s.company.bmCoveragePct));

  const topScoreItem = scored.find((s) => s.compositeScore === maxScore) ?? scored[0];
  const topFundingItem = maxFunding > 0 ? scored.find((s) => s.funding === maxFunding) ?? null : null;
  const topCoverageItem = scored.find((s) => s.company.bmCoveragePct === maxCoverage) ?? scored[0];

  // Find investors appearing in >= 2 compared startups
  const investorMap = new Map<string, number>();
  for (const c of unique) {
    const seenForCompany = new Set<string>();
    for (const inv of c.investors || []) {
      const clean = inv.trim();
      if (!clean || clean === '待核验投资方' || seenForCompany.has(clean)) continue;
      seenForCompany.add(clean);
      investorMap.set(clean, (investorMap.get(clean) || 0) + 1);
    }
  }
  const sharedInvestors = Array.from(investorMap.entries())
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name);

  const subSectors = new Set(unique.map((c) => c.subSector));
  const macroDomains = new Set(unique.map((c) => c.macroDomain));
  const sameSubSector = subSectors.size === 1;
  const sameMacroDomain = macroDomains.size === 1;

  const rows: CompanyComparisonRow[] = scored.map(({ company: c, compositeScore, funding }) => ({
    slug: c.slug,
    displayName: formatCompanyDisplayName(c.name, c.slug),
    country: (c.country || 'US').toUpperCase(),
    macroDomain: c.macroDomain,
    subSector: c.subSector,
    roundLabel: formatCleanRound(c.fundingRound),
    fundingAmountUsd: c.fundingAmountUsd,
    fundingLabel: formatUsd(c.fundingAmountUsd),
    valuationUsd: c.valuationUsd ?? null,
    valuationLabel: formatUsd(c.valuationUsd ?? null),
    compositeScore,
    bmCoveragePct: c.bmCoveragePct,
    claimCount: c.claimCount,
    signalCount: c.signalCount,
    investors: (c.investors || []).filter((i) => i && i !== '待核验投资方').slice(0, 6),
    techStack: (c.techStack || []).slice(0, 5),
    oneLiner: c.oneLiner,
    isTopScore: c.slug === topScoreItem.company.slug,
    isTopFunding: Boolean(topFundingItem && c.slug === topFundingItem.company.slug),
    isTopCoverage: c.slug === topCoverageItem.company.slug,
  }));

  const parts: string[] = [];
  const leadName = formatCompanyDisplayName(topScoreItem.company.name, topScoreItem.company.slug);
  parts.push(
    `综合研究评分由「${leadName}」领跑（${topScoreItem.compositeScore.toFixed(1)} 分，商业模型覆盖 ${topScoreItem.company.bmCoveragePct}%）。`,
  );
  if (topFundingItem) {
    const fundName = formatCompanyDisplayName(topFundingItem.company.name, topFundingItem.company.slug);
    parts.push(`披露单笔弹药最厚的是「${fundName}」（${formatUsd(topFundingItem.funding)}）。`);
  }
  if (sharedInvestors.length > 0) {
    parts.push(
      `共同押注机构：${sharedInvestors.slice(0, 3).join('、')}——同一批聪明钱两头下注，说明赛道拐点已过。`,
    );
  } else if (sameSubSector) {
    parts.push(`全部落在「${unique[0].subSector}」同一细分赛道，属于正面贴身肉搏对标。`);
  } else {
    parts.push(`跨越 ${subSectors.size} 个细分赛道，适合做跨路线商业模式与资本效率对照。`);
  }

  return {
    rows,
    sharedInvestors,
    sameSubSector,
    sameMacroDomain,
    topScoreSlug: topScoreItem.company.slug,
    topFundingSlug: topFundingItem ? topFundingItem.company.slug : null,
    topCoverageSlug: topCoverageItem.company.slug,
    editorialTakeawayZh: parts.join(' '),
  };
}
