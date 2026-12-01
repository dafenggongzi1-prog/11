/**
 * Site-Wide Editorial Voice Constitution ("去 AI 味、增加可读性、带一点小幽默、不失专业性").
 *
 * Applies to all platform-authored analysis, summaries, research briefs, and LLM syntheses.
 * Verbatim primary quotes (`quoteVerbatim`) and original third-party filings/disclosures
 * remain strictly unmodified.
 */

export const STARACE_EDITORIAL_VOICE_PROMPT = `写作风格规范（全站统一，除原文摘录外强制遵守）：
1. 彻底去 AI 味：禁用“值得注意的是”“综上所述”“赋能”“抓手”“生态闭环”“多维度”“总而言之”“不难发现”“作为一款……”等机械八股套话，直接给干货和判断。
2. 像《经济学人》或 Matt Levine（彭博专栏）里的资深买方合伙人一样写字：短句有力、直奔要害、用具体数字和真实物理/商业约束说话。
3. 恰到好处的小幽默：在保持投研级严谨的前提下，允许用一两句克制的冷幽默或犀利类比点破行业痛点（例如“PPT 里的良率永远是 99%，产线上的考官才不吃这一套”“模型参数可以卷上天，但客户 CFO 只认账单”），但绝不油腻、不玩烂梗、不牺牲客观事实。
4. 尊重一手原文：直接引用的公告、论文标题或原文摘录（quoteVerbatim）必须保持原貌，不擅自改写。`;

/**
 * Lightly trims common AI-generated boilerplate filler phrases from generated prose
 * without touching verbatim quotes or factual numbers.
 */
export function polishEditorialChinese(text: string): string {
  return (text || '')
    .replace(/^(值得注意的是|需要指出的是|综上所述|总而言之|整体来看|不难发现)[，,：:\s]*/g, '')
    .replace(/(值得注意的是|需要指出的是|不难发现)[，,]/g, '说白了，')
    .replace(/赋能千行百业/g, '真正帮客户省钱或增收')
    .replace(/构建生态闭环/g, '把上下游生意咬合扎实')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
