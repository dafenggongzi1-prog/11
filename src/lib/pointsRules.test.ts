import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  calculateCheckinReward,
  computeAuthorBadge,
  DAILY_SUGGESTION_REWARD_LIMIT,
  evaluateSuggestionReward,
  hasUnlimitedDeepReportAccess,
  SUGGESTION_REWARD_POINTS,
  validateMemberSuggestionInput,
} from './pointsRules';
import { AuthAndCommunityStore } from '../../server/authStore';

test('calculateCheckinReward handles first checkin, idempotency, 7-day bonus, and streak reset', () => {
  const first = calculateCheckinReward(null, '2026-11-27', 0);
  assert.equal(first.alreadyCheckedIn, false);
  assert.equal(first.nextStreak, 1);
  assert.equal(first.pointsAwarded, 10);
  assert.equal(first.streakBonusTriggered, false);

  const dup = calculateCheckinReward('2026-11-27', '2026-11-27', 1);
  assert.equal(dup.alreadyCheckedIn, true);
  assert.equal(dup.pointsAwarded, 0);

  const day7 = calculateCheckinReward('2026-11-26', '2026-11-27', 6);
  assert.equal(day7.alreadyCheckedIn, false);
  assert.equal(day7.nextStreak, 7);
  assert.equal(day7.pointsAwarded, 40);
  assert.equal(day7.streakBonusTriggered, true);

  const broken = calculateCheckinReward('2026-11-20', '2026-11-27', 5);
  assert.equal(broken.nextStreak, 1);
  assert.equal(broken.pointsAwarded, 10);
  assert.equal(broken.streakBonusTriggered, false);
});

test('computeAuthorBadge and hasUnlimitedDeepReportAccess enforce role matrix rules', () => {
  assert.equal(
    computeAuthorBadge({
      role: 'ADMIN',
      membershipTier: 'MEMBER',
      personaType: 'ANALYST',
      verificationStatus: 'VERIFIED',
    }),
    '研究编辑部',
  );
  assert.equal(
    computeAuthorBadge({
      role: 'USER',
      membershipTier: 'MEMBER',
      personaType: 'INVESTOR',
      verificationStatus: 'VERIFIED',
    }),
    '认证投资人',
  );
  assert.equal(
    computeAuthorBadge({
      role: 'USER',
      membershipTier: 'MEMBER',
      personaType: 'FOUNDER',
      verificationStatus: 'PENDING',
    }),
    '正式会员',
  );
  assert.equal(
    computeAuthorBadge({
      role: 'USER',
      membershipTier: 'FREE',
      personaType: 'READER',
      verificationStatus: 'UNVERIFIED',
    }),
    '普通读者',
  );

  assert.equal(
    hasUnlimitedDeepReportAccess({
      role: 'ADMIN',
      personaType: 'ANALYST',
      verificationStatus: 'VERIFIED',
    }),
    true,
  );
  assert.equal(
    hasUnlimitedDeepReportAccess({
      role: 'USER',
      personaType: 'INSTITUTION',
      verificationStatus: 'VERIFIED',
    }),
    true,
  );
  assert.equal(
    hasUnlimitedDeepReportAccess({
      role: 'USER',
      personaType: 'INSTITUTION',
      verificationStatus: 'PENDING',
    }),
    false,
  );
  assert.equal(
    hasUnlimitedDeepReportAccess({
      role: 'USER',
      personaType: 'INVESTOR',
      verificationStatus: 'VERIFIED',
    }),
    false,
  );
});

test('validateMemberSuggestionInput and evaluateSuggestionReward enforce quality & daily cap', () => {
  const valid = validateMemberSuggestionInput({
    category: 'UX_TYPOGRAPHY',
    title: '希望增加对比表格导出',
    content: '看几家光芯片公司的参数时，如果能一键导出对比表会省很多时间。',
  });
  assert.equal(valid.category, 'UX_TYPOGRAPHY');
  assert.equal(valid.title, '希望增加对比表格导出');

  assert.throws(() =>
    validateMemberSuggestionInput({
      category: 'FEATURE',
      title: 'a',
      content: '建议内容写满八个字以上应该没问题',
    }),
  );
  assert.throws(() =>
    validateMemberSuggestionInput({
      category: 'FEATURE',
      title: '有效标题',
      content: '太短了',
    }),
  );
  assert.throws(() =>
    validateMemberSuggestionInput({
      category: 'FEATURE',
      title: '有效标题',
      content: 'aaaaaaaaaaaa',
    }),
  );

  const r0 = evaluateSuggestionReward(0);
  assert.equal(r0.eligible, true);
  assert.equal(r0.rewardPoints, SUGGESTION_REWARD_POINTS);
  assert.equal(r0.remainingRewardedToday, DAILY_SUGGESTION_REWARD_LIMIT - 1);

  const rMax = evaluateSuggestionReward(DAILY_SUGGESTION_REWARD_LIMIT);
  assert.equal(rMax.eligible, false);
  assert.equal(rMax.rewardPoints, 0);
  assert.equal(rMax.remainingRewardedToday, 0);
});

