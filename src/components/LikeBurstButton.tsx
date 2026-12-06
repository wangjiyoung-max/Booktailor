import {useEffect, useRef} from 'react';

interface SpringVal {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

const DOT_COLORS = [
  '#d66f45',
  '#435a86',
  '#e2d5bb',
  '#23324f',
  '#6b82ad',
  '#e38d68',
  '#d66f45',
  '#435a86',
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

function lerpRgb(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): string {
  const u = clamp(t, 0, 1);
  const r = Math.round(from[0] + (to[0] - from[0]) * u);
  const g = Math.round(from[1] + (to[1] - from[1]) * u);
  const b = Math.round(from[2] + (to[2] - from[2]) * u);
  return `rgb(${r}, ${g}, ${b})`;
}

interface LikeBurstButtonProps {
  liked: boolean;
  count: number;
  onToggle: () => void;
  resetKey?: string;
  label?: string;
  className?: string;
}

export function LikeBurstButton({
  liked,
  count,
  onToggle,
  resetKey,
  label = '좋아요',
  className = '',
}: LikeBurstButtonProps) {
  const heartRef = useRef<SVGSVGElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const burstRef = useRef<HTMLSpanElement | null>(null);
  const colRef = useRef<HTMLSpanElement | null>(null);

  const reduceMotionRef = useRef(false);
  const prevResetKeyRef = useRef<string | undefined>(resetKey);
  const prevLikedRef = useRef<boolean>(liked);

  const springsRef = useRef<{
    H: SpringVal;
    F: SpringVal;
    N: SpringVal;
    bt: number;
  } | null>(null);

  // Compute stable two-row slot values so baseCount stays fixed across a 0<->1 roll
  const lowCount = liked ? Math.max(0, count - 1) : count;

  useEffect(() => {
    const heartEl = heartRef.current;
    const pathEl = pathRef.current;
    const burstEl = burstRef.current;
    const colEl = colRef.current;
    if (!heartEl || !pathEl || !burstEl || !colEl) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    reduceMotionRef.current = reduceMotion;

    burstEl.innerHTML = '';
    const dots = DOT_COLORS.map((color, i) => {
      const el = document.createElement('i');
      el.style.position = 'absolute';
      el.style.left = '-2.5px';
      el.style.top = '-2.5px';
      el.style.width = '5px';
      el.style.height = '5px';
      el.style.borderRadius = '9999px';
      el.style.background = color;
      el.style.opacity = '0';
      el.style.willChange = 'transform, opacity';
      burstEl.appendChild(el);
      return {
        el,
        a: (i / DOT_COLORS.length) * Math.PI * 2 + 0.2,
      };
    });

    const initialOn = prevLikedRef.current ? 1 : 0;
    const state = {
      H: createSpring(1, 520, 13, reduceMotion),
      F: createSpring(initialOn, 300, 26, reduceMotion),
      N: createSpring(initialOn, 260, 20, reduceMotion),
      bt: 9,
    };
    springsRef.current = state;

    let last = performance.now();
    let rafId = 0;
    let destroyed = false;

    const loop = (now: number) => {
      if (destroyed) return;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      state.bt += dt;

      const sub = 4;
      for (let i = 0; i < sub; i++) {
        const subDt = dt / sub;
        stepSpring(state.H, subDt);
        stepSpring(state.F, subDt);
        stepSpring(state.N, subDt);
      }

      const sq = state.H.x;
      const sx = sq * (2 - Math.min(sq, 1.15));
      heartEl.style.transform = `scale(${sx.toFixed(4)}, ${sq.toFixed(4)})`;

      const f = clamp(state.F.x, 0, 1);
      pathEl.style.fill =
        f > 0.005
          ? `rgba(214, 111, 69, ${f.toFixed(3)})`
          : 'transparent';
      pathEl.style.stroke = lerpRgb([74, 90, 120], [214, 111, 69], f);

      const k = clamp(state.bt / 0.55, 0, 1);
      const e = 1 - Math.pow(1 - k, 3);
      dots.forEach((d, idx) => {
        if (reduceMotionRef.current || k >= 1) {
          d.el.style.opacity = '0';
          return;
        }
        const r = 9 + e * (19 + (idx % 2) * 5);
        d.el.style.opacity = (1 - k * k).toFixed(3);
        d.el.style.transform = `translate(${(Math.cos(d.a) * r).toFixed(2)}px, ${(Math.sin(d.a) * r).toFixed(2)}px) scale(${(1 - 0.7 * k).toFixed(3)})`;
      });

      colEl.style.transform = `translateY(${(-20 * state.N.x).toFixed(2)}px)`;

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
    const s = springsRef.current;
    if (!s) {
      prevResetKeyRef.current = resetKey;
      prevLikedRef.current = liked;
      return;
    }

    const keyChanged = prevResetKeyRef.current !== resetKey;
    if (keyChanged) {
      prevResetKeyRef.current = resetKey;
      prevLikedRef.current = liked;
      const target = liked ? 1 : 0;
      s.H.x = s.H.t = 1;
      s.H.v = 0;
      s.F.x = s.F.t = target;
      s.F.v = 0;
      s.N.x = s.N.t = target;
      s.N.v = 0;
      s.bt = 9;
      return;
    }

    if (prevLikedRef.current !== liked) {
      prevLikedRef.current = liked;
      if (liked) {
        if (!reduceMotionRef.current) {
          s.H.x = 0.6;
          s.H.v = 9;
          s.bt = 0;
        }
        s.F.t = 1;
        s.N.t = 1;
      } else {
        if (!reduceMotionRef.current) {
          s.H.x = 0.85;
          s.H.v = 3;
        }
        s.F.t = 0;
        s.N.t = 0;
      }
    }
  }, [liked, resetKey]);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={liked}
      aria-label={`${label} (${count}명 공감${liked ? ', 선택됨' : ''})`}
      className={`inline-flex items-center gap-2 h-9 px-3.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer select-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] ${
        liked
          ? 'bg-[#fae8df] border-[#d66f45]/55 text-[#b84f27]'
          : 'bg-[#dce3ef] border-[#9aa9c7] text-[#23324f] hover:border-[#d66f45]/60'
      } ${className}`}
    >
      <span className="relative w-5 h-5 shrink-0 flex items-center justify-center">
        <span
          ref={burstRef}
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 w-0 h-0 pointer-events-none"
        />
        <svg
          ref={heartRef}
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="w-5 h-5 overflow-visible will-change-transform"
        >
          <path
            ref={pathRef}
            d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.5 7.1 4.5c2 0 3.6 1.1 4.9 3 1.3-1.9 2.9-3 4.9-3 3.2 0 5.4 3.1 4.3 6.4-1.6 4.8-9.2 9.4-9.2 9.4z"
            fill={liked ? '#d66f45' : 'transparent'}
            stroke={liked ? '#d66f45' : '#4a5a78'}
            strokeWidth={1.9}
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <span>{label}</span>

      <span className="relative h-[20px] overflow-hidden tabular-nums font-bold">
        <span ref={colRef} className="flex flex-col will-change-transform">
          <b className="block h-[20px] leading-[20px] font-bold">
            {lowCount.toLocaleString('ko-KR')}
          </b>
          <b className="block h-[20px] leading-[20px] font-bold">
            {(lowCount + 1).toLocaleString('ko-KR')}
          </b>
        </span>
      </span>
    </button>
  );
}
