import React, { useEffect, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type {
  KnowledgeCompanyNode,
  RagSourceType,
  ResearchSynthesis,
  RetrievalHit,
} from '../types/starace';

interface RagResearchViewProps {
  companies: KnowledgeCompanyNode[];
  domains: Array<{ id: string; name: string }>;
  initialQuery?: string;
  initialCompanySlug?: string;
  initialMacroDomain?: string;
  onOpenCompany: (slug: string) => void;
  onCollectGap: (companySlug: string, topic: string) => void;
}

const PRESET_QUERIES = [
  '对比 Cursor 与国内 AI IDE（如 Trae、通义灵码）的产品形态与定价差异',
  '分析 AI 芯片、具身智能与 AI Coding 赛道的代表性学术论文与核心专利护城河',
  'AI 推理云（Together AI、RunPod、Modal）的商业模式、定价与成本护城河对比',
  '哪些高评分 B2B SaaS 公司具备 SOC 2 / ISO 合规优势但仍缺少成本结构披露？',
  '近期有哪些公司发布了定价变更或重大产品发布信号？',
];

const SOURCE_TYPE_LABELS: Record<RagSourceType, string> = {
  COMPANY_PROFILE: '公司档案',
  CLAIM_EVIDENCE: '核验论断',
  BM_DNA: 'BM-DNA',
  TEARDOWN_SECTION: '拆解正文',
  SIGNAL: '动态信号',
  CN_COMPARABLE: '中国对标',
  PAPER_PATENT: '论文与专利',
};

export const RagResearchView: React.FC<RagResearchViewProps> = ({
  companies,
  domains,
  initialQuery,
  initialCompanySlug,
  initialMacroDomain,
  onOpenCompany,
  onCollectGap,
}) => {
  const [query, setQuery] = useState(
    initialQuery || PRESET_QUERIES[0]
  );
  const [companySlug, setCompanySlug] = useState(initialCompanySlug || '');
  const [macroDomain, setMacroDomain] = useState(initialMacroDomain || '');
  const [selectedTypes, setSelectedTypes] = useState<RagSourceType[]>([]);

  const [hits, setHits] = useState<RetrievalHit[]>([]);
  const [synthesis, setSynthesis] = useState<ResearchSynthesis | null>(null);
  const [searching, setSearching] = useState(false);
  const [synthesizing, setSynthesizing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeCitation, setActiveCitation] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) setQuery(initialQuery);
    if (initialCompanySlug !== undefined) setCompanySlug(initialCompanySlug);
    if (initialMacroDomain !== undefined) setMacroDomain(initialMacroDomain);
  }, [initialQuery, initialCompanySlug, initialMacroDomain]);

  // Run fast hybrid search on initial mount or filter preset arrival
  useEffect(() => {
    if (query.trim()) {
      void runHybridSearch(query, companySlug, macroDomain, selectedTypes);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runHybridSearch(
    q: string,
    cSlug: string,
    mDom: string,
    sTypes: RagSourceType[]
  ) {
    if (!q.trim()) {
      setErrorMsg('请输入检索关键词或研究问题。');
      return;
    }
    setErrorMsg(null);
    setSearching(true);
    try {
      const resp = await apiFetch('/api/rag/search', {
        method: 'POST',
        body: JSON.stringify({
          query: q,
          topK: 10,
          companySlug: cSlug || undefined,
          macroDomain: mDom || undefined,
          sourceTypes: sTypes.length > 0 ? sTypes : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '检索失败');
        setHits([]);
        return;
      }
      setHits(data.hits || []);
    } catch {
      setErrorMsg('无法连接 RAG 检索服务。');
    } finally {
      setSearching(false);
    }
  }

  async function runDeepSynthesis() {
    if (!query.trim()) {
      setErrorMsg('请输入研究问题后再生成深度研报。');
      return;
    }
    setErrorMsg(null);
    setSynthesizing(true);
    setActiveCitation(null);
    try {
      const resp = await apiFetch('/api/rag/research', {
        method: 'POST',
        body: JSON.stringify({
          query,
          companySlug: companySlug || undefined,
          macroDomain: macroDomain || undefined,
          sourceTypes: selectedTypes.length > 0 ? selectedTypes : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        if (Array.isArray(data.hits)) setHits(data.hits);
        setErrorMsg(data.error || '研报合成失败');
        return;
      }
      setSynthesis(data as ResearchSynthesis);
      setHits((data as ResearchSynthesis).hits || []);
    } catch {
      setErrorMsg('深度研究请求失败，请检查网络连接或 API 状态。');
    } finally {
      setSynthesizing(false);
    }
  }

  const toggleSourceType = (st: RagSourceType) => {
    setSelectedTypes((prev) =>
      prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="pb-6 border-b border-[#121212] space-y-2">
        <p className="text-xs font-semibold tracking-wider text-[#e3120b]">
          Hybrid RAG（BM25 + 语义向量 RRF 融合） · 句句绑定 [E#] 证据切片
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#121212]">
          证据优先 RAG 深度研究台
        </h1>
        <p className="text-sm text-[#555555] max-w-3xl">
          跨全库 {companies.length.toLocaleString()} 家公司档案、近万条核验论断、BM-DNA 模型与实时融资信号执行毫秒级混合召回，并调用服务端模型生成带引用溯源的结构化研究简报。
        </p>
      </div>

      {/* Query Bar + Scope Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runHybridSearch(query, companySlug, macroDomain, selectedTypes);
        }}
        className="space-y-4 bg-[#f5f5f5] p-5 border border-[#e5e5e5]"
      >
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              aria-label="研究问题或检索词"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="输入跨公司研究问题，例如：对比 Cursor 与国内 AI IDE 的定价与护城河..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#cccccc] text-[#121212] focus:border-[#121212] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2.5 text-xs font-semibold border border-[#121212] bg-white text-[#121212] hover:bg-[#eeeeee] transition-colors whitespace-nowrap cursor-pointer"
            >
              {searching ? '召回中...' : '混合证据召回'}
            </button>
            <button
              type="button"
              disabled={synthesizing}
              onClick={() => void runDeepSynthesis()}
              className="px-5 py-2.5 text-xs font-semibold bg-[#e3120b] text-white hover:bg-[#b30d08] disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {synthesizing ? 'Gemini 合成研报中...' : '生成 RAG 深度研报'}
            </button>
          </div>
        </div>

        {/* Scope Selectors */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 text-[#555555]">
            <span>宏观域</span>
            <select
              value={macroDomain}
              onChange={(e) => setMacroDomain(e.target.value)}
              className="px-2.5 py-1 bg-white border border-[#cccccc] text-[#121212]"
            >
              <option value="">全部宏观域</option>
              {domains.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[#555555]">
            <span>限定公司</span>
            <select
              value={companySlug}
              onChange={(e) => setCompanySlug(e.target.value)}
              className="px-2.5 py-1 bg-white border border-[#cccccc] text-[#121212]"
            >
              <option value="">全部 {companies.length.toLocaleString()} 家公司</option>
              {companies.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.slug})
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {(Object.keys(SOURCE_TYPE_LABELS) as RagSourceType[]).map((st) => {
              const active = selectedTypes.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleSourceType(st)}
                  className={`px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#121212] text-white font-medium'
                      : 'bg-white border border-[#d4d4d4] text-[#555555] hover:text-[#121212]'
                  }`}
                >
                  {SOURCE_TYPE_LABELS[st]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Preset Prompts */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-[#e5e5e5] text-xs">
          <span className="text-[#666666] font-medium">示例研究议题：</span>
          {PRESET_QUERIES.map((pq) => (
            <button
              key={pq}
              type="button"
              onClick={() => {
                setQuery(pq);
                void runHybridSearch(pq, companySlug, macroDomain, selectedTypes);
              }}
              className="text-[#0f6e6a] hover:underline underline-offset-4 text-left cursor-pointer"
            >
              {pq.slice(0, 26)}…
            </button>
          ))}
        </div>
      </form>

      {errorMsg && (
        <div role="alert" className="p-4 bg-[#fdeceb] border border-[#e3120b] text-sm text-[#b30d08]">
          {errorMsg}
        </div>
      )}

      {/* Main Split: Left 5 cols Retrieved Evidence Chunks + Right 7 cols Gemini Synthesis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Retrieved Evidence Stream */}
        <section className="lg:col-span-5 space-y-4">
          <div className="flex items-baseline justify-between border-b border-[#121212] pb-2.5">
            <h2 className="font-editorial text-xl font-bold text-[#121212]">
              召回证据切片 ({hits.length})
            </h2>
            <span className="font-data text-xs text-[#666666]">BM25 + Dense RRF</span>
          </div>

          {hits.length === 0 ? (
            <p className="text-sm text-[#666666] py-8">
              暂无召回结果。输入研究问题并点击「混合证据召回」即可查看可溯源切片。
            </p>
          ) : (
            <div className="divide-y divide-[#e5e5e5]">
              {hits.map((hit) => {
                const highlighted = activeCitation === hit.citationKey;
                return (
                  <article
                    key={hit.chunk.chunkId}
                    className={`py-4 px-2 space-y-1.5 transition-colors ${
                      highlighted ? 'bg-[#ebf5f4]' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-data">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#e3120b]">[{hit.citationKey}]</span>
                        <button
                          type="button"
                          onClick={() => onOpenCompany(hit.chunk.companySlug)}
                          className="font-semibold text-[#121212] hover:text-[#e3120b] cursor-pointer"
                        >
                          {hit.chunk.companyName}
                        </button>
                        <span className="text-[#666666]">
                          · {SOURCE_TYPE_LABELS[hit.chunk.sourceType]}
                        </span>
                      </div>
                      <span className="text-[#0f6e6a]">
                        RRF {hit.rrfScore} (词 {hit.lexicalScore} / 义 {hit.semanticScore})
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#333333]">{hit.chunk.title}</p>
                    <p className="text-xs text-[#444444] leading-relaxed line-clamp-4">
                      {hit.chunk.content}
                    </p>
                    {hit.chunk.quoteVerbatim && (
                      <blockquote className="text-xs text-[#555555] bg-[#f5f5f5] px-2.5 py-1.5 border border-[#e5e5e5] italic">
                        “{hit.chunk.quoteVerbatim}”
                      </blockquote>
                    )}
                    {hit.chunk.sourceUrl && (
                      <a
                        href={hit.chunk.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#0f6e6a] hover:underline"
                      >
                        溯源原始链接
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right 7 cols: Evidence-Bound Research Brief */}
        <section className="lg:col-span-7 border border-[#e5e5e5] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-baseline justify-between border-b border-[#121212] pb-3">
            <h2 className="font-editorial text-2xl font-bold text-[#121212]">
              结构化研究简报
            </h2>
            <span className="font-data text-xs text-[#666666]">
              {synthesis ? `${synthesis.model} · ${synthesis.generatedAt.slice(0, 19).replace('T', ' ')}` : '待生成'}
            </span>
          </div>

          {synthesizing ? (
            <div className="space-y-4 py-8">
              <div className="h-5 w-3/4 bg-[#e5e5e5]" />
              <div className="h-4 w-full bg-[#f5f5f5]" />
              <div className="h-4 w-5/6 bg-[#f5f5f5]" />
              <p className="text-xs text-[#666666] pt-2">
                正在将 {hits.length || 10} 条核验证据切片注入 Gemini 4 Hydrogen 并执行引用绑定校验...
              </p>
            </div>
          ) : synthesis ? (
            <div className="space-y-7">
              {/* Executive Summary */}
              <div className="space-y-2 pb-5 border-b border-[#e5e5e5]">
                <p className="text-xs font-bold uppercase tracking-wider text-[#e3120b]">
                  核心结论摘要
                </p>
                <p className="font-editorial text-lg leading-relaxed text-[#121212]">
                  {synthesis.executiveSummary}
                </p>
              </div>

              {/* Key Findings with Clickable [E#] Citations */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#666666]">
                  核验发现与证据引用（点击编号在左侧高亮原文切片）
                </h3>
                <ol className="space-y-4">
                  {synthesis.keyFindings.map((f, idx) => (
                    <li key={idx} className="pb-4 border-b border-[#f0f0f0] space-y-1.5">
                      <h4 className="text-base font-bold text-[#121212]">
                        {String(idx + 1).padStart(2, '0')}. {f.headline}
                      </h4>
                      <p className="text-sm text-[#333333] leading-relaxed">{f.analysis}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-[#666666]">引用证据：</span>
                        {f.citations.map((cit) => (
                          <button
                            key={cit}
                            type="button"
                            onClick={() => setActiveCitation(cit === activeCitation ? null : cit)}
                            className={`font-data text-xs px-1.5 py-0.5 border transition-colors cursor-pointer ${
                              activeCitation === cit
                                ? 'bg-[#0f6e6a] text-white border-[#0f6e6a]'
                                : 'bg-[#f5f5f5] text-[#0f6e6a] border-[#d4d4d4] hover:border-[#0f6e6a]'
                            }`}
                          >
                            [{cit}]
                          </button>
                        ))}
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* China Market Opportunity */}
              <div className="p-5 bg-[#f5f5f5] border border-[#e5e5e5] space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#121212]">
                  中国市场对标与切入机会判断
                </h3>
                <p className="text-sm text-[#333333] leading-relaxed">
                  {synthesis.chinaMarketOpportunity}
                </p>
              </div>

              {/* Evidence Gaps -> Direct Collection Loop */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#b45f06]">
                    已识别的证据缺口 (UNKNOWN)
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#444444] list-disc pl-4">
                    {synthesis.evidenceGaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#0f6e6a]">
                    下一步定向采集工单
                  </h3>
                  <ul className="space-y-2 text-xs text-[#444444]">
                    {synthesis.recommendedCollections.map((rec, i) => (
                      <li key={i} className="flex items-start justify-between gap-2">
                        <span>{rec}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onCollectGap(
                              companySlug || hits[0]?.chunk.companySlug || 'cursor',
                              rec
                            )
                          }
                          className="text-[#e3120b] font-semibold whitespace-nowrap shrink-0 hover:underline cursor-pointer"
                        >
                          去采集 →
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 space-y-4 text-sm text-[#555555]">
              <p>
                左侧已完成实时混合召回（共命中 <strong className="font-data text-[#121212]">{hits.length}</strong> 条核验证据切片）。
              </p>
              <p>
                点击上方红色按钮 <strong className="text-[#121212]">「生成 RAG 深度研报」</strong>，系统将仅基于左侧已核验切片生成带 <span className="font-data">[E#]</span> 溯源编号的商业拆解简报，并自动输出证据缺口与采集工单。
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
