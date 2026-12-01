import type {
  ClaimRecord,
  RagChunk,
  RagSourceType,
  RetrievalHit,
  StaraceCorpus,
} from '../types/starace';

export const VECTOR_DIM = 256;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'are', 'was', 'were', 'has', 'have', 'not',
  '的', '与', '和', '在', '了', '是', '及', '或', '等', '对', '中', '为', '于', '有', '将', '可', '已',
  '对比', '分析', '总结', '哪些', '什么', '如何', '差异', '模式', '公司', '企业', '产品',
]);

/**
 * Bilingual tokenizer supporting both English stems/words and Chinese bigrams + unigrams.
 * Filters high-frequency boilerplate stop-words so named entities and domain terms dominate ranking.
 */
export function tokenizeBilingual(input: string): string[] {
  if (!input) return [];
  const lower = input.toLowerCase();
  const tokens: string[] = [];

  // English / numeric words
  const latinMatches = lower.match(/[a-z0-9][a-z0-9._-]{1,}/g);
  if (latinMatches) {
    for (const w of latinMatches) {
      if (!STOP_WORDS.has(w)) tokens.push(w);
    }
  }

  // Chinese sequences -> bigrams + meaningful unigrams
  const cjkSegments = lower.match(/[\u4e00-\u9fff]+/g);
  if (cjkSegments) {
    for (const seg of cjkSegments) {
      for (let i = 0; i < seg.length; i++) {
        const ch = seg[i];
        if (!STOP_WORDS.has(ch)) tokens.push(ch);
        if (i + 1 < seg.length) {
          const bi = seg.slice(i, i + 2);
          if (!STOP_WORDS.has(bi)) tokens.push(bi);
        }
      }
    }
  }

  return tokens;
}

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Deterministic dense vector projection using signed feature hashing (256-dim L2-normalized).
 * Provides instant local semantic similarity matching without blocking on network calls,
 * and can be seamlessly fused with Gemini `gemini-embedding-2` vectors on the server.
 */
export function computeDenseVector(text: string, dim = VECTOR_DIM): Float32Array {
  const vec = new Float32Array(dim);
  const tokens = tokenizeBilingual(text);
  if (tokens.length === 0) return vec;

  for (const tok of tokens) {
    const h = fnv1aHash(tok);
    const idx = h % dim;
    const sign = (h & 1) === 0 ? 1 : -1;
    const weight = /^[a-z0-9]/.test(tok) ? 1.5 : tok.length >= 2 ? 1.25 : 0.55;
    vec[idx] += sign * weight;
  }

  let normSq = 0;
  for (let i = 0; i < dim; i++) normSq += vec[i] * vec[i];
  const norm = Math.sqrt(normSq);
  if (norm > 0) {
    for (let i = 0; i < dim; i++) vec[i] /= norm;
  }
  return vec;
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) dot += a[i] * b[i];
  return dot;
}

export interface IndexedChunk {
  chunk: RagChunk;
  tokens: string[];
  termFreq: Map<string, number>;
  vector: Float32Array;
}

export interface RagIndex {
  items: IndexedChunk[];
  docFreq: Map<string, number>;
  avgDocLen: number;
}

