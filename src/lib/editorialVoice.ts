/**
 * Site-Wide & Backend Editorial Voice Constitution
 * ("去 AI 味、增加可读性、带一点小幽默、不失专业性").
 *
 * Enforced across BOTH LLM prompts AND deterministic backend prose pipelines
 * (RAG synthesis, workflow summaries, Agent Hub briefings, industry reports,
 * due-diligence narratives, and company memos).
 *
 * Verbatim primary quotes (`quoteVerbatim`) and original third-party filings
 * are strictly excluded from rewriting.
 */

export const STARACE_EDITORIAL_VOICE_PROMPT = `写作风格规范（全站前后台统一，除原文摘录外强制遵守）：
1. 彻底去 AI 味：禁用“值得注意的是”“需要指出的是”“综上所述”“总而言之”“毋庸置疑”“不难发现”“赋能”“抓手”“生态闭环”“多维度”“颠覆性创新”“显著提升”“全面助力”“范式转移”“作为一款……”等机械八股套话，直接抛判断和硬数据。
2. 像《经济学人》或 Matt Levine（彭博专栏）里的买方合伙人一样写字：短句利落、逻辑紧凑、直指物理约束、供应链瓶颈与商业账本，不绕弯子。
3. 恰到好处的小幽默：在保持投研级严谨的前提下，允许用一两句克制的冷幽默或犀利类比点破行业真相（例如“PPT 里的良率永远是 99%，产线考官可不认这一套”“参数可以卷上天，客户 CFO 只认 ROI 账单”），但绝不油腻、不玩烂梗、不编造事实。
4. 严守一手原文红线：直接引用的公告、论文标题或原文摘录（quoteVerbatim）必须逐字保持原貌，绝不润色改写。`;

export interface EditorialSlopRule {
  id: string;
  labelZh: string;
  pattern: RegExp;
  replacement: string;
  suggestionZh: string;
}

/**
 * Deterministic Chinese & English AI-slop phrase detectors + crisp editorial replacements.
 */
export const AI_SLOP_RULES: EditorialSlopRule[] = [
  {
    id: 'zh-opener-noteworthy',
    labelZh: '套话开头（值得注意的是/需要指出的是）',
    pattern: /(^|[。！？\n]\s*)(值得注意的是|需要指出的是|不容忽视的是|特别值得一提的是)[，,：:\s]*/g,
    replacement: '$1关键在于：',
    suggestionZh: '去掉“值得注意的是”等铺垫，直接点出核心变量',
  },
  {
    id: 'zh-inline-noteworthy',
    labelZh: '句中填充词（值得注意的是/不难发现）',
    pattern: /(值得注意的是|需要指出的是|不难发现|不难看出)[，,]/g,
    replacement: '说白了，',
    suggestionZh: '用更口语且直白的过渡词替代机械书面语',
  },
  {
    id: 'zh-opener-summary',
    labelZh: '八股总结开头（综上所述/总而言之）',
    pattern: /(^|[。！？\n]\s*)(综上所述|总而言之|总体来看|整体来看|总的来说)[，,：:\s]*/g,
    replacement: '$1落到结论上：',
    suggestionZh: '用直接结论句替代学生作文式总结词',
  },
  {
    id: 'zh-empower-all',
    labelZh: '空洞动词（赋能千行百业/深度赋能）',
    pattern: /(深度赋能|全面赋能|赋能千行百业|持续赋能|赋能)/g,
    replacement: '直接帮客户降本或增收于',
    suggestionZh: '将“赋能”换成具体的成本、效率或收入影响',
  },
  {
    id: 'zh-eco-loop',
    labelZh: '大厂黑话（构建生态闭环/生态闭环）',
    pattern: /(构建|打造)?生态闭环/g,
    replacement: '把上下游生意咬合扎实',
    suggestionZh: '避免“生态闭环”，直说上下游协同关系',
  },
  {
    id: 'zh-grip',
    labelZh: '官腔黑话（核心抓手/重要抓手）',
    pattern: /(核心|重要|关键)?抓手/g,
    replacement: '突破口',
    suggestionZh: '用“突破口/杠杆”替代“抓手”',
  },
  {
    id: 'zh-paradigm',
    labelZh: '泛滥宏大词（范式转移/颠覆性创新）',
    pattern: /(颠覆性创新|范式转移)/g,
    replacement: '底层架构代际切换',
    suggestionZh: '用可验证的技术或工程变化替代“颠覆性”',
  },
  {
    id: 'zh-undoubtedly',
    labelZh: '武断副词（毋庸置疑/毫无疑问）',
    pattern: /(毋庸置疑|毫无疑问)[，,：:\s]*/g,
    replacement: '',
    suggestionZh: '删除自我表态副词，让事实本身说话',
  },
  {
    id: 'zh-multidim',
    labelZh: '空洞修饰（多维度/全方位助力）',
    pattern: /(多维度|全方位)(助力|提升|推动|布局)/g,
    replacement: '实打实推进',
    suggestionZh: '删去“多维度/全方位”虚词',
  },
  {
    id: 'zh-as-a',
    labelZh: '机器人开场（作为一家/作为一款）',
    pattern: /(^|[。！？\n]\s*)(作为一家领先的|作为一款领先的|作为行业领先的)/g,
    replacement: '$1这是一家主打',
    suggestionZh: '去掉“作为一家领先的……”模板开头',
  },
  {
    id: 'zh-strong-potential',
    labelZh: '套话收尾（展现出强大的……潜力）',
    pattern: /展现出了?强大的([^，。；]{2,14})潜力/g,
    replacement: '在$1上拿出了可验证的硬底牌',
    suggestionZh: '用可检验的筹码替代空洞赞美',
  },
  {
    id: 'zh-worth-watching',
    labelZh: '敷衍结尾（值得持续关注/未来可期）',
    pattern: /(值得持续关注|未来可期|前景广阔)/g,
    replacement: '下一阶段盯紧订单与交付兑现即可',
    suggestionZh: '把“值得关注”换成具体的跟踪指标',
  },
  {
    id: 'en-delve',
    labelZh: '英文 AI 腔（delve into）',
    pattern: /\bdelve(s|d|ing)?\s+into\b/gi,
    replacement: 'dig into',
    suggestionZh: 'Replace AI-cliché "delve into" with sharper verbs',
  },
  {
    id: 'en-testament',
    labelZh: '英文 AI 腔（a testament to）',
    pattern: /\b(is|serves as)\s+a\s+testament\s+to\b/gi,
    replacement: 'proves',
    suggestionZh: 'Replace "testament to" with direct evidence language',
  },
  {
    id: 'en-gamechanger',
    labelZh: '英文 AI 腔（game-changer / tapestry）',
    pattern: /\b(game[- ]changer|rich tapestry|ever-evolving landscape)\b/gi,
    replacement: 'structural shift',
    suggestionZh: 'Replace buzzwords with concrete structural phrasing',
  },
];

