export interface DossierShareInput {
  origin: string;
  slug: string;
  displayName: string;
  subSector: string;
  fundingLabel?: string;
  compositeScore: number;
  oneLiner: string;
  locale: 'zh' | 'en';
}

export interface DossierSharePayload {
  permalink: string;
  summary: string;
  clipboardText: string;
}

/**
 * Builds a canonical permalink URL for a company dossier (`<origin>/?company=<slug>`).
 */
export function buildCompanyPermalink(origin: string, slug: string): string {
  const cleanOrigin = (origin || 'https://starterrace.app').replace(/\/+$/, '');
  const cleanSlug = encodeURIComponent((slug || '').trim());
  return `${cleanOrigin}/?company=${cleanSlug}`;
}

/**
 * Extracts a safe company slug from a URL query string (e.g. `?company=modal`).
 */
export function parseCompanySlugFromSearch(search: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
    const raw = (params.get('company') || '').trim();
    if (!raw || raw.length > 120) return null;
    if (!/^[a-zA-Z0-9._-]+$/.test(raw)) return null;
    return raw;
  } catch {
    return null;
  }
}

/**
 * Builds a short editorial summary and combined clipboard payload for sharing a dossier.
 */
export function buildDossierSharePayload(input: DossierShareInput): DossierSharePayload {
  const permalink = buildCompanyPermalink(input.origin, input.slug);
  const cleanOneLiner = (input.oneLiner || '').replace(/\s+/g, ' ').trim();
  const shortOneLiner =
    cleanOneLiner.length > 140 ? `${cleanOneLiner.slice(0, 138)}…` : cleanOneLiner;

  const cleanFunding =
    input.fundingLabel &&
    input.fundingLabel !== '未公开披露' &&
    input.fundingLabel !== '未披露' &&
    input.fundingLabel !== 'Undisclosed'
      ? input.fundingLabel
      : null;

  if (input.locale === 'en') {
    const metaParts = [
      input.subSector,
      cleanFunding,
      `Score ${Math.round(input.compositeScore)}/100`,
    ].filter(Boolean);
    const summary = `[Starter Race] ${input.displayName} (${metaParts.join(' · ')})${
      shortOneLiner ? ` — ${shortOneLiner}` : ''
    }`;
    const clipboardText = `${summary}\n${permalink}`;
    return { permalink, summary, clipboardText };
  }

  const metaParts = [
    input.subSector,
    cleanFunding,
    `综合评分 ${Math.round(input.compositeScore)}/100`,
  ].filter(Boolean);
  const summary = `【Starter Race 商业拆解】${input.displayName}（${metaParts.join(' · ')}）${
    shortOneLiner ? `\n${shortOneLiner}` : ''
  }`;
  const clipboardText = `${summary}\n详情链接：${permalink}`;
  return { permalink, summary, clipboardText };
}

/**
 * Copies text to clipboard using the modern Clipboard API with an execCommand fallback
 * for iframe/restricted browser contexts.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea fallback
    }
  }

  if (typeof document !== 'undefined') {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.className = 'fixed -left-[9999px] top-0 opacity-0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      document.body.removeChild(textarea);
      return false;
    }
  }

  return false;
}
