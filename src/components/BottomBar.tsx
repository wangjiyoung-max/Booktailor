import {useEffect, useLayoutEffect, useRef} from 'react';
import type {NavTab} from '../data/books';

interface BottomBarProps {
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
}

interface SpringVal {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

interface TabItemConfig {
  id: NavTab;
  label: string;
  renderIcon: () => React.ReactNode;
}

const TAB_ITEMS: TabItemConfig[] = [
  {
    id: 'home',
    label: '홈',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    id: 'test',
    label: '성향 테스트',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3.5 14.3 9.2l5.7.6-4.3 3.9 1.3 5.8L12 16.4l-5 3.1 1.3-5.8L4 9.8l5.7-.6z" />
      </svg>
    ),
  },
  {
    id: 'curation',
    label: '큐레이션',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 7v12" />
        <path d="M12 7c-2.2-1.9-4.8-2.3-6.9-1.8v11.9c2.1-.5 4.7.1 6.9 1.9" />
        <path d="M12 7c2.2-1.9 4.8-2.3 6.9-1.8v11.9c-2.1-.5-4.7.1-6.9 1.9" />
        <path d="M5.1 6.9H4.2a.9.9 0 0 0-.9.9v10.3a.9.9 0 0 0 .9.9h15.6a.9.9 0 0 0 .9-.9V7.8a.9.9 0 0 0-.9-.9h-.9" />
      </svg>
    ),
  },
  {
    id: 'library',
    label: '마이페이지',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8.5" r="3.8" />
        <path d="M4.5 20c.9-3.6 3.9-5.6 7.5-5.6s6.6 2 7.5 5.6" />
      </svg>
    ),
  },
];

function createSpring(
  x: number,
  k: number,
  c: number,
  reduceMotion: boolean,
): SpringVal {
  return {
    x,
    v: 0,
    t: x,
    k,
    c: reduceMotion ? 2 * Math.sqrt(k) : c,
  };
}

