/**
 * Zero2IPO (清科) China Top 50 VC & Top Early-Stage / Angel Institutions Registry
 * + Chinese Self-Media Channel Matrix (WeChat Official Accounts, Subscription Accounts,
 * Xiaohongshu, WeChat Channels, and Direct Chinese VC RSS/DB feeds).
 */

export type Zero2IpoInstitutionCategory = 'TOP_VC' | 'TOP_ANGEL_EARLY' | 'CVC_HARDTECH';

export type Zero2IpoRankBand = 'Top 10' | 'Top 11-30' | 'Top 31-50' | 'Top Angel';

export type CnMediaChannelType =
  | 'WECHAT_OFFICIAL'
  | 'WECHAT_SUBSCRIPTION'
  | 'XIAOHONGSHU'
  | 'WECHAT_CHANNELS'
  | 'DIRECT_RSS_DB';

export interface Zero2IpoInstitution {
  id: string;
  nameZh: string;
  nameEn: string;
  aliases: string[];
  wechatOfficialAccount: string;
  category: Zero2IpoInstitutionCategory;
  rankBand: Zero2IpoRankBand;
  focusTracks: string[];
}

export interface CnSelfMediaChannelSpec {
  id: string;
  nameZh: string;
  nameEn: string;
  channelType: CnMediaChannelType;
  descriptionZh: string;
  targetPlatforms: string[];
  urlHint: string;
}

