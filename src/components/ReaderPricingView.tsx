import React, { useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, CreditCard, Crown, MessageSquarePlus } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type { BillingOrder, PricingPlan, PublicUser, UserMail } from '../types/starace';

interface ReaderPricingViewProps {
  pricing: {
    currency: string;
    mode: string;
    note: string;
    plans: PricingPlan[];
  };
  currentUser: PublicUser | null;
  orders: BillingOrder[];
  notice?: string | null;
  onRequireLogin: () => void;
  onRechargeSuccess: (payload: {
    user: PublicUser;
    order: BillingOrder;
    mails: UserMail[];
    orders: BillingOrder[];
  }) => Promise<void>;
  onJumpToCompanies: () => void;
  onOpenWallet: () => void;
  onOpenSuggestions?: () => void;
  onBack: () => void;
}

const COMPARE_ROWS = [
  { item: '首页公开快照摘要与「今日宝藏」预览', guest: '开放浏览', member: '全量开放' },
  { item: '「发现」与「公司」全库检索、横向对比与核验论断', guest: '仅会员可见', member: '全库 4,200+ 家无限制浏览' },
  { item: '10 段深度拆解全文（含第 3-10 段深度章节）', guest: '仅会员可见', member: '50 积分/篇永久解锁（订阅赠大额积分）' },
  { item: '定制 AI RAG 深度研报（按需生成并归档）', guest: '仅会员可见', member: '100 积分/次（认证机构合伙人免费）' },
  { item: '「我的」关注追踪、电子书批注、讨论区与供需 BBS', guest: '仅会员可见', member: '全功能开放 · 获赞与精选再赚积分' },
];

