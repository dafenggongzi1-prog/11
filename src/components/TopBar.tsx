import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarCheck,
  ChevronDown,
  Coins,
  CreditCard,
  Crown,
  Globe,
  LogOut,
  MessageSquare,
  Search,
  Settings2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { hasAdminPermission } from '../lib/adminPermissions';
import { useLocale } from '../lib/i18n';
import type { PublicUser } from '../types/starace';

export type AppSurface = 'reader' | 'admin';
export type ReaderTab =
  | 'home'
  | 'discover'
  | 'companies'
  | 'company'
  | 'mine'
  | 'news'
  | 'pricing'
  | 'wallet'
  | 'dm'
  | 'login'
  | 'register';
export type AdminTab =
  | 'overview'
  | 'agents'
  | 'workflows'
  | 'tree'
  | 'rag'
  | 'collect'
  | 'moderation'
  | 'members'
  | 'db'
  | 'permissions';

interface TopBarProps {
  surface: AppSurface;
  readerTab: ReaderTab;
  adminTab: AdminTab;
  currentUser: PublicUser | null;
  isActiveMember: boolean;
  isAdmin: boolean;
  followedCount: number;
  unreadMailCount: number;
  unreadDmCount: number;
  onSelectReaderTab: (tab: ReaderTab) => void;
  onOpenInbox: () => void;
  onOpenDm: () => void;
  onOpenPricing: () => void;
  onOpenWallet: (subTab?: 'overview' | 'verify' | 'tips' | 'suggestions' | 'ledger') => void;
  onQuickCheckin: () => Promise<void>;
  onLogout: () => void;
  onSelectAdminTab: (tab: AdminTab) => void;
  onSwitchSurface: (surface: AppSurface) => void;
  onOpenGlobalSearch?: () => void;
}

const MEMBER_READER_NAV: Array<{
  id: 'home' | 'discover' | 'companies' | 'mine' | 'news';
  labelZh: string;
  labelEn: string;
}> = [
  { id: 'home', labelZh: '首页', labelEn: 'Home' },
  { id: 'discover', labelZh: '发现', labelEn: 'Discover' },
  { id: 'companies', labelZh: '公司', labelEn: 'Companies' },
  { id: 'mine', labelZh: '我的', labelEn: 'My Desk' },
  { id: 'news', labelZh: '资讯', labelEn: 'Forum & News' },
];

const ADMIN_NAV: Array<{ id: AdminTab; labelZh: string; labelEn: string }> = [
  { id: 'overview', labelZh: '总览', labelEn: 'Overview' },
  { id: 'agents', labelZh: 'Agent 中枢', labelEn: 'Agent Hub' },
  { id: 'workflows', labelZh: '工作流', labelEn: 'Workflows' },
  { id: 'tree', labelZh: '知识树', labelEn: 'Tree' },
  { id: 'rag', labelZh: 'RAG 研究', labelEn: 'RAG' },
  { id: 'collect', labelZh: '采集入库', labelEn: 'Collect' },
  { id: 'moderation', labelZh: '互动管理', labelEn: 'Comments' },
  { id: 'members', labelZh: '会员与积分', labelEn: 'Members' },
  { id: 'db', labelZh: '数据库与治理', labelEn: 'Database' },
  { id: 'permissions', labelZh: '权限管理', labelEn: 'Permissions' },
];

