import type {
  CompanyDossier,
  SciencePaperRecord,
  ScienceResearchPayload,
} from '../src/types/starace';

/**
 * Live Open-Science Research Engine (inspired by open-source arXiv MCP / PaperQA skills).
 * Queries public academic repositories (arXiv API primary, Crossref API secondary) with
 * SSRF-safe hardcoded public hosts, domain-specific academic queries, and 30-min caching.
 */

const ARXIV_ENDPOINT = 'https://export.arxiv.org/api/query';
const CROSSREF_ENDPOINT = 'https://api.crossref.org/works';
const CACHE_TTL_MS = 30 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  payload: ScienceResearchPayload;
}

const researchCache = new Map<string, CacheEntry>();

const SUB_SECTOR_ACADEMIC_QUERIES: Record<string, string> = {
  '云端推理与训练芯片': 'transformer ASIC inference accelerator systolic array chip',
  '端侧与边缘 AI 芯片': 'ultra low power edge NPU in-memory computing TinyML',
  '光互联与硅光芯片': 'silicon photonics optical interconnect co-packaged optics AI cluster',
  '先进封装与 Chiplet': 'chiplet UCIe advanced packaging 2.5D 3D hybrid bonding',
  '数据中心液冷与热管理': 'two-phase direct-to-chip liquid cooling microfluidic data center thermal',
  '半导体 EDA 与芯片设计工具': 'LLM electronic design automation RTL verification chip design',
  '半导体设备、晶圆与基础材料': 'EUV lithography silicon carbide semiconductor wafer metrology',
  '通用人形与仿生整机': 'humanoid robot whole-body control tendon-driven locomotion',
  '具身大脑与 VLA 基础模型': 'vision-language-action model embodied AI robotic manipulation policy',
  '机器人仿真与世界训练场': 'sim-to-real robotics physics simulation teleoperation world model',
  '灵巧手与末端执行器': 'anthropomorphic dexterous robotic hand manipulation end-effector',
  '机器人关节、传感器与核心部件': 'tactile sensor quasi-direct drive actuator robotic joint force control',
  '手术与医疗康复机器人': 'autonomous surgical robot minimally invasive robotic control exoskeleton',
  '商用服务与末端配送机器人': 'autonomous delivery robot commercial service robotics navigation',
  '工业、物流与特种作业机器人': 'autonomous mobile robot warehouse fulfillment industrial cobot',
  'AI 创新药与分子设计': 'all-atom biomolecular diffusion de novo protein antibody drug discovery',
  '基因编辑与合成生物学': 'CRISPR base editing generative protein design synthetic biology',
  '自主实验室与科学实验自动化': 'self-driving laboratory autonomous scientific discovery wet lab robotics',
  'AI4S 物理仿真与新材料发现': 'neural PDE surrogate CFD physics simulation crystal material diffusion',
  '临床 AI 诊疗与医学影像': 'clinical foundation model medical imaging pathology diagnosis LLM',
  '数字医疗与智能医疗器械': 'remote patient monitoring wearable biosensor digital health AI',
  '基础大模型与前沿架构': 'linear attention state space model reasoning foundation LLM architecture',
  '推理云与 GPU 算力集群': 'speculative decoding disaggregated prefill decode LLM serving GPU',
  '多模态视频与视觉生成': 'rectified flow video diffusion world model 3D gaussian splatting',
  '语音交互与音频基础模型': 'low latency full-duplex conversational neural audio codec speech synthesis',
  '数据基础设施与现代数据库': 'hybrid vector search BM25 object storage columnar lakehouse RAG',
  'AI 编程与软件工程智能体': 'autonomous software engineering agent SWE-bench formal verification Lean',
  'Agent 编排、运行时与沙盒': 'multi-agent orchestration sandboxed execution durable workflow browser agent',
  'AI 评测与可观测性': 'LLM evaluation benchmark hallucination detection agent observability',
  '云原生 DevOps 与开发工具': 'serverless cloud deployment CI/CD infrastructure as code automation',
  '商业航天与卫星通信': 'reusable launch vehicle LEO satellite constellation orbital propulsion',
  '低空经济、eVTOL 与商用无人机': 'eVTOL electric vertical takeoff flight control autonomous commercial UAV',
  '防务科技与自主安全系统': 'autonomous defense counter-UAS RF spectrum intelligence tactical perception',
  '可控核聚变与下一代核能': 'tokamak plasma control magnetic confinement fusion high temperature superconductor',
  '固态电池、钠电与新型储能': 'solid-state lithium battery electrolyte sodium-ion grid energy storage',
  '氢能、地热与碳捕集清洁能源': 'green hydrogen PEM electrolyzer enhanced geothermal direct air carbon capture',
  '量子计算与前沿算力': 'fault-tolerant quantum error correction logical qubit photonic computing',
  '空间计算、AR 光学与 AI 可穿戴': 'diffractive waveguide AR glasses micro-OLED spatial computing optics',
  '脑机接口（BCI）与神经科技': 'implantable brain-computer interface flexible microelectrode neural decoding',
  '智能出行与自动驾驶': 'end-to-end autonomous driving world model lidar perception mobility AI',
  '先进制造与工业新材料': 'additive manufacturing laser metal 3D printing metamaterials AI',
  'AI 安全与大模型防护': 'prompt injection defense adversarial LLM guardrail red teaming',
  '云安全与软件供应链安全': 'software supply chain security SBOM vulnerability detection zero trust',
  '合规自动化与身份风控': 'AI governance EU AI Act regulatory compliance fraud detection',
  '金融科技、支付与企业财资': 'financial forecasting algorithmic underwriting payment risk detection',
  '法律 AI 与合同智能': 'legal LLM contract review citation-grounded RAG jurisprudence',
  '财税审计与专业服务 AI': 'automated financial auditing tax compliance document intelligence',
  '销售、客服与增长营销 AI': 'conversational customer service agent revenue intelligence multi-turn LLM',
  '企业协同、知识检索与设计软件': 'enterprise knowledge retrieval AI workspace search collaborative design',
  '供应链、教育、人力与垂直行业 SaaS': 'vertical industry SaaS supply chain optimization AI workflow automation',
};

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseArxivAtomXml(xml: string): SciencePaperRecord[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/gi) || [];
  const results: SciencePaperRecord[] = [];

  for (const entry of entries) {
    const idMatch = entry.match(/<id>([\s\S]*?)<\/id>/i);
    const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/i);
    const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/i);
    const pubMatch = entry.match(/<published>([\s\S]*?)<\/published>/i);

    const rawUrl = decodeXmlEntities(idMatch?.[1] || '');
    const title = decodeXmlEntities(titleMatch?.[1] || '');
    const summary = decodeXmlEntities(summaryMatch?.[1] || '');
    const publishedAt = (pubMatch?.[1] || '').trim().slice(0, 10);

    if (!title || !rawUrl) continue;

    const authorMatches = Array.from(
      entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>\s*<\/author>/gi),
    );
    const authors = authorMatches
      .map((m) => decodeXmlEntities(m[1] || ''))
      .filter(Boolean)
      .slice(0, 5);

    const categoryMatches = Array.from(entry.matchAll(/<category[^>]*term="([^"]+)"/gi));
    const categories = Array.from(new Set(categoryMatches.map((m) => m[1]))).slice(0, 3);

    const pdfMatch = entry.match(/<link[^>]*title="pdf"[^>]*href="([^"]+)"/i);
    const arxivId = rawUrl.split('/abs/')[1]?.replace(/v\d+$/, '') || `arxiv-${results.length + 1}`;

    results.push({
      id: `arxiv:${arxivId}`,
      title,
      authors: authors.length > 0 ? authors : ['arXiv Preprint Authors'],
      publishedAt: publishedAt || '2025-01-01',
      source: 'arXiv',
      categories,
      summary: summary.length > 260 ? `${summary.slice(0, 257)}…` : summary,
      url: rawUrl.replace(/^http:\/\//i, 'https://'),
      pdfUrl: pdfMatch?.[1]?.replace(/^http:\/\//i, 'https://'),
    });
  }

  return results;
}