export interface EditorialVoiceAuditHit {
  ruleId: string;
  labelZh: string;
  matchedText: string;
  suggestionZh: string;
}

export interface EditorialVoiceAuditResult {
  score: number;
  passed: boolean;
  hitCount: number;
  hits: EditorialVoiceAuditHit[];
}

/**
 * Audits platform-authored text for AI-slop clichés & bureaucratic boilerplate.
 * Score starts at 100 and deducts 12 points per detected AI-slop hit (floor 20).
 */
export function auditEditorialVoice(text: string): EditorialVoiceAuditResult {
  const clean = (text || '').trim();
  if (!clean) {
    return { score: 100, passed: true, hitCount: 0, hits: [] };
  }

  const hits: EditorialVoiceAuditHit[] = [];
  for (const rule of AI_SLOP_RULES) {
    const flags = rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`;
    const re = new RegExp(rule.pattern.source, flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(clean)) !== null) {
      hits.push({
        ruleId: rule.id,
        labelZh: rule.labelZh,
        matchedText: m[0].trim(),
        suggestionZh: rule.suggestionZh,
      });
      if (hits.length >= 20) break;
    }
    if (hits.length >= 20) break;
  }

  const score = Math.max(20, 100 - hits.length * 12);
  return {
    score,
    passed: hits.length === 0,
    hitCount: hits.length,
    hits,
  };
}

export interface HumanizeEditorialOptions {
  /** If true, returns the original string byte-for-byte untouched (for verbatim primary quotes). */
  preserveVerbatim?: boolean;
}

/**
 * Deterministic backend editorial voice filter.
 * Strips AI-slop clichés, fixes awkward grammar artifacts from replacement,
 * and enforces crisp institutional prose — while NEVER altering verbatim quotes.
 */
export function humanizeEditorialCopy(
  text: string,
  options: HumanizeEditorialOptions = {},
): string {
  if (!text) return '';
  if (options.preserveVerbatim) return text;

  let out = text;
  for (const rule of AI_SLOP_RULES) {
    out = out.replace(rule.pattern, rule.replacement);
  }

  // Clean up any punctuation/spacing artifacts created by phrase replacements
  out = out
    .replace(/直接帮客户降本或增收于([，,。；;])/g, '真正帮客户省钱或增收$1')
    .replace(/直接帮客户降本或增收于$/g, '真正帮客户省钱或增收')
    .replace(/([：:])\s*([，,])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return out;
}

/**
 * Backwards-compatible alias used by older call sites.
 */
export function polishEditorialChinese(text: string): string {
  return humanizeEditorialCopy(text);
}

/**
 * Batch audit summary for Admin / Agent Hub / Collect telemetry dashboards.
 */
export function evaluateCorpusEditorialHealth(samples: string[]): {
  activeRuleCount: number;
  sampledCount: number;
  passedCount: number;
  passRatePct: number;
  avgScore: number;
  verbatimQuotePolicyZh: string;
} {
  const valid = samples.filter((s) => typeof s === 'string' && s.trim().length > 0);
  if (valid.length === 0) {
    return {
      activeRuleCount: AI_SLOP_RULES.length,
      sampledCount: 0,
      passedCount: 0,
      passRatePct: 100,
      avgScore: 100,
      verbatimQuotePolicyZh: '一手原文摘录（quoteVerbatim）硬隔离，绝不改写。',
    };
  }
  let passed = 0;
  let scoreSum = 0;
  for (const s of valid) {
    const res = auditEditorialVoice(s);
    if (res.passed) passed += 1;
    scoreSum += res.score;
  }
  return {
    activeRuleCount: AI_SLOP_RULES.length,
    sampledCount: valid.length,
    passedCount: passed,
    passRatePct: Math.round((passed / valid.length) * 100),
    avgScore: Math.round(scoreSum / valid.length),
    verbatimQuotePolicyZh: '一手原文摘录（quoteVerbatim）硬隔离，绝不改写。',
  };
}
