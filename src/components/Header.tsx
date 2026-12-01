import {Search, ShoppingBag, User} from 'lucide-react';
import type {NavTab, UserProfile} from '../data/books';
import {BottomBar} from './BottomBar';

interface HeaderProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onOpenSearch: () => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  cartCount: number;
  userProfile: UserProfile | null;
}

export function Header({
  activeTab,
  onNavigate,
  onOpenSearch,
  onOpenCart,
  onOpenAuth,
  cartCount,
  userProfile,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#ffffff]/95 backdrop-blur-sm border-b border-[#e7e1d8]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-10 py-2.5 md:py-0 md:h-[76px] flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2.5 gap-x-4">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="order-1 font-serif-kr text-xl md:text-[22px] font-bold tracking-[0.12em] text-[#b54949] uppercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2 rounded-sm"
        >
          Booktailor
        </button>

        {/* Zone 2: Spring Capsule Navigation Bar */}
        <div className="order-3 md:order-2 w-full md:w-auto flex justify-center">
          <BottomBar activeTab={activeTab} onNavigate={onNavigate} />
        </div>

        {/* Zone 3: Search, Cart & User Account */}
        <div className="order-2 md:order-3 flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="도서 검색 열기"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#24211f] hover:text-[#b54949] hover:bg-[#f4efe9]/70 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949]"
          >
            <Search className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`장바구니 열기 (담긴 도서 ${cartCount}권)`}
            className="relative h-10 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-lg text-[#24211f] hover:text-[#b54949] hover:bg-[#f4efe9]/70 transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949]"
          >
            <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.75} />
            <span className="hidden lg:inline text-sm font-medium">장바구니</span>
            <span
              className={`tabular-nums text-xs font-semibold min-w-[20px] h-5 px-1.5 inline-flex items-center justify-center rounded-full transition-colors ${
                cartCount > 0
                  ? 'bg-[#b54949] text-white'
                  : 'bg-[#ede7de] text-[#5c5651]'
              }`}
            >
              {cartCount}
            </span>
          </button>

          {userProfile ? (
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="h-10 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[#e7e1d8] bg-[#f8f5f0] hover:border-[#b54949] text-[#24211f] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#b54949]" />
              <span className="max-w-[76px] truncate">
                {userProfile.displayName}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="h-10 px-3.5 inline-flex items-center justify-center rounded-lg bg-[#24211f] hover:bg-[#3a3531] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              로그인
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