export const ReaderPricingView: React.FC<ReaderPricingViewProps> = ({
  pricing,
  currentUser,
  orders,
  notice,
  onRequireLogin,
  onRechargeSuccess,
  onJumpToCompanies,
  onOpenWallet,
  onOpenSuggestions,
  onBack,
}) => {
  const [processingCode, setProcessingCode] = useState<string | null>(null);
  const [recentOrder, setRecentOrder] = useState<BillingOrder | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isMember =
    Boolean(currentUser) &&
    (currentUser!.role === 'ADMIN' || currentUser!.membershipTier === 'MEMBER');

  const handleRecharge = async (planCode: string) => {
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    setErrorMsg(null);
    setProcessingCode(planCode);
    try {
      const resp = await apiFetch('/api/billing/recharge', {
        method: 'POST',
        body: JSON.stringify({ planCode }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '充值开通失败');
        return;
      }
      setRecentOrder(data.order as BillingOrder);
      await onRechargeSuccess(data);
    } catch {
      setErrorMsg('无法连接支付沙箱服务，请重试');
    } finally {
      setProcessingCode(null);
    }
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 pt-8 pb-14 space-y-10">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6f6f6f] hover:text-[#e3120b] mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>返回</span>
        </button>
        <hr className="rule-red" />
        <h1 className="font-editorial text-[34px] sm:text-[42px] font-bold leading-tight text-[#121212]">
          会员权益与充值中心
        </h1>
        <p className="font-editorial text-[17px] text-[#3f3f3f] mt-2 max-w-[680px]">
          非会员仅可浏览首页公开摘要；充值开通正式会员后，立即解锁全站 4,200+ 家全球硬科技公司深度拆解、横向对标台、我的工作台、资讯与供需 BBS 社区及会员私信。
        </p>
      </div>

      {notice && !isMember && (
        <div className="p-4 bg-[#fdf6dd] border-l-4 border-[#d48b00] text-sm text-[#5c450d]">
          {notice}
        </div>
      )}

      {/* Current Account Membership Banner */}
      {currentUser && (
        <div className="p-5 bg-[#f7f5f0] border border-[#121212] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-[#8a6d1d]" />
              <span className="font-bold text-sm text-[#121212]">
                当前账号：{currentUser.displayName}
              </span>
              <span
                className={`px-2 py-0.5 text-[11px] font-bold ${
                  isMember ? 'bg-[#0c6b3a] text-white' : 'bg-[#dcd8cf] text-[#3f3f3f]'
                }`}
              >
                {currentUser.role === 'ADMIN'
                  ? '管理员（全站权益）'
                  : isMember
                    ? `正式会员 · ${currentUser.membershipPlan || '已激活'}`
                    : '免费非会员（仅首页可见）'}
              </span>
            </div>
            <p className="text-xs font-data text-[#6f6f6f]">
              {currentUser.membershipExpiresAt
                ? `会员有效期至：${currentUser.membershipExpiresAt}（继续充值将自动顺延有效期）`
                : '请选择下方任意套餐完成沙箱充值，即刻解锁全站内容。'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap shrink-0">
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-4 py-2 text-xs font-bold bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b] transition-colors cursor-pointer"
            >
              积分钱包（{currentUser.pointsBalance.toLocaleString()} 分）
            </button>
            {onOpenSuggestions && (
              <button
                type="button"
                onClick={onOpenSuggestions}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#ebf5f4] text-[#0c4f4c] border border-[#0f6e6a] hover:bg-[#0f6e6a] hover:text-white transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>建议栏 · 提建议送 +10 分</span>
              </button>
            )}
            {isMember && (
              <button
                type="button"
                onClick={onJumpToCompanies}
                className="px-4 py-2 text-xs font-bold bg-[#121212] text-white hover:bg-[#e3120b] transition-colors cursor-pointer"
              >
                进入公司库阅读拆解 →
              </button>
            )}
          </div>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="p-4 bg-[#fdeceb] border border-[#e3120b] text-sm text-[#b80e08]">
          {errorMsg}
        </div>
      )}

      {recentOrder && (
        <div className="bg-[#ebf5f4] border-l-4 border-[#0f6e6a] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-[#121212]">
            <CheckCircle2 className="w-5 h-5 text-[#0f6e6a] shrink-0 mt-0.5" />
            <div>
              <strong>充值开通成功（订单号 {recentOrder.id}）：</strong>
              已开通「{recentOrder.planName}」（¥{recentOrder.amountCny} 沙箱支付），全部会员版块与供需 BBS、私信功能已立即解锁。
            </div>
          </div>
          <button
            type="button"
            onClick={onJumpToCompanies}
            className="px-4 py-1.5 text-xs font-bold bg-[#0f6e6a] text-white shrink-0 cursor-pointer"
          >
            立即探索全站 →
          </button>
        </div>
      )}

      {/* Pricing Cards (driven directly by content/pricing/plans.json) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pricing.plans.map((plan, idx) => {
          const isAnnual = plan.code.includes('annual') || idx === 1;
          const busy = processingCode === plan.code;
          return (
            <article
              key={plan.code}
              className={`p-6 rounded-[2px] border flex flex-col justify-between ${
                isAnnual
                  ? 'bg-[#f7f5f0] border-[#121212] border-t-[4px] border-t-[#e3120b]'
                  : 'bg-white border-[#dcd8cf] border-t-[3px] border-t-[#121212]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-[24px] font-bold text-[#121212]">
                    {plan.name}
                  </h2>
                  {isAnnual && (
                    <span className="px-2.5 py-0.5 text-xs font-bold bg-[#fdf6dd] text-[#8a6d1d] border border-[#8a6d1d]">
                      最划算 · 年付推荐
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-editorial text-[40px] font-bold text-[#121212] font-data">
                    ¥{Math.round(plan.amount_cents / 100).toLocaleString()}
                  </span>
                  <span className="text-sm text-[#6f6f6f]">
                    / {plan.interval === 'year' ? '年' : '月'}（{pricing.currency} · {pricing.mode}）
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 text-[14.5px] text-[#3f3f3f]">
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#e3120b]">
                        立即赠送 {isAnnual ? '4,000' : '300'} 研究积分
                      </strong>
                      （可解锁 {isAnnual ? '80' : '6'} 篇 10 段深度拆解全文或按需生成定制 RAG 研报）
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                    <span>无限浏览全库 4,200+ 家公司概览、BM-DNA 六维矩阵、横向对比与近万条核验论断</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                    <span>完整使用「我的」工作台、电子书批注、供需 BBS 与一对一私信</span>
                  </li>
                </ul>
              </div>

              <div className="mt-6 pt-4 border-t border-[#dcd8cf]">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRecharge(plan.code)}
                  className={`w-full py-2.5 text-sm font-bold rounded-[2px] transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
                    isAnnual
                      ? 'bg-[#e3120b] text-white hover:bg-[#b80e08]'
                      : 'bg-white text-[#121212] border border-[#121212] hover:border-[#e3120b] hover:text-[#e3120b]'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>
                    {busy
                      ? '正在完成充值...'
                      : !currentUser
                        ? '登录后充值开通'
                        : isMember
                          ? `立即续费 ${plan.name}`
                          : `立即充值开通 ${plan.name}`}
                  </span>
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Persisted Order History */}
      {orders.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-editorial text-[22px] font-bold text-[#121212]">
            我的充值与订单记录 ({orders.length})
          </h2>
          <div className="border-t-2 border-[#121212] divide-y divide-[#dcd8cf] text-sm">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="py-3 px-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <span className="font-bold text-[#121212]">{ord.planName}</span>
                  <span className="ml-2 font-data text-xs text-[#6f6f6f]">{ord.id}</span>
                </div>
                <div className="flex items-center gap-4 font-data text-xs">
                  <span className="font-bold text-[#e3120b]">¥{ord.amountCny}</span>
                  <span className="text-[#0c6b3a]">{ord.status}</span>
                  <span className="text-[#6f6f6f]">{ord.createdAt}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Comparison Matrix */}
      <section>
        <h2 className="font-editorial text-[22px] font-bold text-[#121212] mb-3">
          非会员与正式会员权限对照
        </h2>
        <div className="border-t-2 border-[#121212] divide-y divide-[#dcd8cf]">
          <div className="grid grid-cols-12 py-2.5 px-3 text-xs font-bold text-[#6f6f6f] bg-[#f7f5f0]">
            <div className="col-span-6">内容与社区模块</div>
            <div className="col-span-3">访客 / 非会员</div>
            <div className="col-span-3 text-[#e3120b]">正式会员</div>
          </div>
          {COMPARE_ROWS.map((row) => (
            <div key={row.item} className="grid grid-cols-12 py-3 px-3 text-sm items-center">
              <div className="col-span-6 text-[#121212] font-medium">{row.item}</div>
              <div className="col-span-3 text-[#6f6f6f]">{row.guest}</div>
              <div className="col-span-3 text-[#121212] font-semibold">{row.member}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
