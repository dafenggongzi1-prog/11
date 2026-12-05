import React, { useMemo, useState } from 'react';
import { ArrowRight, Flame, Search } from 'lucide-react';
import type {
  KnowledgeCompanyNode,
  PricingPlan,
  RedundancyAuditItem,
  SignalRecord,
} from '../types/starace';
import { computeSignalIntensityMatrix } from '../lib/signalIntensity';
import { SignalIntensityKnowledgeMap } from './SignalIntensityKnowledgeMap';

interface OverviewViewProps {
  meta: {
    sourceRepo: string;
    baselineCommit: string;
    branch: string;
    totalCompanies: number;
    totalClaims: number;
    totalArticles: number;
    totalBmProfiles: number;
    totalSignals: number;
    totalRagChunks: number;
    totalComparables: number;
    pendingSignals: number;
    avgBmCoveragePct: number;
    treeMode: string;
  };
  domains: Array<{
    id: string;
    name: string;
    description: string;
    companyCount: number;
    claimCount: number;
    signalCount: number;
    avgBmCoveragePct: number;
  }>;
  companies: KnowledgeCompanyNode[];
  recentSignals: SignalRecord[];
  auditReport: RedundancyAuditItem[];
  pricingPlans: PricingPlan[];
  onOpenCompany: (slug: string) => void;
  onJumpToRag: (query: string, companySlug?: string) => void;
  onJumpToTree: (domainName?: string) => void;
  onJumpToWorkflows: () => void;
  onJumpToModeration: () => void;
  onJumpToDb: () => void;
}

