import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CN_SELF_MEDIA_CHANNELS,
  ZERO2IPO_TOP50_INSTITUTIONS,
  matchZero2IpoInstitutions,
} from './cnZero2IpoRegistry';
import {
  mergeCnVcMediaCandidates,
  parseCnFundingAmountUsd,
  parseCnVcMediaItem,
  parseSelfMediaTextBatch,
} from './cnVcMediaParser';

test('ZERO2IPO_TOP50_INSTITUTIONS covers 50 Chinese VC & Angel institutions and 7 self-media channels', () => {
  assert.equal(ZERO2IPO_TOP50_INSTITUTIONS.length, 50);
  const ids = new Set(ZERO2IPO_TOP50_INSTITUTIONS.map((i) => i.id));
  assert.equal(ids.size, 50, 'All 50 Zero2IPO institution IDs must be unique');
  assert.ok(CN_SELF_MEDIA_CHANNELS.some((c) => c.channelType === 'WECHAT_OFFICIAL'));
  assert.ok(CN_SELF_MEDIA_CHANNELS.some((c) => c.channelType === 'WECHAT_SUBSCRIPTION'));
  assert.ok(CN_SELF_MEDIA_CHANNELS.some((c) => c.channelType === 'XIAOHONGSHU'));
  assert.ok(CN_SELF_MEDIA_CHANNELS.some((c) => c.channelType === 'WECHAT_CHANNELS'));
});

test('matchZero2IpoInstitutions aligns official names and WeChat account aliases accurately', () => {
  const matched = matchZero2IpoInstitutions(
    '中科创星、红杉汇与真格基金联合领投，险峰K2VC及奇绩创坛跟投',
  );
  const names = matched.map((m) => m.nameZh);
  assert.ok(names.includes('中科创星'));
  assert.ok(names.includes('红杉中国'));
  assert.ok(names.includes('真格基金'));
  assert.ok(names.includes('险峰长青'));
  assert.ok(names.includes('奇绩创坛'));
});

test('parseCnFundingAmountUsd converts RMB and USD financing strings cleanly', () => {
  assert.equal(parseCnFundingAmountUsd('完成2亿元Pre-A轮融资'), Math.round((200_000_000 / 7.2)));
  assert.equal(parseCnFundingAmountUsd('完成数千万元天使轮融资'), Math.round((30_000_000 / 7.2)));
  assert.equal(parseCnFundingAmountUsd('完成数千万美元天使轮融资'), 30_000_000);
  assert.equal(parseCnFundingAmountUsd('完成1000万元天使轮融资'), Math.round((10_000_000 / 7.2)));
});

test('parseCnVcMediaItem extracts Chinese VC & self-media startup deals and maps into 8x31 taxonomy', () => {
  const item1 = parseCnVcMediaItem({
    channelId: 'cn-zero2ipo-top10',
    channelType: 'WECHAT_OFFICIAL',
    mediaOutlet: '投资界',
    title: '中科创星天使轮项目「启明光子」完成超亿元Pre-A轮融资 - 讯石光通讯网',
    link: 'https://news.google.com/rss/articles/demo1',
    publishedAt: 'Wed, 25 Nov 2026 10:30:42 GMT',
  });
  assert.ok(item1);
  assert.equal(item1.name, '启明光子');
  assert.equal(item1.round, 'Pre-A');
  assert.ok(item1.zero2ipoMatched.includes('中科创星'));
  assert.equal(item1.announcedAt, '2026-11-25');
  assert.ok(item1.amountUsd > 10_000_000);

  const item2 = parseCnVcMediaItem({
    channelId: 'cn-zero2ipo-top10',
    channelType: 'WECHAT_OFFICIAL',
    mediaOutlet: '财联社',
    title: '年内第三轮融资！世界模型公司LiberAI完成数亿元Pre-A轮融资 真格基金、红杉中国等持续加码 - 财联社',
    link: 'https://news.google.com/rss/articles/demo2',
    publishedAt: 'Mon, 15 Jun 2026 07:00:00 GMT',
  });
  assert.ok(item2);
  assert.equal(item2.name, 'LiberAI');
  assert.ok(item2.zero2ipoMatched.includes('真格基金'));
  assert.ok(item2.zero2ipoMatched.includes('红杉中国'));
  assert.equal(item2.subSector, '多模态视频与视觉生成');

  const item3 = parseCnVcMediaItem({
    channelId: 'cn-vc-subscriptions',
    channelType: 'WECHAT_SUBSCRIPTION',
    mediaOutlet: '36氪',
    title: '融资数千万元，律动造物想让材料AI从实验室走进工厂',
    link: 'https://36kr.com/p/demo3',
    publishedAt: '2026-11-20',
  });
  assert.ok(item3);
  assert.equal(item3.name, '律动造物');
  assert.equal(item3.subSector, 'AI4S 物理仿真与新材料发现');
});

test('parseCnVcMediaItem strictly rejects A-share buybacks, fundraises, and daily roundups', () => {
  const noiseCases = [
    '投资界24h|小红书，投进DeepSeek；李佳琦半小时卖出2万亿Token - 投资界',
    '【立方基金通】武汉设立10亿泛半导体基金 - 大河财立方',
    '信宇人：以集中竞价交易方式回购公司股份比例达到总股本1%',
    '融资保证金比例降至80%明起施行 各证券公司已做好准备',
    '某顶级VC宣布完成20亿元人民币二期基金首关募资',
  ];
  for (const title of noiseCases) {
    const parsed = parseCnVcMediaItem({
      channelId: 'cn-vc-subscriptions',
      channelType: 'WECHAT_SUBSCRIPTION',
      mediaOutlet: '测试源',
      title,
      link: 'https://example.com/noise',
    });
    assert.equal(parsed, null, `Noise title should be rejected: ${title}`);
  }
});

test('parseSelfMediaTextBatch and mergeCnVcMediaCandidates pool co-investors across WeChat/XHS reports', () => {
  const batch = parseSelfMediaTextBatch(
    [
      '「星海图」完成数亿元Pre-A轮融资，高瓴创投领投，源码资本跟投（微信公众号官宣）',
      '「星海图」小红书创始人路演官宣：获真格基金与奇绩创坛天使加注',
    ].join('\n'),
    'XIAOHONGSHU',
    'https://www.xiaohongshu.com/explore/demo',
  );
  assert.equal(batch.length, 2);
  const merged = mergeCnVcMediaCandidates(batch);
  assert.equal(merged.entries.length, 1);
  assert.equal(merged.entries[0].name, '星海图');
  assert.ok(merged.entries[0].investors.includes('高瓴创投'));
  assert.ok(merged.entries[0].investors.includes('真格基金'));
  assert.ok(merged.entries[0].investors.includes('奇绩创坛'));
  assert.equal(merged.stats.zero2ipoBackedCount, 1);
});
