'use client';

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';

const THEME = {
  '--cb-bg': '#dce3ef',
  '--cb-bg-hover': '#cfd9ea',
  '--cb-text': '#23324f',
  '--cb-strong': '#23324f',
  '--cb-placeholder': '#667591',
  '--cb-muted': '#4a5a78',
  '--cb-key': 'rgba(35, 50, 79, 0.08)',
  '--cb-key-on': 'rgba(214, 111, 69, 0.22)',
} as CSSProperties;

const PRESS = {stiffness: 520, damping: 34, mass: 0.6};
const openSpring = (bounce: number) => ({
  type: 'spring' as const,
  stiffness: 300,
  damping: 34 - (Math.min(100, Math.max(0, bounce)) / 100) * 20,
});
const SWAP = {duration: 0.18, ease: [0.23, 1, 0.32, 1]} as const;

type Modifier = 'mod' | 'ctrl' | 'alt' | 'shift';
const MODIFIERS: Modifier[] = ['mod', 'ctrl', 'alt', 'shift'];
const MAC: Record<Modifier, string> = {
  mod: '⌘',
  ctrl: '⌃',
  alt: '⌥',
  shift: '⇧',
};
const PC: Record<Modifier, string> = {
  mod: 'Ctrl',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
};

function parse(shortcut: string) {
  const parts = shortcut
    .toLowerCase()
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  const modifiers = parts.filter((p): p is Modifier =>
    MODIFIERS.includes(p as Modifier),
  );
  const key = parts.find((p) => !MODIFIERS.includes(p as Modifier)) ?? 'k';
  return {modifiers, key};
}

const isKey = (e: KeyboardEvent, key: string) =>
  e.key.toLowerCase() === key ||
  e.code === `Key${key.toUpperCase()}` ||
  e.code === `Digit${key}`;

const noSubscribe = () => () => {};
function readIsMac() {
  const nav = navigator as Navigator & {userAgentData?: {platform?: string}};
  return /mac|iphone|ipad|ipod/i.test(
    nav.userAgentData?.platform ?? navigator.platform,
  );
}

