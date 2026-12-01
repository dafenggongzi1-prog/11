import React, { createContext, useContext, useMemo, useState } from 'react';
import type { AiCategory, VerificationTier } from '../types/starace';
import { MACRO_DOMAINS, SUB_SECTORS } from './vcTaxonomy';

export type AppLocale = 'zh' | 'en';

interface LocaleContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  toggleLocale: () => void;
  t: (zh: string, en: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'zh',
  setLocale: () => {},
  toggleLocale: () => {},
  t: (zh) => zh,
});

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocale] = useState<AppLocale>('zh');

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale: () => setLocale((prev) => (prev === 'zh' ? 'en' : 'zh')),
      t: (zh: string, en: string) => (locale === 'en' ? en : zh),
    }),
    [locale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
};

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}

export const COUNTRY_LABELS: Record<string, { zh: string; en: string }> = {
  US: { zh: '美国', en: 'United States' },
  CN: { zh: '中国', en: 'China' },
  UK: { zh: '英国', en: 'United Kingdom' },
  DE: { zh: '德国', en: 'Germany' },
  FR: { zh: '法国', en: 'France' },
  IL: { zh: '以色列', en: 'Israel' },
  SG: { zh: '新加坡', en: 'Singapore' },
  JP: { zh: '日本', en: 'Japan' },
  CA: { zh: '加拿大', en: 'Canada' },
  CH: { zh: '瑞士', en: 'Switzerland' },
  KR: { zh: '韩国', en: 'South Korea' },
  NL: { zh: '荷兰', en: 'Netherlands' },
  SE: { zh: '瑞典', en: 'Sweden' },
  NO: { zh: '挪威', en: 'Norway' },
  FI: { zh: '芬兰', en: 'Finland' },
  ES: { zh: '西班牙', en: 'Spain' },
  IT: { zh: '意大利', en: 'Italy' },
  BE: { zh: '比利时', en: 'Belgium' },
  DK: { zh: '丹麦', en: 'Denmark' },
  EU: { zh: '欧洲', en: 'Europe' },
  GLOBAL: { zh: '全球 / 未披露', en: 'Global / Undisclosed' },
};

export function formatCountryLabel(code: string | undefined, locale: AppLocale): string {
  const norm = (code || 'GLOBAL').toUpperCase();
  const entry = COUNTRY_LABELS[norm];
  if (!entry) return norm;
  return locale === 'en' ? `${norm} · ${entry.en}` : `${entry.zh} (${norm})`;
}

export function formatAiCategoryLabel(cat: AiCategory | undefined, locale: AppLocale): string {
  if (cat === 'AI_HARDWARE') return locale === 'en' ? 'AI Hardware' : 'AI 硬件';
  if (cat === 'HYBRID') return locale === 'en' ? 'AI HW+SW' : 'AI 软硬一体';
  return locale === 'en' ? 'AI Software' : 'AI 软件';
}

export function formatVerificationTierLabel(
  tier: VerificationTier | undefined,
  locale: AppLocale,
): string {
  if (tier === 'UNVERIFIED_DRAFT') {
    return locale === 'en' ? 'Public Intel' : '公开情报追踪';
  }
  return locale === 'en' ? 'Verified' : '一手核验';
}

export const MACRO_DOMAIN_EN_LABELS: Record<string, string> = Object.fromEntries(
  MACRO_DOMAINS.map((d) => [d.name, d.nameEn]),
);

export const SUB_SECTOR_EN_LABELS: Record<string, string> = Object.fromEntries(
  SUB_SECTORS.map((s) => [s.name, s.nameEn]),
);

export function formatMacroDomainLabel(name: string, locale: AppLocale): string {
  if (locale === 'en') {
    return MACRO_DOMAIN_EN_LABELS[name] || name;
  }
  return name;
}

export function formatSubSectorLabel(name: string, locale: AppLocale): string {
  if (locale === 'en') {
    return SUB_SECTOR_EN_LABELS[name] || name;
  }
  return name;
}
