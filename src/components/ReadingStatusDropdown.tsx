import {useCallback, useEffect, useId, useMemo, useRef} from 'react';
import type {BookshelfStatus} from '../data/books';

export interface ReadingStatusOption<T extends string = string> {
  value: T;
  label: string;
  color?: string;
}

export const READING_STATUS_OPTIONS: ReadingStatusOption<BookshelfStatus>[] = [
  {value: 'saved', label: '읽고 싶은 책', color: '#667591'},
  {value: 'reading', label: '읽는 중', color: '#c88a2b'},
  {value: 'completed', label: '완독', color: '#2c5e43'},
];

export type ModalReadingStatusValue = BookshelfStatus | 'none';

export const MODAL_READING_STATUS_OPTIONS: ReadingStatusOption<ModalReadingStatusValue>[] =
  [
    {value: 'none', label: '미기록 (상태 선택)', color: '#c4b393'},
    {value: 'saved', label: '읽고 싶은 책', color: '#667591'},
    {value: 'reading', label: '읽는 중', color: '#c88a2b'},
    {value: 'completed', label: '완독', color: '#2c5e43'},
  ];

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

function isSpringSettled(s: SpringVal, eps = 0.0005) {
  return Math.abs(s.x - s.t) < eps && Math.abs(s.v) < eps;
}

interface ReadingStatusDropdownProps<T extends string = string> {
  id?: string;
  ariaLabel?: string;
  options: ReadingStatusOption<T>[];
  value: T;
  onChange: (nextValue: T) => void;
  height?: number;
  rowHeight?: number;
  maxMenuHeight?: number;
  fullWidth?: boolean;
  align?: 'left' | 'right';
  minMenuWidth?: number;
  className?: string;
}

const PAD = 6;
const GAP = 6;

