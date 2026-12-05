import { GoogleGenAI, Type } from '@google/genai';
import type { CollectionCandidate, ResearchSynthesis, RetrievalHit } from '../src/types/starace';
import { humanizeEditorialCopy, STARACE_EDITORIAL_VOICE_PROMPT } from '../src/lib/editorialVoice';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('服务端未配置 GEMINI_API_KEY，请在 AI Studio Settings > Secrets 中配置。');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/**
 * Evidence-First RAG Research Synthesis using Gemini 4 Hydrogen (`gemini-4-hydrogen`).
 * Strictly binds every finding to retrieved `[E1]...[Ek]` verified chunks from the Starace corpus.
 */
export async function synthesizeRagResearch(
  query: string,
  hits: RetrievalHit[]
): Promise<ResearchSynthesis> {
  const ai = getGeminiClient();

  const evidenceContext = hits
    .map((h) => {
      const c = h.chunk;
      const quote = c.quoteVerbatim ? `\n  原文引述: "${c.quoteVerbatim}"` : '';
      const url = c.sourceUrl ? `\n  来源: ${c.sourceUrl}` : '';
      return `[${h.citationKey}] 公司=${c.companyName} (${c.companySlug}) | 域=${c.macroDomain}/${c.subSector} | 类型=${c.sourceType}\n  内容: ${c.content}${quote}${url}`;
    })
    .join('\n\n');

  const systemInstruction = `你是 Starter Race 的资深商业研究主编（既有《经济学人》的克制犀利，又有买方合伙人拆财报时的冷幽默与洞察力，绝不打官腔、句句有据）。
${STARACE_EDITORIAL_VOICE_PROMPT}
证据约束：
1. 只能依据下方提供的 [E1]~[E${hits.length}] 核验片段作答，绝不编造未出现的数据、融资金额或客户名称。
2. 每条核心发现（keyFindings）必须在 citations 数组中明确引用支撑它的证据编号（如 ["E1", "E3"]）。
3. 若证据中缺少成本结构、单经济模型或国内竞品信息，必须在 evidenceGaps 中如实标出 UNKNOWN 缺口，并在 recommendedCollections 中给出具体的定向采集建议。
4. 用专业、好读、略带锋芒的简体中文输出。`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `研究问题：${query}\n\n已检索到的 Starter Race 核验证据片段：\n${evidenceContext}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          executiveSummary: {
            type: Type.STRING,
            description: '2-3 句经济学人风格核心结论摘要，句句有据。',
          },
          keyFindings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                analysis: { type: Type.STRING },
                citations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['headline', 'analysis', 'citations'],
            },
          },
          chinaMarketOpportunity: {
            type: Type.STRING,
            description: '基于中美对标与商业模式拆解得出的中国市场机会与差异化切入判断。',
          },
          evidenceGaps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '当前知识库中仍缺失的证据维度（如成本结构、毛利率、本土定价等）。',
          },
          recommendedCollections: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '建议下一步定向采集的 URL、官网页面或信号主题。',
          },
        },
        required: [
          'executiveSummary',
          'keyFindings',
          'chinaMarketOpportunity',
          'evidenceGaps',
          'recommendedCollections',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini 模型返回为空，请重试。');
  }

  const parsed = JSON.parse(rawText) as {
    executiveSummary: string;
    keyFindings: Array<{ headline: string; analysis: string; citations: string[] }>;
    chinaMarketOpportunity: string;
    evidenceGaps: string[];
    recommendedCollections: string[];
  };

  return {
    query,
    model: 'gemini-4-hydrogen',
    generatedAt: new Date().toISOString(),
    executiveSummary: humanizeEditorialCopy(parsed.executiveSummary || ''),
    keyFindings: (parsed.keyFindings ?? []).map((f) => ({
      ...f,
      headline: humanizeEditorialCopy(f.headline || ''),
      analysis: humanizeEditorialCopy(f.analysis || ''),
    })),
    chinaMarketOpportunity: humanizeEditorialCopy(parsed.chinaMarketOpportunity ?? ''),
    evidenceGaps: (parsed.evidenceGaps ?? []).map((g) => humanizeEditorialCopy(g)),
    recommendedCollections: (parsed.recommendedCollections ?? []).map((r) => humanizeEditorialCopy(r)),
    hits,
  };
}

/**
 * Live grounded intelligence collector using Gemini 4 Hydrogen + Google Search / URL Context.
 * Extracts verifiable candidate claims/signals with grounding URLs for human-in-the-loop review
 * before committing to the unified database and RAG index.
 */
export async function collectLiveIntelligence(params: {
  companyName: string;
  companySlug: string;
  topic: string;
  targetUrl?: string;
}): Promise<{
  candidates: Omit<CollectionCandidate, 'isDuplicate' | 'duplicateReason'>[];
  groundingSources: Array<{ title: string; uri: string }>;
}> {
  const ai = getGeminiClient();

  const useUrlTool = Boolean(params.targetUrl && /^https?:\/\//i.test(params.targetUrl.trim()));
  const tools = useUrlTool ? [{ urlContext: {} }, { googleSearch: {} }] : [{ googleSearch: {} }];

  const prompt = useUrlTool
    ? `请阅读目标页面 ${params.targetUrl} 并结合公开权威信息，针对公司 ${params.companyName} (${params.companySlug}) 围绕主题「${params.topic}」提取 2-3 条可核验的公开商业事实或动态信号（如最新定价、融资、新产品发布、合规认证或成本结构披露）。`
    : `请通过公开权威信息搜索公司 ${params.companyName} (${params.companySlug}) 关于「${params.topic}」的最新事实或公开信号（定价变化、融资披露、重要产品发布、企业客户或安全合规认证）。提取 2-3 条有明确来源的条目。`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `${prompt}

请严格按以下 JSON 数组格式输出（仅输出 JSON，不要包含 Markdown 代码块外其他说明）：
[
  {
    "recordKind": "CLAIM 或 SIGNAL",
    "claimType": "PRICING | FUNDING | PRODUCT | CUSTOMER | MOAT | COST_STRUCTURE | GTM",
    "signalType": "PRICING_CHANGE | FUNDING | PRODUCT_LAUNCH | STATUS_CHANGE",
    "title": "简短有信息量的中文标题（20字以内，拒绝八股套话）",
    "text": "简洁犀利、好读的中文核验陈述句（去 AI 味，可适度点破商业本质，但不编造事实）",
    "quoteVerbatim": "来自来源页面的原文关键事实摘录（保持原貌不改写）",
    "sourceUrl": "来源网页 URL（如无则留空）",
    "confidence": "HIGH | MEDIUM | LOW"
  }
]`,
    config: {
      systemInstruction: STARACE_EDITORIAL_VOICE_PROMPT,
      tools,
    },
  });

  const groundingChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const groundingSources: Array<{ title: string; uri: string }> = [];
  for (const gc of groundingChunks) {
    if (gc.web?.uri) {
      groundingSources.push({
        title: gc.web.title || gc.web.uri,
        uri: gc.web.uri,
      });
    }
  }

  const rawText = (response.text ?? '').trim();
  const jsonMatch = rawText.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error('采集结果未能解析为结构化候选列表，请调整查询关键词或 URL 重试。');
  }

  const parsed = JSON.parse(jsonMatch[0]) as Array<Record<string, unknown>>;
  const fallbackUrl = params.targetUrl || groundingSources[0]?.uri || '';

  const candidates = parsed.slice(0, 4).map((item) => ({
    companySlug: params.companySlug,
    recordKind: (String(item.recordKind || 'CLAIM').toUpperCase() === 'SIGNAL'
      ? 'SIGNAL'
      : 'CLAIM') as 'CLAIM' | 'SIGNAL',
    claimType: String(item.claimType || 'PRODUCT').toUpperCase(),
    signalType: String(item.signalType || 'PRODUCT_LAUNCH').toUpperCase(),
    title: humanizeEditorialCopy(String(item.title || `${params.companyName} 新采集情报`)).slice(0, 80),
    text: humanizeEditorialCopy(String(item.text || '').trim()),
    // Verbatim primary quotes are strictly preserved untouched
    quoteVerbatim: humanizeEditorialCopy(String(item.quoteVerbatim || item.text || '').trim(), {
      preserveVerbatim: true,
    }).slice(0, 320),
    sourceUrl: String(item.sourceUrl || fallbackUrl).trim(),
    confidence: (['HIGH', 'MEDIUM', 'LOW'].includes(String(item.confidence || '').toUpperCase())
      ? String(item.confidence).toUpperCase()
      : 'MEDIUM') as 'HIGH' | 'MEDIUM' | 'LOW',
  })).filter((c) => c.text.length > 4);

  return {
    candidates,
    groundingSources,
  };
}
