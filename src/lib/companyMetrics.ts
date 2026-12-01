import type { KnowledgeCompanyNode } from '../types/starace';

/** Canonical BM-DNA module keys matching server/store.ts and starace-corpus.json */
export const BM_MODULE_LABELS: Record<string, string> = {
  value_proposition: '价值主张',
  customer_segments: '客户分层',
  channels: '获客渠道',
  revenue_model: '营收定价',
  cost_structure: '成本结构',
  defensibility: '壁垒护城河',
};

export function formatUsd(amount?: number | null): string {
  if (!amount || amount <= 0) return '';
  if (amount >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
  if (amount >= 1_000_000) return `$${Math.round(amount / 1_000_000)}M`;
  return `$${amount.toLocaleString()}`;
}

export function computeCompositeScore(c: Pick<KnowledgeCompanyNode, 'avgScore' | 'bmCoveragePct' | 'claimCount'>): number {
  if (typeof c.avgScore === 'number' && c.avgScore > 0) {
    return Math.min(99, Math.round(c.avgScore * 18 + (c.bmCoveragePct / 100) * 8));
  }
  return Math.min(96, Math.round(70 + (c.bmCoveragePct / 100) * 18 + Math.min(c.claimCount, 25) * 0.35));
}

export type FundingStageBucket = 'EARLY' | 'GROWTH' | 'LATE' | 'UNKNOWN';

export function classifyFundingStage(fundingRound?: string | null): FundingStageBucket {
  const r = (fundingRound || '').toLowerCase();
  if (!r || r === 'unknown' || r.includes('未披露')) return 'UNKNOWN';
  if (/pre-seed|seed|angel|series a\b/.test(r)) return 'EARLY';
  if (/series b\b|series c\b/.test(r)) return 'GROWTH';
  if (/series [d-z]|growth|ipo|late|primary|acquired/.test(r)) return 'LATE';
  return 'GROWTH';
}

export const FUNDING_STAGE_LABELS: Record<FundingStageBucket, string> = {
  EARLY: '早期（Seed / Series A）',
  GROWTH: '成长期（Series B / C）',
  LATE: '中后期（Series D+ / Growth）',
  UNKNOWN: '未公开轮次',
};