export function ReadingStatusDropdown<T extends string>({
  id,
  ariaLabel = '선택',
  options,
  value,
  onChange,
  height = 40,
  rowHeight = 40,
  maxMenuHeight,
  fullWidth = false,
  align = 'left',
  minMenuWidth,
  className = '',
}: ReadingStatusDropdownProps<T>) {
  const generatedId = useId();
  const baseId = id ?? `spring-dropdown-${generatedId}`;
  const menuId = `${baseId}-menu`;

  const reduceMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const initialOpt = options[selectedIndex] ?? options[0];

  const ddRef = useRef<HTMLDivElement | null>(null);
  const trigRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const hlRef = useRef<HTMLDivElement | null>(null);
  const chevRef = useRef<SVGSVGElement | null>(null);
  const slotARef = useRef<HTMLSpanElement | null>(null);
  const slotADotRef = useRef<HTMLSpanElement | null>(null);
  const slotATextRef = useRef<HTMLSpanElement | null>(null);
  const slotBRef = useRef<HTMLSpanElement | null>(null);
  const slotBDotRef = useRef<HTMLSpanElement | null>(null);
  const slotBTextRef = useRef<HTMLSpanElement | null>(null);

  const optElsRef = useRef<(HTMLDivElement | null)[]>([]);
  const tickPathsRef = useRef<(SVGPathElement | null)[]>([]);

  const optionsRef = useRef(options);
  optionsRef.current = options;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const openRef = useRef(false);
  const selRef = useRef(selectedIndex);
  const hovRef = useRef(-1);
  const frontRef = useRef<0 | 1>(0);

  const getHeights = useCallback(
    (count: number) => {
      const contentHeight = PAD * 2 + rowHeight * count;
      const targetHeight =
        maxMenuHeight && contentHeight > maxMenuHeight
          ? maxMenuHeight
          : contentHeight;
      const isScrollable = contentHeight > targetHeight;
      return {contentHeight, targetHeight, isScrollable};
    },
    [maxMenuHeight, rowHeight],
  );

  const springsRef = useRef<{
    H: SpringVal;
    C: SpringVal;
    O: SpringVal;
    TS: SpringVal;
    R: SpringVal;
    HT: SpringVal;
    HB: SpringVal;
    HO: SpringVal;
    optS: SpringVal[];
    optK: SpringVal[];
  } | null>(null);

  if (!springsRef.current) {
    springsRef.current = {
      H: createSpring(0, 300, 23, reduceMotion),
      C: createSpring(0, 300, 18, reduceMotion),
      O: createSpring(0, 400, 34, reduceMotion),
      TS: createSpring(1, 500, 18, reduceMotion),
      R: createSpring(1, 340, 26, reduceMotion),
      HT: createSpring(PAD, 620, 36, reduceMotion),
      HB: createSpring(PAD + rowHeight, 620, 36, reduceMotion),
      HO: createSpring(0, 400, 32, reduceMotion),
      optS: options.map(() => createSpring(0, 300, 24, reduceMotion)),
      optK: options.map((_, i) =>
        createSpring(i === selectedIndex ? 1 : 0, 260, 26, reduceMotion),
      ),
    };
  }

  if (springsRef.current.optS.length !== options.length) {
    springsRef.current.optS = options.map(() =>
      createSpring(openRef.current ? 1 : 0, 300, 24, reduceMotion),
    );
    springsRef.current.optK = options.map((_, i) =>
      createSpring(i === selectedIndex ? 1 : 0, 260, 26, reduceMotion),
    );
  }

  const timersRef = useRef<Array<{t: number; fn: () => void; tag?: string}>>(
    [],
  );
  const rafRef = useRef<number | null>(null);
  const lastNowRef = useRef<number>(0);

  const after = useCallback((sec: number, fn: () => void, tag?: string) => {
    timersRef.current.push({t: sec, fn, tag});
  }, []);

  const cancelByTag = useCallback((tag: string) => {
    timersRef.current = timersRef.current.filter((item) => item.tag !== tag);
  }, []);

  const renderFrame = useCallback(() => {
    const sp = springsRef.current;
    if (!sp) return;
    const {contentHeight, targetHeight, isScrollable} = getHeights(
      optionsRef.current.length,
    );

    if (ddRef.current) {
      const activeLayer = openRef.current || sp.H.x > 1;
      ddRef.current.style.zIndex = activeLayer ? '40' : '1';
    }
    if (trigRef.current) {
      trigRef.current.style.transform = `scale(${sp.TS.x.toFixed(4)})`;
    }
    if (chevRef.current) {
      chevRef.current.style.transform = `rotate(${(180 * sp.C.x).toFixed(2)}deg)`;
    }

    const h = Math.max(0, sp.H.x);
    const o = clamp(sp.O.x, 0, 1);

    if (menuRef.current) {
      menuRef.current.style.height = `${h.toFixed(2)}px`;
      menuRef.current.style.opacity = o.toFixed(3);
      menuRef.current.style.visibility = h < 1 ? 'hidden' : 'visible';
      menuRef.current.style.pointerEvents = openRef.current ? 'auto' : 'none';
      menuRef.current.style.overflowY =
        openRef.current && isScrollable && h >= targetHeight - 3
          ? 'auto'
          : 'hidden';
      const ratio = targetHeight > 0 ? sp.H.x / targetHeight : 0;
      const sx = 0.9 + 0.1 * clamp(ratio, 0, 1.06);
      menuRef.current.style.transform = `scaleX(${sx.toFixed(4)})`;
    }

    for (let i = 0; i < optionsRef.current.length; i++) {
      const optEl = optElsRef.current[i];
      const tickEl = tickPathsRef.current[i];
      const ps = sp.optS[i];
      const pk = sp.optK[i];
      if (optEl && ps) {
        const sv = clamp(ps.x, 0, 1);
        optEl.style.opacity = sv.toFixed(3);
        optEl.style.transform = `translateY(${((ps.x - 1) * 14).toFixed(2)}px)`;
      }
      if (tickEl && pk) {
        tickEl.style.strokeDashoffset = (
          22 *
          (1 - clamp(pk.x, 0, 1))
        ).toFixed(2);
      }
    }

    if (hlRef.current) {
      hlRef.current.style.opacity = (clamp(sp.HO.x, 0, 1) * o).toFixed(3);
      const ht = clamp(
        Math.min(sp.HT.x, sp.HB.x - 14),
        PAD,
        contentHeight - PAD - 14,
      );
      const hb = clamp(sp.HB.x, ht + 14, contentHeight - PAD);
      hlRef.current.style.height = `${(hb - ht).toFixed(2)}px`;
      hlRef.current.style.transform = `translateY(${ht.toFixed(2)}px)`;
    }

    const r = sp.R.x;
    const frontSlot = frontRef.current === 0 ? slotARef.current : slotBRef.current;
    const backSlot = frontRef.current === 0 ? slotBRef.current : slotARef.current;

    if (frontSlot) {
      frontSlot.style.opacity = clamp(r, 0, 1).toFixed(3);
      frontSlot.style.transform = `translateY(${((1 - r) * 20).toFixed(2)}px)`;
    }
    if (backSlot) {
      backSlot.style.opacity = clamp(1 - r, 0, 1).toFixed(3);
      backSlot.style.transform = `translateY(${(-r * 20).toFixed(2)}px)`;
    }
  }, [getHeights]);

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

      for (let i = timersRef.current.length - 1; i >= 0; i--) {
        timersRef.current[i].t -= dt;
        if (timersRef.current[i].t <= 0) {
          const item = timersRef.current.splice(i, 1)[0];
          item.fn();
        }
      }

      const sub = 4;
      const subDt = dt / sub;
      for (let stepIdx = 0; stepIdx < sub; stepIdx++) {
        stepSpring(sp.H, subDt);
        stepSpring(sp.C, subDt);
        stepSpring(sp.O, subDt);
        stepSpring(sp.TS, subDt);
        stepSpring(sp.R, subDt);
        stepSpring(sp.HT, subDt);
        stepSpring(sp.HB, subDt);
        stepSpring(sp.HO, subDt);
        for (let i = 0; i < sp.optS.length; i++) {
          stepSpring(sp.optS[i], subDt);
          stepSpring(sp.optK[i], subDt);
        }
      }

      renderFrame();

      const allSettled =
        timersRef.current.length === 0 &&
        isSpringSettled(sp.H) &&
        isSpringSettled(sp.C) &&
        isSpringSettled(sp.O) &&
        isSpringSettled(sp.TS) &&
        isSpringSettled(sp.R) &&
        isSpringSettled(sp.HT) &&
        isSpringSettled(sp.HB) &&
        isSpringSettled(sp.HO) &&
        sp.optS.every((s) => isSpringSettled(s)) &&
        sp.optK.every((s) => isSpringSettled(s));

      if (allSettled) {
        sp.H.x = sp.H.t;
        sp.H.v = 0;
        sp.C.x = sp.C.t;
        sp.C.v = 0;
        sp.O.x = sp.O.t;
        sp.O.v = 0;
        sp.TS.x = sp.TS.t;
        sp.TS.v = 0;
        sp.R.x = sp.R.t;
        sp.R.v = 0;
        sp.HT.x = sp.HT.t;
        sp.HT.v = 0;
        sp.HB.x = sp.HB.t;
        sp.HB.v = 0;
        sp.HO.x = sp.HO.t;
        sp.HO.v = 0;
        sp.optS.forEach((s) => {
          s.x = s.t;
          s.v = 0;
        });
        sp.optK.forEach((s) => {
          s.x = s.t;
          s.v = 0;
        });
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

  const setSlotContent = useCallback(
    (slotIdx: 0 | 1, opt: ReadingStatusOption<T>) => {
      const dotEl = slotIdx === 0 ? slotADotRef.current : slotBDotRef.current;
      const textEl =
        slotIdx === 0 ? slotATextRef.current : slotBTextRef.current;
      if (dotEl) {
        if (opt.color) {
          dotEl.style.display = 'block';
          dotEl.style.backgroundColor = opt.color;
        } else {
          dotEl.style.display = 'none';
        }
      }
      if (textEl) textEl.textContent = opt.label;
    },
    [],
  );

  const scrollOptionIntoView = useCallback(
    (idx: number, center = false) => {
      const menuEl = menuRef.current;
      if (!menuEl) return;
      const {targetHeight, isScrollable} = getHeights(
        optionsRef.current.length,
      );
      if (!isScrollable) return;
      const itemTop = PAD + idx * rowHeight;
      const itemBottom = itemTop + rowHeight;
      if (center) {
        menuEl.scrollTop = Math.max(
          0,
          itemTop - targetHeight / 2 + rowHeight / 2,
        );
      } else if (itemTop - PAD < menuEl.scrollTop) {
        menuEl.scrollTop = Math.max(0, itemTop - PAD);
      } else if (itemBottom + PAD > menuEl.scrollTop + targetHeight) {
        menuEl.scrollTop = itemBottom + PAD - targetHeight;
      }
    },
    [getHeights, rowHeight],
  );

  const hoverOption = useCallback(
    (i: number, snap = false, ensureVisible = false) => {
      const sp = springsRef.current;
      const opts = optionsRef.current;
      if (!sp || i === hovRef.current || i < 0 || i >= opts.length) return;

      const top = PAD + i * rowHeight;
      if (snap || hovRef.current < 0) {
        sp.HT.x = sp.HT.t = top;
        sp.HB.x = sp.HB.t = top + rowHeight;
        sp.HT.v = 0;
        sp.HB.v = 0;
      } else {
        const down = i > hovRef.current;
        tuneSpring(down ? sp.HB : sp.HT, 620, 36, reduceMotion);
        tuneSpring(down ? sp.HT : sp.HB, 200, 20, reduceMotion);
        sp.HT.t = top;
        sp.HB.t = top + rowHeight;
      }

      hovRef.current = i;
      sp.HO.t = 1;
      if (trigRef.current) {
        trigRef.current.setAttribute(
          'aria-activedescendant',
          `${baseId}-opt-${i}`,
        );
      }
      if (ensureVisible) {
        scrollOptionIntoView(i, false);
      }
      wake();
    },
    [baseId, reduceMotion, rowHeight, scrollOptionIntoView, wake],
  );

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      const sp = springsRef.current;
      if (!sp || openRef.current === nextOpen) return;

      openRef.current = nextOpen;
      cancelByTag('stagger');
      cancelByTag('autoClose');

      if (trigRef.current) {
        trigRef.current.setAttribute('aria-expanded', String(nextOpen));
      }

      const {targetHeight} = getHeights(optionsRef.current.length);
      sp.H.t = nextOpen ? targetHeight : 0;
      sp.C.t = nextOpen ? 1 : 0;
      sp.O.t = nextOpen ? 1 : 0;

      const n = optionsRef.current.length;
      const selIdx = selRef.current;
      const visibleWindow = Math.max(1, Math.floor(targetHeight / rowHeight));
      const baseVisibleStart = Math.max(
        0,
        Math.min(
          n - visibleWindow,
          selIdx - Math.floor(visibleWindow / 2),
        ),
      );

      sp.optS.forEach((optSpring, idx) => {
        if (nextOpen) {
          const relIdx = Math.max(0, Math.min(idx - baseVisibleStart, 8));
          const delay =
            n > visibleWindow
              ? idx < baseVisibleStart || idx >= baseVisibleStart + visibleWindow
                ? 0.04
                : 0.04 + relIdx * 0.032
              : 0.05 + Math.min(idx, 8) * 0.045;
          after(
            delay,
            () => {
              optSpring.t = openRef.current ? 1 : 0;
            },
            'stagger',
          );
        } else {
          const delay = Math.min(n - 1 - idx, 5) * 0.015;
          after(
            delay,
            () => {
              optSpring.t = openRef.current ? 1 : 0;
            },
            'stagger',
          );
        }
      });

      if (nextOpen) {
        scrollOptionIntoView(selRef.current, true);
        hoverOption(selRef.current, true);
      } else {
        hovRef.current = -1;
        sp.HO.t = 0;
        if (trigRef.current) {
          trigRef.current.removeAttribute('aria-activedescendant');
        }
      }

      wake();
    },
    [
      after,
      cancelByTag,
      getHeights,
      hoverOption,
      rowHeight,
      scrollOptionIntoView,
      wake,
    ],
  );

  const selectOption = useCallback(
    (i: number) => {
      const sp = springsRef.current;
      const opts = optionsRef.current;
      if (!sp || i < 0 || i >= opts.length) return;

      const nextOpt = opts[i];
      const changed = i !== selRef.current;

      if (changed) {
        selRef.current = i;
        frontRef.current = frontRef.current === 0 ? 1 : 0;
        setSlotContent(frontRef.current, nextOpt);
        sp.R.x = 0;
        sp.R.v = 0;
        sp.R.t = 1;
      }

      sp.optK.forEach((pk, idx) => {
        pk.t = idx === i ? 1 : 0;
      });
      optElsRef.current.forEach((el, idx) => {
        if (el) el.setAttribute('aria-selected', String(idx === i));
      });

      sp.TS.x = 0.955;
      cancelByTag('autoClose');
      after(0.24, () => setOpen(false), 'autoClose');
      wake();

      if (changed) {
        onChangeRef.current(nextOpt.value);
      }
    },
    [after, cancelByTag, setOpen, setSlotContent, wake],
  );

  useEffect(() => {
    const sp = springsRef.current;
    if (!sp) return;
    const nextIdx = Math.max(
      0,
      options.findIndex((o) => o.value === value),
    );
    if (nextIdx !== selRef.current) {
      selRef.current = nextIdx;
      frontRef.current = frontRef.current === 0 ? 1 : 0;
      const nextOpt = options[nextIdx];
      if (nextOpt) {
        setSlotContent(frontRef.current, nextOpt);
      }
      sp.R.x = 0;
      sp.R.v = 0;
      sp.R.t = 1;
      sp.optK.forEach((pk, idx) => {
        pk.t = idx === nextIdx ? 1 : 0;
      });
      optElsRef.current.forEach((el, idx) => {
        if (el) el.setAttribute('aria-selected', String(idx === nextIdx));
      });
      wake();
    }
  }, [options, setSlotContent, value, wake]);

  useEffect(() => {
    const initial = optionsRef.current[selRef.current];
    if (initial) {
      setSlotContent(frontRef.current, initial);
    }
    renderFrame();
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [renderFrame, setSlotContent]);

  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      if (!openRef.current || !e.isTrusted) return;
      const path = e.composedPath();
      if (ddRef.current && !path.includes(ddRef.current)) {
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [setOpen]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!openRef.current) {
        setOpen(true);
      } else {
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        hoverOption(hovRef.current + delta, false, true);
      }
    } else if (
      (e.key === 'Enter' || e.key === ' ') &&
      openRef.current &&
      hovRef.current > -1
    ) {
      e.preventDefault();
      selectOption(hovRef.current);
    } else if (e.key === 'Escape' && openRef.current) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div
      ref={ddRef}
      className={`relative select-none ${fullWidth ? 'w-full' : 'w-[172px]'} ${className}`}
      style={{height}}
    >
      <button
        ref={trigRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded="false"
        aria-controls={menuId}
        aria-label={ariaLabel}
        onClick={() => {
          if (springsRef.current) {
            springsRef.current.TS.x = 0.965;
          }
          setOpen(!openRef.current);
        }}
        onKeyDown={handleTriggerKeyDown}
        className="w-full h-full flex items-center gap-2.5 pl-3 pr-2.5 rounded-xl bg-[#fcf9f2] border border-[#c4b393] hover:border-[#4a5a78] text-[#23324f] shadow-[0_1px_2px_rgba(35,50,79,0.06)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45]"
        style={{willChange: 'transform'}}
      >
        <span
          className="relative flex-1 overflow-hidden"
          style={{height}}
        >
          <span
            ref={slotARef}
            className="absolute inset-0 flex items-center gap-2"
            style={{willChange: 'transform, opacity'}}
          >
            <span
              ref={slotADotRef}
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                display: initialOpt?.color ? 'block' : 'none',
                backgroundColor: initialOpt?.color ?? '#667591',
              }}
            />
            <span
              ref={slotATextRef}
              className="text-[13px] font-medium tracking-[-0.01em] text-[#23324f] whitespace-nowrap truncate"
            >
              {initialOpt?.label ?? ''}
            </span>
          </span>

          <span
            ref={slotBRef}
            className="absolute inset-0 flex items-center gap-2"
            style={{
              willChange: 'transform, opacity',
              opacity: 0,
            }}
          >
            <span
              ref={slotBDotRef}
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{display: initialOpt?.color ? 'block' : 'none'}}
            />
            <span
              ref={slotBTextRef}
              className="text-[13px] font-medium tracking-[-0.01em] text-[#23324f] whitespace-nowrap truncate"
            />
          </span>
        </span>

        <svg
          ref={chevRef}
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 text-[#4a5a78] shrink-0"
          style={{willChange: 'transform'}}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        ref={menuRef}
        id={menuId}
        role="listbox"
        aria-label={ariaLabel}
        className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} w-full rounded-2xl bg-[#fcf9f2] border border-[#c4b393] shadow-[0_14px_34px_rgba(35,50,79,0.14)]`}
        style={{
          top: height + GAP,
          height: 0,
          padding: PAD,
          minWidth: minMenuWidth,
          transformOrigin: '50% 0',
          visibility: 'hidden',
          overscrollBehavior: 'contain',
          willChange: 'transform, height, opacity',
        }}
      >
        <div
          ref={hlRef}
          aria-hidden="true"
          className="absolute rounded-[11px] bg-[#e2d5bb] pointer-events-none"
          style={{
            left: PAD,
            right: PAD,
            top: 0,
            opacity: 0,
            willChange: 'transform, height',
          }}
        />

        {options.map((opt, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <div
              key={opt.value}
              id={`${baseId}-opt-${idx}`}
              ref={(el) => {
                optElsRef.current[idx] = el;
              }}
              role="option"
              aria-selected={isSelected}
              title={opt.label}
              onPointerEnter={() => {
                if (openRef.current) hoverOption(idx);
              }}
              onPointerMove={() => {
                if (openRef.current) hoverOption(idx);
              }}
              onClick={() => {
                if (openRef.current) selectOption(idx);
              }}
              className="relative z-10 flex items-center gap-2.5 px-2.5 rounded-[11px] text-[#23324f] cursor-pointer"
              style={{
                height: rowHeight,
                opacity: 0,
                willChange: 'transform, opacity',
              }}
            >
              {opt.color && (
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{backgroundColor: opt.color}}
                />
              )}
              <span className="flex-1 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap truncate">
                {opt.label}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-4 h-4 text-[#d66f45] shrink-0"
              >
                <path
                  ref={(el) => {
                    tickPathsRef.current[idx] = el;
                  }}
                  d="M5 12.5l4.5 4.5L19 7.5"
                  style={{
                    strokeDasharray: 22,
                    strokeDashoffset: isSelected ? 0 : 22,
                  }}
                />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}