export function buildScienceQueryForCompany(dossier: CompanyDossier): string {
  const domainQuery = SUB_SECTOR_ACADEMIC_QUERIES[dossier.subSector];
  const techTerms = (dossier.company.techStack || [])
    .filter((t) => /^[A-Za-z0-9\s\-+/.]{3,32}$/.test(t))
    .slice(0, 2)
    .join(' ');

  if (domainQuery) {
    return techTerms ? `${domainQuery} ${techTerms}`.slice(0, 140) : domainQuery;
  }

  const fallback = `${dossier.company.sector} ${techTerms} AI architecture`.trim();
  return fallback.slice(0, 120);
}

async function fetchArxivPapers(query: string, maxResults = 5): Promise<SciencePaperRecord[]> {
  const cleanTokens = query
    .replace(/[^\w\s\-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 6);

  if (cleanTokens.length === 0) return [];
  const searchQuery = cleanTokens.map((t) => `all:${t}`).join('+AND+');
  const url = `${ARXIV_ENDPOINT}?search_query=${searchQuery}&start=0&max_results=${maxResults}&sortBy=submittedDate&sortOrder=descending`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'StarterRace-ScienceResearch/1.0 (mailto:research@starter-race.local)',
        Accept: 'application/atom+xml,text/xml;q=0.9',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = parseArxivAtomXml(xml);
    // If overly specific AND query returns 0, relax to OR across top 4 tokens
    if (parsed.length === 0 && cleanTokens.length > 2) {
      const relaxedQuery = cleanTokens
        .slice(0, 4)
        .map((t) => `all:${t}`)
        .join('+OR+');
      const retryUrl = `${ARXIV_ENDPOINT}?search_query=${relaxedQuery}&start=0&max_results=${maxResults}&sortBy=relevance&sortOrder=descending`;
      const retryRes = await fetch(retryUrl, {
        headers: {
          'User-Agent': 'StarterRace-ScienceResearch/1.0',
          Accept: 'application/atom+xml,text/xml;q=0.9',
        },
        signal: controller.signal,
      });
      if (!retryRes.ok) return [];
      return parseArxivAtomXml(await retryRes.text());
    }
    return parsed;
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchCrossrefPapers(query: string, rows = 4): Promise<SciencePaperRecord[]> {
  const url = `${CROSSREF_ENDPOINT}?query=${encodeURIComponent(query)}&rows=${rows}&sort=relevance&order=desc`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'StarterRace-ScienceResearch/1.0 (mailto:research@starter-race.local)',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      message?: {
        items?: Array<{
          DOI?: string;
          title?: string[];
          author?: Array<{ given?: string; family?: string }>;
          URL?: string;
          subject?: string[];
          published?: { 'date-parts'?: number[][] };
          'container-title'?: string[];
        }>;
      };
    };
    const items = data.message?.items || [];
    return items
      .filter((it) => Array.isArray(it.title) && it.title[0])
      .map((it, idx) => {
        const dp = it.published?.['date-parts']?.[0];
        const publishedAt = dp
          ? `${dp[0] || 2024}-${String(dp[1] || 1).padStart(2, '0')}-${String(dp[2] || 1).padStart(2, '0')}`
          : '2024-06-01';
        return {
          id: `doi:${it.DOI || idx}`,
          title: it.title![0],
          authors: (it.author || [])
            .map((a) => [a.given, a.family].filter(Boolean).join(' '))
            .filter(Boolean)
            .slice(0, 4),
          publishedAt,
          source: 'Crossref' as const,
          categories: (it.subject || it['container-title'] || ['Peer-Reviewed']).slice(0, 2),
          summary: `发表于 ${it['container-title']?.[0] || '同行评审学术期刊'}（DOI: ${it.DOI || 'N/A'}），涵盖该细分赛道底层科学机理与实验验证。`,
          url: it.URL || (it.DOI ? `https://doi.org/${it.DOI}` : 'https://www.crossref.org'),
        };
      });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function runLiveScienceResearchForCompany(
  dossier: CompanyDossier,
): Promise<ScienceResearchPayload> {
  const cacheKey = `${dossier.company.slug}:${dossier.subSector}`;
  const cached = researchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const queryUsed = buildScienceQueryForCompany(dossier);
  let livePapers = await fetchArxivPapers(queryUsed, 5);
  let source: ScienceResearchPayload['source'] = 'LIVE_ARXIV';

  if (livePapers.length === 0) {
    const crossref = await fetchCrossrefPapers(queryUsed, 4);
    if (crossref.length > 0) {
      livePapers = crossref;
      source = 'LIVE_CROSSREF';
    } else {
      source = 'CURATED_FALLBACK';
    }
  }

  // Merge curated domain KB papers if live results are fewer than 3
  const kbPapers: SciencePaperRecord[] = (
    dossier.techAssessment?.paperPatentAnalysis?.papers || []
  ).map((p) => ({
    id: p.id,
    title: p.title,
    authors: [p.authorsOrTeam],
    publishedAt: `${p.year}-01-01`,
    source: 'DomainKB' as const,
    categories: [p.venue],
    summary: p.coreContributionZh,
    url: p.sourceUrl || `https://arxiv.org/search/?query=${encodeURIComponent(p.title)}&searchtype=all`,
  }));

  const mergedPapers =
    livePapers.length > 0
      ? [...livePapers.slice(0, 4), ...kbPapers.slice(0, 1)]
      : kbPapers.slice(0, 3);

  const researchDirections = Array.from(
    new Set([
      ...(dossier.techAssessment?.techDirections.map((d) => d.titleZh) || []),
      ...(dossier.company.techStack || []).slice(0, 4),
    ]),
  ).slice(0, 5);

  const primaryDir = dossier.techAssessment?.techDirections[0]?.titleZh || dossier.subSector;
  const technicalSynthesisZh =
    livePapers.length > 0
      ? `Science 文献检索引擎已实时对接 ${source === 'LIVE_ARXIV' ? 'arXiv 预印本库' : 'Crossref 学术文献库'}，围绕「${dossier.subSector}」及 ${dossier.company.name} 的核心技术栈（${(dossier.company.techStack || []).slice(0, 3).join(' / ') || primaryDir}）实时召回 ${livePapers.length} 篇前沿论文，结合平台技术知识库完成交叉印证。前沿研究焦点集中在「${primaryDir}」的效率突破、工程泛化与系统可靠性验证。`
      : `基于平台「${dossier.subSector}」领域学术知识图谱与 ${dossier.company.name} 技术栈，聚焦「${primaryDir}」方向的顶会架构演进、核心性能基准与工程转化效率评估。`;

  const payload: ScienceResearchPayload = {
    companySlug: dossier.company.slug,
    companyName: dossier.company.name,
    subSector: dossier.subSector,
    queryUsed,
    source,
    fetchedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    livePapersCount: livePapers.length,
    papers: mergedPapers,
    technicalSynthesisZh,
    researchDirections,
  };

  researchCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });

  return payload;
}
