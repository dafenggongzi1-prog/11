import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canTransitionOrderStage,
  sanitizePlainText,
  validateAndSanitizePartnerProfile,
  validateClientOrderInput,
  validatePartnerOrderSyncInput,
  validateSafePublicUrl,
} from './partnerEcosystem';

test('sanitizePlainText removes script/style blocks and HTML tags cleanly', () => {
  const dirty = '<script>alert(1)</script><b>科创律所</b> <img src=x onerror=alert(2)> 专注硬科技';
  const cleaned = sanitizePlainText(dirty, 200);
  assert.equal(cleaned, '科创律所 专注硬科技');
  assert.equal(cleaned.includes('<'), false);
});

test('validateSafePublicUrl accepts https URLs and rejects javascript:, localhost, and RFC1918 hosts', () => {
  const ok = validateSafePublicUrl('https://partner.example.com/services');
  assert.equal(ok.ok, true);

  const jsUrl = validateSafePublicUrl('javascript:alert(1)');
  assert.equal(jsUrl.ok, false);

  const localUrl = validateSafePublicUrl('http://127.0.0.1:8080/internal');
  assert.equal(localUrl.ok, false);

  const rfc1918 = validateSafePublicUrl('http://192.168.1.25/admin');
  assert.equal(rfc1918.ok, false);
});

test('validateAndSanitizePartnerProfile sanitizes structured partner content and rejects invalid schemas', () => {
  const valid = validateAndSanitizePartnerProfile({
    tagline: '专注硬科技跨境融资与合规交割',
    summary: '<script>x()</script>长期服务 AI、半导体与机器人企业完成美元及人民币融资架构与知识产权风控。',
    serviceRegions: ['上海', '北京', '新加坡'],
    serviceOfferings: [
      {
        title: '美元/人民币股权融资全流程法律顾问',
        description: '覆盖 TS 谈判、SPA/SHA 起草与交割风控。',
        deliverable: '全套中英文交割文件包',
        typicalCycle: '3-6 周',
        feeModel: '固定费率 + 交割里程碑',
      },
    ],
    serviceOutcomes: [
      {
        metricLabel: '平均交割提速',
        metricValue: '35%',
        benchmarkNote: '相比行业平均 8 周交割周期',
      },
    ],
    processStages: [
      { step: 1, title: '需求研判与架构诊断', sla: 'T+1 工作日', description: '明确股权与合规边界' },
      { step: 2, title: '协议起草与交割闭环', sla: 'T+15 工作日', description: '推动多方签署与资金入账' },
    ],
    caseStudies: [
      {
        title: '某具身智能企业 B 轮 6,000 万美元跨境交割',
        clientSector: '具身智能与机器人',
        challenge: '涉及双币种主体与海外专利授权',
        execution: '18 天完成红筹重组与领投方条款对齐',
        verifiedResult: '如期完成全部资金交割且零合规保留项',
        year: '2025',
      },
    ],
    websiteUrl: 'https://law.example.org',
    contactEmail: 'deal@law.example.org',
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.profile.summary.includes('script'), false);
    assert.equal(valid.profile.serviceOfferings.length, 1);
    assert.equal(valid.profile.processStages[0].step, 1);
  }

  const invalid = validateAndSanitizePartnerProfile({
    tagline: '短',
    summary: '太短',
  });
  assert.equal(invalid.ok, false);
});

test('canTransitionOrderStage enforces forward SaaS progression and blocks skipping or rollback', () => {
  assert.equal(canTransitionOrderStage('SUBMITTED', 'ACCEPTED').ok, true);
  assert.equal(canTransitionOrderStage('ACCEPTED', 'IN_PROGRESS').ok, true);
  assert.equal(canTransitionOrderStage('IN_PROGRESS', 'IN_PROGRESS').ok, true);
  assert.equal(canTransitionOrderStage('IN_PROGRESS', 'DELIVERED').ok, true);
  assert.equal(canTransitionOrderStage('DELIVERED', 'COMPLETED').ok, true);

  assert.equal(canTransitionOrderStage('SUBMITTED', 'COMPLETED').ok, false);
  assert.equal(canTransitionOrderStage('DELIVERED', 'ACCEPTED').ok, false);
  assert.equal(canTransitionOrderStage('COMPLETED', 'IN_PROGRESS').ok, false);
});

test('validateClientOrderInput and validatePartnerOrderSyncInput validate required fields', () => {
  const orderOk = validateClientOrderInput({
    partnerId: 'partner-legal-junze',
    clientName: '林致远',
    clientCompany: '星矩具身科技',
    clientContact: 'lin@starbot.example.com',
    budgetRange: '15-30 万 RMB',
    requirementBrief: '计划 60 天内完成 A+ 轮美元与人民币双币种交割，需要同步梳理开源算法专利合规。',
  });
  assert.equal(orderOk.ok, true);

  const syncOk = validatePartnerOrderSyncInput({
    stage: 'IN_PROGRESS',
    progressPct: 60,
    milestoneTitle: '完成 TS 条款审查与架构清单',
    detail: '已完成核心条款修订并提交领投方律所复核。',
    deliverableNote: 'SPA-Redline-v2.docx',
  });
  assert.equal(syncOk.ok, true);

  const syncBadPct = validatePartnerOrderSyncInput({
    stage: 'IN_PROGRESS',
    progressPct: 140,
    milestoneTitle: '异常进度',
    detail: '超出范围的百分比应被拒绝',
  });
  assert.equal(syncBadPct.ok, false);
});
