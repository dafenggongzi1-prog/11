import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { StaraceCorpus } from '../types/starace';
import {
  buildRagChunks,
  buildRagIndex,
  computeDenseVector,
  cosineSimilarity,
  detectDuplicateClaim,
  hybridRetrieve,
  tokenizeBilingual,
} from './ragEngine';
import { buildKnowledgeTree } from './knowledgeTree';

const corpusPath = path.resolve(process.cwd(), 'data/starace-corpus.json');
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf-8')) as StaraceCorpus;

test('tokenizeBilingual extracts both English terms and Chinese bigrams', () => {
  const tokens = tokenizeBilingual('Cursor 定价策略与中国对标 Trae');
  assert.ok(tokens.includes('cursor'));
  assert.ok(tokens.includes('trae'));
  assert.ok(tokens.includes('定价'));
  assert.ok(tokens.includes('对标'));
});

test('computeDenseVector produces normalized vectors with higher similarity for matching topics', () => {
  const vQuery = computeDenseVector('AI IDE coding agent pricing');
  const vMatch = computeDenseVector('Cursor AI coding IDE agent pricing per seat');
  const vUnrelated = computeDenseVector('healthcare medical patient clinical notes');
  const simMatch = cosineSimilarity(vQuery, vMatch);
  const simUnrelated = cosineSimilarity(vQuery, vUnrelated);
  assert.ok(simMatch > simUnrelated, `Expected ${simMatch} > ${simUnrelated}`);
});

test('hybridRetrieve finds relevant verified evidence across real 90-company Starace corpus', () => {
  const { domainLookup } = buildKnowledgeTree(corpus, { useRagAutoReconstruct: false });
  const chunks = buildRagChunks(corpus, domainLookup);
  assert.ok(chunks.length > 2000, `Expected >2000 RAG chunks, got ${chunks.length}`);

  const index = buildRagIndex(chunks);
  const hits = hybridRetrieve(index, '对比 Cursor 与国内 AI IDE（如 Trae、通义灵码）的产品形态与定价差异', { topK: 8 });
  assert.equal(hits.length, 8);
  assert.equal(hits[0].chunk.companySlug, 'cursor', 'Expected Cursor to rank #1 (E1) when explicitly queried');
  assert.equal(hits[0].citationKey, 'E1');
});

test('detectDuplicateClaim flags near-identical claims for the same company', () => {
  const sample = corpus.claims[0];
  const dup = detectDuplicateClaim(corpus.claims, sample.companySlug, sample.claimText);
  assert.equal(dup.isDuplicate, true);
  assert.equal(dup.matchedClaimId, sample.id);

  const unique = detectDuplicateClaim(
    corpus.claims,
    sample.companySlug,
    '全新未披露的量子计算硬件研发中心于2026年12月在东京落成'
  );
  assert.equal(unique.isDuplicate, false);
});