export const ZERO2IPO_TOP50_INSTITUTIONS: Zero2IpoInstitution[] = [
  // ---- Top 10 综合与硬科技 VC ----
  {
    id: 'scgc',
    nameZh: '深创投',
    nameEn: 'Shenzhen Capital Group (SCGC)',
    aliases: ['深创投', '深圳市创新投资集团', 'SCGC', '红土创新'],
    wechatOfficialAccount: '深创投',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['半导体芯片', '具身智能', '先进制造', '商业航天'],
  },
  {
    id: 'hongshan',
    nameZh: '红杉中国',
    nameEn: 'HongShan (Sequoia China)',
    aliases: ['红杉中国', '红杉资本中国', '红杉种子', '红杉汇', 'HongShan', '红杉'],
    wechatOfficialAccount: '红杉汇',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['AI基础设施', '具身智能', 'AI4S制药', '硬科技'],
  },
  {
    id: 'fortune-vc',
    nameZh: '达晨财智',
    nameEn: 'Fortune Venture Capital',
    aliases: ['达晨财智', '达晨创投', '达晨'],
    wechatOfficialAccount: '达晨财智',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['半导体设备', '工业机器人', '商业航天', '新材料'],
  },
  {
    id: 'addor',
    nameZh: '毅达资本',
    nameEn: 'Addor Capital',
    aliases: ['毅达资本', '江苏高科技投资集团', '毅达'],
    wechatOfficialAccount: '毅达资本',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['超导与能源', '芯片半导体', '高端装备', '生物医药'],
  },
  {
    id: 'legend-capital',
    nameZh: '君联资本',
    nameEn: 'Legend Capital',
    aliases: ['君联资本', 'Legend Capital'],
    wechatOfficialAccount: '君联资本',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['光互联芯片', 'AI医疗', '智能制造', '企业服务'],
  },
  {
    id: 'matrix-cn',
    nameZh: '经纬创投',
    nameEn: 'Matrix Partners China',
    aliases: ['经纬创投', '经纬中国', 'Matrix China', '经纬'],
    wechatOfficialAccount: '经纬创投',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['具身智能', '世界模型', '新能源', '商业航天'],
  },
  {
    id: 'gl-ventures',
    nameZh: '高瓴创投',
    nameEn: 'GL Ventures (Hillhouse)',
    aliases: ['高瓴创投', '高瓴资本', '高瓴', 'GL Ventures', 'Hillhouse'],
    wechatOfficialAccount: '高瓴创投',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['AI4S创新药', '具身智能', '基础模型', '新能源'],
  },
  {
    id: 'qiming',
    nameZh: '启明创投',
    nameEn: 'Qiming Venture Partners',
    aliases: ['启明创投', 'Qiming'],
    wechatOfficialAccount: '启明创投',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['创新药与器械', 'AI芯片', '机器人', 'AI基础设施'],
  },
  {
    id: 'idg',
    nameZh: 'IDG资本',
    nameEn: 'IDG Capital',
    aliases: ['IDG资本', 'IDG Capital', 'IDG'],
    wechatOfficialAccount: 'IDG资本',
    category: 'TOP_VC',
    rankBand: 'Top 10',
    focusTracks: ['AI芯片', 'AI软件', '精密硬件', '新能源'],
  },
  {
    id: 'cas-star',
    nameZh: '中科创星',
    nameEn: 'CAS Star',
    aliases: ['中科创星', '西科控股', '硬科技冠军企业'],
    wechatOfficialAccount: '中科创星',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top 10',
    focusTracks: ['光子芯片', '商业航天', '可控核聚变', '量子计算'],
  },

  // ---- Top 11-30 头部 VC 与科技主力 ----
  {
    id: 'source-code',
    nameZh: '源码资本',
    nameEn: 'Source Code Capital',
    aliases: ['源码资本', '源码一粟', 'Source Code'],
    wechatOfficialAccount: '源码资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['具身智能', 'AI Agent', '基础模型', '智能制造'],
  },
  {
    id: '5y-capital',
    nameZh: '五源资本',
    nameEn: '5Y Capital',
    aliases: ['五源资本', '晨兴资本', '5Y Capital'],
    wechatOfficialAccount: '五源资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['AI基础模型', '机器人', '半导体', '开发者工具'],
  },
  {
    id: 'shunwei',
    nameZh: '顺为资本',
    nameEn: 'Shunwei Capital',
    aliases: ['顺为资本', 'Shunwei', '顺为'],
    wechatOfficialAccount: '顺为资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['具身机器人', '端侧AI硬件', '智能制造', '新能源'],
  },
  {
    id: 'gaorong',
    nameZh: '高榕创投',
    nameEn: 'Gaorong Ventures',
    aliases: ['高榕创投', '高榕资本', 'Gaorong'],
    wechatOfficialAccount: '高榕创投',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['基础模型', '端侧AI', '机器人', '企业AI'],
  },
  {
    id: 'lanchi',
    nameZh: '蓝驰创投',
    nameEn: 'Lanchi Ventures',
    aliases: ['蓝驰创投', '蓝驰中国', 'Lanchi'],
    wechatOfficialAccount: '蓝驰创投',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['具身智能', 'AI Infra', '半导体', '医疗科技'],
  },
  {
    id: 'ggv-granite',
    nameZh: '纪源资本',
    nameEn: 'Granite Asia (GGV)',
    aliases: ['纪源资本', 'GGV纪源资本', 'Granite Asia', 'GGV'],
    wechatOfficialAccount: '纪源资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['企业软件', 'AI工具', '跨境硬件', '金融科技'],
  },
  {
    id: 'oriental-fortune',
    nameZh: '东方富海',
    nameEn: 'Oriental Fortune Capital',
    aliases: ['东方富海', 'OFC'],
    wechatOfficialAccount: '东方富海',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['半导体材料', '新能源', '生物医药', '先进制造'],
  },
  {
    id: 'cowin',
    nameZh: '同创伟业',
    nameEn: 'Co-Win Ventures',
    aliases: ['同创伟业'],
    wechatOfficialAccount: '同创伟业',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['硬科技', '半导体', '新材料', '医疗健康'],
  },
  {
    id: 'green-pine',
    nameZh: '松禾资本',
    nameEn: 'Green Pine Capital',
    aliases: ['松禾资本'],
    wechatOfficialAccount: '松禾资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['合成生物', '量子计算', '精准医疗', '新材料'],
  },
  {
    id: 'oriza-seed',
    nameZh: '元禾原点',
    nameEn: 'Oriza Seed',
    aliases: ['元禾原点', '元禾控股', '元禾重元'],
    wechatOfficialAccount: '元禾原点',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['半导体芯片', '生物医药', '工业机器人', 'AI4S'],
  },
  {
    id: 'walden',
    nameZh: '华登国际',
    nameEn: 'Walden International',
    aliases: ['华登国际', '临芯投资', 'Walden'],
    wechatOfficialAccount: '华登国际',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['半导体芯片', 'EDA工具', '传感器', '先进封装'],
  },
  {
    id: 'cornerstone',
    nameZh: '基石资本',
    nameEn: 'Cornerstone Capital',
    aliases: ['基石资本'],
    wechatOfficialAccount: '基石资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['光电芯片', '先进制造', '医疗器械', '新能源'],
  },
  {
    id: 'cicc-capital',
    nameZh: '中金资本',
    nameEn: 'CICC Capital',
    aliases: ['中金资本', '中金启元', 'CICC Capital'],
    wechatOfficialAccount: '中金资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['芯片半导体', '商业航天', '核聚变', '具身智能'],
  },
  {
    id: 'sdic-venture',
    nameZh: '国投创业',
    nameEn: 'SDIC Venture Capital',
    aliases: ['国投创业', '国投招商'],
    wechatOfficialAccount: '国投创业',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['国产替代芯片', '生物制造', '先进制造', '新能源'],
  },
  {
    id: 'sinovation',
    nameZh: '创新工场',
    nameEn: 'Sinovation Ventures',
    aliases: ['创新工场', 'Sinovation'],
    wechatOfficialAccount: '创新工场',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['AI基础设施', 'AI应用', '具身机器人', '自动化'],
  },
  {
    id: 'vertex-cn',
    nameZh: '祥峰投资',
    nameEn: 'Vertex Ventures China',
    aliases: ['祥峰投资', '祥峰中国', 'Vertex China'],
    wechatOfficialAccount: '祥峰投资中国',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['芯片半导体', 'AI4S', '商业航天', '能源科技'],
  },
  {
    id: 'joy-capital',
    nameZh: '愉悦资本',
    nameEn: 'Joy Capital',
    aliases: ['愉悦资本'],
    wechatOfficialAccount: '愉悦资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['智能出行', '具身智能', 'AI应用', '新能源'],
  },
  {
    id: 'yunqi',
    nameZh: '云启资本',
    nameEn: 'Yunqi Partners',
    aliases: ['云启资本', '云启'],
    wechatOfficialAccount: '云启资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['脑机接口', '具身机器人', 'AI基础设施', '工业AI'],
  },
  {
    id: 'glory-ventures',
    nameZh: '耀途资本',
    nameEn: 'Glory Ventures',
    aliases: ['耀途资本'],
    wechatOfficialAccount: '耀途资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['端侧芯片', '光通信', '自动驾驶', '具身智能'],
  },
  {
    id: 'meridian',
    nameZh: '华映资本',
    nameEn: 'Meridian Capital China',
    aliases: ['华映资本'],
    wechatOfficialAccount: '华映资本',
    category: 'TOP_VC',
    rankBand: 'Top 11-30',
    focusTracks: ['AI应用', '合成生物', '智能硬件', '企业服务'],
  },

  // ---- Top 天使与早期标杆机构 ----
  {
    id: 'miracleplus',
    nameZh: '奇绩创坛',
    nameEn: 'MiraclePlus',
    aliases: ['奇绩创坛', '陆奇', 'MiraclePlus'],
    wechatOfficialAccount: '奇绩创坛',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['AI Agent', '具身智能', 'AI4S', '端侧硬件'],
  },
  {
    id: 'zhenfund',
    nameZh: '真格基金',
    nameEn: 'ZhenFund',
    aliases: ['真格基金', 'ZhenFund', '真格'],
    wechatOfficialAccount: '真格基金',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['世界模型', 'AI应用', '开发者工具', '具身智能'],
  },
  {
    id: 'legend-star',
    nameZh: '联想之星',
    nameEn: 'Legend Star',
    aliases: ['联想之星', 'Legend Star'],
    wechatOfficialAccount: '联想之星',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['量子计算', 'AI芯片', '医疗科技', '机器人'],
  },
  {
    id: 'innoangel',
    nameZh: '英诺天使基金',
    nameEn: 'Innoangel Fund',
    aliases: ['英诺天使基金', '英诺天使', '英诺科创'],
    wechatOfficialAccount: '英诺天使基金',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['具身智能', '商业航天', '新能源', 'AI硬件'],
  },
  {
    id: 'k2vc',
    nameZh: '险峰长青',
    nameEn: 'K2VC',
    aliases: ['险峰长青', '险峰K2VC', '险峰旗云', '险峰'],
    wechatOfficialAccount: '险峰K2VC',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['AI Agent', '智能硬件', '机器人', '先进制造'],
  },
  {
    id: 'plum-ventures',
    nameZh: '梅花创投',
    nameEn: 'Plum Ventures',
    aliases: ['梅花创投', '梅花天使'],
    wechatOfficialAccount: '梅花创投',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['商业航天', '具身机器人', '合成生物', 'AI应用'],
  },
  {
    id: 'linear',
    nameZh: '线性资本',
    nameEn: 'Linear Capital',
    aliases: ['线性资本', 'Linear Capital'],
    wechatOfficialAccount: '线性资本',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['AI基础设施', '具身大脑', '数据底座', '前沿科技'],
  },
  {
    id: 'future-capital',
    nameZh: '明势创投',
    nameEn: 'Future Capital',
    aliases: ['明势创投', '明势资本', 'Future Capital'],
    wechatOfficialAccount: '明势创投',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['具身机器人', 'AI芯片', '智能制造', '工业软件'],
  },
  {
    id: 'freesvc',
    nameZh: '峰瑞资本',
    nameEn: 'FreeS Fund',
    aliases: ['峰瑞资本', 'FreeS'],
    wechatOfficialAccount: '峰瑞资本',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['合成生物', 'AI4S新材料', '半导体', '医疗创新'],
  },
  {
    id: 'tusstar',
    nameZh: '启迪之星',
    nameEn: 'TusStar',
    aliases: ['启迪之星', '启迪创投'],
    wechatOfficialAccount: '启迪之星',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['清华系硬科技', '半导体', '核聚变', '机器人'],
  },
  {
    id: 'next-capital',
    nameZh: '嘉程资本',
    nameEn: 'Next Capital',
    aliases: ['嘉程资本'],
    wechatOfficialAccount: '嘉程资本',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['AI软件', 'Agent工具', '硬科技天使', '出海AI'],
  },
  {
    id: 'alpha-startups',
    nameZh: '阿尔法公社',
    nameEn: 'Alpha Startups',
    aliases: ['阿尔法公社'],
    wechatOfficialAccount: '阿尔法公社',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['AI基础设施', '开发者工具', '网络安全', 'AI应用'],
  },
  {
    id: 'jinqiu',
    nameZh: '锦秋基金',
    nameEn: 'Jinqiu Fund',
    aliases: ['锦秋基金'],
    wechatOfficialAccount: '锦秋基金',
    category: 'TOP_ANGEL_EARLY',
    rankBand: 'Top Angel',
    focusTracks: ['具身智能', 'AI模型与应用', '端侧AI', '机器人部件'],
  },

  // ---- Top 31-50 与头部产业 CVC ----
  {
    id: 'tencent-inv',
    nameZh: '腾讯投资',
    nameEn: 'Tencent Investment',
    aliases: ['腾讯投资', '腾讯战投', '腾讯'],
    wechatOfficialAccount: '腾讯投资',
    category: 'CVC_HARDTECH',
    rankBand: 'Top 31-50',
    focusTracks: ['AI基础模型', '具身智能', 'Agent应用', '芯片'],
  },
  {
    id: 'baidu-ventures',
    nameZh: '百度风投',
    nameEn: 'Baidu Ventures (BV)',
    aliases: ['百度风投', 'BV百度风投', 'Baidu Ventures'],
    wechatOfficialAccount: 'BV百度风投',
    category: 'CVC_HARDTECH',
    rankBand: 'Top 31-50',
    focusTracks: ['AI芯片', '具身智能', 'AI4S', '自动驾驶'],
  },
  {
    id: 'lenovo-capital',
    nameZh: '联想创投',
    nameEn: 'Lenovo Capital (LCIG)',
    aliases: ['联想创投', '联想创新'],
    wechatOfficialAccount: '联想创投',
    category: 'CVC_HARDTECH',
    rankBand: 'Top 31-50',
    focusTracks: ['AI算力芯片', '具身机器人', '端侧AI', '工业软件'],
  },
  {
    id: 'cm-venture',
    nameZh: '招商局创投',
    nameEn: 'China Merchants Venture',
    aliases: ['招商局创投', '招商致远', '招银国际'],
    wechatOfficialAccount: '招商局创投',
    category: 'CVC_HARDTECH',
    rankBand: 'Top 31-50',
    focusTracks: ['物流机器人', '先进制造', '新能源', '人工智能'],
  },
  {
    id: 'cathay',
    nameZh: '凯辉基金',
    nameEn: 'Cathay Innovation',
    aliases: ['凯辉基金', 'Cathay Innovation'],
    wechatOfficialAccount: '凯辉基金',
    category: 'TOP_VC',
    rankBand: 'Top 31-50',
    focusTracks: ['新能源', '医疗健康', 'AI企业软件', '硬科技'],
  },
  {
    id: 'puhua',
    nameZh: '普华资本',
    nameEn: 'Puhua Capital',
    aliases: ['普华资本'],
    wechatOfficialAccount: '普华资本',
    category: 'TOP_VC',
    rankBand: 'Top 31-50',
    focusTracks: ['硬科技', '医疗器械', '新能源', '新材料'],
  },
  {
    id: 'yinxinggu',
    nameZh: '银杏谷资本',
    nameEn: 'Yinxinggu Capital',
    aliases: ['银杏谷资本'],
    wechatOfficialAccount: '银杏谷资本',
    category: 'TOP_VC',
    rankBand: 'Top 31-50',
    focusTracks: ['AI算力', '具身智能', '智能制造', '企业软件'],
  },
];

