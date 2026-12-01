import type { AiCategory } from '../types/starace';
import type { EarlyStageSeedEntry } from './earlyStageCatalog';
import {
  matchZero2IpoInstitutions,
  type CnMediaChannelType,
} from './cnZero2IpoRegistry';
import { classifyCompanyByVcTaxonomy } from './vcTaxonomy';

export interface RawCnMediaItem {
  channelId: string;
  channelType: CnMediaChannelType;
  mediaOutlet: string;
  title: string;
  summary?: string;
  link: string;
  publishedAt?: string;
  explicitInvestors?: string[];
  explicitRound?: string;
  explicitAmountText?: string;
}

export interface ParsedCnVcDealCandidate {
  slug: string;
  name: string;
  websiteUrl: string;
  sourceUrl: string;
  channelId: string;
  channelType: CnMediaChannelType;
  mediaOutlet: string;
  round: string;
  amountUsd: number;
  announcedAt: string;
  investors: string[];
  zero2ipoMatched: string[];
  macroDomain: string;
  subSector: string;
  aiCategory: AiCategory;
  techStack: string[];
  hq: string;
  oneLiner: string;
}

const CN_NOISE_TITLE_RE =
  /投资界24h|创投日报|融资日报|融资周报|融资盘点|早报|晚报|基金通|立方基金通|母基金|引导基金|产业基金|设立.*基金|成立.*基金|募集.*基金|募资完成|完成募资|首关|终关|回购|定增|融资融券|融资保证金|换股吸收合并|终止审核|上市辅导|港交所|科创板IPO|北交所|新三板|发债|可转债|股权质押|中标|股价|市值蒸发|财报|季度业绩|A股|涨停|跌停|套现|减持/i;

const CN_FINANCING_SIGNAL_RE =
  /完成.{0,22}(?:融资|天使|种子|Pre-A|A轮|A\+轮|B轮|B\+轮|Pre-B|C轮|首轮|新一轮)|获.{0,24}(?:亿元|千万|百万|天使轮|天使加注|天使投资|种子轮|Pre-A|A轮|B轮|融资|加注|加码)|融资.{0,12}(?:数千万|超亿|近亿|数亿|\d+万|\d+(?:\.\d+)?亿)|领投|跟投|独家投资|天使轮|天使加注|种子轮|Pre-A/i;

const CN_PREFIX_STRIP_RE =
  /^(?:36氪首发|硬氪独家|硬氪首发|暗涌|投资界|创投观察站|创业邦|铅笔道|量子位|机器之心|智东西|动脉网|财经涂鸦|甲子光年|雷峰网|财联社|华尔街见闻|Seeds|首发|独家|快讯|重磅|官宣)\s*[丨|｜：:\-—]\s*/i;

