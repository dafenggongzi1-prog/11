import type { EarlyStageSeedEntry } from './earlyStageCatalog';

export interface MinimalCompanyLookup {
  slug: string;
  name: string;
  country?: string;
  subSector?: string;
}

export type ResolvedBatchTargetKind = 'EXISTING_CORPUS' | 'EARLY_CATALOG_SEED' | 'NEW_EXTERNAL';

export interface ResolvedBatchCompanyTarget {
  rawInput: string;
  normalizedName: string;
  slug: string;
  kind: ResolvedBatchTargetKind;
  matchedCompanyName: string;
  country: string;
  sector: string;
  seedEntry?: EarlyStageSeedEntry;
}

const DEFAULT_MAX_BATCH = 20;

/**
 * Parses pasted multi-company text into a clean, deduplicated array of company names.
 * Supports newlines, English/Chinese commas, Chinese enumeration commas (、),
 * semicolons, tabs, pipes, and numbered or bulleted lists (e.g. "1. Cursor", "- Modal").
 */
export function parseCompanyNameBatch(rawText: string, maxCount = DEFAULT_MAX_BATCH): string[] {
  if (!rawText || typeof rawText !== 'string') return [];

  const tokens = rawText
    .replace(/\r\n?/g, '\n')
    .split(/[\n,，、;；|\t]+/g)
    .map((segment) =>
      segment
        .trim()
        // Strip leading list markers like "1.", "1)", "（1）", "(2)", "-", "•", "*"
        .replace(/^(?:[(（]\d+[)）]|\d+[.)、。]\s*|[-*•·▪■□]+\s*)/, '')
        .trim()
        // Strip surrounding quotes
        .replace(/^["'“”‘’《》【】]+|["'“”‘’《》【】]+$/g, '')
        .trim(),
    )
    .filter((name) => name.length >= 2);

  const seen = new Set<string>();
  const deduped: string[] = [];
  for (const name of tokens) {
    const key = normalizeLookupKey(name);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push(name);
    if (deduped.length >= Math.max(1, maxCount)) break;
  }
  return deduped;
}

export function normalizeLookupKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[（）()[\]【】"'`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deterministic URL-safe slug generator supporting English, mixed CN/EN, and pure CJK names.
 */
export function slugifyCompanyName(name: string): string {
  const trimmed = name.trim();
  // Prefer Latin segment if present (e.g. "宇树科技 (Unitree)" -> "unitree")
  const asciiPart = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (asciiPart.length >= 2) {
    return asciiPart.slice(0, 48);
  }

  // Deterministic lightweight FNV-1a hex hash for pure non-ASCII names (browser & Node safe)
  let hash = 0x811c9dc5;
  for (let i = 0; i < trimmed.length; i += 1) {
    hash ^= trimmed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  return `co-${hex}`;
}

export function inferCountryFromCompanyName(name: string): string {
  return /[\u4e00-\u9fff]/.test(name) ? 'CN' : 'US';
}

function buildSearchAliases(name: string, slug: string): string[] {
  const aliases = new Set<string>();
  aliases.add(slug.toLowerCase());
  aliases.add(normalizeLookupKey(name));

  // Extract inside/outside parentheses (e.g. "宇树科技 (Unitree Robotics)")
  const parenMatch = name.match(/^(.+?)\s*[（(]([^）)]+)[）)]$/);
  if (parenMatch) {
    aliases.add(normalizeLookupKey(parenMatch[1]));
    aliases.add(normalizeLookupKey(parenMatch[2]));
  }
  return Array.from(aliases).filter(Boolean);
}

/**
 * Resolves a list of pasted company names against the live corpus and early-stage catalog.
 * Unknown companies are marked as NEW_EXTERNAL so WF-02 can auto-create draft dossiers and collect evidence.
 */
export function resolveCompanyTargets(
  names: string[],
  existingCompanies: MinimalCompanyLookup[],
  earlyCatalog: EarlyStageSeedEntry[] = [],
): ResolvedBatchCompanyTarget[] {
  const existingAliasMap = new Map<string, MinimalCompanyLookup>();
  for (const co of existingCompanies) {
    for (const alias of buildSearchAliases(co.name, co.slug)) {
      if (!existingAliasMap.has(alias)) {
        existingAliasMap.set(alias, co);
      }
    }
  }

  const catalogAliasMap = new Map<string, EarlyStageSeedEntry>();
  for (const entry of earlyCatalog) {
    for (const alias of buildSearchAliases(entry.name, entry.slug)) {
      if (!catalogAliasMap.has(alias)) {
        catalogAliasMap.set(alias, entry);
      }
    }
  }

  const usedSlugs = new Set<string>();
  const results: ResolvedBatchCompanyTarget[] = [];

  for (const rawInput of names) {
    const key = normalizeLookupKey(rawInput);
    const candidateSlug = slugifyCompanyName(rawInput);

    // 1. Exact alias/slug hit in existing corpus
    let existing = existingAliasMap.get(key) || existingAliasMap.get(candidateSlug);
    if (!existing && key.length >= 2) {
      // 2. Clean substring match (e.g. "Unitree" -> "宇树科技 (Unitree)", "DeepSeek" -> "深度求索 (DeepSeek)")
      existing = existingCompanies.find((co) => {
        const coKey = normalizeLookupKey(co.name);
        return coKey.includes(key) || (key.length >= 4 && key.includes(coKey) && coKey.length >= 3);
      });
    }

    if (existing) {
      if (usedSlugs.has(existing.slug)) continue;
      usedSlugs.add(existing.slug);
      results.push({
        rawInput,
        normalizedName: existing.name,
        slug: existing.slug,
        kind: 'EXISTING_CORPUS',
        matchedCompanyName: existing.name,
        country: existing.country || inferCountryFromCompanyName(existing.name),
        sector: existing.subSector || 'AI & Frontier Tech',
      });
      continue;
    }

    // 3. Match against early-stage seed catalog
    let seed = catalogAliasMap.get(key) || catalogAliasMap.get(candidateSlug);
    if (!seed && key.length >= 2) {
      seed = earlyCatalog.find((entry) => {
        const eKey = normalizeLookupKey(entry.name);
        return eKey.includes(key) || (key.length >= 4 && key.includes(eKey) && eKey.length >= 3);
      });
    }

    if (seed) {
      if (usedSlugs.has(seed.slug)) continue;
      usedSlugs.add(seed.slug);
      results.push({
        rawInput,
        normalizedName: seed.name,
        slug: seed.slug,
        kind: 'EARLY_CATALOG_SEED',
        matchedCompanyName: seed.name,
        country: seed.country,
        sector: seed.sector,
        seedEntry: seed,
      });
      continue;
    }

    // 4. Brand-new external company -> will be auto-created as a draft dossier & collected
    if (usedSlugs.has(candidateSlug)) continue;
    usedSlugs.add(candidateSlug);
    results.push({
      rawInput,
      normalizedName: rawInput.trim(),
      slug: candidateSlug,
      kind: 'NEW_EXTERNAL',
      matchedCompanyName: rawInput.trim(),
      country: inferCountryFromCompanyName(rawInput),
      sector: 'AI & Emerging Tech',
    });
  }

  return results;
}