export const TopBar: React.FC<TopBarProps> = ({
  surface,
  readerTab,
  adminTab,
  currentUser,
  isActiveMember,
  isAdmin,
  followedCount,
  unreadMailCount,
  unreadDmCount,
  onSelectReaderTab,
  onOpenInbox,
  onOpenDm,
  onOpenPricing,
  onOpenWallet,
  onQuickCheckin,
  onLogout,
  onSelectAdminTab,
  onSwitchSurface,
  onOpenGlobalSearch,
}) => {
  const { locale, toggleLocale, t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (ev: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  if (surface === 'admin' && isAdmin) {
    const allowedAdminNav = ADMIN_NAV.filter((item) => hasAdminPermission(currentUser, item.id));
    const fallbackAdminTab: AdminTab = allowedAdminNav[0]?.id ?? 'overview';
    return (
      <header className="sticky top-0 z-30 bg-[#131327] text-white border-t-[3px] border-[#e3120b] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-14 flex items-center justify-between gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onSelectAdminTab(fallbackAdminTab)}
            className="flex items-baseline gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <span className="font-editorial text-lg sm:text-xl font-bold tracking-tight text-white">
              Starter Race
            </span>
            <span className="font-data text-[11px] tracking-wider uppercase text-[#ff8d88] hidden lg:inline">
              Inkstone 后台管理
            </span>
          </button>

          <nav
            aria-label="后台管理导航"
            className="hidden md:flex items-center gap-3 lg:gap-4 overflow-x-auto no-scrollbar"
          >
            {allowedAdminNav.map((item) => {
              const active = adminTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`admin-nav-${item.id}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectAdminTab(item.id)}
                  className={`relative py-4 text-xs lg:text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                    active ? 'text-white font-semibold' : 'text-white/70 hover:text-white'
                  }`}
                >
                  {locale === 'en' ? item.labelEn : item.labelZh}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[3px] bg-[#e3120b]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={t('切换为英文', 'Switch to Chinese')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-data font-bold bg-white/10 text-white border border-white/25 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'zh' ? 'EN' : '中文'}</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchSurface('reader')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white/10 text-white border border-white/25 hover:bg-white hover:text-[#121212] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('返回读者站', 'Reader Site')}</span>
            </button>
          </div>
        </div>

        {/* Mobile Admin Sub-nav Row */}
        <nav
          aria-label="移动端后台导航"
          className="md:hidden border-t border-white/10 px-4 flex items-center gap-4 overflow-x-auto no-scrollbar"
        >
          {allowedAdminNav.map((item) => {
            const active = adminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectAdminTab(item.id)}
                className={`relative py-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'text-white font-bold' : 'text-white/70'
                }`}
              >
                {locale === 'en' ? item.labelEn : item.labelZh}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#e3120b]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>
    );
  }

  // Non-members (guests or logged-in FREE users) see ONLY 首页 (which includes embedded Trends)
  const visibleNav = isActiveMember
    ? MEMBER_READER_NAV
    : MEMBER_READER_NAV.filter((item) => item.id === 'home');

  return (
    <header className="sticky top-0 z-30 bg-[#e3120b] text-white shadow-[0_1px_4px_rgba(0,0,0,0.18)]">
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-3 sm:gap-6">
        {/* Zone 1: Economist Red Masthead Brand */}
        <button
          type="button"
          onClick={() => onSelectReaderTab('home')}
          className="font-editorial text-[21px] sm:text-[26px] font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
        >
          Starter Race
        </button>

        {/* Zone 2: Desktop Nav (Non-members see ONLY 首页; Members see 首页/发现/公司/我的/资讯) */}
        <nav
          aria-label="读者站导航"
          className="hidden md:flex items-center gap-6"
        >
          {visibleNav.map((item) => {
            const active =
              readerTab === item.id || (readerTab === 'company' && item.id === 'companies');
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectReaderTab(item.id)}
                className={`relative py-4 text-[15.5px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2 ${
                  active ? 'text-white font-bold' : 'text-[#ffdcd9] hover:text-white'
                }`}
              >
                {locale === 'en' ? item.labelEn : item.labelZh}
                {item.id === 'mine' && followedCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 text-[10px] font-bold bg-white text-[#e3120b] rounded-full align-middle">
                    {followedCount}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[3px] bg-white"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Toggle + Guest Auth Buttons OR Member Center Dropdown */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {onOpenGlobalSearch && (
            <button
              type="button"
              onClick={onOpenGlobalSearch}
              data-testid="global-search-trigger"
              aria-label={t('打开全局快捷搜索 (⌘K)', 'Open global quick search (⌘K)')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-data font-bold text-white border border-white/45 hover:bg-white/15 rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('快搜', 'Search')}</span>
              <kbd className="hidden lg:inline text-[10px] opacity-85 border border-white/35 px-1">⌘K</kbd>
            </button>
          )}
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t('切换为英文', 'Switch to Chinese')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-data font-bold text-white border border-white/45 hover:bg-white/15 rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{locale === 'zh' ? '中 / EN' : 'EN / 中'}</span>
          </button>

          {!currentUser ? (
            <>
              <button
                type="button"
                onClick={() => onSelectReaderTab('login')}
                className="px-3 py-1.5 text-xs sm:text-[13.5px] font-semibold text-white border border-white/50 hover:bg-white/10 rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t('登录', 'Sign In')}
              </button>
              <button
                type="button"
                onClick={() => onSelectReaderTab('register')}
                className="px-3.5 py-1.5 text-xs sm:text-[13.5px] font-bold bg-white text-[#e3120b] hover:bg-[#ffeceb] rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t('注册', 'Join')}
              </button>
            </>
          ) : (
            <>
              {isActiveMember && (
                <button
                  type="button"
                  onClick={onOpenInbox}
                  aria-label={`站内信，${unreadMailCount} 条未读`}
                  className="relative w-9 h-9 inline-flex items-center justify-center text-white hover:bg-white/10 rounded-full transition-colors cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" aria-hidden="true" />
                  {unreadMailCount > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 text-[10px] font-extrabold bg-white text-[#e3120b] border border-[#e3120b] rounded-full flex items-center justify-center">
                      {unreadMailCount}
                    </span>
                  )}
                </button>
              )}

              {/* Member Center Dropdown Menu */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13.5px] font-bold bg-white text-[#121212] hover:bg-[#f7f5f0] rounded-[3px] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 text-[#e3120b]" aria-hidden="true" />
                  <span>{t('会员中心', 'Member')}</span>
                  {unreadDmCount > 0 && isActiveMember && (
                    <span className="w-2 h-2 rounded-full bg-[#e3120b]" aria-hidden="true" />
                  )}
                  <ChevronDown className="w-3.5 h-3.5 text-[#6f6f6f]" aria-hidden="true" />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    aria-label="会员中心菜单"
                    className="absolute right-0 mt-2 w-64 bg-white text-[#121212] border border-[#121212] shadow-xl z-50"
                  >
                    {/* User identity, badge & points header */}
                    <div className="px-4 py-3 bg-[#f7f5f0] border-b border-[#dcd8cf] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm truncate">
                          {currentUser.displayName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold shrink-0 ${
                            isAdmin
                              ? 'bg-[#131327] text-white'
                              : isActiveMember
                                ? 'bg-[#e3120b] text-white'
                                : 'bg-[#dcd8cf] text-[#3f3f3f]'
                          }`}
                        >
                          {currentUser.authorBadge}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#e5e1d8]">
                        <div className="text-xs">
                          <span className="text-[#6f6f6f]">研究积分：</span>
                          <strong className="font-data text-[#e3120b] text-sm">
                            {currentUser.pointsBalance.toLocaleString()}
                          </strong>
                        </div>
                        <button
                          type="button"
                          disabled={currentUser.checkedInToday || checkingIn}
                          onClick={async () => {
                            setCheckingIn(true);
                            try {
                              await onQuickCheckin();
                            } finally {
                              setCheckingIn(false);
                            }
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                            currentUser.checkedInToday
                              ? 'bg-[#dcd8cf] text-[#6f6f6f] cursor-default'
                              : 'bg-[#121212] text-white hover:bg-[#e3120b]'
                          }`}
                        >
                          <CalendarCheck className="w-3 h-3" />
                          <span>
                            {checkingIn
                              ? '签到中'
                              : currentUser.checkedInToday
                                ? '今日已签'
                                : '签到 +10'}
                          </span>
                        </button>
                      </div>

                      <p className="text-[11px] font-data text-[#6f6f6f]">
                        {currentUser.membershipExpiresAt
                          ? `会员有效期至 ${currentUser.membershipExpiresAt}`
                          : '当前仅可浏览首页 · 开通会员解锁全站'}
                      </p>
                    </div>

                    <div className="py-1.5 divide-y divide-[#efede7]">
                      <div className="py-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenWallet('overview');
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center justify-between cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Coins className="w-4 h-4 text-[#e3120b]" />
                            <span>积分钱包与任务</span>
                          </span>
                          <span className="font-data text-[11px] font-bold text-[#e3120b]">
                            {currentUser.pointsBalance.toLocaleString()} 分
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenWallet('verify');
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center justify-between cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <ShieldCheck className="w-4 h-4 text-[#0f6e6a]" />
                            <span>实名身份认证与线索</span>
                          </span>
                          <span className="text-[10px] font-bold text-[#0f6e6a]">
                            {currentUser.verificationStatus === 'VERIFIED'
                              ? '已认证'
                              : currentUser.verificationStatus === 'PENDING'
                                ? '审核中'
                                : '+150分'}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenWallet('suggestions');
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center justify-between cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <MessageSquare className="w-4 h-4 text-[#e3120b]" />
                            <span>建议栏 · 提建议赚积分</span>
                          </span>
                          <span className="font-data text-[10.5px] font-bold text-[#0c6b3a]">
                            +10分
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenPricing();
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center justify-between cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2.5">
                            <Crown className="w-4 h-4 text-[#8a6d1d]" />
                            <span>会员权益与套餐</span>
                          </span>
                          {!isActiveMember && (
                            <span className="text-[10px] font-bold text-[#e3120b]">待开通</span>
                          )}
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onOpenPricing();
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center gap-2.5 cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4 text-[#e3120b]" />
                          <span>{isActiveMember ? '会员充值 / 续费' : '立即充值开通会员'}</span>
                        </button>

                        {isActiveMember && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onOpenDm();
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-semibold hover:bg-[#f7f5f0] flex items-center justify-between cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-2.5">
                              <MessageSquare className="w-4 h-4 text-[#0f6e6a]" />
                              <span>私信</span>
                            </span>
                            {unreadDmCount > 0 && (
                              <span className="px-1.5 py-0.5 text-[10px] font-bold bg-[#e3120b] text-white rounded-full">
                                {unreadDmCount}
                              </span>
                            )}
                          </button>
                        )}
                      </div>

                      {isAdmin && (
                        <div className="py-1">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuOpen(false);
                              onSwitchSurface('admin');
                            }}
                            className="w-full px-4 py-2.5 text-left text-xs font-bold text-[#131327] hover:bg-[#f7f5f0] flex items-center gap-2.5 cursor-pointer"
                          >
                            <Settings2 className="w-4 h-4 text-[#131327]" />
                            <span>进入 Inkstone 后台管理</span>
                          </button>
                        </div>
                      )}

                      <div className="py-1">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#6f6f6f] hover:text-[#e3120b] hover:bg-[#fdeceb]/40 flex items-center gap-2.5 cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>退出登录</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Clean Mobile Reader Navigation Sub-Bar (zero clipping on 390px screens) */}
      <nav
        aria-label="移动端读者导航"
        className="md:hidden border-t border-white/20 bg-[#c90f09] px-4 flex items-center justify-around gap-2 overflow-x-auto no-scrollbar"
      >
        {visibleNav.map((item) => {
          const active =
            readerTab === item.id || (readerTab === 'company' && item.id === 'companies');
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectReaderTab(item.id)}
              className={`relative py-2.5 px-2 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active ? 'text-white font-bold' : 'text-[#ffdcd9]'
              }`}
            >
              {locale === 'en' ? item.labelEn : item.labelZh}
              {item.id === 'mine' && followedCount > 0 && (
                <span className="ml-1 px-1 py-0 text-[9.5px] font-bold bg-white text-[#e3120b] rounded-full">
                  {followedCount}
                </span>
              )}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-1 bottom-0 h-[2.5px] bg-white"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