export function buildRagChunks(
  corpus: StaraceCorpus,
  domainLookup: Map<string, { macroDomain: string; subSector: string }>
): RagChunk[] {
  const chunks: RagChunk[] = [];
  const companyNameBySlug = new Map<string, string>();
  for (const c of corpus.companies) {
    companyNameBySlug.set(c.slug, c.name);
  }

  const getDomain = (slug: string) =>
    domainLookup.get(slug) ?? {
      macroDomain: 'AI 基础设施与通用软件',
      subSector: 'General AI & Software',
    };

  // 1. Company profile chunks
  for (const c of corpus.companies) {
    const dom = getDomain(c.slug);
    const fundingStr = c.funding
      ? `${c.funding.latest_round ?? ''} ${c.funding.amount ? `$${Math.round(c.funding.amount / 1_000_000)}M` : ''} (${c.funding.announced_at ?? ''})`.trim()
      : '未披露融资';
    chunks.push({
      chunkId: `profile:${c.slug}`,
      companySlug: c.slug,
      companyName: c.name,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      sourceType: 'COMPANY_PROFILE',
      title: `${c.name} · 公司档案与融资概况`,
      content: `${c.name} (${c.slug}) | 赛道: ${c.sector} | 总部: ${c.hq || '未知'} | 简介: ${c.oneLiner} | 融资: ${fundingStr}`,
      evidenceIds: [],
      sourceUrl: c.websiteUrl || undefined,
      metadata: {
        sector: c.sector,
        batch: c.batch,
      },
    });
  }

  // 2. Verified Claim + Verbatim Evidence chunks
  for (const cl of corpus.claims) {
    const dom = getDomain(cl.companySlug);
    const cname = companyNameBySlug.get(cl.companySlug) ?? cl.companySlug;
    chunks.push({
      chunkId: `claim:${cl.id}`,
      companySlug: cl.companySlug,
      companyName: cname,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      sourceType: 'CLAIM_EVIDENCE',
      title: `${cname} · ${cl.claimType} 核验论断`,
      content: `${cname} [${cl.claimType}] ${cl.claimText}${cl.quoteVerbatim ? ` 原文引述: "${cl.quoteVerbatim}"` : ''}`,
      quoteVerbatim: cl.quoteVerbatim || undefined,
      evidenceIds: cl.evidenceIds,
      sourceUrl: cl.sourceUrl || undefined,
      sha256: cl.artifactSha256 || undefined,
      metadata: {
        claimType: cl.claimType,
        status: cl.status,
      },
    });
  }

  // 3. BM-DNA summary chunks
  for (const [slug, bm] of Object.entries(corpus.bmProfiles)) {
    const dom = getDomain(slug);
    const cname = companyNameBySlug.get(slug) ?? slug;
    const parts = Object.entries(bm.modules).map(
      ([mod, info]) =>
        `${mod}:${info.status}(${info.claimCount}条${info.missingTypes.length ? `,缺:${info.missingTypes.join('/')}` : ''})`
    );
    chunks.push({
      chunkId: `bm:${slug}`,
      companySlug: slug,
      companyName: cname,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      sourceType: 'BM_DNA',
      title: `${cname} · BM-DNA 六维商业模式覆盖度`,
      content: `${cname} 商业模式 DNA 覆盖概况: ${parts.join(' ; ')}`,
      evidenceIds: [],
      metadata: {
        moduleCount: Object.keys(bm.modules).length,
      },
    });
  }

  // 4. Teardown Article sections + China Comparables
  for (const art of corpus.articles) {
    const dom = getDomain(art.companySlug);
    const cname = companyNameBySlug.get(art.companySlug) ?? art.companySlug;
    for (const sec of art.sections) {
      const text = sec.sentences.map((s) => s.text).join(' ');
      if (!text.trim()) continue;
      const evIds = Array.from(new Set(sec.sentences.flatMap((s) => s.evidenceIds))).slice(0, 5);
      chunks.push({
        chunkId: `article:${art.companySlug}:${sec.key}`,
        companySlug: art.companySlug,
        companyName: cname,
        macroDomain: dom.macroDomain,
        subSector: dom.subSector,
        sourceType: 'TEARDOWN_SECTION',
        title: `${cname} · 拆解章节 [${sec.key}]`,
        content: `${cname} (${sec.key}): ${text}`,
        evidenceIds: evIds,
        metadata: {
          sectionKey: sec.key,
          articleSlug: art.articleSlug,
        },
      });
    }

    if (art.comparables.length > 0) {
      const compText = art.comparables
        .map(
          (cm) =>
            `${cm.chinaCompanySlug} (${cm.relationType}, 产品相似度${cm.productSimilarity}/5, 价格相似度${cm.pricingSimilarity}/5): ${cm.rationale}`
        )
        .join(' | ');
      chunks.push({
        chunkId: `cn_comp:${art.companySlug}`,
        companySlug: art.companySlug,
        companyName: cname,
        macroDomain: dom.macroDomain,
        subSector: dom.subSector,
        sourceType: 'CN_COMPARABLE',
        title: `${cname} · 中美对标企业矩阵 (${art.comparables.length}家)`,
        content: `${cname} 中国对标与本土机会对照: ${compText}`,
        evidenceIds: [],
        sourceUrl: art.comparables[0]?.sourceUrl || undefined,
        metadata: {
          comparableCount: art.comparables.length,
        },
      });
    }
  }

  // 5. Public Signals
  for (const sig of corpus.signals) {
    const dom = getDomain(sig.companySlug);
    const cname = sig.companyName || companyNameBySlug.get(sig.companySlug) || sig.companySlug;
    chunks.push({
      chunkId: `signal:${sig.id}`,
      companySlug: sig.companySlug,
      companyName: cname,
      macroDomain: dom.macroDomain,
      subSector: dom.subSector,
      sourceType: 'SIGNAL',
      title: `${cname} · ${sig.signalType} 动态信号`,
      content: `${cname} [${sig.signalType}/${sig.sourceClass}] ${sig.title} ${sig.summary ?? ''}`.trim(),
      evidenceIds: [sig.id],
      sourceUrl: sig.sourceUrl || undefined,
      metadata: {
        signalType: sig.signalType,
        sourceClass: sig.sourceClass,
        reviewStatus: sig.reviewStatus,
      },
    });
  }

  return chunks;
}

