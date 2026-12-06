import type {NavTab} from '../data/books';

interface FooterProps {
  onNavigate: (tab: NavTab) => void;
}

export function Footer({onNavigate}: FooterProps) {
  return (
    <footer className="border-t border-[#c4b393] bg-[#e2d5bb] mt-12 md:mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-[#c4b393]">
          <div className="md:col-span-6">
            <span className="font-serif-kr text-lg font-bold tracking-[0.12em] text-[#b84f27] uppercase">
              Booktailor
            </span>
            <p className="mt-3 text-sm text-[#4a5a78] max-w-md leading-relaxed">
              북테이어는 베스트셀러 순위가 아닌, 오늘 당신의 호흡과 마음 온도에 꼭 맞는 한 권의 문장을 연결하는 성향 맞춤형 온라인 서점입니다.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[#23324f] mb-3">서비스 안내</h3>
            <ul className="space-y-2 text-sm text-[#4a5a78]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#b84f27] transition-colors cursor-pointer"
                >
                  오늘의 추천 홈
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('test')}
                  className="hover:text-[#b84f27] transition-colors cursor-pointer"
                >
                  1분 독서 성향 테스트
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('curation')}
                  className="hover:text-[#b84f27] transition-colors cursor-pointer"
                >
                  무드별 큐레이션
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="hover:text-[#b84f27] transition-colors cursor-pointer"
                >
                  마이페이지 · 내 서재
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[#23324f] mb-3">배송 및 고객 지원</h3>
            <p className="text-sm text-[#4a5a78] leading-relaxed">
              30,000원 이상 구매 시 무료 배송
              <br />
              평일 10:00 – 18:00 (주말 및 공휴일 휴무)
              <br />
              문의: care@booktailor.kr
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#4a5a78]">
          <p>© 2026 Booktailor (북테이어). All rights reserved.</p>
          <p>성향 맞춤형 도서 큐레이션</p>
        </div>
      </div>
    </footer>
  );
}