function isDown(m: Modifier, e: KeyboardEvent, mac: boolean) {
  if (m === 'mod') return mac ? e.metaKey : e.ctrlKey;
  if (m === 'ctrl') return e.ctrlKey;
  if (m === 'alt') return e.altKey;
  return e.shiftKey;
}

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement &&
  (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function Key({
  label,
  on = false,
  className = '',
}: {
  label: string;
  on?: boolean;
  className?: string;
}) {
  return (
    <kbd
      data-on={on || undefined}
      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--cb-key)] px-1.5 font-sans text-[11px] font-medium leading-none text-[var(--cb-muted)] transition-colors duration-150 data-[on]:bg-[var(--cb-key-on)] data-[on]:text-[var(--cb-strong)] data-[on]:duration-75 ${className}`}
    >
      {label}
    </kbd>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 shrink-0 text-[var(--cb-muted)]"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

type Props = {
  children?: ReactNode;
  shortcut?: string;
  showShortcut?: boolean;
  placeholder?: string;
  onSearch?: (query: string) => void;
  onOpenChange?: (open: boolean) => void;
  renderDropdown?: (query: string, close: () => void) => ReactNode;
  width?: number;
  bounce?: number;
  autoClose?: number;
  className?: string;
  style?: CSSProperties;
};

export default function CommandButton({
  children = '검색',
  shortcut = 'mod+k',
  showShortcut = false,
  placeholder = '도서명, 저자 검색...',
  onSearch,
  onOpenChange,
  renderDropdown,
  width = 270,
  bounce = 30,
  autoClose,
  className = '',
  style,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  const mac = useSyncExternalStore(noSubscribe, readIsMac, () => null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [held, setHeld] = useState<{mods: Modifier[]; key: boolean}>({
    mods: [],
    key: false,
  });

  const pressTarget = useMotionValue(1);
  const scale = useSpring(pressTarget, PRESS);
  const press = (down: boolean) => pressTarget.set(down && !reduce ? 0.97 : 1);

  const {modifiers, key} = parse(shortcut);
  const live = useRef({modifiers, key, open});
  useLayoutEffect(() => {
    live.current = {modifiers, key, open};
  });
  const takeFocus = useRef(false);

  const openWith = (trusted: boolean) => {
    takeFocus.current = trusted;
    setOpen(true);
    onOpenChange?.(true);
  };
  const close = () => {
    if (!live.current.open) return;
    setOpen(false);
    setQuery('');
    onOpenChange?.(false);
    input.current?.blur();
  };

  useEffect(() => {
    if (mac === null) return;
    const sync = (e: KeyboardEvent, down: boolean) => {
      const {modifiers: mods, key: k} = live.current;
      const next = {
        mods: mods.filter((m) => isDown(m, e, mac)),
        key: down && isKey(e, k),
      };
      setHeld((cur) =>
        cur.key === next.key && cur.mods.join() === next.mods.join()
          ? cur
          : next,
      );
      press(next.key || next.mods.length > 0);
    };
    const onDown = (e: KeyboardEvent) => {
      const {modifiers: mods, key: k, open: isOpen} = live.current;
      if (isOpen) return;
      if (!mods.some((m) => m !== 'shift') && typing(e.target)) return;
      sync(e, true);
      if (
        !e.repeat &&
        mods.every((m) => isDown(m, e, mac)) &&
        isKey(e, k)
      ) {
        e.preventDefault();
        openWith(e.isTrusted);
      }
    };
    const onUp = (e: KeyboardEvent) => sync(e, false);
    const release = () => {
      setHeld({mods: [], key: false});
      press(false);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', release);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mac]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useEffect(() => {
    if (!open || !autoClose || query) return;
    const t = setTimeout(() => close(), autoClose);
    return () => clearTimeout(t);
  }, [open, autoClose, query]);

  const labels = mac === false ? PC : MAC;
  const dropdownContent = open && renderDropdown ? renderDropdown(query, close) : null;

  return (
    <div ref={root} className="relative">
      <motion.div
        layout
        transition={{layout: reduce ? {duration: 0} : openSpring(bounce)}}
        style={{
          ...THEME,
          ...style,
          scale,
          borderRadius: 20,
          width: open ? width : 'auto',
        }}
        onPointerDown={() => {
          if (open) return;
          press(true);
        }}
        onPointerUp={() => press(false)}
        onPointerLeave={() => press(false)}
        className={`relative flex h-10 items-center overflow-hidden bg-[var(--cb-bg)] text-sm font-medium text-[var(--cb-text)] transition-colors duration-150 ${
          open ? '' : 'hover:bg-[var(--cb-bg-hover)]'
        } ${className}`}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {open ? (
            <motion.div
              key="field"
              className="flex w-full items-center gap-2 pl-3.5 pr-2.5"
              initial={{opacity: 0, filter: 'blur(4px)'}}
              animate={{
                opacity: 1,
                filter: 'blur(0px)',
                transition: {...SWAP, delay: 0.06},
              }}
              exit={{opacity: 0, filter: 'blur(4px)', transition: SWAP}}
              onAnimationStart={() =>
                takeFocus.current && input.current?.focus({preventScroll: true})
              }
            >
              <SearchIcon />
              <input
                ref={input}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    close();
                  }
                  if (e.key === 'Enter' && query.trim()) {
                    e.preventDefault();
                    const q = query.trim();
                    onSearch?.(q);
                    close();
                  }
                }}
                onBlur={() => !query && close()}
                placeholder={placeholder}
                aria-label={placeholder}
                className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--cb-strong)] outline-none placeholder:text-[var(--cb-placeholder)]"
              />
              <button
                type="button"
                onClick={close}
                aria-label="검색 닫기"
                className="cursor-pointer"
              >
                <Key label="Esc" />
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="button"
              type="button"
              aria-label="도서 검색 열기"
              aria-keyshortcuts={[
                ...modifiers.map((m) =>
                  m === 'mod'
                    ? mac
                      ? 'Meta'
                      : 'Control'
                    : m[0].toUpperCase() + m.slice(1),
                ),
                key.toUpperCase(),
              ].join('+')}
              aria-expanded={false}
              onClick={(e) => openWith(e.isTrusted)}
              className={`flex h-10 cursor-pointer select-none items-center gap-2.5 whitespace-nowrap outline-none ${
                showShortcut ? 'pl-3.5 pr-2.5' : 'px-3.5'
              }`}
              initial={{opacity: 0, filter: 'blur(4px)'}}
              animate={{
                opacity: 1,
                filter: 'blur(0px)',
                transition: {...SWAP, delay: 0.06},
              }}
              exit={{opacity: 0, filter: 'blur(4px)', transition: SWAP}}
            >
              <span className="inline-flex items-center gap-1.5 text-[13px]">
                <SearchIcon />
                <span>{children}</span>
              </span>
              {showShortcut && (
                <span
                  aria-hidden="true"
                  className={`hidden sm:flex items-center gap-1 transition-opacity duration-200 ${
                    mac === null ? 'opacity-0' : ''
                  }`}
                >
                  {modifiers.map((m) => (
                    <Key key={m} label={labels[m]} on={held.mods.includes(m)} />
                  ))}
                  <Key
                    label={key.length === 1 ? key.toUpperCase() : key}
                    on={held.key}
                  />
                </span>
              )}
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {dropdownContent}
    </div>
  );
}