const CN_DESCRIPTOR_PREFIX_RE =
  /^(?:[\u4e00-\u9fffA-Za-z0-9·、/+（）()]+?(?:天使轮项目|孵化项目|被投企业|被投项目|校友企业|公司|企业|厂商|平台|团队|品牌|研发商|服务商|提供商|机器人|芯片|大模型|世界模型|具身智能|脑机接口|创新药|量子计算|超导|光子|自动驾驶))(?=[「『“"A-Za-z\u4e00-\u9fff]{2,})/;

export function cleanCnText(raw: string): string {
  return (raw || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeCnDate(raw?: string): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const cnMatch = raw.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (cnMatch) {
    return `${cnMatch[1]}-${cnMatch[2].padStart(2, '0')}-${cnMatch[3].padStart(2, '0')}`;
  }
  const isoMatch = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return isoMatch[0];
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    return new Date(parsed).toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Converts Chinese financing amount strings (RMB or USD) into approximate USD integer.
 * Uses 7.2 CNY/USD baseline for consistent cross-market analytics.
 */
export function parseCnFundingAmountUsd(text: string): number {
  if (!text) return 0;
  const isUsd = /美元|美金|\bUSD\b|\$/i.test(text);
  const fx = isUsd ? 1 : 1 / 7.2;

  // Explicit numeric 亿 (100M)
  const exactYi = text.match(/(?:超|近|约|逾)?\s*(\d+(?:\.\d+)?)\s*亿(?:元|人民币|美元|美金)?/);
  if (exactYi) {
    const val = Number(exactYi[1]);
    if (Number.isFinite(val) && val > 0 && val < 500) {
      return Math.round(val * 100_000_000 * fx);
    }
  }

  // Explicit numeric 千万 (10M)
  const exactQianwan = text.match(/(?:超|近|约|逾)?\s*(\d+(?:\.\d+)?)\s*千万(?:元|人民币|美元|美金)?/);
  if (exactQianwan) {
    const val = Number(exactQianwan[1]);
    if (Number.isFinite(val) && val > 0 && val < 100) {
      return Math.round(val * 10_000_000 * fx);
    }
  }

  // Explicit numeric 万 (10K)
  const exactWan = text.match(/(?:超|近|约|逾)?\s*(\d+(?:\.\d+)?)\s*万(?:元|人民币|美元|美金)?/);
  if (exactWan) {
    const val = Number(exactWan[1]);
    if (Number.isFinite(val) && val >= 50 && val < 100_000) {
      return Math.round(val * 10_000 * fx);
    }
  }

  // Qualitative Chinese VC conventions
  if (/数十亿/.test(text)) return Math.round(2_000_000_000 * fx);
  if (/数亿/.test(text)) return Math.round(250_000_000 * fx);
  if (/(?:超|近|逾)?亿元|超亿/.test(text)) return Math.round(100_000_000 * fx);
  if (/数千万/.test(text)) return Math.round(30_000_000 * fx);
  if (/千万级|千万元/.test(text)) return Math.round(12_000_000 * fx);
  if (/数百万/.test(text)) return Math.round(5_000_000 * fx);
  return 0;
}

function matchRoundToken(segment: string): string | null {
  if (/Pre-C|C\+?轮|C\d轮|C轮|Series\s*C/i.test(segment)) return 'Series C';
  if (/Pre-B\+?轮?|B\+{1,2}轮|B\d轮|B轮|Series\s*B/i.test(segment)) return 'Series B';
  if (/Pre-A\+?轮?|Pre-A/i.test(segment)) return 'Pre-A';
  if (/A\+{1,2}轮|A\d轮|A轮|Series\s*A/i.test(segment)) return 'Series A';
  if (/种子\+?轮|Pre-Seed/i.test(segment)) return 'Pre-Seed';
  if (/天使\+{1,2}轮|天使轮|天使加注|天使投资|Seed/i.test(segment)) return 'Seed';
  if (/D\+?轮|E轮|战略融资|战投/i.test(segment)) return 'Strategic';
  if (/首轮|新一轮/.test(segment)) return 'Seed';
  return null;
}

export function normalizeCnFundingRound(text: string): string {
  if (!text) return 'Seed';
  // Prioritize the round explicitly associated with the current financing verb (e.g. "完成超亿元Pre-A轮融资")
  const activeClause = text.match(/(?:完成|获得|获|斩获|拿下|宣布完成)[^，,。；;]{0,28}/);
  if (activeClause?.[0]) {
    const activeMatch = matchRoundToken(activeClause[0]);
    if (activeMatch) return activeMatch;
  }
  return matchRoundToken(text) ?? 'Seed';
}

export function slugifyCnCompanyName(name: string): string {
  const ascii = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii.length >= 3 && !/[\u4e00-\u9fff]/.test(name)) {
    return ascii.slice(0, 48);
  }
  // Deterministic compact hash slug for Chinese names so deduplication is stable across runs
  let hash = 2166136261;
  const norm = name.trim().toLowerCase();
  for (let i = 0; i < norm.length; i += 1) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, '0');
  const asciiPrefix = ascii.length >= 2 ? `${ascii.slice(0, 20)}-` : '';
  return `cn-${asciiPrefix}${hex}`;
}

function cleanExtractedCompanyName(raw: string): string {
  let s = raw
    .replace(/[「」『』“”"《》【】\[\]]/g, '')
    .replace(/^(?:中国|国内|国产|北京|上海|深圳|杭州|苏州|合肥|武汉|南京|成都|西安|广州|香港)?/, '')
    .replace(/^(?:AI|人工智能)?(?:初创|创业|科技)?(?:公司|企业|项目)\s*/, '')
    .trim();

  // Strip leading clause after comma/colon/pipe
  const parts = s.split(/[，,、：:|｜!！?？]/);
  s = parts[parts.length - 1].trim();

  // Strip descriptive role prefixes (e.g., "世界模型公司LiberAI" -> "LiberAI", "中科创星天使轮项目启明光子" -> "启明光子")
  const descMatch = s.match(
    /(?:世界模型|具身智能|人形机器人|机器人|端侧AI芯片|AI芯片|光芯片|创新药|合成生物|脑机接口|量子计算|商业航天|核聚变|自动驾驶|新材料|大模型|智能体)?(?:天使轮项目|种子轮项目|孵化项目|被投项目|公司|企业|厂商|研发商|平台|团队)\s*([A-Za-z0-9\u4e00-\u9fff·.-]{2,20})$/
  );
  if (descMatch && descMatch[1]) {
    s = descMatch[1].trim();
  } else {
    s = s.replace(CN_DESCRIPTOR_PREFIX_RE, '').trim();
  }

  // Strip trailing connectors
  s = s.replace(/(?:宣布|近日|正式|成功|再度|连续|近期|今日|日前|再获|又获|新获|已)$/, '').trim();
  return s;
}

function isValidCnCompanyName(name: string): boolean {
  if (!name || name.length < 2 || name.length > 26) return false;
  if (/^(?:这家|该公司|某公司|一家|国内|中国|国产|全球|首家|行业|赛道|市场|基金|机构|投资|融资|天使轮|创业者|创始人|小红书|视频号|公众号|微信|抖音|快手|微博|投资界|36氪|硬氪|量子位)$/.test(name)) {
    return false;
  }
  if (/领投|跟投|加注|融资|基金|创投|资本|投资人|估值|亿元|万元|美元|如何|为什么|盘点|观察|榜单/.test(name)) {
    return false;
  }
  return true;
}

export function extractCnCompanyNameFromHeadline(rawTitle: string): string | null {
  // Strip trailing media outlet suffix (" - 投资界", " - 36Kr", " | 动脉网")
  let title = cleanCnText(rawTitle)
    .replace(/\s*[-—–|｜]\s*[^-—–|｜]{2,24}$/, '')
    .trim();
  title = title.replace(CN_PREFIX_STRIP_RE, '').trim();

  // Strategy 1: Explicitly quoted name before financing verb: 「启明光子」完成 / “吉熙半导体”完成
  const quotedBeforeVerb = title.match(
    /[「『“"]([^「」『』“”"]{2,22})[」』”"]\s*(?:宣布|近日|正式|再|已)?(?:完成|获|获得|斩获|拿下|宣布完成|官宣)/
  );
  if (quotedBeforeVerb?.[1]) {
    const cleaned = cleanExtractedCompanyName(quotedBeforeVerb[1]);
    if (isValidCnCompanyName(cleaned)) return cleaned;
  }

  // Strategy 2: "<Company> 完成/获/获得/斩获/拿下 ... 融资/轮"
  const verbMatch = title.match(
    /([^，,。；;！!？?：:|｜]{2,36}?)\s*(?:宣布|近日|正式|连续|再|已)?(?:完成|获得|获|斩获|拿下|官宣完成|宣布完成)\s*(?:超|近|约|逾|数|新一轮|首轮|战略|天使|种子|Pre-?[ABC]|[ABC]\+?轮|\d)/i
  );
  if (verbMatch?.[1]) {
    const cleaned = cleanExtractedCompanyName(verbMatch[1]);
    if (isValidCnCompanyName(cleaned)) return cleaned;
  }

  // Strategy 3: "融资数千万元，<Company>想让/打造/发布..."
  const afterFundingMatch = title.match(
    /(?:融资|获投|领投)[^，,。]{0,16}[，,]\s*([A-Za-z0-9\u4e00-\u9fff·]{2,14}?)(?:想|要|用|以|打造|推出|发布|冲刺|加速|如何|让)/
  );
  if (afterFundingMatch?.[1]) {
    const cleaned = cleanExtractedCompanyName(afterFundingMatch[1]);
    if (isValidCnCompanyName(cleaned)) return cleaned;
  }

  // Strategy 4: Any quoted entity name if financing signal is clearly present
  const anyQuoted = title.match(/[「『“"]([^「」『』“”"]{2,18})[」』”"]/);
  if (anyQuoted?.[1]) {
    const cleaned = cleanExtractedCompanyName(anyQuoted[1]);
    if (isValidCnCompanyName(cleaned)) return cleaned;
  }

  return null;
}

export function detectCnMediaChannelType(
  rawText: string,
  link: string,
  fallback: CnMediaChannelType
): CnMediaChannelType {
  const combined = `${rawText} ${link}`;
  if (/xiaohongshu\.com|小红书/i.test(combined)) return 'XIAOHONGSHU';
  if (/channels\.weixin\.qq\.com|视频号|Demo\s*Day|路演直播/i.test(combined)) return 'WECHAT_CHANNELS';
  if (/mp\.weixin\.qq\.com|官微|官方公众号|公众号/i.test(combined)) return 'WECHAT_OFFICIAL';
  if (/36kr\.com|pedaily\.cn|qbitai\.com|jiqizhixin|硬氪|暗涌|晚点|订阅号/i.test(combined)) {
    return 'WECHAT_SUBSCRIPTION';
  }
  return fallback;
}

export function extractMediaOutletLabel(rawTitle: string, fallbackOutlet: string): string {
  const m = cleanCnText(rawTitle).match(/\s[-—–]\s([^-—–]{2,24})$/);
  if (m?.[1]) {
    return m[1].trim();
  }
  return fallbackOutlet;
}

function inferCnHq(text: string): string {
  const cityRules: Array<[RegExp, string]> = [
    [/北京|中关村|海淀|朝阳/, '北京, 中国'],
    [/上海|张江|徐汇|浦东/, '上海, 中国'],
    [/深圳|南山|前海/, '深圳, 中国'],
    [/杭州|余杭|滨江/, '杭州, 中国'],
    [/苏州|工业园区/, '苏州, 中国'],
    [/合肥|科大/, '合肥, 中国'],
    [/武汉|光谷/, '武汉, 中国'],
    [/南京|南大/, '南京, 中国'],
    [/成都|高新区/, '成都, 中国'],
    [/西安|西工大/, '西安, 中国'],
    [/广州|南沙/, '广州, 中国'],
    [/香港|港科大|港大/, '香港, 中国'],
  ];
  for (const [re, city] of cityRules) {
    if (re.test(text)) return city;
  }
  return '中国';
}

function inferAiCategoryFromCnText(text: string, macroDomainId: string): AiCategory {
  if (macroDomainId === 'ai-silicon' || macroDomainId === 'frontier-deeptech') {
    return 'AI_HARDWARE';
  }
  if (macroDomainId === 'embodied-robotics') {
    return /大脑|VLA|仿真|算法|模型/.test(text) && !/整机|人形|灵巧手|传感器|执行器/.test(text)
      ? 'AI_SOFTWARE'
      : 'HYBRID';
  }
  if (/芯片|半导体|光子|传感器|脑机接口|超导|核聚变|卫星|火箭|机器人|硬件|设备|仪器/.test(text)) {
    return 'HYBRID';
  }
  return 'AI_SOFTWARE';
}

/**
 * Parses a single Chinese VC / self-media item (from WeChat Official Account, Subscription Account,
 * Xiaohongshu, WeChat Channels, PEdaily, 36Kr, or Google News CN RSS) into a structured deal candidate.
 */
export function parseCnVcMediaItem(item: RawCnMediaItem): ParsedCnVcDealCandidate | null {
  const title = cleanCnText(item.title);
  const summary = cleanCnText(item.summary || '');
  const combined = `${title} ${summary}`.trim();

  if (!title || title.length < 6) return null;
  if (CN_NOISE_TITLE_RE.test(title)) return null;

  const hasFinancingSignal =
    Boolean(item.explicitRound) || CN_FINANCING_SIGNAL_RE.test(combined);
  if (!hasFinancingSignal) return null;

  const companyName = extractCnCompanyNameFromHeadline(title);
  if (!companyName) return null;

  const matchedVcs = matchZero2IpoInstitutions(combined);
  const zero2ipoMatched = matchedVcs.map((v) => v.nameZh);

  const explicitInvestors = (item.explicitInvestors ?? [])
    .map((s) => cleanCnText(s))
    .filter((s) => s.length >= 2 && s.length <= 28);

  const investorSet = new Set<string>([...zero2ipoMatched, ...explicitInvestors]);
  if (investorSet.size === 0) {
    // Also detect generic named Chinese VC/capital mentions like "XX资本" / "XX创投" / "XX基金"
    const genericMatches = combined.match(/[\u4e00-\u9fff]{2,6}(?:资本|创投|基金|风投|投资)/g) ?? [];
    for (const g of genericMatches.slice(0, 4)) {
      if (!/产业基金|引导基金|母基金|融资|股权投资|风险投资|天使投资/.test(g)) {
        investorSet.add(g);
      }
    }
  }

  const investors = Array.from(investorSet);
  const channelType = detectCnMediaChannelType(combined, item.link, item.channelType);
  const mediaOutlet = extractMediaOutletLabel(title, item.mediaOutlet);
  const round = item.explicitRound
    ? normalizeCnFundingRound(item.explicitRound)
    : normalizeCnFundingRound(combined);
  const amountUsd = parseCnFundingAmountUsd(
    `${item.explicitAmountText || ''} ${title} ${summary}`
  );
  const announcedAt = normalizeCnDate(item.publishedAt);
  const hq = inferCnHq(combined);

  const tax = classifyCompanyByVcTaxonomy({
    slug: slugifyCnCompanyName(companyName),
    name: companyName,
    legalEntity: companyName,
    batch: 'cn-zero2ipo-media',
    sector: '',
    hq,
    foundedAt: announcedAt.slice(0, 4),
    websiteUrl: item.link,
    oneLiner: `${title} ${summary}`.slice(0, 320),
    funding: null,
  });

  const aiCategory = inferAiCategoryFromCnText(combined, tax.macroDomainId);
  const cleanHeadline = title
    .replace(/\s*[-—–|｜]\s*[^-—–|｜]{2,24}$/, '')
    .replace(CN_PREFIX_STRIP_RE, '')
    .trim();

  const channelLabelMap: Record<CnMediaChannelType, string> = {
    WECHAT_OFFICIAL: '清科机构官微/公众号',
    WECHAT_SUBSCRIPTION: '投融资订阅号/快讯',
    XIAOHONGSHU: '小红书创投自媒体',
    WECHAT_CHANNELS: '微信视频号路演',
    DIRECT_RSS_DB: '中文创投直采通道',
  };

  const investorText =
    investors.length > 0 ? `投资方：${investors.slice(0, 4).join('、')}。` : '';

  const oneLiner = `${cleanHeadline}${cleanHeadline.endsWith('。') ? '' : '。'}${investorText}`.slice(
    0,
    280
  );

  const techStack = Array.from(
    new Set(
      [
        tax.subSector,
        channelLabelMap[channelType],
        ...zero2ipoMatched.slice(0, 2),
      ].filter(Boolean)
    )
  ).slice(0, 5);

  return {
    slug: slugifyCnCompanyName(companyName),
    name: companyName,
    websiteUrl: item.link,
    sourceUrl: item.link,
    channelId: item.channelId,
    channelType,
    mediaOutlet,
    round,
    amountUsd,
    announcedAt,
    investors: investors.length > 0 ? investors : [mediaOutlet],
    zero2ipoMatched,
    macroDomain: tax.macroDomain,
    subSector: tax.subSector,
    aiCategory,
    techStack,
    hq,
    oneLiner,
  };
}

/**
 * Parses operator-pasted Chinese self-media briefs (e.g., WeChat Official Account / Xiaohongshu /
 * WeChat Channels posts separated by newlines) into structured deal candidates.
 */
export function parseSelfMediaTextBatch(
  rawText: string,
  channelType: CnMediaChannelType = 'WECHAT_OFFICIAL',
  sourceUrl = 'https://mp.weixin.qq.com/'
): ParsedCnVcDealCandidate[] {
  const lines = (rawText || '')
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 8)
    .slice(0, 40);

  const out: ParsedCnVcDealCandidate[] = [];
  for (const line of lines) {
    const parsed = parseCnVcMediaItem({
      channelId: 'manual-self-media-intake',
      channelType,
      mediaOutlet:
        channelType === 'XIAOHONGSHU'
          ? '小红书自媒体直录'
          : channelType === 'WECHAT_CHANNELS'
            ? '微信视频号直录'
            : '公众号/订阅号直录',
      title: line,
      link: sourceUrl,
      publishedAt: new Date().toISOString().slice(0, 10),
    });
    if (parsed) out.push(parsed);
  }
  return out;
}

/**
 * Merges and deduplicates parsed Chinese VC & self-media deal candidates into EarlyStageSeedEntry[].
 * Pools co-investors across multiple media/WeChat/XHS reports of the same company.
 */
export function mergeCnVcMediaCandidates(candidates: ParsedCnVcDealCandidate[]): {
  entries: EarlyStageSeedEntry[];
  stats: {
    totalCandidates: number;
    uniqueCompanies: number;
    zero2ipoBackedCount: number;
    byChannelType: Record<CnMediaChannelType, number>;
    byInstitution: Record<string, number>;
  };
} {
  const byKey = new Map<string, ParsedCnVcDealCandidate>();

  for (const cand of candidates) {
    const key = cand.name.trim().toLowerCase().replace(/\s+/g, '');
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        ...cand,
        investors: [...cand.investors],
        zero2ipoMatched: [...cand.zero2ipoMatched],
        techStack: [...cand.techStack],
      });
    } else {
      const invSet = new Set([...existing.investors, ...cand.investors]);
      const z2Set = new Set([...existing.zero2ipoMatched, ...cand.zero2ipoMatched]);
      const stackSet = new Set([...existing.techStack, ...cand.techStack]);
      existing.investors = Array.from(invSet).slice(0, 8);
      existing.zero2ipoMatched = Array.from(z2Set);
      existing.techStack = Array.from(stackSet).slice(0, 5);
      if (cand.amountUsd > existing.amountUsd) existing.amountUsd = cand.amountUsd;
      if (cand.announcedAt > existing.announcedAt) existing.announcedAt = cand.announcedAt;
      if (cand.oneLiner.length > existing.oneLiner.length) existing.oneLiner = cand.oneLiner;
      if (existing.hq === '中国' && cand.hq !== '中国') existing.hq = cand.hq;
    }
  }

  const byChannelType: Record<CnMediaChannelType, number> = {
    WECHAT_OFFICIAL: 0,
    WECHAT_SUBSCRIPTION: 0,
    XIAOHONGSHU: 0,
    WECHAT_CHANNELS: 0,
    DIRECT_RSS_DB: 0,
  };
  const byInstitution: Record<string, number> = {};
  let zero2ipoBackedCount = 0;

  const entries: EarlyStageSeedEntry[] = [];
  for (const item of byKey.values()) {
    byChannelType[item.channelType] = (byChannelType[item.channelType] ?? 0) + 1;
    if (item.zero2ipoMatched.length > 0) {
      zero2ipoBackedCount += 1;
      for (const inst of item.zero2ipoMatched) {
        byInstitution[inst] = (byInstitution[inst] ?? 0) + 1;
      }
    }

    entries.push({
      slug: item.slug,
      name: item.name,
      legalEntity: `${item.name}（工商主体核验中）`,
      country: 'CN',
      hq: item.hq,
      aiCategory: item.aiCategory,
      sector: item.subSector,
      round: item.round,
      amountUsd: item.amountUsd,
      announcedAt: item.announcedAt,
      foundedAt: item.announcedAt.slice(0, 7),
      websiteUrl: item.websiteUrl,
      oneLiner: item.oneLiner,
      productSummary: item.oneLiner,
      pricingHypothesis: `面向企业/产业客户按项目交付或年度订阅收费（${item.subSector}）`,
      tractionNote: `${item.announcedAt} 获 ${item.investors.slice(0, 3).join('、') || '知名机构'} ${item.round} 投资`,
      investors: item.investors,
      techStack: item.techStack,
    });
  }

  entries.sort((a, b) => b.announcedAt.localeCompare(a.announcedAt) || b.amountUsd - a.amountUsd);

  return {
    entries,
    stats: {
      totalCandidates: candidates.length,
      uniqueCompanies: entries.length,
      zero2ipoBackedCount,
      byChannelType,
      byInstitution,
    },
  };
}
