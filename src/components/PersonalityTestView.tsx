import {useEffect, useMemo, useState} from 'react';
import {ArrowLeft, ArrowRight, User} from 'lucide-react';
import {
  BOOKS,
  PERSONA_PROFILES,
  QUIZ_QUESTIONS,
  type Book,
  type PersonaId,
  type QuizOption,
} from '../data/books';
import {BookCard} from './BookCard';

interface PersonalityTestViewProps {
  savedPersona: PersonaId | null;
  savedDimensions: {narrative: number; warmth: number; depth: number} | null;
  retakeSessionId: number;
  onCompleteTest: (
    personaId: PersonaId,
    dimensions: {narrative: number; warmth: number; depth: number},
  ) => void;
  onGoToMyPage: () => void;
  onGoHome?: () => void;
  onSelectBook: (book: Book) => void;
  onAddToCart: (bookId: string) => void;
  cartMap: Record<string, number>;
  justAddedId: string | null;
  reviewStats?: Record<string, {avg: number; count: number}>;
}

export function PersonalityTestView({
  savedPersona,
  savedDimensions,
  retakeSessionId,
  onCompleteTest,
  onGoToMyPage,
  onGoHome,
  onSelectBook,
  onAddToCart,
  cartMap,
  justAddedId,
  reviewStats = {},
}: PersonalityTestViewProps) {
  const [isRetaking, setIsRetaking] = useState(
    savedPersona === null || retakeSessionId > 0,
  );
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, QuizOption>>({});

  useEffect(() => {
    if (retakeSessionId > 0) {
      setAnswers({});
      setCurrentStep(0);
      setIsRetaking(true);
    }
  }, [retakeSessionId]);

  const activePersona =
    savedPersona && !isRetaking ? PERSONA_PROFILES[savedPersona] : null;

  const matchedBooks = useMemo(() => {
    if (!activePersona) return [];
    const primary = BOOKS.filter((b) => b.personaIds.includes(activePersona.id));
    const secondary = BOOKS.filter((b) => !b.personaIds.includes(activePersona.id));
    return [...primary, ...secondary].slice(0, 3);
  }, [activePersona]);

  const currentQuestion = QUIZ_QUESTIONS[currentStep];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleSelectOption = (option: QuizOption) => {
    const nextAnswers = {
      ...answers,
      [currentQuestion.id]: option,
    };
    setAnswers(nextAnswers);

    if (currentStep < QUIZ_QUESTIONS.length - 1) {
      setTimeout(() => {
        setCurrentStep((prev) => prev + 1);
      }, 180);
    }
  };

  const handleFinish = () => {
    const scoreMap: Record<PersonaId, number> = {
      'quiet-contemplator': 0,
      'warm-storyteller': 0,
      'deep-inquirer': 0,
      'lyrical-wanderer': 0,
    };
    let narrativeSum = 0;
    let warmthSum = 0;
    let depthSum = 0;
    const count = QUIZ_QUESTIONS.length;

    QUIZ_QUESTIONS.forEach((q) => {
      const chosen = answers[q.id];
      if (!chosen) return;
      (Object.keys(scoreMap) as PersonaId[]).forEach((pid) => {
        scoreMap[pid] += chosen.scores[pid];
      });
      narrativeSum += chosen.dimensions.narrative;
      warmthSum += chosen.dimensions.warmth;
      depthSum += chosen.dimensions.depth;
    });

    const winningPersona = (Object.keys(scoreMap) as PersonaId[]).reduce(
      (best, curr) => (scoreMap[curr] > scoreMap[best] ? curr : best),
      'quiet-contemplator',
    );

    onCompleteTest(winningPersona, {
      narrative: Math.round(narrativeSum / count),
      warmth: Math.round(warmthSum / count),
      depth: Math.round(depthSum / count),
    });
    setIsRetaking(false);
  };

  if (activePersona) {
    const dims = savedDimensions ?? {narrative: 75, warmth: 80, depth: 82};
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-14">
        <div className="max-w-3xl mx-auto bg-white border border-[#e7e1d8] rounded-2xl p-5 sm:p-10 mb-12 md:mb-14">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#efe9e0]">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#7c3535] mb-2">
                북테이어 독서 성향 리포트
              </p>
              <h1 className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#1e1b19] leading-snug break-keep">
                {activePersona.title}
              </h1>
              <p className="mt-2 text-sm sm:text-[15px] font-medium text-[#5c5651] leading-relaxed break-keep">
                {activePersona.subtitle}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 md:w-[224px] shrink-0">
              {onGoHome && (
                <button
                  type="button"
                  onClick={onGoHome}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>홈에서 맞춤 추천 보기</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onGoToMyPage}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-lg border border-[#d8d0c5] text-sm font-medium text-[#3d3834] hover:border-[#b54949] hover:text-[#b54949] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
                <span>마이페이지에서 다시 진단하기</span>
              </button>
            </div>
          </div>

          <p className="mt-6 text-[15px] text-[#3d3834] leading-relaxed">
            {activePersona.summary}
          </p>

          {/* Reading Trait Profile Breakdown */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#efe9e0]">
            <div>
              <p className="text-xs text-[#6f6861] mb-1">선호 독서 호흡</p>
              <p className="text-sm font-semibold text-[#24211f]">
                {activePersona.readingPace}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6f6861] mb-1">어울리는 문체</p>
              <p className="text-sm font-semibold text-[#24211f]">
                {activePersona.preferredProse}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6f6861] mb-1">이상적인 독서 시간</p>
              <p className="text-sm font-semibold text-[#24211f]">
                {activePersona.atmosphere}
              </p>
            </div>
          </div>

          {/* 3 Trait Bars */}
          <div className="mt-8 pt-6 border-t border-[#efe9e0] space-y-4">
            <h2 className="text-sm font-semibold text-[#24211f]">
              응답 기반 독서 취향 지수
            </h2>
            {[
              {label: '서사 몰입 선호', value: dims.narrative},
              {label: '문장의 감정 온도', value: dims.warmth},
              {label: '사유와 통찰 깊이', value: dims.depth},
            ].map((trait) => (
              <div key={trait.label}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#5c5651]">{trait.label}</span>
                  <span className="tabular-nums font-semibold text-[#24211f]">
                    {trait.value}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#f1ede6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#b54949] transition-all duration-300"
                    style={{width: `${trait.value}%`}}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Matched Books */}
        <section aria-labelledby="persona-recs-heading">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2
                id="persona-recs-heading"
                className="font-serif-kr text-xl sm:text-2xl font-bold text-[#1e1b19]"
              >
                {activePersona.title}님을 위한 맞춤 도서
              </h2>
              <p className="mt-1 text-sm text-[#5c5651]">
                선택하신 독서 호흡과 감정 온도에 맞춰 가장 어울리는 세 권을 골랐습니다.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-7">
            {matchedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onSelectBook={onSelectBook}
                onAddToCart={onAddToCart}
                inCartQuantity={cartMap[book.id] ?? 0}
                justAdded={justAddedId === book.id}
                averageRating={reviewStats[book.id]?.avg ?? null}
                reviewCount={reviewStats[book.id]?.count ?? 0}
              />
            ))}
          </div>
        </section>
      </div>
    );
  }

  const allAnswered = QUIZ_QUESTIONS.every((q) => Boolean(answers[q.id]));
  const progressPercent = Math.round(
    ((currentStep + 1) / QUIZ_QUESTIONS.length) * 100,
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-16">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#7c3535] mb-2">
            1분 독서 성향 테스트
          </p>
          <div className="flex items-center justify-between gap-4 mb-3">
            <h1 className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#1e1b19]">
              당신의 책장을 채울 취향 찾기
            </h1>
            <span className="tabular-nums text-sm font-semibold text-[#5c5651] whitespace-nowrap shrink-0">
              {currentStep + 1} / {QUIZ_QUESTIONS.length}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[#e9e3d9] overflow-hidden">
            <div
              className="h-full bg-[#b54949] transition-all duration-300"
              style={{width: `${progressPercent}%`}}
            />
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white border border-[#e7e1d8] rounded-2xl p-6 sm:p-9">
          <p className="text-xs font-medium text-[#6f6861] mb-2">
            {currentQuestion.stepLabel}
          </p>
          <h2 className="font-serif-kr text-xl sm:text-2xl font-semibold text-[#1e1b19] leading-snug text-balance mb-6">
            {currentQuestion.question}
          </h2>

          <div
            className="space-y-3"
            role="radiogroup"
            aria-label={currentQuestion.question}
          >
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOption?.id === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(opt)}
                  className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] ${
                    isSelected
                      ? 'bg-[#f4efe9] border-[#b54949]'
                      : 'bg-[#fcfbfa] border-[#e7e1d8] hover:border-[#c9beb0] hover:bg-[#f8f5f0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[15px] font-semibold text-[#24211f]">
                        {opt.label}
                      </p>
                      <p className="mt-1 text-[13px] text-[#5c5651] leading-relaxed">
                        {opt.detail}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-5 h-5 rounded-full border shrink-0 flex items-center justify-center ${
                        isSelected
                          ? 'border-[#b54949] bg-[#b54949]'
                          : 'border-[#c9beb0] bg-white'
                      }`}
                    >
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-white" />
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-7 sm:mt-8 pt-5 border-t border-[#efe9e0] flex items-center justify-between gap-2 sm:gap-4">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2.5 min-h-[42px] rounded-lg text-xs sm:text-sm font-medium text-[#5c5651] hover:text-[#24211f] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>이전 질문</span>
            </button>

            {currentStep < QUIZ_QUESTIONS.length - 1 ? (
              <button
                type="button"
                disabled={!selectedOption}
                onClick={() =>
                  setCurrentStep((prev) =>
                    Math.min(QUIZ_QUESTIONS.length - 1, prev + 1),
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 min-h-[42px] rounded-lg bg-[#24211f] hover:bg-[#3a3531] text-white text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>다음 질문</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleFinish}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 min-h-[42px] rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors whitespace-nowrap"
              >
                <span>내 독서 성향 결과 보기</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
