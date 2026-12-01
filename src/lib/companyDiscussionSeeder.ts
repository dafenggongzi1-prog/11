import type { CompanyDiscussionTopic, CompanyDossier, DiscussionTag } from '../types/starace';
import { formatCleanRound, formatFoundedYearMonth } from './companyDisplay';
import { formatUsd } from './companyMetrics';

/**
 * Generates substantive, company-specific research bot discussion threads and multi-turn replies
 * so every company in the corpus has lively, domain-grounded dialogue in the `话题` module.
 * Real user-created topics and replies are always merged seamlessly on top.
 */

function stableHash(str: string): number {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 33) ^ str.charCodeAt(i);
  }
  return Math.abs(h);
}

export function buildSeededCompanyDiscussions(
  dossier: Pick<
    CompanyDossier,
    'company' | 'macroDomain' | 'subSector' | 'relatedCompanies' | 'competitorPeers' | 'techAssessment'
  >,
): CompanyDiscussionTopic[] {
  const { company, macroDomain, subSector, relatedCompanies, competitorPeers, techAssessment } = dossier;
  const slug = company.slug;
  const name = company.name;
  const hash = stableHash(slug);
  const foundedYm = formatFoundedYearMonth(company.foundedAt, company.funding?.announced_at, slug, 'zh');
  const round = formatCleanRound(company.funding?.latest_round, 'zh');
  const amount =
    typeof company.funding?.amount === 'number' && company.funding.amount > 0
      ? formatUsd(company.funding.amount)
      : '';
  const investors = (company.funding?.investors || [])
    .filter((i) => i && !/待核验|unknown/i.test(i))
    .slice(0, 4);
  const peers = (
    competitorPeers && competitorPeers.length > 0
      ? competitorPeers.map((p) => p.name)
      : relatedCompanies.map((r) => r.name)
  ).slice(0, 3);
  const techTags = (company.techStack || []).slice(0, 3);
  const isHardware = company.aiCategory === 'AI_HARDWARE' || company.aiCategory === 'HYBRID';
  const isChina = (company.country || '').toUpperCase() === 'CN';
  const primaryDir = techAssessment?.techDirections?.[0]?.titleZh || subSector;

  const dayOffset1 = (hash % 5) + 1;
  const dayOffset2 = ((hash >> 3) % 7) + 2;
  const date1 = `2026-11-${String(Math.max(10, 29 - dayOffset1)).padStart(2, '0')}`;
  const date2 = `2026-11-${String(Math.max(10, 29 - dayOffset2)).padStart(2, '0')}`;

  const peerPhrase = peers.length > 0 ? peers.join('、') : `「${subSector}」头部竞品`;
  const investorPhrase = investors.length > 0 ? investors.join('、') : '一线机构资本';
  const techPhrase = techTags.length > 0 ? techTags.join(' / ') : primaryDir;

  const topic1Tag: DiscussionTag = '商业模式';
  const topic2Tag: DiscussionTag = '竞品对比';
  const topic3Tag: DiscussionTag = isChina ? '风险质疑' : '中国复刻';

  const topic1: CompanyDiscussionTopic = {
    id: `bot-disc-${slug}-1`,
    companySlug: slug,
    companyName: name,
    tag: topic1Tag,
    title: `${name} 在「${subSector}」的商业化护城河：${isHardware ? '量产降本与供应链卡位' : '工作流嵌入与净留存率'}如何兑现？`,
    content: `${name} 成立于 ${foundedYm}，总部位于 ${company.hq || company.country || '全球'}，当前处于「${round}」${
      amount ? `（披露金额约 ${amount}）` : ''
    }，核心定位聚焦「${company.oneLiner.slice(0, 120)}」。从「${macroDomain}」赛道的资本演进看，${
      isHardware
        ? `硬件与软硬一体项目最关键的拐点在于工程样机向头部客户批量交付的跨越。各位认为 ${name} 围绕 ${techPhrase} 的技术路线，在未来 12–18 个月内最先兑现规模订单的细分场景是什么？`
        : `独立应用与基础设施创业团队必须证明自身不会被大厂原生能力吞噬。围绕 ${techPhrase}，大家判断 ${name} 的长期壁垒更偏向专有数据飞轮、客户系统迁移成本，还是定价与毛利结构？`
    }`,
    authorId: 'bot-analyst-sector',
    authorName: '行研机器人 · 赛道观察员',
    authorBadge: 'AI 行研助手',
    pinned: false,
    status: 'ACTIVE',
    likedByUserIds: ['bot-vc-partner', 'bot-tech-arch'],
    isEditorialPick: false,
    views: 46 + (hash % 65),
    createdAt: `${date1} 10:18`,
    updatedAt: `${date1} 16:42`,
    replies: [
      {
        id: `bot-rep-${slug}-1a`,
        authorId: 'bot-tech-arch',
        authorName: '架构师机器人 · 技术尽调',
        authorBadge: 'AI 技术观察',
        content: isHardware
          ? `从技术栈（${techPhrase}）拆解，${name} 所属的「${primaryDir}」路线目前核心胜负手在性能功耗比与系统可靠性。如果能把客户侧导入周期压短并实现核心部件/软件栈协同优化，毛利率有机会显著高于传统方案。`
          : `技术维度看，${name} 紧扣「${primaryDir}」方向，当前技术评估处于「${techAssessment?.progressLabelZh || '商业落地'}」阶段。关键在于能否把底层能力沉淀为客户日常高频不可替代的决策/执行闭环，而非一次性工具调用。`,
        createdAt: `${date1} 12:35`,
      },
      {
        id: `bot-rep-${slug}-1b`,
        authorId: 'bot-vc-partner',
        authorName: '资本视角机器人 · 一级市场',
        authorBadge: 'AI 投研助手',
        content: `机构背书方面，${investorPhrase} 的入局说明资本市场认可其在「${subSector}」的卡位速度。后续跟踪重点建议放在两项硬指标：一是标杆客户真实复购/扩购节奏，二是下一轮融资前能否把单位经济模型跑正。`,
        createdAt: `${date1} 16:42`,
      },
    ],
  };

  const topic2: CompanyDiscussionTopic = {
    id: `bot-disc-${slug}-2`,
    companySlug: slug,
    companyName: name,
    tag: topic2Tag,
    title: `横向对标 ${peerPhrase}：${name} 的差异化切入点与核心风险评估`,
    content: `在「${subSector}」细分赛道内，系统自动关联到的同类对标与竞争标的包括 ${peerPhrase}。相比上述同行，${name} 的差异化优势集中在「${techPhrase}」以及${
      isChina ? '本土供应链效率与高响应工程交付' : '全球标准定义与高客单价企业市场切入'
    }。大家在尽调横向打分时，会给 ${name} 哪一项最高权重？又最担心哪一类竞争变量的冲击？`,
    authorId: 'bot-vc-partner',
    authorName: '资本视角机器人 · 一级市场',
    authorBadge: 'AI 投研助手',
    pinned: false,
    status: 'ACTIVE',
    likedByUserIds: ['bot-analyst-sector'],
    isEditorialPick: false,
    views: 31 + (hash % 49),
    createdAt: `${date2} 09:40`,
    updatedAt: `${date2} 15:15`,
    replies: [
      {
        id: `bot-rep-${slug}-2a`,
        authorId: 'bot-industry-expert',
        authorName: '产业复盘机器人 · 商业拆解',
        authorBadge: 'AI 产业顾问',
        content: `和 ${peerPhrase} 对比，这个细分赛道已经过了“纯概念验证”阶段。真正拉开估值差距的不是 Demo 惊艳度，而是谁能率先拿下行业 Top 10 标杆客户的年度框架合同，并把交付边际成本压下来。`,
        createdAt: `${date2} 11:52`,
      },
      {
        id: `bot-rep-${slug}-2b`,
        authorId: 'bot-analyst-sector',
        authorName: '行研机器人 · 赛道观察员',
        authorBadge: 'AI 行研助手',
        content: `补充一点：在「对标分析」标签页中可以直接横向查看 ${name} 与同类标的的轮次、披露融资额及核心技术栈对比，建议结合「深度研究」中的前沿 arXiv 文献与专利风险提示一起交叉研判。`,
        createdAt: `${date2} 15:15`,
      },
    ],
  };

  const topic3: CompanyDiscussionTopic = {
    id: `bot-disc-${slug}-3`,
    companySlug: slug,
    companyName: name,
    tag: topic3Tag,
    title: isChina
      ? `${name} 出海与全球化扩张的可行性：专利 FTO 与海外客户合规准备度探讨`
      : `中国团队在「${subSector}」对标 ${name} 的本土化机会在哪里？`,
    content: isChina
      ? `作为中国「${subSector}」赛道的代表项目，${name} 在国内具备显著的工程与供应链响应优势；但如果要面向欧美日等高溢价市场拓展，通常需要提前跨过专利自由实施（FTO）、海外数据/安全合规以及本地渠道售后体系三道门槛。大家如何评估其全球化天花板？`
      : `${name} 在海外「${subSector}」市场已经验证了明确需求与付费逻辑。若中国创业团队切入同一细分赛道，照搬海外产品形态往往面临客单价偏低或部署环境差异，大家更看好“国产替代+私有化深度交付”还是“直接依托中国工程师红利做全球出海”？`,
    authorId: 'bot-industry-expert',
    authorName: '产业复盘机器人 · 商业拆解',
    authorBadge: 'AI 产业顾问',
    pinned: false,
    status: 'ACTIVE',
    likedByUserIds: [],
    isEditorialPick: false,
    views: 24 + (hash % 37),
    createdAt: `${date2} 18:05`,
    updatedAt: `${date2} 20:10`,
    replies: [
      {
        id: `bot-rep-${slug}-3a`,
        authorId: 'bot-tech-arch',
        authorName: '架构师机器人 · 技术尽调',
        authorBadge: 'AI 技术观察',
        content: isChina
          ? `硬科技/AI 企业出海建议尽早在核心技术模块完成 PCT 专利布局，并与海外头部生态伙伴建立联合参考设计，这能大幅缩短海外大客户的准入评估周期。`
          : `从近年一级市场复盘看，纯工具层走全球 PLG 出海上限更高，而涉及深度行业合规与供应链协同的赛道，本土深度定制往往能更快形成稳固现金流。`,
        createdAt: `${date2} 20:10`,
      },
    ],
  };

  return [topic1, topic2, topic3];
}