function formatFunding(amount: number | null, round: string): string {
  if (!amount) return round || '未披露';
  const m = amount >= 1_000_000_000
    ? `$${(amount / 1_000_000_000).toFixed(2)}B`
    : `$${Math.round(amount / 1_000_000)}M`;
  return round && round !== '未披露' ? `${round} · ${m}` : m;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  meta,
  domains,
  companies,
  recentSignals,
  auditReport,
  pricingPlans,
  onOpenCompany,
  onJumpToRag,
  onJumpToTree,
  onJumpToWorkflows,
  onJumpToModeration,
  onJumpToDb,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'claims' | 'coverage' | 'signals'>('claims');
  const [showSignalOverlay, setShowSignalOverlay] = useState<boolean>(true);

  const signalMatrix = useMemo(
    () =>
      computeSignalIntensityMatrix({
        domains,
        companies,
        signals: recentSignals,
        windowKey: 'ALL',
        signalTypeFilter: 'ALL',
      }),
    [domains, companies, recentSignals],
  );

  const signalRowByDomain = useMemo(() => {
    const map = new Map<string, (typeof signalMatrix.rows)[number]>();
    for (const row of signalMatrix.rows) {
      map.set(row.domainName, row);
    }
    return map;
  }, [signalMatrix]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return companies
      .filter((c) => {
        if (selectedDomain !== 'ALL' && c.macroDomain !== selectedDomain) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.sector.toLowerCase().includes(q) ||
          c.oneLiner.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'coverage') return b.bmCoveragePct - a.bmCoveragePct;
        if (sortBy === 'signals') return b.signalCount - a.signalCount;
        return b.claimCount - a.claimCount;
      });
  }, [companies, searchQuery, selectedDomain, sortBy]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-12">
      {/* Section 1: Editorial Hero + Project Baseline Synthesis */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pb-10 border-b border-[#121212]">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
            Starter Race · 商业拆解与 RAG 知识体系重构基线
          </p>
          <h1 className="font-editorial text-3xl sm:text-5xl font-bold leading-[1.15] text-[#121212]">
            拆解最新融资公司，发现未来的机会
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-[#444444] max-w-2xl">
            <strong className="text-[#121212] font-semibold">句句有据。</strong>
            基于 <span className="font-data text-sm">{meta.sourceRepo.replace('https://github.com/', '')}</span>（基线 <span className="font-data text-sm">{meta.baselineCommit}</span>，优化分支 <span className="font-data text-sm">{meta.branch}</span>），已将全球硬科技与早期融资语料收口为 <span className="font-data font-semibold text-[#121212]">{meta.totalCompanies.toLocaleString()}</span> 家高成长公司档案、<span className="font-data font-semibold text-[#121212]">{meta.totalClaims.toLocaleString()}</span> 条核验论断与 <span className="font-data font-semibold text-[#121212]">{meta.totalSignals.toLocaleString()}</span> 条公开信号，统一驱动 RAG 语义知识引擎与自动演化知识树。
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => onJumpToRag('对比 AI IDE 与推理云赛道的定价模式及中国对标机会')}
              className="px-5 py-2.5 text-sm font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              启动 RAG 深度研究
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJumpToWorkflows}
              className="px-5 py-2.5 text-sm font-semibold bg-[#131327] text-white hover:bg-[#e3120b] transition-colors cursor-pointer"
            >
              调度自动化工作流
            </button>
            <button
              type="button"
              onClick={() => onJumpToTree()}
              className="px-5 py-2.5 text-sm font-semibold border border-[#121212] text-[#121212] hover:bg-[#f5f5f5] transition-colors cursor-pointer"
            >
              进入自动知识树
            </button>
            <button
              type="button"
              onClick={onJumpToModeration}
              className="text-sm font-medium text-[#121212] hover:text-[#e3120b] hover:underline underline-offset-4 cursor-pointer"
            >
              评论与私信管理
            </button>
            <button
              type="button"
              onClick={onJumpToDb}
              className="text-sm font-medium text-[#0f6e6a] hover:underline underline-offset-4 cursor-pointer"
            >
              查看去冗余与基线审计 ({auditReport.length} 项)
            </button>
          </div>
        </div>

        {/* Right Editorial Digest: Core Project Understanding Matrix */}
        <div className="lg:col-span-5 bg-[#f5f5f5] p-6 border border-[#e5e5e5] space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#d4d4d4] pb-2.5">
            <h2 className="font-editorial text-lg font-bold text-[#121212]">
              项目基线解构与跨模块接线
            </h2>
            <span className="font-data text-xs text-[#666666]">Poteto / Coordinator</span>
          </div>
          <dl className="space-y-3 text-sm leading-relaxed">
            <div>
              <dt className="font-semibold text-[#121212]">定位与客户</dt>
              <dd className="text-[#555555]">
                服务创业者、一级市场投资人与战略研究团队；所有论断绑定网页快照 SHA-256 与逐字原文引述，免费公开摘要与会员深度拆解（{pricingPlans.map((p) => `${p.name} ¥${p.amount_cents / 100}`).join(' / ')}）严格分层。
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#121212]">底层到 UI 接线重构</dt>
              <dd className="text-[#555555]">
                采集入库（去重与联网核验）→ 统一知识库 → 双语 Hybrid RAG 索引（BM25 + 向量 RRF）→ 4 级自动知识树（宏观域/子赛道/公司/BM-DNA）→ 经济学人风格展示面与研究台联动。
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#121212]">已定位的关键冗余</dt>
              <dd className="text-[#555555]">
                上游 26 个 Base64 错编文件、36 个分批 seed/check 脚本、2,421 行单文件 public.py 及新旧模板/双套 Adapter 重叠已在当前重构分支中完成收口治理。
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Section 2: 4-Column Tabular KPI Strip */}
      <section aria-label="核心资产指标" className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-8 border-b border-[#e5e5e5]">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#666666]">覆盖科技公司</p>
          <p className="font-data text-3xl sm:text-4xl font-semibold text-[#121212]">
            {meta.totalCompanies}
          </p>
          <p className="text-xs text-[#666666]">
            {meta.totalArticles} 篇 10 段拆解 · {meta.totalComparables} 条中美对标
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#666666]">核验论断与证据链</p>
          <p className="font-data text-3xl sm:text-4xl font-semibold text-[#0f6e6a]">
            {meta.totalClaims.toLocaleString()}
          </p>
          <p className="text-xs text-[#666666]">
            平均 BM-DNA 覆盖率 <span className="font-data font-medium text-[#121212]">{meta.avgBmCoveragePct}%</span>
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#666666]">公开动态信号</p>
          <p className="font-data text-3xl sm:text-4xl font-semibold text-[#121212]">
            {meta.totalSignals}
          </p>
          <p className="text-xs text-[#666666]">
            待审 <span className="font-data font-medium text-[#b45f06]">{meta.pendingSignals}</span> 条 · 覆盖定价/发版/融资
          </p>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#666666]">RAG 语义知识块</p>
          <p className="font-data text-3xl sm:text-4xl font-semibold text-[#e3120b]">
            {meta.totalRagChunks.toLocaleString()}
          </p>
          <p className="text-xs text-[#666666]">
            跨 6 类异构源实时索引 · 毫秒级混合召回
          </p>
        </div>
      </section>

      {/* Section 3: Macro Domain Landscape + D3 Signal Intensity Heat Map Overlay */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-editorial text-2xl font-bold text-[#121212]">
              {domains.length} 大宏观知识域分布与信号热度叠加
            </h2>
            <p className="text-xs text-[#666666]">
              基于近 90 天公开融资、发版与定价信号的时间衰减加权热度（21 天半衰期）叠加至知识域卡片与 D3 热力图谱
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              data-testid="overview-signal-overlay-toggle"
              aria-pressed={showSignalOverlay}
              onClick={() => setShowSignalOverlay((v) => !v)}
              className={`px-3 py-1.5 text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                showSignalOverlay
                  ? 'border-[#e3120b] bg-[#fdeceb] text-[#b30d08]'
                  : 'border-[#d4d4d4] bg-white text-[#555555] hover:border-[#121212]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              信号热度叠加：{showSignalOverlay ? '开启' : '已隐藏'}
            </button>
            <button
              type="button"
              onClick={() => onJumpToTree()}
              className="text-xs font-semibold text-[#e3120b] hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              在知识树中展开完整层级 →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#e5e5e5]">
          {domains.map((dom) => {
            const sigRow = signalRowByDomain.get(dom.name);
            const intensity = sigRow?.intensityScore ?? 0;
            const recent30d = sigRow?.matchedRecentSignals ?? 0;
            const cardTint =
              showSignalOverlay && intensity >= 70
                ? 'bg-[#fff6f4]'
                : showSignalOverlay && intensity >= 40
                  ? 'bg-[#fffaf4]'
                  : 'bg-white';
            return (
              <button
                key={dom.id}
                type="button"
                onClick={() => onJumpToTree(dom.name)}
                className={`text-left p-4 border-r border-b border-[#e5e5e5] hover:bg-[#f5f5f5] transition-colors flex flex-col justify-between gap-3 cursor-pointer ${cardTint}`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#121212] leading-snug">{dom.name}</p>
                    {showSignalOverlay && (
                      <span
                        className={`font-data text-xs font-semibold whitespace-nowrap ${
                          intensity >= 70
                            ? 'text-[#e3120b]'
                            : intensity >= 40
                              ? 'text-[#b45f06]'
                              : 'text-[#0f6e6a]'
                        }`}
                      >
                        热度 {intensity}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#666666] line-clamp-2 leading-relaxed">
                    {dom.description}
                  </p>
                </div>

                {showSignalOverlay && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full bg-[#efeae2] overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${Math.max(4, intensity)}%`,
                          backgroundColor:
                            intensity >= 70
                              ? '#e3120b'
                              : intensity >= 40
                                ? '#d96b27'
                                : '#0f6e6a',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-data text-[#666666]">
                      <span>近30天信号 {recent30d} 条</span>
                      <span>总信号 {dom.signalCount}</span>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-[#efefef] flex items-center justify-between text-xs text-[#666666] font-data">
                  <span>{dom.companyCount} 家公司</span>
                  <span>BM {dom.avgBmCoveragePct}%</span>
                </div>
              </button>
            );
          })}
        </div>

        {showSignalOverlay && (
          <SignalIntensityKnowledgeMap
            domains={domains}
            companies={companies}
            recentSignals={recentSignals}
            defaultVizMode="heatmap"
            onOpenCompany={onOpenCompany}
            onJumpToTree={onJumpToTree}
            onJumpToRag={(q, slug) => onJumpToRag(q, slug)}
          />
        )}
      </section>

      {/* Section 4: Company Intelligence Directory + Recent Signals Rail */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left 8 cols: Searchable Company Directory */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#121212] pb-3">
            <h2 className="font-editorial text-2xl font-bold text-[#121212]">
              公司商业拆解档案库
            </h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="搜索公司名称或赛道"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索公司、赛道、简介..."
                  className="pl-9 pr-3 py-1.5 text-sm border border-[#d4d4d4] bg-white text-[#121212] focus:border-[#121212] focus:outline-none w-56"
                />
              </div>
              <select
                aria-label="排序方式"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'claims' | 'coverage' | 'signals')}
                className="px-2.5 py-1.5 text-xs font-medium border border-[#d4d4d4] bg-white text-[#121212] focus:border-[#121212] focus:outline-none"
              >
                <option value="claims">按核验论断数</option>
                <option value="coverage">按 BM 覆盖率</option>
                <option value="signals">按动态信号数</option>
              </select>
            </div>
          </div>

          {/* Interactive Domain Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDomain('ALL')}
              className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedDomain === 'ALL'
                  ? 'bg-[#121212] text-white'
                  : 'bg-[#f5f5f5] text-[#555555] hover:text-[#121212]'
              }`}
            >
              全部 ({companies.length})
            </button>
            {domains.map((dom) => (
              <button
                key={dom.id}
                type="button"
                onClick={() => setSelectedDomain(dom.name)}
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  selectedDomain === dom.name
                    ? 'bg-[#121212] text-white'
                    : 'bg-[#f5f5f5] text-[#555555] hover:text-[#121212]'
                }`}
              >
                {dom.name} ({dom.companyCount})
              </button>
            ))}
          </div>

          {/* Clean High-Density Editorial Table */}
          <div className="overflow-x-auto border-t border-[#e5e5e5]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#121212] text-xs font-semibold text-[#666666]">
                  <th className="py-2.5 pr-4">公司与一句话定位</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">细分赛道</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">最新融资</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">BM 覆盖</th>
                  <th className="py-2.5 pl-3 text-right whitespace-nowrap">论断 / 信号</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e5e5] text-sm">
                {filteredCompanies.slice(0, 24).map((c) => (
                  <tr
                    key={c.slug}
                    className="hover:bg-[#f5f5f5] transition-colors group"
                  >
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => onOpenCompany(c.slug)}
                        className="text-left block w-full cursor-pointer"
                      >
                        <span className="font-semibold text-[#121212] group-hover:text-[#e3120b] transition-colors">
                          {c.name}
                        </span>
                        <span className="ml-2 text-xs text-[#666666] font-data">
                          {c.slug}
                        </span>
                        <p className="text-xs text-[#666666] line-clamp-1 mt-0.5">
                          {c.oneLiner}
                        </p>
                      </button>
                    </td>
                    <td className="py-3 px-3 text-xs text-[#555555] whitespace-nowrap">
                      {c.subSector}
                    </td>
                    <td className="py-3 px-3 text-xs font-data text-[#121212] whitespace-nowrap">
                      {formatFunding(c.fundingAmountUsd, c.fundingRound)}
                    </td>
                    <td className="py-3 px-3 text-right font-data text-xs whitespace-nowrap">
                      <span
                        className={
                          c.bmCoveragePct >= 75
                            ? 'text-[#0f6e6a] font-semibold'
                            : c.bmCoveragePct >= 45
                              ? 'text-[#b45f06] font-medium'
                              : 'text-[#666666]'
                        }
                      >
                        {c.bmCoveragePct}%
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right font-data text-xs text-[#555555] whitespace-nowrap">
                      {c.claimCount} / {c.signalCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredCompanies.length === 0 && (
              <div className="py-12 text-center text-sm text-[#666666]">
                未找到匹配的公司，请尝试调整关键词或切换宏观知识域。
              </div>
            )}
            {filteredCompanies.length > 24 && (
              <p className="pt-3 text-xs text-[#666666]">
                当前显示前 24 条（共匹配 {filteredCompanies.length} 家公司），完整明细可在「知识树」或「数据库与治理」中按需检索。
              </p>
            )}
          </div>
        </div>

        {/* Right 4 cols: Live Signals Stream */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="flex items-baseline justify-between border-b border-[#121212] pb-3">
            <h2 className="font-editorial text-xl font-bold text-[#121212]">
              最新公开动态信号
            </h2>
            <span className="text-xs text-[#666666] font-data">M3 + Live</span>
          </div>
          <div className="divide-y divide-[#e5e5e5]">
            {recentSignals.slice(0, 9).map((sig) => (
              <article key={sig.id} className="py-3 space-y-1">
                <div className="flex items-center gap-2 text-xs text-[#666666]">
                  <button
                    type="button"
                    onClick={() => onOpenCompany(sig.companySlug)}
                    className="font-semibold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                  >
                    {sig.companyName || sig.companySlug}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span className="font-data text-[#0f6e6a]">{sig.signalType}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-data">{sig.detectedAt.slice(0, 10)}</span>
                </div>
                <p className="text-sm text-[#222222] leading-snug line-clamp-2">
                  {sig.title}
                </p>
                <div className="flex items-center gap-3 text-xs text-[#666666]">
                  <span>{sig.sourceClass}</span>
                  <span aria-hidden="true">/</span>
                  <span className={sig.reviewStatus === 'APPROVED' ? 'text-[#0f6e6a]' : 'text-[#b45f06]'}>
                    {sig.reviewStatus}
                  </span>
                  {sig.sourceUrl && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={sig.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#0f6e6a] hover:underline"
                      >
                        来源
                      </a>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </aside>
      </section>
    </div>
  );
};
