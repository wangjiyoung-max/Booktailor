import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';

export type LoadingSuccessPhase = 'idle' | 'load' | 'done';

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

function stepSpring(s: SpringVal, dt: number) {
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
}

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.replace('#', '');
  const num = parseInt(normalized, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const clamped = clamp(t, 0, 1);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

const VARIANT_COLORS = {
  dark: {
    idle: '#24211f',
    hover: '#3a3531',
    done: '#267349',
  },
  accent: {
    idle: '#b54949',
    hover: '#993939',
    done: '#267349',
  },
} as const;

/**
 * Helper hook for running an async submission with guaranteed Loading -> Success
 * morph visibility before optional post-success callbacks (e.g. closing a modal).
 */
export function useLoadingSuccess() {
  const [phase, setPhase] = useState<LoadingSuccessPhase>('idle');
  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const wait = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        timersRef.current.push(id);
      }),
    [],
  );

  const run = useCallback(
    async <T,>(
      task: () => Promise<T>,
      options?: {
        minLoadMs?: number;
        doneHoldMs?: number;
        onBeforeReset?: () => void;
      },
    ): Promise<T | undefined> => {
      clearTimers();
      const minLoadMs = options?.minLoadMs ?? 680;
      const doneHoldMs = options?.doneHoldMs ?? 1500;
      const startedAt = performance.now();

      setPhase('load');
      try {
        const result = await task();
        const elapsed = performance.now() - startedAt;
        if (elapsed < minLoadMs) {
          await wait(minLoadMs - elapsed);
        }
        if (!mountedRef.current) return result;

        setPhase('done');
        await wait(doneHoldMs);
        if (!mountedRef.current) return result;

        options?.onBeforeReset?.();
        setPhase('idle');
        return result;
      } catch (err) {
        if (mountedRef.current) {
          setPhase('idle');
        }
        throw err;
      }
    },
    [clearTimers, wait],
  );

  const reset = useCallback(() => {
    clearTimers();
    if (mountedRef.current) {
      setPhase('idle');
    }
  }, [clearTimers]);

  return {phase, run, reset};
}

interface LoadingSuccessButtonProps {
  phase: LoadingSuccessPhase;
  idleLabel: string;
  doneLabel?: string;
  loadingAriaLabel?: string;
  type?: 'submit' | 'button';
  form?: string;
  variant?: 'dark' | 'accent';
  height?: number;
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
  onClick?: () => void;
}