export function buildRagIndex(chunks: RagChunk[]): RagIndex {
  const docFreq = new Map<string, number>();
  let totalLen = 0;

  const items: IndexedChunk[] = chunks.map((chunk) => {
    const fullText = `${chunk.title} ${chunk.content} ${chunk.macroDomain} ${chunk.subSector}`;
    const tokens = tokenizeBilingual(fullText);
    totalLen += tokens.length;

    const termFreq = new Map<string, number>();
    for (const t of tokens) {
      termFreq.set(t, (termFreq.get(t) ?? 0) + 1);
    }
    for (const uniqueTerm of termFreq.keys()) {
      docFreq.set(uniqueTerm, (docFreq.get(uniqueTerm) ?? 0) + 1);
    }

    return {
      chunk,
      tokens,
      termFreq,
      vector: computeDenseVector(fullText),
    };
  });

  return {
    items,
    docFreq,
    avgDocLen: items.length > 0 ? totalLen / items.length : 1,
  };
}

export interface RetrievalOptions {
  topK?: number;
  companySlug?: string;
  sourceTypes?: RagSourceType[];
  macroDomain?: string;
  maxPerCompany?: number;
}

/**
 * Hybrid BM25 + Dense Cosine Retrieval fused via Reciprocal Rank Fusion (RRF, k=60).
 */
