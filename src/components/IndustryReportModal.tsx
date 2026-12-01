import React, { useMemo } from 'react';
import { ArrowRight, Bookmark, Check, FileText, Globe2, TrendingUp, X } from 'lucide-react';
import { formatCompanyDisplayName, getCountryFlag } from '../lib/companyDisplay';
import { formatUsd } from '../lib/companyMetrics';
import { buildSubSectorIndustryReport } from '../lib/industryReportEngine';
import { formatMacroDomainLabel, formatSubSectorLabel, useLocale } from '../lib/i18n';
import type { KnowledgeCompanyNode } from '../types/starace';

interface IndustryReportModalProps {
  subSector: string | null;
  companies: KnowledgeCompanyNode[];
  isFollowed: boolean;
  onClose: () => void;
  onToggleFollowSubSector: (subSector: string) => void;
  onOpenCompany: (slug: string) => void;
  onJumpToCompanies?: (macroDomain: string) => void;
}

export const IndustryReportModal: React.FC<IndustryReportModalProps> = ({
  subSector,
  companies,
  isFollowed,
  onClose,
  onToggleFollowSubSector,
  onOpenCompany,
  onJumpToCompanies,
}) => {
  const { locale, t } = useLocale();

  const report = useMemo(() => {
    if (!subSector) return null;
    return buildSubSectorIndustryReport(subSector, companies);
  }, [subSector, companies]);

  if (!subSector || !report) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(`${report.subSector} 行业研究分析报告`, `${report.subSectorEn} Industry Research Report`)}
      data-testid="industry-report-modal"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[920px] max-h-[90vh] overflow-y-auto bg-white border border-[#121212] border-t-[4px] border-t-[#e3120b] shadow-2xl">
        {/* Sticky Editorial Header */}
        <header className="sticky top-0 z-10 bg-[#faf9f6] border-b border-[#121212] px-6 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-data">
              <span className="font-bold text-[#e3120b] uppercase tracking-wider">
                {t('细分赛道行业研报 · 简版', 'SUB-SECTOR INDUSTRY BRIEF')}
              </span>
              <span className="text-[#999999]">·</span>
              <span className="text-[#3f3f3f] font-semibold">
                {formatMacroDomainLabel(report.macroDomain, locale)}
              </span>
              <span className="text-[#999999]">·</span>
              <span className="text-[#6f6f6f]">{report.generatedAt.slice(0, 10)}</span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-[28px] font-bold text-[#121212] leading-tight">
              {formatSubSectorLabel(report.subSector, locale)}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="modal-follow-subsector-btn"
              onClick={() => onToggleFollowSubSector(report.subSector)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold border transition-colors cursor-pointer ${
                isFollowed
                  ? 'bg-[#e3120b] border-[#e3120b] text-white'
                  : 'bg-white border-[#121212] text-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
              }`}
            >
              {isFollowed ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isFollowed ? t('已关注赛道', 'Following Track') : t('关注赛道', 'Follow Track')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('关闭研报弹窗', 'Close report modal')}
              className="p-2 border border-[#dcd8cf] bg-white text-[#3f3f3f] hover:border-[#121212] hover:text-[#121212] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* 4-Metric KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#dcd8cf] divide-y sm:divide-y-0 sm:divide-x divide-[#dcd8cf] bg-[#fcfbf8]">
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">
                {t('跟踪标的规模', 'Tracked Companies')}
              </p>
              <p className="font-data text-2xl font-bold text-[#121212] tabular-nums mt-0.5">
                {report.metrics.companyCount}
                <span className="text-xs font-normal text-[#6f6f6f] ml-1">
                  ({report.metrics.corpusSharePct.toFixed(1)}%)
                </span>
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">
                {t('2026 活跃融资', '2026 Financing')}
              </p>
              <p className="font-data text-2xl font-bold text-[#e3120b] tabular-nums mt-0.5">
                {report.metrics.deals2026Count}
                <span className="text-xs font-normal text-[#6f6f6f] ml-1">{t('笔', 'deals')}</span>
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">
                {t('披露资本总额', 'Disclosed Capital')}
              </p>
              <p className="font-data text-2xl font-bold text-[#0f6e6a] tabular-nums mt-0.5">
                {report.metrics.totalDisclosedFundingUsd > 0
                  ? formatUsd(report.metrics.totalDisclosedFundingUsd)
                  : '—'}
              </p>
            </div>
            <div className="p-3.5">
              <p className="text-[11px] font-semibold text-[#6f6f6f]">
                {t('中美区域分布', 'CN / US / Global')}
              </p>
              <p className="font-data text-sm font-bold text-[#121212] tabular-nums mt-2">
                🇨🇳 {report.metrics.cnCount} · 🇺🇸 {report.metrics.usCount}
                {report.metrics.otherCount > 0 ? ` · 🌐 ${report.metrics.otherCount}` : ''}
              </p>
            </div>
          </div>

          {/* 01. Core Thesis & Market Structure */}
          <section className="space-y-2.5 border-l-[3px] border-l-[#e3120b] pl-4">
            <h3 className="font-editorial text-lg font-bold text-[#121212]">
              {t('01. 赛道投资逻辑与产业驱动力', '01. Core Investment Thesis')}
            </h3>
            <p className="text-[14px] text-[#222222] leading-[1.8]">{report.thesisSummaryZh}</p>
            <p className="text-[13.5px] text-[#4a4a4a] leading-[1.75]">{report.marketStructureZh}</p>
          </section>

          {/* 02. Technical Bottlenecks & China vs Global */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="p-4 bg-[#faf9f6] border border-[#dcd8cf] space-y-2.5">
              <h3 className="font-editorial text-base font-bold text-[#121212] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#e3120b]" />
                <span>{t('02. 核心工程瓶颈与壁垒', '02. Engineering Bottlenecks')}</span>
              </h3>
              <ul className="space-y-2 text-[13px] text-[#2f2f2f] leading-relaxed">
                {report.techBottlenecksZh.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-data text-[11px] font-bold text-[#e3120b] mt-0.5">
                      0{idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="p-4 bg-[#faf9f6] border border-[#dcd8cf] space-y-2.5">
              <h3 className="font-editorial text-base font-bold text-[#121212] flex items-center gap-1.5">
                <Globe2 className="w-4 h-4 text-[#0f6e6a]" />
                <span>{t('03. 中美产业格局对比', '03. China vs Global Landscape')}</span>
              </h3>
              <p className="text-[13px] text-[#2f2f2f] leading-[1.75]">{report.chinaVsGlobalZh}</p>
              <div className="pt-2 border-t border-[#e2ddd2]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0f6e6a] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{t('资本展望', 'Capital Outlook')}</span>
                </p>
                <p className="text-[12.5px] text-[#333333] leading-relaxed mt-1">
                  {report.investmentOutlookZh}
                </p>
              </div>
            </section>
          </div>

          {/* 04. Top Active Institutions */}
          {report.topInvestors.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-data font-bold uppercase tracking-wider text-[#6f6f6f]">
                {t('赛道高频出手机构', 'Most Active Institutions in This Track')}
              </h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#121212] border-y border-[#dcd8cf] py-2.5">
                {report.topInvestors.map((inv, idx) => (
                  <span key={inv.name} className="inline-flex items-baseline gap-1">
                    {idx > 0 && <span className="text-[#c5bfb2] mr-2">·</span>}
                    <strong className="font-semibold">{inv.name}</strong>
                    <span className="font-data text-[#e3120b] font-bold">({inv.dealCount})</span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* 05. Representative Companies */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-editorial text-lg font-bold text-[#121212]">
                {t(
                  `04. 赛道代表性跟踪公司 (${report.representativeCompanies.length})`,
                  `04. Representative Tracked Companies (${report.representativeCompanies.length})`,
                )}
              </h3>
              {onJumpToCompanies && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToCompanies(report.macroDomain);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0f6e6a] hover:text-[#e3120b] cursor-pointer"
                >
                  <span>{t('进入该领域全部公司', 'Browse all in sector')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {report.representativeCompanies.length === 0 ? (
              <div className="p-5 border border-dashed border-[#dcd8cf] text-center text-xs text-[#6f6f6f]">
                {t('该细分赛道正在持续补采最新早期项目。', 'Harvesting new startups in this sub-sector.')}
              </div>
            ) : (
              <div className="overflow-x-auto border-t border-b border-[#121212]">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#dcd8cf] bg-[#faf9f6] text-[#555555]">
                      <th className="py-2 px-3 font-semibold">{t('公司名称', 'Company')}</th>
                      <th className="py-2 px-3 font-semibold">{t('地区', 'Region')}</th>
                      <th className="py-2 px-3 font-semibold">{t('成立时间', 'Founded')}</th>
                      <th className="py-2 px-3 font-semibold">{t('最新轮次', 'Round')}</th>
                      <th className="py-2 px-3 font-semibold">{t('核心定位', 'Positioning')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ece7dc]">
                    {report.representativeCompanies.map((c) => (
                      <tr key={c.slug} className="hover:bg-[#f7f5f0]">
                        <td className="py-2.5 px-3 font-bold whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenCompany(c.slug);
                            }}
                            className="text-[#121212] hover:text-[#e3120b] hover:underline text-left cursor-pointer"
                          >
                            {formatCompanyDisplayName(c.name, c.country, c.slug)}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 font-data whitespace-nowrap text-[#555555]">
                          {getCountryFlag(c.country)} {c.hq || c.country}
                        </td>
                        <td className="py-2.5 px-3 font-data whitespace-nowrap text-[#555555]">
                          {c.foundedMonth}
                        </td>
                        <td className="py-2.5 px-3 font-data whitespace-nowrap text-[#e3120b] font-semibold">
                          {c.fundingRound}
                          {c.fundingAmountUsd ? ` · ${formatUsd(c.fundingAmountUsd)}` : ''}
                        </td>
                        <td className="py-2.5 px-3 text-[#3f3f3f] line-clamp-1 max-w-[300px]">
                          {c.oneLiner}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <p className="text-[11.5px] text-[#777777] pt-3 border-t border-[#e4dfd4]">
            信息源自互联网，真实性判断在于读者，仅供参考。未授权不可商用，后果自担。
          </p>
        </div>
      </div>
    </div>
  );
};
