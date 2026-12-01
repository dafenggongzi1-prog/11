import test from 'node:test';
import assert from 'node:assert/strict';
import {
  expandIndustryKeywords,
  formatCleanRound,
  formatCompanyDisplayName,
  formatNumericBadge,
  getCountryFlag,
  matchesIndustryKeywords,
} from './companyDisplay';
import { EARLY_STAGE_AI_CATALOG } from './earlyStageCatalog';

test('formatCompanyDisplayName puts Chinese first for CN companies and English first for foreign companies', () => {
  assert.equal(formatCompanyDisplayName('Galbot (银河通用)', 'CN'), '银河通用 (Galbot)');
  assert.equal(formatCompanyDisplayName('深度原理 (DeepPrinciple)', 'CN'), '深度原理 (DeepPrinciple)');
  assert.equal(formatCompanyDisplayName('Etched', 'US'), 'Etched');
  assert.equal(formatCompanyDisplayName('物理智能 (Physical Intelligence)', 'US'), 'Physical Intelligence (物理智能)');
});

test('getCountryFlag and formatCleanRound strip Series cleanly and return flag icons', () => {
  assert.equal(getCountryFlag('CN'), '🇨🇳');
  assert.equal(getCountryFlag('US'), '🇺🇸');
  assert.equal(formatCleanRound('Series A', 'zh'), 'A轮');
  assert.equal(formatCleanRound('Series B+', 'zh'), 'B+轮');
  assert.equal(formatCleanRound('Series A', 'en'), 'A');
  assert.equal(formatCleanRound('Seed', 'zh'), 'Seed');
  assert.equal(formatCleanRound('Pre-Seed', 'zh'), 'Pre-Seed');
  assert.equal(formatNumericBadge(1), '①');
  assert.equal(formatNumericBadge(4), '④');
  assert.equal(formatNumericBadge(12), '12');
});

test('expandIndustryKeywords matches ai4s/ai4m accurately against catalog startups', () => {
  const expanded = expandIndustryKeywords('ai4s/ai4m');
  assert.ok(expanded.includes('ai4s'));
  assert.ok(expanded.includes('ai4m'));
  assert.ok(expanded.includes('materials'));
  assert.ok(expanded.includes('manufacturing'));

  const ai4sMatches = EARLY_STAGE_AI_CATALOG.filter((item) =>
    matchesIndustryKeywords([item.name, item.sector, item.oneLiner, ...item.techStack], 'ai4s/ai4m'),
  );
  assert.ok(ai4sMatches.length >= 12, `Expected >=12 AI4S/AI4M startups, got ${ai4sMatches.length}`);
});
