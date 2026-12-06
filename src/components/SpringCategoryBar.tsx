import {useCallback, useEffect, useLayoutEffect, useMemo, useRef} from 'react';

export interface SpringCategoryItem<T extends string = string> {
  id: T;
  label: string;
}

type SpringCategoryVariant = 'default' | 'mood';

interface SpringCategoryBarProps<T extends string> {
  items: readonly SpringCategoryItem<T>[];
  value: T;
  onChange: (nextValue: T) => void;
  ariaLabel?: string;
  variant?: SpringCategoryVariant;
  className?: string;
}

interface SpringVal {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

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

function tuneSpring(
  s: SpringVal,
  k: number,
  c: number,
  reduceMotion: boolean,
) {
  s.k = k;
  s.c = reduceMotion ? 2 * Math.sqrt(k) : c;
}

function stepSpring(s: SpringVal, dt: number) {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function isSpringSettled(s: SpringVal, eps = 0.05) {
  return Math.abs(s.x - s.t) < eps && Math.abs(s.v) < eps;
}

export function SpringCategoryBar<T extends string>({
  items,
  value,
  onChange,
  ariaLabel = '카테고리 필터',
  variant = 'default',
  className = '',
}: SpringCategoryBarProps<T>) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePillRef = useRef<HTMLSpanElement | null>(null);
  const hoverPillRef = useRef<HTMLSpanElement | null>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const isMood = variant === 'mood';

  const reduceMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const activeIdx = Math.max(
    0,
    items.findIndex((item) => item.id === value),
  );
  const prevIdxRef = useRef(activeIdx);
  const hovIdxRef = useRef(-1);
  const initializedRef = useRef(false);

  const springsRef = useRef<{
    AL: SpringVal;
    AR: SpringVal;
    AS: SpringVal;
    HL: SpringVal;
    HR: SpringVal;
    HO: SpringVal;
  } | null>(null);

  if (!springsRef.current) {
    springsRef.current = {
      AL: createSpring(4, 620, 34, reduceMotion),
      AR: createSpring(64, 620, 34, reduceMotion),
      AS: createSpring(1, 520, 22, reduceMotion),
      HL: createSpring(4, 620, 34, reduceMotion),
      HR: createSpring(64, 620, 34, reduceMotion),
      HO: createSpring(0, 400, 32, reduceMotion),
    };
  }

  const rafRef = useRef<number | null>(null);
  const lastNowRef = useRef(0);

  const renderFrame = useCallback(() => {
    const sp = springsRef.current;
    if (!sp) return;

    if (activePillRef.current) {
      const left = Math.min(sp.AL.x, sp.AR.x - 12);
      const right = Math.max(sp.AR.x, left + 12);
      activePillRef.current.style.transform = `translateX(${left.toFixed(2)}px) scale(${sp.AS.x.toFixed(4)})`;
      activePillRef.current.style.width = `${Math.max(0, right - left).toFixed(2)}px`;
    }

    if (hoverPillRef.current) {
      const left = Math.min(sp.HL.x, sp.HR.x - 12);
      const right = Math.max(sp.HR.x, left + 12);
      hoverPillRef.current.style.opacity = clamp(sp.HO.x, 0, 1).toFixed(3);
      hoverPillRef.current.style.transform = `translateX(${left.toFixed(2)}px)`;
      hoverPillRef.current.style.width = `${Math.max(0, right - left).toFixed(2)}px`;
    }
  }, []);

  const tick = useCallback(
    (now: number) => {
      const sp = springsRef.current;
      if (!sp) {
        rafRef.current = null;
        return;
      }

      const dt = lastNowRef.current
        ? Math.min((now - lastNowRef.current) / 1000, 1 / 30)
        : 1 / 60;
      lastNowRef.current = now;

      const sub = 4;
      const subDt = dt / sub;
      for (let i = 0; i < sub; i++) {
        stepSpring(sp.AL, subDt);
        stepSpring(sp.AR, subDt);
        stepSpring(sp.AS, subDt);
        stepSpring(sp.HL, subDt);
        stepSpring(sp.HR, subDt);
        stepSpring(sp.HO, subDt);
      }

      renderFrame();

      const settled =
        isSpringSettled(sp.AL) &&
        isSpringSettled(sp.AR) &&
        isSpringSettled(sp.AS, 0.002) &&
        isSpringSettled(sp.HL) &&
        isSpringSettled(sp.HR) &&
        isSpringSettled(sp.HO, 0.002);

      if (settled) {
        sp.AL.x = sp.AL.t;
        sp.AL.v = 0;
        sp.AR.x = sp.AR.t;
        sp.AR.v = 0;
        sp.AS.x = sp.AS.t;
        sp.AS.v = 0;
        sp.HL.x = sp.HL.t;
        sp.HL.v = 0;
        sp.HR.x = sp.HR.t;
        sp.HR.v = 0;
        sp.HO.x = sp.HO.t;
        sp.HO.v = 0;
        renderFrame();
        rafRef.current = null;
        lastNowRef.current = 0;
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    },
    [renderFrame],
  );

  const wake = useCallback(() => {
    if (rafRef.current === null && typeof window !== 'undefined') {
      lastNowRef.current = 0;
      rafRef.current = window.requestAnimationFrame(tick);
    }
  }, [tick]);

  const syncActiveBounds = useCallback(
    (idx: number, directional: boolean, snap = false) => {
      const sp = springsRef.current;
      const btn = btnRefs.current[idx];
      if (!sp || !btn) return;

      const left = btn.offsetLeft;
      const right = left + btn.offsetWidth;

      if (snap) {
        sp.AL.x = sp.AL.t = left;
        sp.AR.x = sp.AR.t = right;
        sp.AL.v = 0;
        sp.AR.v = 0;
        sp.AS.x = sp.AS.t = 1;
        sp.AS.v = 0;
        renderFrame();
        return;
      }

      if (directional) {
        const rightMove = left >= sp.AL.t;
        tuneSpring(rightMove ? sp.AR : sp.AL, 620, 32, reduceMotion);
        tuneSpring(rightMove ? sp.AL : sp.AR, 200, 19, reduceMotion);
        if (!reduceMotion) {
          sp.AS.x = 0.94;
          sp.AS.v = 2.2;
          sp.AS.t = 1;
        }
      } else {
        tuneSpring(sp.AL, 620, 34, reduceMotion);
        tuneSpring(sp.AR, 620, 34, reduceMotion);
      }

      sp.AL.t = left;
      sp.AR.t = right;
      wake();
    },
    [reduceMotion, renderFrame, wake],
  );

  const hoverTab = useCallback(
    (idx: number, snap = false) => {
      const sp = springsRef.current;
      const btn = btnRefs.current[idx];
      if (!sp || !btn || idx === hovIdxRef.current) return;

      const left = btn.offsetLeft;
      const right = left + btn.offsetWidth;

      if (snap || hovIdxRef.current < 0) {
        sp.HL.x = sp.HL.t = left;
        sp.HR.x = sp.HR.t = right;
        sp.HL.v = 0;
        sp.HR.v = 0;
      } else {
        const rightMove = idx > hovIdxRef.current;
        tuneSpring(rightMove ? sp.HR : sp.HL, 620, 34, reduceMotion);
        tuneSpring(rightMove ? sp.HL : sp.HR, 200, 19, reduceMotion);
        sp.HL.t = left;
        sp.HR.t = right;
      }

      hovIdxRef.current = idx;
      sp.HO.t = 1;
      wake();
    },
    [reduceMotion, wake],
  );

  const clearHover = useCallback(() => {
    const sp = springsRef.current;
    if (!sp) return;
    hovIdxRef.current = -1;
    sp.HO.t = 0;
    wake();
  }, [wake]);

  const pulsePress = useCallback(
    (down: boolean) => {
      const sp = springsRef.current;
      if (!sp || reduceMotion) return;
      sp.AS.t = down ? 0.95 : 1;
      wake();
    },
    [reduceMotion, wake],
  );

  useLayoutEffect(() => {
    const changedTab = prevIdxRef.current !== activeIdx;
    if (!initializedRef.current) {
      initializedRef.current = true;
      syncActiveBounds(activeIdx, false, true);
    } else {
      syncActiveBounds(activeIdx, changedTab, false);
    }
    prevIdxRef.current = activeIdx;
  }, [activeIdx, items, syncActiveBounds]);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        syncActiveBounds(prevIdxRef.current, false, false);
      });
    }
  }, [syncActiveBounds]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      syncActiveBounds(prevIdxRef.current, false, false);
    });
    ro.observe(track);
    return () => ro.disconnect();
  }, [syncActiveBounds]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
  ) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const delta = e.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (idx + delta + items.length) % items.length;
    onChange(items[nextIdx].id);
    btnRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      ref={trackRef}
      role="tablist"
      aria-label={ariaLabel}
      onPointerLeave={clearHover}
      className={`relative flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full w-fit select-none ${
        isMood
          ? 'p-1.5 bg-[#435a86]/12 border border-[#9aa9c7] rounded-full'
          : 'p-1 bg-[#e2d5bb] border border-[#c4b393] rounded-xl'
      } ${className}`}
    >
      {/* Directional stretchy hover pill */}
      <span
        ref={hoverPillRef}
        aria-hidden="true"
        className={`absolute left-0 pointer-events-none ${
          isMood
            ? 'top-1.5 bottom-1.5 rounded-full bg-[#fcf9f2]/80'
            : 'top-1 bottom-1 rounded-lg bg-[#fcf9f2]/75'
        }`}
        style={{opacity: 0, willChange: 'transform, width, opacity'}}
      />

      {/* Directional stretchy active pill */}
      <span
        ref={activePillRef}
        aria-hidden="true"
        className={`absolute left-0 pointer-events-none ${
          isMood
            ? 'top-1.5 bottom-1.5 rounded-full bg-[#d66f45] shadow-[0_2px_8px_rgba(214,111,69,0.3)]'
            : 'top-1 bottom-1 rounded-lg bg-[#d66f45] shadow-[0_2px_6px_rgba(214,111,69,0.26)]'
        }`}
        style={{willChange: 'transform, width'}}
      />

      {items.map((tab, idx) => {
        const isActive = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onPointerEnter={(e) => {
              if (e.pointerType !== 'touch') hoverTab(idx);
            }}
            onPointerMove={(e) => {
              if (e.pointerType !== 'touch') hoverTab(idx);
            }}
            onPointerDown={() => {
              if (isActive) pulsePress(true);
            }}
            onPointerUp={() => pulsePress(false)}
            onPointerCancel={() => pulsePress(false)}
            onClick={() => {
              onChange(tab.id);
              btnRefs.current[idx]?.scrollIntoView({
                behavior: reduceMotion ? 'auto' : 'smooth',
                block: 'nearest',
                inline: 'nearest',
              });
            }}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`relative z-10 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] ${
              isMood
                ? `px-4 py-2 min-h-[38px] rounded-full text-sm font-medium ${
                    isActive
                      ? 'text-[#fcf9f2] font-semibold'
                      : 'text-[#23324f] hover:text-[#b84f27]'
                  }`
                : `px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                    isActive
                      ? 'text-[#fcf9f2] font-semibold'
                      : 'text-[#23324f] hover:text-[#b84f27]'
                  }`
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
