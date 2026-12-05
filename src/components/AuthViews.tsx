import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck, UserPlus } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';
import type { BillingOrder, PublicUser, UserAlertRule, UserMail } from '../types/starace';

export interface AuthSuccessPayload {
  token: string;
  user: PublicUser;
  mails: UserMail[];
  alertRules: UserAlertRule[];
  orders: BillingOrder[];
}

interface AuthViewProps {
  mode: 'login' | 'register';
  hasAdminConfigured: boolean;
  notice?: string | null;
  onSwitchMode: (mode: 'login' | 'register') => void;
  onAuthSuccess: (payload: AuthSuccessPayload) => void;
  onBackHome: () => void;
}

export const AuthViews: React.FC<AuthViewProps> = ({
  mode,
  hasAdminConfigured,
  notice,
  onSwitchMode,
  onAuthSuccess,
  onBackHome,
}) => {
  const [loginSubTab, setLoginSubTab] = useState<'member' | 'adminClaim'>('member');

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regPhone, setRegPhone] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regInviteCode, setRegInviteCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');

  // First-run Admin Claim state (only shown when no admin is configured yet)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('Inkstone 管理员');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const resp = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password: loginPassword }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '账号或密码不正确');
        return;
      }
      onAuthSuccess(data as AuthSuccessPayload);
    } catch {
      setErrorMsg('无法连接登录服务，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (regPassword !== regConfirm) {
      setErrorMsg('两次输入的密码不一致');
      return;
    }
    setSubmitting(true);
    try {
      const resp = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          phone: regPhone,
          displayName: regDisplayName || undefined,
          email: regEmail || undefined,
          inviteCode: regInviteCode.trim() || undefined,
          password: regPassword,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '注册失败');
        return;
      }
      onAuthSuccess(data as AuthSuccessPayload);
    } catch {
      setErrorMsg('无法连接注册服务，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const resp = await apiFetch('/api/auth/claim-admin', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail,
          displayName: adminName,
          password: adminPassword,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErrorMsg(data.error || '初始化管理员失败');
        return;
      }
      onAuthSuccess(data as AuthSuccessPayload);
    } catch {
      setErrorMsg('无法连接服务，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 pt-8 pb-16">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3f3f3f] hover:text-[#e3120b] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>返回首页</span>
      </button>

      {notice && (
        <div
          role="status"
          className="mb-6 bg-[#f7f5f0] border-l-4 border-[#e3120b] px-5 py-3.5 text-sm text-[#121212]"
        >
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#121212] bg-white">
        {/* Left Editorial Masthead Panel */}
        <aside className="lg:col-span-5 bg-[#f7f5f0] border-b lg:border-b-0 lg:border-r border-[#dcd8cf] p-7 sm:p-8 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <hr className="rule-red" />
            <h1 className="font-editorial text-[30px] sm:text-[34px] font-bold leading-tight text-[#121212]">
              {mode === 'login' ? '登录 Starter Race' : '注册读者账号'}
            </h1>
            <p className="font-editorial text-[15.5px] text-[#3f3f3f] leading-relaxed">
              非会员可浏览首页公开摘要与今日宝藏；开通正式会员后，立即解锁全球 4,200+ 家硬科技公司深度拆解、横向对标台、券商与科学文献库、资讯与供需 BBS 社区。
            </p>
          </div>

          <div className="space-y-3 border-t border-[#dcd8cf] pt-5 text-[13.5px] text-[#3f3f3f]">
            <p className="text-xs font-bold uppercase tracking-wider text-[#121212]">
              正式会员解锁权益
            </p>
            <ul className="space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                <span>全球中美欧日韩以 4,200+ 家融资公司拆解与近万条原文核验论断</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                <span>「我的」关注追踪、站内信与自定义动态信号预警</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0c6b3a] shrink-0 mt-0.5" />
                <span>供需 BBS 社区发帖、楼层回复与会员一对一私信</span>
              </li>
            </ul>
          </div>
        </aside>

        {/* Right Interactive Form */}
        <section className="lg:col-span-7 p-7 sm:p-9 space-y-6">
          {/* Primary Mode Switcher */}
          <div className="flex items-center gap-6 border-b border-[#dcd8cf]">
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setLoginSubTab('member');
                onSwitchMode('login');
              }}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'login' && loginSubTab === 'member'
                  ? 'border-[#e3120b] text-[#121212]'
                  : 'border-transparent text-[#6f6f6f] hover:text-[#121212]'
              }`}
            >
              账号登录
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                onSwitchMode('register');
              }}
              className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'border-[#e3120b] text-[#121212]'
                  : 'border-transparent text-[#6f6f6f] hover:text-[#121212]'
              }`}
            >
              注册新账号
            </button>
            {!hasAdminConfigured && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  onSwitchMode('login');
                  setLoginSubTab('adminClaim');
                }}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${
                  mode === 'login' && loginSubTab === 'adminClaim'
                    ? 'border-[#131327] text-[#131327]'
                    : 'border-transparent text-[#0f6e6a] hover:text-[#121212]'
                }`}
              >
                首次管理员初始化
              </button>
            )}
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 bg-[#fdeceb] border border-[#e3120b] text-xs font-medium text-[#b80e08]"
            >
              {errorMsg}
            </div>
          )}

          {mode === 'login' && loginSubTab === 'member' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>手机号 / 邮箱 / 管理员账号</span>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="请输入 11 位手机号、邮箱或管理员账号（如 admin）"
                  className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>密码</span>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="请输入登录密码"
                  className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{submitting ? '正在验证身份...' : '立即登录'}</span>
              </button>

              {/* Non-secret role identifier selector for fast switching during preview */}
              <div className="pt-3 border-t border-[#efede7] space-y-2">
                <p className="text-[11px] font-semibold text-[#6f6f6f]">
                  预置角色账号速填（仅填充登录账号，密码请手动输入）：
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '免费读者', id: '13800001001' },
                    { label: '月度会员', id: '13800001002' },
                    { label: '认证投资人', id: '13800001003' },
                    { label: '认证创业者', id: '13800001004' },
                    { label: '待审专家', id: '13800001005' },
                    { label: '后台管理员', id: 'admin' },
                  ].map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setIdentifier(role.id)}
                      className="px-2 py-1 text-[11px] font-semibold bg-[#f7f5f0] border border-[#dcd8cf] text-[#3f3f3f] hover:border-[#121212] hover:text-[#121212] cursor-pointer"
                    >
                      {role.label}
                    </button>
                  ))}
                </div>
              </div>

              {!hasAdminConfigured && (
                <p className="text-xs text-[#6f6f6f] pt-2 border-t border-[#efede7]">
                  首次部署尚未创建管理员？点击上方{' '}
                  <button
                    type="button"
                    onClick={() => setLoginSubTab('adminClaim')}
                    className="font-bold text-[#0f6e6a] underline cursor-pointer"
                  >
                    「首次管理员初始化」
                  </button>{' '}
                  设置后台管理员账号（自动享完整会员与 Inkstone 后台权限）。
                </p>
              )}
            </form>
          )}

          {mode === 'login' && loginSubTab === 'adminClaim' && !hasAdminConfigured && (
            <form onSubmit={handleClaimAdminSubmit} className="space-y-4">
              <div className="p-3.5 bg-[#ebf5f4] border border-[#0f6e6a]/30 text-xs text-[#0f6e6a] leading-relaxed">
                <strong>一次性初始化：</strong>
                检测到当前环境尚未配置管理员密码。请在此设置首位 Inkstone 管理员邮箱与密码（完成后此入口将自动关闭）。
              </div>

              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>管理员邮箱</span>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@starter-race.local"
                  className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#131327]"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>显示名称</span>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#131327]"
                />
              </label>

              <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                <span>设置管理员密码（至少 8 位）</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="请设置高强度管理员密码"
                  className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#131327]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-bold bg-[#131327] text-white hover:bg-[#232345] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? '正在初始化...' : '完成管理员初始化并登录'}</span>
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-5">
              {/* 必填项区：手机号 -> 设置密码 -> 确认密码 */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#efede7] pb-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#e3120b]">
                    必填信息 · 账号与密码
                  </span>
                  <span className="text-[11px] text-[#6f6f6f]">带 * 为必填项</span>
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                  <span>
                    手机号（11 位）<span className="text-[#e3120b] ml-0.5">*</span>
                  </span>
                  <input
                    type="tel"
                    required
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="13800138000"
                    className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>
                      设置密码（至少 6 位）<span className="text-[#e3120b] ml-0.5">*</span>
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="至少 6 位字符"
                      className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs font-bold text-[#121212]">
                    <span>
                      确认密码<span className="text-[#e3120b] ml-0.5">*</span>
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      placeholder="再次输入密码"
                      className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#121212] bg-white focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>
                </div>
              </div>

              {/* 选填项区：称呼/昵称 -> 联系邮箱 & 邀请码 */}
              <div className="space-y-3.5 pt-2 border-t border-dashed border-[#dcd8cf]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#6f6f6f]">
                    选填信息 · 个人资料与邀请
                  </span>
                  <span className="text-[11px] text-[#6f6f6f]">均可留空，后续随时补充</span>
                </div>

                <label className="block space-y-1.5 text-xs font-bold text-[#3f3f3f]">
                  <span>称呼 / 昵称（选填）</span>
                  <input
                    type="text"
                    value={regDisplayName}
                    onChange={(e) => setRegDisplayName(e.target.value)}
                    placeholder="例如：张研究 / 产业投资人"
                    className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#b8b4aa] bg-white focus:border-[#121212] focus:outline-2 focus:outline-[#e3120b]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5 text-xs font-bold text-[#3f3f3f]">
                    <span>联系邮箱（选填）</span>
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="name@company.com"
                      className="w-full px-3.5 py-2.5 text-sm font-normal border border-[#b8b4aa] bg-white focus:border-[#121212] focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>

                  <label className="block space-y-1.5 text-xs font-bold text-[#3f3f3f]">
                    <span>好友邀请码（选填，立得 +40 积分）</span>
                    <input
                      type="text"
                      value={regInviteCode}
                      onChange={(e) => setRegInviteCode(e.target.value.toUpperCase())}
                      placeholder="例如：SRMEMB02"
                      className="w-full px-3.5 py-2.5 text-sm font-data uppercase border border-[#b8b4aa] bg-white focus:border-[#121212] focus:outline-2 focus:outline-[#e3120b]"
                    />
                  </label>
                </div>
              </div>

              <p className="text-xs text-[#6f6f6f] leading-relaxed">
                新注册账号默认为免费读者（仅可浏览首页）。注册完成后可随时在右上角「会员中心 → 充值开通会员」解锁全部内容。
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 text-sm font-bold bg-[#e3120b] text-white hover:bg-[#b80e08] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>{submitting ? '正在创建账号...' : '完成注册并登录'}</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