function stepSpring(s: SpringVal, dt: number) {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function BottomBar({activeTab, onNavigate}: BottomBarProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const hlRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const nmRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const svgWrapRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const sizerRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const activeIdx = Math.max(
    0,
    TAB_ITEMS.findIndex((item) => item.id === activeTab),
  );
  const activeIdxRef = useRef<number>(activeIdx);
  const prevActiveIdxRef = useRef<number>(activeIdx);

  const springsRef = useRef<{
    tabs: {
      full: number;
      w: SpringVal;
      p: SpringVal;
    }[];
    X: SpringVal;
    W: SpringVal;
    first: boolean;
    reduceMotion: boolean;
  } | null>(null);

  const measureFullWidths = () => {
    const s = springsRef.current;
    if (!s) return;
    TAB_ITEMS.forEach((_, idx) => {
      const sizer = sizerRefs.current[idx];
      if (!sizer) return;
      const measured = Math.ceil(sizer.offsetWidth) + 8;
      s.tabs[idx].full = Math.max(24, measured);
      if (idx === activeIdxRef.current) {
        s.tabs[idx].w.t = s.tabs[idx].full;
      }
    });
  };

  useLayoutEffect(() => {
    const navEl = navRef.current;
    const hlEl = hlRef.current;
    if (!navEl || !hlEl) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const tabSprings = TAB_ITEMS.map((_, idx) => {
      const sizer = sizerRefs.current[idx];
      const full = Math.max(24, (sizer ? Math.ceil(sizer.offsetWidth) : 40) + 8);
      const isInitial = idx === activeIdxRef.current;
      return {
        full,
        w: createSpring(isInitial ? full : 0, 300, 26, reduceMotion),
        p: createSpring(1, 520, 14, reduceMotion),
      };
    });

    const state = {
      tabs: tabSprings,
      X: createSpring(0, 340, 28, reduceMotion),
      W: createSpring(0, 340, 28, reduceMotion),
      first: true,
      reduceMotion,
    };
    springsRef.current = state;

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        measureFullWidths();
      });
    }

    let last = performance.now();
    let rafId = 0;
    let destroyed = false;

    const loop = (now: number) => {
      if (destroyed) return;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const cur = activeIdxRef.current;
      const activeBtn = btnRefs.current[cur];

      // Fit smoothly inside narrow mobile header slots if needed
      const room = navEl.parentElement?.clientWidth ?? window.innerWidth;
      const barWidth = navEl.offsetWidth || 1;
      const fitScale = Math.min(1, room / barWidth);
      navEl.style.transform =
        fitScale < 0.999 ? `scale(${fitScale.toFixed(4)})` : '';

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        state.tabs.forEach((t) => {
          stepSpring(t.w, subDt);
          stepSpring(t.p, subDt);
        });
      }

      state.tabs.forEach((t, idx) => {
        const nmEl = nmRefs.current[idx];
        const svgWrapEl = svgWrapRefs.current[idx];
        const w = Math.max(0, t.w.x);
        if (nmEl) {
          nmEl.style.width = `${w.toFixed(2)}px`;
          nmEl.style.paddingLeft = `${(clamp(w / t.full, 0, 1) * 8).toFixed(2)}px`;
          nmEl.style.opacity = clamp((w / t.full) * 1.4 - 0.4, 0, 1).toFixed(3);
        }
        if (svgWrapEl) {
          svgWrapEl.style.transform = `scale(${t.p.x.toFixed(4)})`;
        }
      });

      if (activeBtn) {
        state.X.t = activeBtn.offsetLeft;
        state.W.t = activeBtn.offsetWidth;
        if (state.first) {
          state.X.x = state.X.t;
          state.W.x = state.W.t;
          state.first = false;
        }
        for (let k = 0; k < sub; k++) {
          const subDt = dt / sub;
          stepSpring(state.X, subDt);
          stepSpring(state.W, subDt);
        }
        hlEl.style.transform = `translateX(${state.X.x.toFixed(2)}px)`;
        hlEl.style.width = `${Math.max(0, state.W.x).toFixed(2)}px`;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      springsRef.current = null;
    };
  }, []);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
    const s = springsRef.current;
    if (!s) return;

    s.tabs.forEach((t, idx) => {
      t.w.t = idx === activeIdx ? t.full : 0;
    });

    if (prevActiveIdxRef.current !== activeIdx) {
      prevActiveIdxRef.current = activeIdx;
      if (!s.reduceMotion) {
        s.tabs[activeIdx].p.x = 0.72;
        s.tabs[activeIdx].p.v = 6;
      }
    }
  }, [activeIdx]);

  return (
    <>
      {/* Hidden label sizers for accurate Pretendard Korean text width */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 flex"
      >
        {TAB_ITEMS.map((item, idx) => (
          <span
            key={item.id}
            ref={(el) => {
              sizerRefs.current[idx] = el;
            }}
            className="whitespace-nowrap text-[13px] font-semibold"
          >
            {item.label}
          </span>
        ))}
      </div>

      <nav
        ref={navRef}
        role="tablist"
        aria-label="주요 메뉴"
        style={{transformOrigin: 'center center'}}
        className="relative inline-flex items-center gap-0.5 sm:gap-1 p-1 sm:p-1.5 rounded-full bg-[#435a86]/12 border border-[#9aa9c7] select-none"
      >
        <span
          ref={hlRef}
          aria-hidden="true"
          className="absolute left-0 top-1 sm:top-1.5 h-9 sm:h-10 rounded-full bg-[#d66f45] shadow-[0_2px_6px_rgba(214,111,69,0.28)] pointer-events-none will-change-[transform,width]"
        />

        {TAB_ITEMS.map((item, idx) => {
          const isSelected = idx === activeIdx;
          return (
            <button
              key={item.id}
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={item.label}
              onClick={() => onNavigate(item.id)}
              className={`relative z-[1] flex items-center h-9 sm:h-10 px-2.5 sm:px-3 rounded-full bg-transparent border-0 cursor-pointer overflow-hidden transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] ${
                isSelected
                  ? 'text-[#fcf9f2]'
                  : 'text-[#23324f] hover:text-[#b84f27]'
              }`}
            >
              <span
                ref={(el) => {
                  svgWrapRefs.current[idx] = el;
                }}
                className="w-5 h-5 shrink-0 flex items-center justify-center will-change-transform [&>svg]:w-5 [&>svg]:h-5 [&>svg]:fill-none [&>svg]:stroke-current [&>svg]:stroke-[1.9] [&>svg]:[stroke-linecap:round] [&>svg]:[stroke-linejoin:round]"
              >
                {item.renderIcon()}
              </span>
              <span
                ref={(el) => {
                  nmRefs.current[idx] = el;
                }}
                className="block overflow-hidden whitespace-nowrap text-[13px] font-semibold w-0 opacity-0"
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