export function hybridRetrieve(
  index: RagIndex,
  query: string,
  options: RetrievalOptions = {}
): RetrievalHit[] {
  const topK = options.topK ?? 10;
  const maxPerCompany = options.maxPerCompany ?? 3;
  const qTokens = tokenizeBilingual(query);
  const qVec = computeDenseVector(query);
  const N = Math.max(index.items.length, 1);
  const k1 = 1.5;
  const b = 0.75;

  const filtered = index.items.filter((item) => {
    if (options.companySlug && item.chunk.companySlug !== options.companySlug) return false;
    if (options.macroDomain && item.chunk.macroDomain !== options.macroDomain) return false;
    if (
      options.sourceTypes &&
      options.sourceTypes.length > 0 &&
      !options.sourceTypes.includes(item.chunk.sourceType)
    ) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) return [];

  const qLower = query.toLowerCase();
  const scored = filtered.map((item) => {
    let bm25 = 0;
    const dl = item.tokens.length || 1;
    for (const qt of qTokens) {
      const tf = item.termFreq.get(qt) ?? 0;
      if (tf === 0) continue;
      const df = index.docFreq.get(qt) ?? 0;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      bm25 += idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * dl) / index.avgDocLen)));
    }
    // Strong precision boost when query explicitly names this company slug or legal name
    const slugLower = item.chunk.companySlug.toLowerCase();
    const nameLower = item.chunk.companyName.toLowerCase();
    const entityMatched =
      qLower.includes(slugLower) ||
      (nameLower.length >= 3 && qLower.includes(nameLower));
    if (entityMatched) {
      bm25 = bm25 * 1.85 + 24;
    }

    const sem = Math.max(0, cosineSimilarity(qVec, item.vector));
    return { item, bm25, sem, entityMatched };
  });

  // Rank by BM25 and by Semantic Cosine independently for RRF
  const byLex = [...scored].sort((a, b) => b.bm25 - a.bm25);
  const bySem = [...scored].sort((a, b) => b.sem - a.sem);

  const lexRank = new Map<string, number>();
  const semRank = new Map<string, number>();
  byLex.forEach((s, idx) => lexRank.set(s.item.chunk.chunkId, idx + 1));
  bySem.forEach((s, idx) => semRank.set(s.item.chunk.chunkId, idx + 1));

  const rrfK = 60;
  const fused = scored
    .map((s) => {
      const lr = lexRank.get(s.item.chunk.chunkId) ?? filtered.length;
      const sr = semRank.get(s.item.chunk.chunkId) ?? filtered.length;
      const lexWeight = s.bm25 > 0 ? 1.4 : 0.2;
      const entityBonus = s.entityMatched ? 0.018 : 0;
      const rrf = lexWeight / (rrfK + lr) + 1.0 / (rrfK + sr) + entityBonus;
      return { ...s, rrf };
    })
    .sort((a, b) => b.rrf - a.rrf);

  const results: RetrievalHit[] = [];
  const companyCount = new Map<string, number>();

  for (const entry of fused) {
    if (results.length >= topK) break;
    const slug = entry.item.chunk.companySlug;
    const seen = companyCount.get(slug) ?? 0;
    if (!options.companySlug && seen >= maxPerCompany) continue;
    companyCount.set(slug, seen + 1);

    results.push({
      chunk: entry.item.chunk,
      lexicalScore: Number(entry.bm25.toFixed(3)),
      semanticScore: Number(entry.sem.toFixed(3)),
      rrfScore: Number((entry.rrf * 100).toFixed(2)),
      citationKey: `E${results.length + 1}`,
    });
  }

  return results;
}

/**
 * Checks whether an incoming collected claim/signal duplicates an existing claim for the same company.
 * Uses token Jaccard similarity (>= 0.62 triggers duplicate flag).
 */
export function detectDuplicateClaim(
  existingClaims: ClaimRecord[],
  companySlug: string,
  candidateText: string,
  threshold = 0.62
): { isDuplicate: boolean; matchedClaimId?: string; similarity: number } {
  const candSet = new Set(tokenizeBilingual(candidateText));
  if (candSet.size === 0) return { isDuplicate: false, similarity: 0 };

  let bestSim = 0;
  let bestId: string | undefined;

  for (const cl of existingClaims) {
    if (cl.companySlug !== companySlug) continue;
    const refSet = new Set(tokenizeBilingual(cl.claimText));
    if (refSet.size === 0) continue;
    let inter = 0;
    for (const t of candSet) {
      if (refSet.has(t)) inter++;
    }
    const union = candSet.size + refSet.size - inter;
    const sim = union > 0 ? inter / union : 0;
    if (sim > bestSim) {
      bestSim = sim;
      bestId = cl.id;
    }
  }

  return {
    isDuplicate: bestSim >= threshold,
    matchedClaimId: bestSim >= threshold ? bestId : undefined,
    similarity: Number(bestSim.toFixed(3)),
  };
}
