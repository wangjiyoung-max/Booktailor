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
      <div className="rounded-2xl bg-gradient-to-br from-[#f4efe9] via-[#efe8df] to-[#e9e0d5] border border-[#e5ddd2] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content */}
          <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex flex-col justify-center">
            {personaProfile ? (
              <p className="text-xs font-medium text-[#7c3535] mb-2.5 sm:mb-3">
                나의 독서 성향 · {personaProfile.title}
              </p>
            ) : (
              <p className="text-xs font-medium text-[#6f6861] mb-2.5 sm:mb-3">
                성향 맞춤형 큐레이션 서점 · Booktailor
              </p>
            )}

            <h1 className="font-serif-kr text-[26px] sm:text-4xl lg:text-[42px] font-bold text-[#1e1b19] leading-[1.28] text-balance mb-3.5 sm:mb-4">
              오늘, 당신의 마음을
              <br />
              데워줄 한 권
            </h1>

            <p className="text-sm sm:text-base text-[#554f49] leading-relaxed max-w-xl mb-6 sm:mb-8">
              선택의 피로감은 그만. 1분 만에 내 독서 성향을 파악하고, 지금의 기분과 호흡에 꼭 맞는 완벽한 인생 책을 만나보세요.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
              {personaProfile ? (
                <>
                  <button
                    type="button"
                    onClick={onViewCuration}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[46px] rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-sm sm:text-[15px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2"
                  >
                    <span>내 성향 맞춤 큐레이션 보기</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={onGoMyPage}
                    className="w-full sm:w-auto inline-flex items-center justify-center px-5 py-3.5 min-h-[46px] rounded-lg border border-[#cfc5b7] bg-white/70 hover:bg-white text-[#24211f] text-sm sm:text-[15px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949]"
                  >
                    마이페이지에서 관리하기
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onStartTest}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[46px] rounded-lg bg-[#b54949] hover:bg-[#993939] text-white text-sm sm:text-[15px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2"
                >
                  <span>1분 만에 성향 테스트 시작하기</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={2} />
                </button>
              )}
            </div>
          </div>

          {/* Right Editorial Photography */}
          <div className="lg:col-span-5 relative min-h-[210px] sm:min-h-[260px] lg:min-h-[380px] bg-[#dfd6ca]">
            {!heroImgError ? (
              <img
                src={HERO_BOOKSTORE_IMAGE}
                alt="따뜻한 햇살이 드는 북테이어 독립 서점 테이블과 큐레이션 도서"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover aspect-[16/10] sm:aspect-[4/3] lg:aspect-auto"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-[#5c5651]">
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
