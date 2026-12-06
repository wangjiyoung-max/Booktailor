import {useState} from 'react';
import {ArrowRight, BookOpen} from 'lucide-react';
import {
  HERO_BOOKSTORE_IMAGE,
  PERSONA_PROFILES,
  type PersonaId,
} from '../data/books';

interface HeroSectionProps {
  onStartTest: () => void;
  onViewCuration: () => void;
  onGoMyPage: () => void;
  userPersona: PersonaId | null;
}

export function HeroSection({
  onStartTest,
  onViewCuration,
  onGoMyPage,
  userPersona,
}: HeroSectionProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const personaProfile = userPersona ? PERSONA_PROFILES[userPersona] : null;

  return (
    <section className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 pt-5 md:pt-10 pb-8 md:pb-10">
      <div className="rounded-2xl bg-gradient-to-br from-[#fcf9f2] via-[#f3ecdd] to-[#dce3ef] border border-[#c4b393] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
            {personaProfile ? (
              <p className="inline-block self-start px-2.5 py-1 rounded-md bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-2.5 sm:mb-3">
                나의 독서 성향 · {personaProfile.title}
              </p>
            ) : (
              <p className="inline-block self-start px-2.5 py-1 rounded-md bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-2.5 sm:mb-3">
                성향 맞춤형 큐레이션 서점 · Booktailor
              </p>
            )}

            <h1 className="font-serif-kr text-[26px] sm:text-4xl lg:text-[42px] font-bold text-[#23324f] leading-[1.28] text-balance mb-3.5 sm:mb-4">
              오늘, 당신의 마음을
              <br />
              데워줄 한 권
            </h1>

            <p className="text-sm sm:text-base text-[#4a5a78] leading-relaxed max-w-xl mb-6 sm:mb-8">
              선택의 피로감은 그만. 1분 만에 내 독서 성향을 파악하고, 지금의 기분과 호흡에 꼭 맞는 완벽한 인생 책을 만나보세요.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              {personaProfile ? (
                <>
                  <button
                    type="button"
                    onClick={onViewCuration}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[46px] rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm sm:text-[15px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] focus-visible:ring-offset-2"
                  >
                    <span>내 성향 맞춤 큐레이션 보기</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={onGoMyPage}
                    className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3.5 min-h-[46px] rounded-lg border border-[#c4b393] bg-[#fcf9f2]/85 hover:bg-[#fcf9f2] text-[#23324f] text-sm sm:text-[15px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45]"
                  >
                    마이페이지에서 관리하기
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartTest}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[46px] rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm sm:text-[15px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d66f45] focus-visible:ring-offset-2"
                >
                  <span>1분 만에 성향 테스트 시작하기</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          {/* Right Editorial Photography */}
          <div className="lg:col-span-5 relative min-h-[210px] sm:min-h-[260px] lg:min-h-[380px] bg-gradient-to-br from-[#e2d5bb] to-[#435a86]/25">
            {!heroImgError ? (
              <>
                <img
                  src={HERO_BOOKSTORE_IMAGE}
                  alt="따뜻한 햇살이 드는 북테이어 독립 서점 테이블과 큐레이션 도서"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover aspect-[16/10] sm:aspect-[4/3] lg:aspect-auto"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none absolute inset-x-0 bottom-0 pt-5 pb-1.5 px-2.5 bg-gradient-to-t from-black/60 via-black/25 to-transparent text-right"
                >
                  <span className="block font-sans text-[6pt] leading-[1.2] tracking-tight text-white/95 [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
                    이 이미지는 Google AI Studio에서 제작된 이미지입니다.
                  </span>
                </div>
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#23324f]/80">
                <BookOpen className="w-10 h-10 mb-3 opacity-60" strokeWidth={1.5} />
                <p className="font-serif-kr text-base font-medium">
                  감성 큐레이션 북스토어
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