test('AuthAndCommunityStore enforces atomic deep-report unlock, invite rewards, upvotes, verification & suggestion +10 pts', () => {
  const tmpFile = path.join(os.tmpdir(), `starace-points-test-${Date.now()}.json`);
  try {
    const store = new AuthAndCommunityStore(tmpFile);
    store.seedDemoRoleMatrix('test-admin-pw', 'test-demo-pw');

    // 1. Deep report unlock charges 50 pts once, 0 pts on repeat
    const memberBefore = store.getUserById('usr-demo-member')!;
    const startBal = memberBefore.pointsBalance;
    const firstUnlock = store.unlockDeepReport('usr-demo-member', 'anthropic', 'Anthropic PBC');
    assert.equal(firstUnlock.alreadyUnlocked, false);
    assert.equal(firstUnlock.costPoints, 50);
    assert.equal(firstUnlock.user.pointsBalance, startBal - 50);

    const repeatUnlock = store.unlockDeepReport('usr-demo-member', 'anthropic', 'Anthropic PBC');
    assert.equal(repeatUnlock.alreadyUnlocked, true);
    assert.equal(repeatUnlock.costPoints, 0);
    assert.equal(repeatUnlock.user.pointsBalance, startBal - 50);

    // 2. Referral invite code credits referrer +80 and new user +40
    const invitedUser = store.registerMember({
      phone: '13900009999',
      password: 'test-user-pw',
      displayName: '受邀测试读者',
      inviteCode: memberBefore.inviteCode,
    });
    assert.equal(invitedUser.pointsBalance, 40);
    assert.equal(store.getUserById('usr-demo-member')!.pointsBalance, startBal - 50 + 80);

    // 3. Member suggestion awards +10 points immediately up to daily limit (3/day), then 0 pts while still recording
    const balBeforeSuggestion = invitedUser.pointsBalance;
    const s1 = store.submitMemberSuggestion(invitedUser.id, {
      category: 'DATA_COVERAGE',
      title: '建议补充日本量子计算项目',
      content: '希望公司库里增加更多日本和以色列早期半导体与光子芯片标的，方便做亚洲对标。',
    });
    assert.equal(s1.pointsAwarded, 10);
    assert.equal(s1.user.pointsBalance, balBeforeSuggestion + 10);
    assert.equal(s1.remainingRewardedToday, 2);
    assert.equal(s1.entry?.category, 'SUGGESTION_REWARD');
    assert.equal(s1.entry?.delta, 10);

    const s2 = store.submitMemberSuggestion(invitedUser.id, {
      category: 'UX_TYPOGRAPHY',
      title: '公司详情页对比卡片很清晰',
      content: '商业字体很锐利，如果深度研究卡片也能支持键盘快捷键切换就更顺手了。',
    });
    assert.equal(s2.pointsAwarded, 10);
    const s3 = store.submitMemberSuggestion(invitedUser.id, {
      category: 'FEATURE',
      title: '建议支持关注赛道周报汇总',
      content: '每周一早上在站内信里发一份已关注细分赛道的新融资汇总，对投资经理非常实用。',
    });
    assert.equal(s3.pointsAwarded, 10);
    assert.equal(s3.remainingRewardedToday, 0);

    // 4th suggestion on same day still succeeds and saves, with 0 extra points
    const s4 = store.submitMemberSuggestion(invitedUser.id, {
      category: 'OTHER',
      title: '顺便再提一条小建议',
      content: '第四条建议不拿积分也没关系，只要产品团队能看到并排期就好。',
    });
    assert.equal(s4.pointsAwarded, 0);
    assert.equal(s4.user.pointsBalance, balBeforeSuggestion + 30);

    const walletAfter = store.getWalletPayload(invitedUser.id);
    assert.equal(walletAfter.suggestions?.length, 4);
    assert.equal(walletAfter.suggestionRewardQuota?.rewardedToday, 3);

    // 4. Upvote awards +5 to author and blocks self-upvote / duplicate upvote
    const investorBefore = store.getUserById('usr-demo-investor')!.pointsBalance;
    const upvoted = store.upvoteAnnotation(memberBefore, 'ann-anthropic-1');
    assert.equal(upvoted.authorPointsAwarded, 5);
    assert.equal(store.getUserById('usr-demo-investor')!.pointsBalance, investorBefore + 5);
    assert.throws(() => store.upvoteAnnotation(memberBefore, 'ann-anthropic-1'));
    assert.throws(() =>
      store.upvoteAnnotation(store.getUserById('usr-demo-investor')!, 'ann-anthropic-1'),
    );

    // 5. Admin approval of pending verification awards +150 pts & updates badge
    const admin = store.getUserById('adm-inkstone')!;
    const expertBefore = store.getUserById('usr-demo-expert')!.pointsBalance;
    const reviewed = store.reviewVerification(admin, 'vreq-demo-expert-1', 'APPROVED', '核验通过');
    assert.equal(reviewed.pointsAwarded, 150);
    const expertAfter = store.getUserById('usr-demo-expert')!;
    assert.equal(expertAfter.verificationStatus, 'VERIFIED');
    assert.equal(expertAfter.pointsBalance, expertBefore + 150);
    assert.equal(store.toPublicUser(expertAfter).authorBadge, '认证产业专家');
  } finally {
    if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
  }
});
