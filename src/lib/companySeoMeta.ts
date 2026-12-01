import type { CompanyDossier } from '../types/starace';
import { formatCleanRound, formatCompanyDisplayName } from './companyDisplay';
import { formatUsd } from './companyMetrics';

export interface CompanySeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogType: 'article';
  ogSiteName: string;
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
  articleSection: string;
  articleTags: string[];
  twitterCard: 'summary_large_image';
  twitterSite: string;
  twitterTitle: string;
  twitterDescription: string;
  jsonLd: Record<string, unknown>;
}

const DEFAULT_SITE_TITLE = 'Starter Race · 全球硬科技商业拆解与机构投研平台';
const DEFAULT_SITE_DESC =
  '拆解全球中美欧日韩以色列最新融资硬科技公司，整合券商行研知识库、arXiv 科学研究结论与 300 家顶级机构覆盖图谱，句句有据。';

function clampText(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

/**
 * Pure builder producing dynamic Open Graph, Twitter Card, Canonical URL,
 * and Schema.org JSON-LD (`Article` + `Organization`) for individual company teardown pages.
 */
export function buildCompanySeoMetadata(
  dossier: CompanyDossier,
  originUrl = 'https://starterrace.ai',
): CompanySeoMetadata {
  const { company, subSector, macroDomain } = dossier;
  const displayName = formatCompanyDisplayName(company.name, company.country, company.slug);
  const roundLabel = formatCleanRound(company.funding?.latest_round);
  const amountLabel =
    typeof company.funding?.amount === 'number' && company.funding.amount > 0
      ? formatUsd(company.funding.amount)
      : '';
  const topInvestors = (company.funding?.investors || []).slice(0, 3).join(' / ');

  const rawTitle = `${displayName} 深度拆解 · ${subSector} | Starter Race`;
  const title = clampText(rawTitle, 64);

  const fundingClause = [roundLabel, amountLabel].filter(Boolean).join(' ');
  const investorClause = topInvestors ? `，背后机构包括 ${topInvestors}` : '';
  const summaryBody = company.oneLiner
    ? company.oneLiner.replace(/\s+/g, ' ').trim()
    : `${displayName} 深耕「${subSector}」细分赛道。`;

  const rawDescription = `${displayName}（${subSector}${fundingClause ? ` · ${fundingClause}` : ''}）：${summaryBody}${investorClause}。查看券商行研基准、科学研究得分与一手商业拆解。`;
  const description = clampText(rawDescription, 160);

  const cleanOrigin = originUrl.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}/?company=${encodeURIComponent(company.slug)}`;

  const tags = Array.from(
    new Set([
      macroDomain,
      subSector,
      ...(company.techStack || []).slice(0, 4),
      company.country || 'GLOBAL',
    ]),
  ).filter(Boolean);

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: title,
    description,
    url: canonicalUrl,
    mainEntityOfPage: canonicalUrl,
    articleSection: subSector,
    keywords: tags.join(', '),
    publisher: {
      '@type': 'Organization',
      name: 'Starter Race',
    },
    about: {
      '@type': 'Organization',
      name: displayName,
      description: summaryBody,
      url: company.websiteUrl || canonicalUrl,
      foundingDate: company.foundedAt || undefined,
      address: company.hq || undefined,
      knowsAbout: tags,
    },
  };

  return {
    title,
    description,
    canonicalUrl,
    ogType: 'article',
    ogSiteName: 'Starter Race',
    ogTitle: title,
    ogDescription: description,
    ogUrl: canonicalUrl,
    articleSection: subSector,
    articleTags: tags,
    twitterCard: 'summary_large_image',
    twitterSite: '@StarterRaceHQ',
    twitterTitle: title,
    twitterDescription: description,
    jsonLd,
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

const COMPANY_JSONLD_ID = 'starace-company-jsonld';

/**
 * Applies dynamic SEO, Open Graph, Twitter Card, Canonical URL, and Schema.org JSON-LD tags
 * to `document.head` for the active company page, returning a cleanup function to restore defaults.
 */
export function applyCompanySeoMetadata(meta: CompanySeoMetadata): () => void {
  if (typeof document === 'undefined') return () => {};

  document.title = meta.title;
  upsertMetaTag('name', 'description', meta.description);

  // Open Graph
  upsertMetaTag('property', 'og:site_name', meta.ogSiteName);
  upsertMetaTag('property', 'og:type', meta.ogType);
  upsertMetaTag('property', 'og:title', meta.ogTitle);
  upsertMetaTag('property', 'og:description', meta.ogDescription);
  upsertMetaTag('property', 'og:url', meta.ogUrl);
  upsertMetaTag('property', 'article:section', meta.articleSection);

  // Clean previous dynamic article:tag nodes and write current tags
  document.head
    .querySelectorAll('meta[data-starace-dynamic-tag="true"]')
    .forEach((n) => n.remove());
  for (const tag of meta.articleTags.slice(0, 6)) {
    const tagEl = document.createElement('meta');
    tagEl.setAttribute('property', 'article:tag');
    tagEl.setAttribute('content', tag);
    tagEl.setAttribute('data-starace-dynamic-tag', 'true');
    document.head.appendChild(tagEl);
  }

  // Twitter / X Card
  upsertMetaTag('name', 'twitter:card', meta.twitterCard);
  upsertMetaTag('name', 'twitter:site', meta.twitterSite);
  upsertMetaTag('name', 'twitter:title', meta.twitterTitle);
  upsertMetaTag('name', 'twitter:description', meta.twitterDescription);

  // Canonical
  upsertCanonicalLink(meta.canonicalUrl);

  // Schema.org JSON-LD
  let script = document.getElementById(COMPANY_JSONLD_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = COMPANY_JSONLD_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(meta.jsonLd);

  return () => {
    document.title = DEFAULT_SITE_TITLE;
    upsertMetaTag('name', 'description', DEFAULT_SITE_DESC);
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:title', DEFAULT_SITE_TITLE);
    upsertMetaTag('property', 'og:description', DEFAULT_SITE_DESC);
    upsertMetaTag('property', 'og:url', window.location.origin + window.location.pathname);
    upsertMetaTag('name', 'twitter:title', DEFAULT_SITE_TITLE);
    upsertMetaTag('name', 'twitter:description', DEFAULT_SITE_DESC);
    document.head
      .querySelectorAll('meta[data-starace-dynamic-tag="true"]')
      .forEach((n) => n.remove());
    document.getElementById(COMPANY_JSONLD_ID)?.remove();
  };
}
