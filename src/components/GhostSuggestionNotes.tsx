import {useEffect, useMemo, useRef, useState} from 'react';

interface GhostSuggestionNotesProps {
  id: string;
  value: string;
  onChange: (next: string) => void;
  bookTitle: string;
  placeholder?: string;
  maxLength?: number;
}

interface SpringVal {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

interface LetterSpring {
  el: HTMLSpanElement;
  o: SpringVal;
  y: SpringVal;
}

const PREFIX_SUGGESTIONS: {prefix: string; rest: string}[] = [
  {prefix: '이 책', rest: '을 덮은 뒤에도 문장의 여운이 오래 남는다.'},
  {prefix: '오늘', rest: ' 하루의 소음을 잠시 멈추게 해 준 다정한 기록이다.'},
  {prefix: '가장', rest: ' 마음에 닿았던 대목을 서재 노트에 오래 간직하고 싶다.'},
  {prefix: '문장', rest: ' 사이사이에 배어 있는 온기가 천천히 마음을 데워 준다.'},
  {prefix: '마음', rest: '이 분주할 때마다 다시 펼쳐 보고 싶은 한 권이다.'},
  {prefix: '누군가', rest: '에게 따뜻한 위로를 건네고 싶을 때 추천하고 싶다.'},
  {prefix: '천천히', rest: ' 곱씹으며 읽을수록 이야기의 결이 깊어지는 책이다.'},
  {prefix: '결국', rest: ' 사람을 지탱해 주는 건 작고 다정한 태도라는 생각이 들었다.'},
];

function createSpring(
  x: number,
  k = 400,
  c = 30,
  reduceMotion = false,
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

export function GhostSuggestionNotes({
  id,
  value,
  onChange,
  bookTitle,
  placeholder = '읽고 난 뒤 떠오른 생각이나 여운을 기록해 두세요. (Tab 키로 추천 문장 이어쓰기)',
  maxLength = 1000,
}: GhostSuggestionNotesProps) {
  const [suggestionsOn, setSuggestionsOn] = useState(true);
  const [isFocused, setIsFocused] = useState(false);

  // Interactive inline ghost suggestion when user is typing
  const matchedInteractiveRest = useMemo(() => {
    if (!suggestionsOn) return '';
    const trimmed = value.trimEnd();
    if (!trimmed) return '';

    const lastLine = trimmed.split('\n').pop() ?? '';
    for (const item of PREFIX_SUGGESTIONS) {
      if (lastLine.endsWith(item.prefix)) {
        return item.rest;
      }
      if (
        lastLine.length >= 2 &&
        item.prefix.startsWith(lastLine) &&
        lastLine.length < item.prefix.length
      ) {
        return item.prefix.slice(lastLine.length) + item.rest;
      }
    }
    return '';
  }, [value, suggestionsOn]);

  // Hopping preview state when user accepts an interactive suggestion
  const [hoppingText, setHoppingText] = useState<string | null>(null);

  // Ambient Ghost Suggestion preview DOM refs (only active when value === '' && !isFocused && suggestionsOn)
  const bodyRef = useRef<HTMLParagraphElement | null>(null);
  const typedRef = useRef<HTMLSpanElement | null>(null);
  const caretRef = useRef<HTMLSpanElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);
  const tabRef = useRef<HTMLSpanElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const acceptAmbientRef = useRef<(() => void) | null>(null);

  const demoNotes = useMemo<[string, string][]>(
    () => [
      [
        `‘${bookTitle}’을 읽으며 가장 오래 남은 건`,
        ' 말보다 조용히 건네는 다정한 시선이었다.',
      ],
      [
        '오늘의 문장을 덮고 난 뒤에도',
        ' 마음 한구석이 천천히 데워지는 기분이 든다.',
      ],
      [
        '바쁜 하루 끝에 다시 펼쳐 보고 싶은',
        ' 나만의 문장을 서재 노트에 조용히 남겨둔다.',
      ],
    ],
    [bookTitle],
  );

  const showAmbientDemo = suggestionsOn && !isFocused && value.length === 0;

  // Ambient Ghost Suggestion Spring Engine (faithful to Motion Studies Ghost Suggestion)
  useEffect(() => {
    if (!showAmbientDemo) {
      acceptAmbientRef.current = null;
      return;
    }

    const bodyEl = bodyRef.current;
    const typedEl = typedRef.current;
    const caretEl = caretRef.current;
    const ghostEl = ghostRef.current;
    const tabEl = tabRef.current;
    if (!bodyEl || !typedEl || !caretEl || !ghostEl || !tabEl) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const tabS = createSpring(0, 520, 24, reduceMotion);
    const fade = createSpring(1, 300, 30, reduceMotion);
    let letters: LetterSpring[] = [];
    let noteIndex = 0;
    let offered = false;
    let typing = false;
    let clock = 0;
    let rafId = 0;
    let destroyed = false;

    const timers: {t: number; fn: () => void}[] = [];
    const after = (sec: number, fn: () => void) => {
      const entry = {t: sec, fn};
      timers.push(entry);
      return entry;
    };
    const clearAllTimers = () => {
      timers.length = 0;
    };

    const offer = (rest: string) => {
      if (destroyed) return;
      ghostEl.innerHTML = '';
      letters = [];

      rest.split(/( )/).forEach((part) => {
        if (part === '') return;
        if (part === ' ') {
          ghostEl.append(' ');
          return;
        }
        const word = document.createElement('span');
        word.style.whiteSpace = 'nowrap';
        ghostEl.appendChild(word);

        [...part].forEach((ch) => {
          const el = document.createElement('span');
          el.className = 'inline-block whitespace-pre text-[#9c9288] transition-colors duration-150';
          el.textContent = ch;
          el.style.opacity = '0';
          word.appendChild(el);
          letters.push({
            el,
            o: createSpring(0, 300, 30, reduceMotion),
            y: createSpring(0, 520, 16, reduceMotion),
          });
        });
      });

      letters.forEach((l, i) => {
        after(i * 0.008, () => {
          l.o.t = 1;
        });
      });
      tabS.t = 1;
      offered = true;
      after(1.6, () => accept(false));
    };

    const accept = (adoptIntoEditor = false) => {
      if (destroyed) return;
      const fullSentence = `${typedEl.textContent ?? ''}${ghostEl.textContent ?? ''}`;
      if (adoptIntoEditor && fullSentence.trim()) {
        clearAllTimers();
        onChange(fullSentence.slice(0, maxLength));
        setIsFocused(true);
        requestAnimationFrame(() => {
          textareaRef.current?.focus();
        });
        return;
      }

      if (!offered) return;
      offered = false;
      clearAllTimers();
      tabS.v = -9;
      tabS.t = 0;
      letters.forEach((l, i) => {
        after(i * 0.016, () => {
          l.el.classList.remove('text-[#9c9288]');
          l.el.classList.add('text-[#24211f]');
          l.y.v = -28;
          l.o.t = 1;
        });
      });
      after(letters.length * 0.016, () => {
        if (bodyEl.contains(tabEl)) {
          bodyEl.insertBefore(caretEl, tabEl);
        }
      });
      after(letters.length * 0.016 + 1.6, () => {
        fade.t = 0;
      });
      after(letters.length * 0.016 + 2.1, next);
    };

    const next = () => {
      if (destroyed) return;
      const [start, rest] = demoNotes[noteIndex++ % demoNotes.length];
      typedEl.textContent = '';
      ghostEl.innerHTML = '';
      letters = [];
      offered = false;
      if (bodyEl.contains(ghostEl)) {
        bodyEl.insertBefore(caretEl, ghostEl);
      }
      fade.x = fade.t = 1;
      tabS.x = tabS.t = 0;
      typing = true;

      const chars = [...start];
      chars.forEach((_, i) => {
        after(0.25 + i * 0.04, () => {
          typedEl.textContent = start.slice(0, i + 1);
        });
      });
      after(0.25 + chars.length * 0.04 + 0.45, () => {
        typing = false;
        offer(rest);
      });
    };

    acceptAmbientRef.current = () => accept(true);
    next();

    let last = performance.now();
    const loop = (now: number) => {
      if (destroyed) return;
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      clock += dt;

      for (let i = timers.length - 1; i >= 0; i--) {
        if ((timers[i].t -= dt) <= 0) {
          const fn = timers.splice(i, 1)[0].fn;
          fn();
        }
      }

      const sub = 4;
      for (let k = 0; k < sub; k++) {
        const subDt = dt / sub;
        stepSpring(tabS, subDt);
        stepSpring(fade, subDt);
        letters.forEach((l) => {
          stepSpring(l.o, subDt);
          stepSpring(l.y, subDt);
        });
      }

      bodyEl.style.opacity = clamp(fade.x, 0, 1).toFixed(3);
      const t = clamp(tabS.x, -0.2, 1.2);
      tabEl.style.opacity = clamp(t, 0, 1).toFixed(3);
      tabEl.style.transform = `scale(${(0.6 + 0.4 * clamp(t, 0, 1.2)).toFixed(4)})`;

      letters.forEach((l) => {
        l.el.style.opacity = clamp(l.o.x, 0, 1).toFixed(3);
        l.el.style.transform = `translateY(${l.y.x.toFixed(2)}px)`;
      });

      caretEl.style.opacity = typing || (clock * 1.8) % 2 < 1 ? '1' : '0';

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      clearAllTimers();
      acceptAmbientRef.current = null;
    };
  }, [showAmbientDemo, demoNotes, onChange, maxLength]);

  const handleAcceptInteractive = () => {
    if (!matchedInteractiveRest) return;
    const nextValue = (value.trimEnd() + matchedInteractiveRest).slice(
      0,
      maxLength,
    );
    setHoppingText(matchedInteractiveRest);
    onChange(nextValue);
    setTimeout(() => setHoppingText(null), 500);
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (
      e.key === 'Tab' &&
      !e.nativeEvent.isComposing &&
      suggestionsOn &&
      matchedInteractiveRest
    ) {
      e.preventDefault();
      handleAcceptInteractive();
    }
  };

  return (
    <div className="rounded-xl bg-[#fcfbfa] border border-[#e0d9ce] focus-within:border-[#b54949] transition-colors overflow-hidden">
      {/* Header matching Ghost Suggestion header bar */}
      <div className="px-3.5 py-2 border-b border-[#ece6dc] bg-[#f8f5f0] flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium text-[#5c5651] cursor-pointer"
        >
          오늘의 감상
        </label>
        <button
          type="button"
          onClick={() => setSuggestionsOn((prev) => !prev)}
          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            suggestionsOn
              ? 'bg-[#e7e1d8] text-[#24211f]'
              : 'bg-[#f1ede6] text-[#8a8279]'
          }`}
        >
          {suggestionsOn ? '문장 제안 켜짐' : '문장 제안 꺼짐'}
        </button>
      </div>

      {/* Body */}
      <div className="relative p-3">
        {showAmbientDemo && (
          <div
            role="button"
            tabIndex={0}
            aria-label="제안된 독서 노트 문장으로 시작하려면 클릭하거나 Tab 키를 누르세요"
            onClick={() => {
              setIsFocused(true);
              requestAnimationFrame(() => textareaRef.current?.focus());
            }}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                acceptAmbientRef.current?.();
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsFocused(true);
                requestAnimationFrame(() => textareaRef.current?.focus());
              }
            }}
            className="min-h-[84px] cursor-text select-none flex flex-col justify-between gap-2"
          >
            <p
              ref={bodyRef}
              className="text-sm leading-relaxed text-[#24211f] tracking-[-0.01em]"
            >
              <span ref={typedRef} />
              <span
                ref={caretRef}
                className="inline-block w-[2px] h-[1.1em] mx-[1px] align-[-0.18em] rounded-[1px] bg-[#b54949]"
              />
              <span ref={ghostRef} />
              <span
                ref={tabRef}
                onClick={(e) => {
                  e.stopPropagation();
                  acceptAmbientRef.current?.();
                }}
                title="클릭하거나 Tab 키를 눌러 이 문장으로 시작하기"
                className="inline-block ml-2 px-1.5 py-[1px] rounded-[5px] align-[0.06em] text-[10px] leading-[16px] font-semibold bg-[#e7e1d8] hover:bg-[#b54949] hover:text-white text-[#433d38] cursor-pointer transition-colors"
              >
                Tab
              </span>
            </p>
            <p className="text-[11px] text-[#8a8279]">
              직접 입력하려면 클릭하고, 예시 문장을 채우려면 Tab을 누르세요.
            </p>
          </div>
        )}

        <textarea
          ref={textareaRef}
          id={id}
          rows={3}
          maxLength={maxLength}
          value={value}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          placeholder={placeholder}
          className={`w-full bg-transparent text-sm text-[#24211f] placeholder:text-[#9c9288] focus:outline-none resize-y leading-relaxed ${
            showAmbientDemo ? 'sr-only' : 'min-h-[84px]'
          }`}
        />

        {/* Interactive Ghost Suggestion Bar when typing matches a reading reflection starter */}
        {!showAmbientDemo && suggestionsOn && matchedInteractiveRest && (
          <div className="mt-2 pt-2 border-t border-[#efe9e0] flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className="text-[#8a8279] leading-relaxed">
              <span className="text-[#5c5651] font-medium">이어쓰기 제안:</span>{' '}
              <span>{matchedInteractiveRest}</span>
            </p>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleAcceptInteractive}
              className="px-2 py-0.5 rounded-[5px] text-[11px] font-semibold bg-[#e7e1d8] hover:bg-[#b54949] hover:text-white text-[#24211f] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Tab · 문장 채우기
            </button>
          </div>
        )}

        {hoppingText && (
          <p className="mt-1.5 text-[11px] font-medium text-[#7c3535]">
            문장이 노트에 부드럽게 이어졌습니다.
          </p>
        )}
      </div>
    </div>
  );
}