export function LoadingSuccessButton({
  phase,
  idleLabel,
  doneLabel = '저장 완료',
  loadingAriaLabel = '처리 중입니다',
  type = 'submit',
  form,
  variant = 'dark',
  height = 44,
  fullWidth = false,
  disabled = false,
  className = '',
  onClick,
}: LoadingSuccessButtonProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const idleRef = useRef<HTMLSpanElement | null>(null);
  const spinRef = useRef<HTMLSpanElement | null>(null);
  const doneRef = useRef<HTMLSpanElement | null>(null);
  const tickRef = useRef<SVGPathElement | null>(null);

  const idleMeasureRef = useRef<HTMLSpanElement | null>(null);
  const doneMeasureRef = useRef<HTMLSpanElement | null>(null);

  const [measuredWidths, setMeasuredWidths] = useState<{
    idle: number;
    done: number;
  }>({idle: 140, done: 132});

  const phaseRef = useRef<LoadingSuccessPhase>(phase);
  phaseRef.current = phase;

  const isHoveredRef = useRef(false);
  const colorsRef = useRef(VARIANT_COLORS[variant]);
  colorsRef.current = VARIANT_COLORS[variant];

  const widthsRef = useRef(measuredWidths);
  widthsRef.current = measuredWidths;

  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const measure = useCallback(() => {
    const idleTextW = idleMeasureRef.current?.offsetWidth ?? 88;
    const doneTextW = doneMeasureRef.current?.offsetWidth ?? 64;
    const doneWidth = Math.max(height + 76, Math.ceil(doneTextW + 58));

    let idleWidth = Math.max(height + 64, Math.ceil(idleTextW + 44));
    if (fullWidth && wrapperRef.current) {
      const containerW = wrapperRef.current.clientWidth;
      if (containerW > 0) {
        idleWidth = Math.max(height + 64, containerW);
      }
    }
    setMeasuredWidths((prev) =>
      prev.idle === idleWidth && prev.done === doneWidth
        ? prev
        : {idle: idleWidth, done: doneWidth},
    );
  }, [fullWidth, height]);

  useLayoutEffect(() => {
    measure();
  }, [measure, idleLabel, doneLabel]);

  useEffect(() => {
    if (!fullWidth || !wrapperRef.current) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, [fullWidth, measure]);

  // Persistent spring targets stored in refs so phase transitions animate smoothly
  const springsRef = useRef<{
    W: SpringVal;
    T: SpringVal;
    P: SpringVal;
    D: SpringVal;
    G: SpringVal;
    K: SpringVal;
  } | null>(null);

  useEffect(() => {
    const btnEl = btnRef.current;
    const idleEl = idleRef.current;
    const spinEl = spinRef.current;
    const doneEl = doneRef.current;
    const tickEl = tickRef.current;
    if (!btnEl || !idleEl || !spinEl || !doneEl || !tickEl) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const initialW = widthsRef.current.idle;
    const springs = {
      W: createSpring(initialW, 420, 28, reduceMotion),
      T: createSpring(1, 420, 28, reduceMotion),
      P: createSpring(0, 420, 28, reduceMotion),
      D: createSpring(0, 420, 28, reduceMotion),
      G: createSpring(0, 360, 28, reduceMotion),
      K: createSpring(0, 320, 26, reduceMotion),
    };
    springsRef.current = springs;

    const tickLength = tickEl.getTotalLength() || 22;
    tickEl.style.strokeDasharray = `${tickLength}`;
    tickEl.style.strokeDashoffset = `${tickLength}`;

    let spinAngle = 0;
    let last = performance.now();
    let rafId = 0;
    let destroyed = false;

    const loop = (now: number) => {
      if (destroyed) return;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      spinAngle = (spinAngle + dt * 360) % 360;

      const currentPhase = phaseRef.current;
      const {idle: idleW, done: doneW} = widthsRef.current;

      if (currentPhase === 'idle') {
        springs.W.t = idleW;
        springs.T.t = 1;
        springs.P.t = 0;
        springs.D.t = 0;
        springs.G.t = 0;
        springs.K.t = 0;
      } else if (currentPhase === 'load') {
        springs.W.t = height;
        springs.T.t = 0;
        springs.P.t = 1;
        springs.D.t = 0;
        springs.G.t = 0;
        springs.K.t = 0;
      } else {
        springs.W.t = doneW;
        springs.T.t = 0;
        springs.P.t = 0;
        springs.D.t = 1;
        springs.G.t = 1;
        springs.K.t = 1;
      }

      const sub = 4;
      for (let i = 0; i < sub; i++) {
        const subDt = dt / sub;
        stepSpring(springs.W, subDt);
        stepSpring(springs.T, subDt);
        stepSpring(springs.P, subDt);
        stepSpring(springs.D, subDt);
        stepSpring(springs.G, subDt);
        stepSpring(springs.K, subDt);
      }

      const wPx = Math.max(height, springs.W.x);
      btnEl.style.width = `${wPx.toFixed(1)}px`;

      const palette = colorsRef.current;
      const idleColor =
        isHoveredRef.current &&
        currentPhase === 'idle' &&
        !disabledRef.current
          ? palette.hover
          : palette.idle;
      btnEl.style.backgroundColor = lerpColor(
        idleColor,
        palette.done,
        springs.G.x,
      );

      // Idle label
      const tVal = clamp(springs.T.x, 0, 1);
      idleEl.style.opacity = tVal.toFixed(3);
      idleEl.style.transform = `translateY(${((1 - springs.T.x) * -8).toFixed(2)}px)`;

      // Spinner ring
      const pVal = clamp(springs.P.x, 0, 1);
      spinEl.style.opacity = pVal.toFixed(3);
      const pScale = 0.5 + 0.5 * clamp(springs.P.x, 0, 1.2);
      spinEl.style.transform = `translate(-50%, -50%) scale(${pScale.toFixed(3)}) rotate(${spinAngle.toFixed(1)}deg)`;

      // Done state (check + text)
      const dVal = clamp(springs.D.x, 0, 1);
      doneEl.style.opacity = dVal.toFixed(3);
      doneEl.style.transform = `translateY(${((1 - springs.D.x) * 8).toFixed(2)}px)`;

      // Self-drawing SVG checkmark
      const kVal = clamp(springs.K.x, 0, 1);
      tickEl.style.strokeDashoffset = `${(tickLength * (1 - kVal)).toFixed(2)}`;

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
    };
  }, [height]);

  const isInteractiveDisabled = disabled || phase !== 'idle';
  const showDimmed = disabled && phase === 'idle';

  return (
    <div
      ref={wrapperRef}
      className={`relative flex items-center justify-center ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {/* Hidden sizers for accurate text measurement */}
      <span
        ref={idleMeasureRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 whitespace-nowrap text-sm font-semibold"
      >
        {idleLabel}
      </span>
      <span
        ref={doneMeasureRef}
        aria-hidden="true"
        className="pointer-events-none fixed -left-[9999px] top-0 whitespace-nowrap text-sm font-semibold"
      >
        {doneLabel}
      </span>

      <button
        ref={btnRef}
        type={type}
        form={form}
        disabled={isInteractiveDisabled}
        onClick={onClick}
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
        }}
        aria-busy={phase === 'load'}
        aria-label={
          phase === 'load'
            ? loadingAriaLabel
            : phase === 'done'
              ? doneLabel
              : idleLabel
        }
        style={{
          height: `${height}px`,
          width: `${measuredWidths.idle}px`,
        }}
        className={`relative inline-flex items-center justify-center rounded-full overflow-hidden text-white text-sm font-semibold select-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2 transition-opacity duration-150 ${
          showDimmed
            ? 'opacity-40 cursor-not-allowed'
            : phase !== 'idle'
              ? 'cursor-default'
              : 'cursor-pointer'
        }`}
      >
        {/* Idle Label */}
        <span
          ref={idleRef}
          className="relative z-[1] px-4 whitespace-nowrap pointer-events-none"
        >
          {idleLabel}
        </span>

        {/* Conic-Gradient Circular Spinner */}
        <span
          ref={spinRef}
          aria-hidden="true"
          style={{
            background: 'conic-gradient(from 0deg, transparent 25%, #ffffff 100%)',
            WebkitMask:
              'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
            mask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 2px))',
          }}
          className="absolute left-1/2 top-1/2 w-5 h-5 rounded-full pointer-events-none opacity-0"
        />

        {/* Done Check + Label */}
        <span
          ref={doneRef}
          aria-hidden={phase !== 'done'}
          className="absolute inset-0 flex items-center justify-center gap-1.5 whitespace-nowrap pointer-events-none opacity-0"
        >
          <svg
            viewBox="0 0 24 24"
            className="w-[18px] h-[18px] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path ref={tickRef} d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
          <span>{doneLabel}</span>
        </span>
      </button>
    </div>
  );
}