export const CN_SELF_MEDIA_CHANNELS: CnSelfMediaChannelSpec[] = [
  {
    id: 'cn-zero2ipo-top10',
    nameZh: '清科 Top 10 头部 VC 官微 / 公众号矩阵',
    nameEn: 'Zero2IPO Top 10 VC Official WeChat & Press',
    channelType: 'WECHAT_OFFICIAL',
    descriptionZh:
      '追踪深创投、红杉汇、达晨财智、毅达资本、君联资本、经纬创投、高瓴创投、启明创投、IDG资本、中科创星官方融资官宣与投后推送。',
    targetPlatforms: ['微信公众号', '投资界(清科)', '财联社'],
    urlHint: 'news.google.com/rss (Zero2IPO Top 10)',
  },
  {
    id: 'cn-zero2ipo-top30',
    nameZh: '清科 Top 11–50 硬科技与产业 CVC 官微矩阵',
    nameEn: 'Zero2IPO Top 11-50 Hard-Tech & CVC Official Feeds',
    channelType: 'WECHAT_OFFICIAL',
    descriptionZh:
      '覆盖源码资本、五源资本、顺为资本、高榕创投、蓝驰创投、云启资本、耀途资本、松禾、元禾原点、腾讯投资、百度风投、联想创投等。',
    targetPlatforms: ['微信公众号', '机构官微', '36氪/硬氪'],
    urlHint: 'news.google.com/rss (Zero2IPO Top 11-50)',
  },
  {
    id: 'cn-zero2ipo-angel',
    nameZh: '清科顶级天使与早期机构公众号 / 订阅号矩阵',
    nameEn: 'Zero2IPO Top Angel & Early-Stage WeChat Matrix',
    channelType: 'WECHAT_OFFICIAL',
    descriptionZh:
      '专门捕获奇绩创坛、真格基金、联想之星、英诺天使、险峰K2VC、梅花创投、线性资本、明势创投、峰瑞资本、锦秋基金等种子/天使/Pre-A 轮项目。',
    targetPlatforms: ['微信公众号', '订阅号', '奇绩路演'],
    urlHint: 'news.google.com/rss (Zero2IPO Top Angels)',
  },
  {
    id: 'cn-vc-subscriptions',
    nameZh: '投融资核心订阅号与创投快讯（36氪/硬氪/投资界/量子位）',
    nameEn: 'China VC Subscription Media (36Kr / PEdaily / QbitAI)',
    channelType: 'WECHAT_SUBSCRIPTION',
    descriptionZh:
      '直连 36氪 RSS、36氪快讯、量子位 RSS、清科投资界数据页及投融资垂直订阅号（暗涌/硬氪/晚点/动脉网/甲子光年）实时同步首发融资。',
    targetPlatforms: ['36氪RSS', '投资界(清科)', '量子位RSS', '订阅号聚合'],
    urlHint: '36kr.com/feed + zdb.pedaily.cn + qbitai.com/feed',
  },
  {
    id: 'cn-xiaohongshu-vc',
    nameZh: '小红书创投 / 早期创始人 / 天使投资人自媒体通道',
    nameEn: 'Xiaohongshu Founder & Angel Self-Media Channel',
    channelType: 'XIAOHONGSHU',
    descriptionZh:
      '针对小红书登录墙失效问题，采用索引聚合 + 创始人融资官宣/硬件原型爆款关键词追踪 + 人工链接直录双轨机制。',
    targetPlatforms: ['小红书索引聚合', '创始人笔记直录'],
    urlHint: 'Indexed Xiaohongshu VC/Startup syndication',
  },
  {
    id: 'cn-wechat-channels',
    nameZh: '微信视频号（Demo Day / 融资路演 / 机构官宣）通道',
    nameEn: 'WeChat Channels Demo Day & Founder Pitch Channel',
    channelType: 'WECHAT_CHANNELS',
    descriptionZh:
      '覆盖微信视频号路演回放、奇绩创坛/真格/中科创星 Demo Day 宣发与硬科技创始人视频号融资动态。',
    targetPlatforms: ['微信视频号聚合', 'Demo Day 路演'],
    urlHint: 'Indexed WeChat Channels / Demo Day syndication',
  },
  {
    id: 'cn-hardtech-frontier',
    nameZh: '中国前沿硬科技早期融资专场（芯片/具身/AI4S/脑机/量子）',
    nameEn: 'China Frontier Hard-Tech Early Deal Stream',
    channelType: 'DIRECT_RSS_DB',
    descriptionZh:
      '定向扫描具身智能、灵巧手、端侧/光芯片、AI创新药、自主实验室、脑机接口、可控核聚变与量子计算最新中国天使/Pre-A 轮融资。',
    targetPlatforms: ['硬科技垂直媒体', '清科投资界', '公众号同步'],
    urlHint: 'news.google.com/rss (China Hard-Tech Early)',
  },
];

/**
 * Matches all Zero2IPO Top 50 Chinese VC & Angel institutions mentioned in a Chinese text snippet.
 */
export function matchZero2IpoInstitutions(text: string): Zero2IpoInstitution[] {
  if (!text) return [];
  const matched: Zero2IpoInstitution[] = [];
  const seen = new Set<string>();
  const lower = text.toLowerCase();

  for (const inst of ZERO2IPO_TOP50_INSTITUTIONS) {
    if (seen.has(inst.id)) continue;
    const hit = inst.aliases.some((alias) => {
      if (/^[a-z0-9\s]+$/i.test(alias)) {
        // ASCII alias: require word boundaries to avoid false substring hits
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
      }
      return lower.includes(alias.toLowerCase());
    });
    if (hit) {
      seen.add(inst.id);
      matched.push(inst);
    }
  }
  return matched;
}
