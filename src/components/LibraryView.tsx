import {useEffect, useState} from 'react';
import {
  ArrowRight,
  Bookmark,
  Check,
  LogIn,
  LogOut,
  PenLine,
  RotateCcw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  BOOKS,
  PERSONA_PROFILES,
  PREFERRED_GENRE_OPTIONS,
  READING_PACE_OPTIONS,
  type Book,
  type BookshelfEntry,
  type BookshelfStatus,
  type OrderRecord,
  type PersonaId,
  type PreferredGenre,
  type ReadingNote,
  type ReadingPacePreference,
  type UserProfile,
} from '../data/books';
import {formatLocalDateKey, parseFinishedDateKey} from '../lib/date';
import {BookImage} from './BookImage';
import {
  LoadingSuccessButton,
  useLoadingSuccess,
} from './LoadingSuccessButton';
import {ReadingCalendar} from './ReadingCalendar';
import {
  READING_STATUS_OPTIONS,
  ReadingStatusDropdown,
  type ReadingStatusOption,
} from './ReadingStatusDropdown';
import {SpringCategoryBar} from './SpringCategoryBar';

export interface ProfileUpdatePayload {
  displayName?: string;
  bio?: string;
  phone?: string;
  defaultAddress?: string;
  preferredGenres?: PreferredGenre[];
  readingPace?: ReadingPacePreference;
  monthlyGoal?: number;
}

interface LibraryViewProps {
  userProfile: UserProfile | null;
  authReady: boolean;
  userPersona: PersonaId | null;
  bookshelfEntries: BookshelfEntry[];
  orders: OrderRecord[];
  readingNotes: ReadingNote[];
  onOpenAuth: (mode: 'login' | 'signup') => void;
  onSignOut: () => Promise<void>;
  onUpdateProfile: (updates: ProfileUpdatePayload) => Promise<void>;
  onUpdateBookshelf: (
    bookId: string,
    status: BookshelfStatus,
    progressNote?: string,
    finishedAt?: string,
  ) => Promise<void>;
  onRemoveBookshelf: (bookId: string) => Promise<void>;
  onStartTest: () => void;
  onRetakeTest: () => void;
  onBrowseCuration: () => void;
  onSelectBook: (book: Book) => void;
  onAddNote: (bookId: string, quote: string, thought: string) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
}

const STATUS_BADGE_TEXT: Record<BookshelfStatus, string> = {
  saved: '읽고 싶은 책',
  reading: '읽는 중',
  completed: '완독',
};

const BOOK_SELECT_OPTIONS: ReadingStatusOption<string>[] = BOOKS.map((b) => ({
  value: b.id,
  label: `${b.title} — ${b.author}`,
}));

export function LibraryView({
  userProfile,
  authReady,
  userPersona,
  bookshelfEntries,
  orders,
  readingNotes,
  onOpenAuth,
  onSignOut,
  onUpdateProfile,
  onUpdateBookshelf,
  onRemoveBookshelf,
  onStartTest,
  onRetakeTest,
  onBrowseCuration,
  onSelectBook,
  onAddNote,
  onDeleteNote,
}: LibraryViewProps) {
  const [shelfTab, setShelfTab] = useState<'all' | BookshelfStatus | 'orders'>(
    'all',
  );
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Personal Information drafts
  const [nicknameInput, setNicknameInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [addressInput, setAddressInput] = useState('');

  // Reading Preferences drafts
  const [genreDraft, setGenreDraft] = useState<PreferredGenre[]>([]);
  const [paceDraft, setPaceDraft] = useState<ReadingPacePreference>('steady');
  const [goalDraft, setGoalDraft] = useState<number>(2);

  const profileSaveMotion = useLoadingSuccess();
  const quickAddMotion = useLoadingSuccess();
  const noteSaveMotion = useLoadingSuccess();

  // Add reading history quick form
  const [addBookId, setAddBookId] = useState(BOOKS[0].id);
  const [addStatus, setAddStatus] = useState<BookshelfStatus>('completed');
  const [addFinishedAt, setAddFinishedAt] = useState(() =>
    formatLocalDateKey(new Date()),
  );
  const [addProgressNote, setAddProgressNote] = useState('');

  // Reading notes form
  const [noteBookId, setNoteBookId] = useState(BOOKS[0].id);
  const [quote, setQuote] = useState('');
  const [thought, setThought] = useState('');

  useEffect(() => {
    if (!userProfile || isEditingProfile) return;
    setNicknameInput(userProfile.displayName);
    setBioInput(userProfile.bio);
    setPhoneInput(userProfile.phone);
    setAddressInput(userProfile.defaultAddress);
    setGenreDraft(userProfile.preferredGenres);
    setPaceDraft(userProfile.readingPace);
    setGoalDraft(userProfile.monthlyGoal);
  }, [userProfile, isEditingProfile]);

  const effectivePersonaId =
    userProfile && userProfile.personaId !== 'none'
      ? userProfile.personaId
      : userPersona;
  const persona = effectivePersonaId
    ? PERSONA_PROFILES[effectivePersonaId]
    : null;

  const purchasedBookIds = Array.from(
    new Set(orders.flatMap((order) => order.bookIds)),
  );
  const purchasedBooks = BOOKS.filter((b) => purchasedBookIds.includes(b.id));

  const completedCount = bookshelfEntries.filter(
    (e) => e.status === 'completed',
  ).length;
  const readingCount = bookshelfEntries.filter(
    (e) => e.status === 'reading',
  ).length;

  const filteredShelfEntries = bookshelfEntries.filter((entry) => {
    if (shelfTab === 'all') return true;
    if (shelfTab === 'orders') return false;
    return entry.status === shelfTab;
  });

  const handleOpenProfileEditor = () => {
    if (!userProfile) return;
    setNicknameInput(userProfile.displayName);
    setBioInput(userProfile.bio);
    setPhoneInput(userProfile.phone);
    setAddressInput(userProfile.defaultAddress);
    setGenreDraft(userProfile.preferredGenres);
    setPaceDraft(userProfile.readingPace);
    setGoalDraft(userProfile.monthlyGoal);
    setIsEditingProfile(true);
  };

  const toggleGenreDraft = (genre: PreferredGenre) => {
    setGenreDraft((prev) =>
      prev.includes(genre)
        ? prev.filter((g) => g !== genre)
        : prev.length < 8
          ? [...prev, genre]
          : prev,
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await profileSaveMotion.run(
      async () => {
        await onUpdateProfile({
          displayName: nicknameInput.trim() || userProfile?.displayName,
          bio: bioInput.trim(),
          phone: phoneInput.trim(),
          defaultAddress: addressInput.trim(),
          preferredGenres: genreDraft,
          readingPace: paceDraft,
          monthlyGoal: Math.min(30, Math.max(0, Math.round(goalDraft))),
        });
      },
      {
        minLoadMs: 650,
        doneHoldMs: 1050,
        onBeforeReset: () => setIsEditingProfile(false),
      },
    );
  };

  const handleQuickAddHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onOpenAuth('login');
      return;
    }
    const targetDate =
      addStatus === 'completed'
        ? addFinishedAt || formatLocalDateKey(new Date())
        : '';
    await quickAddMotion.run(
      async () => {
        await onUpdateBookshelf(
          addBookId,
          addStatus,
          addProgressNote.trim(),
          targetDate,
        );
        setAddProgressNote('');
      },
      {minLoadMs: 650, doneHoldMs: 1400},
    );
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote.trim() && !thought.trim()) return;
    await noteSaveMotion.run(
      async () => {
        await onAddNote(noteBookId, quote.trim(), thought.trim());
        setQuote('');
        setThought('');
      },
      {minLoadMs: 680, doneHoldMs: 1600},
    );
  };

  if (!authReady) {
    return (
      <div className="max-w-[1200px] mx-auto px-5 md:px-10 py-16 text-center text-sm text-[#4a5a78]">
        서재 정보를 불러오는 중입니다...
      </div>
    );
  }

  const readingPaceOption =
    READING_PACE_OPTIONS.find((p) => p.id === userProfile?.readingPace) ??
    READING_PACE_OPTIONS[1];

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-8 md:py-14 space-y-10 md:space-y-12">
      {/* User Profile & Account Section */}
      {!userProfile ? (
        <section className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-5 sm:p-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-xl">
              <p className="inline-block px-2 py-0.5 rounded bg-[#dce3ef] text-xs font-semibold text-[#435a86] mb-1.5">
                Booktailor 마이페이지 · 내 서재
              </p>
              <h1 className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#23324f] text-balance">
                로그인하고 나만의 프로필과 독서 취향을 관리하세요
              </h1>
              <p className="mt-2 text-sm text-[#4a5a78] leading-relaxed">
                회원가입 및 로그인 후 개인 정보(닉네임, 한 줄 소개, 기본 배송지)와 독서 취향(선호 장르, 독서 무드, 독서 호흡, 월간 목표), 나만의 서재와 별점 리뷰를 안전하게 관리할 수 있습니다.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-4 h-4" />
                <span>로그인</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                <span>회원가입</span>
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#d3c4a7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#4a5a78]">나의 독서 성향</p>
              <p className="text-sm font-semibold text-[#23324f] mt-0.5">
                {persona
                  ? `${persona.title} — ${persona.subtitle}`
                  : '아직 독서 성향 진단을 완료하지 않으셨습니다.'}
              </p>
            </div>
            <button
              type="button"
              onClick={persona ? onRetakeTest : onStartTest}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-lg border border-[#c4b393] text-xs font-semibold text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>
                {persona ? '성향 테스트 다시 진단하기' : '성향 테스트 시작하기'}
              </span>
            </button>
          </div>
        </section>
      ) : (
        <section className="bg-[#fcf9f2] border border-[#c4b393] rounded-3xl p-5 sm:p-8 space-y-6">
          {/* Top-right Logout Action */}
          <div className="flex justify-end -mt-1 -mb-2">
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-medium text-[#4a5a78] hover:text-[#b84f27] hover:bg-[#e2d5bb]/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>로그아웃</span>
            </button>
          </div>

          {/* Main Profile Header + 2+1 Action Cluster */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <h1 className="font-serif-kr text-2xl sm:text-3xl font-bold text-[#23324f] leading-snug">
                {userProfile.displayName}님의
                <br />
                마이페이지
              </h1>

              {userProfile.bio ? (
                <p className="text-sm text-[#4a5a78] leading-relaxed">
                  {userProfile.bio}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleOpenProfileEditor}
                  className="block text-left text-sm text-[#667591] hover:text-[#b84f27] transition-colors cursor-pointer"
                >
                  한 줄 소개를 등록해보세요.
                </button>
              )}

              <p className="text-sm text-[#4a5a78]">
                <span>독서 성향 - </span>
                <span className="font-semibold text-[#23324f]">
                  {persona ? persona.title : '아직 진단 전'}
                </span>
              </p>
            </div>

            <div className="w-full md:w-auto flex flex-col gap-2.5 shrink-0">
              <div className="flex items-center gap-2.5 w-full">
                <button
                  type="button"
                  onClick={() =>
                    isEditingProfile
                      ? setIsEditingProfile(false)
                      : handleOpenProfileEditor()
                  }
                  className={`flex-1 px-4 py-2.5 min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isEditingProfile
                      ? 'border-[#d66f45] bg-[#fae8df] text-[#b84f27]'
                      : 'border-[#c4b393] bg-[#fcf9f2] text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27]'
                  }`}
                >
                  {isEditingProfile ? '수정 닫기' : '개인정보 · 취향 수정'}
                </button>

                {persona && (
                  <button
                    type="button"
                    onClick={onStartTest}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl border border-[#c4b393] bg-[#fcf9f2] text-xs font-semibold text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    성향 리포트
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={persona ? onRetakeTest : onStartTest}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-full bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {persona ? '성향 테스트 다시 진단하기' : '성향 테스트 시작하기'}
                </span>
              </button>
            </div>
          </div>

          {!isEditingProfile ? (
            <div className="pt-6 border-t border-[#d3c4a7] grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Personal Information Summary */}
              <div className="bg-[#f3ecdd] border border-[#c4b393] rounded-2xl p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[#b84f27] tracking-wide uppercase">
                    개인 정보
                  </h2>
                  <button
                    type="button"
                    onClick={handleOpenProfileEditor}
                    className="text-xs font-medium text-[#4a5a78] hover:text-[#b84f27] cursor-pointer"
                  >
                    수정
                  </button>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">닉네임</dt>
                    <dd className="text-[#23324f] font-medium text-right">
                      {userProfile.displayName}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">이메일</dt>
                    <dd className="text-[#23324f] text-right truncate">
                      {userProfile.email}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">연락처</dt>
                    <dd className="tabular-nums text-[#23324f] text-right">
                      {userProfile.phone || (
                        <span className="text-[#667591]">미등록</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">기본 배송지</dt>
                    <dd className="text-[#23324f] text-right min-w-0 break-words">
                      {userProfile.defaultAddress || (
                        <span className="text-[#667591]">
                          미등록 (주문 시 자동 입력 가능)
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Reading Preferences Summary */}
              <div className="bg-[#f3ecdd] border border-[#c4b393] rounded-2xl p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-[#b84f27] tracking-wide uppercase">
                    독서 취향 · 목표
                  </h2>
                  <button
                    type="button"
                    onClick={handleOpenProfileEditor}
                    className="text-xs font-medium text-[#4a5a78] hover:text-[#b84f27] cursor-pointer"
                  >
                    설정
                  </button>
                </div>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">선호 장르</dt>
                    <dd className="text-[#23324f] text-right min-w-0 break-words">
                      {userProfile.preferredGenres.length > 0 ? (
                        userProfile.preferredGenres.join(' · ')
                      ) : (
                        <span className="text-[#667591]">미선택</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#4a5a78] shrink-0">독서 호흡</dt>
                    <dd className="text-[#23324f] text-right">
                      {readingPaceOption.label}
                    </dd>
                  </div>
                  <div className="pt-1">
                    <div className="flex justify-between text-xs text-[#4a5a78] mb-1.5">
                      <span>이달의 독서 목표</span>
                      <span className="tabular-nums font-semibold text-[#23324f]">
                        {userProfile.monthlyGoal > 0
                          ? `완독 ${completedCount}권 / 목표 ${userProfile.monthlyGoal}권 (읽는 중 ${readingCount}권)`
                          : `목표 미설정 · 완독 ${completedCount}권`}
                      </span>
                    </div>
                    {userProfile.monthlyGoal > 0 && (
                      <div className="h-1.5 w-full rounded-full bg-[#e2d5bb] overflow-hidden">
                        <div
                          className="h-full bg-[#d66f45] transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round(
                                (completedCount / userProfile.monthlyGoal) * 100,
                              ),
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </dl>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="pt-6 border-t border-[#d3c4a7] space-y-6"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Personal Info Edit */}
                <div className="lg:col-span-5 space-y-4">
                  <h2 className="text-xs font-semibold text-[#b84f27] tracking-wide uppercase">
                    개인 정보 관리
                  </h2>

                  <div>
                    <label
                      htmlFor="edit-profile-name"
                      className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                    >
                      닉네임
                    </label>
                    <input
                      id="edit-profile-name"
                      type="text"
                      required
                      maxLength={40}
                      value={nicknameInput}
                      onChange={(e) => setNicknameInput(e.target.value)}
                      className="w-full h-10 px-3.5 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-profile-bio"
                      className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                    >
                      한 줄 소개
                    </label>
                    <input
                      id="edit-profile-bio"
                      type="text"
                      maxLength={160}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="나만의 독서 취향이나 인사말을 남겨보세요"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-profile-phone"
                      className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                    >
                      연락처 (주문 시 자동 입력)
                    </label>
                    <input
                      id="edit-profile-phone"
                      type="tel"
                      maxLength={24}
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="010-1234-5678"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="edit-profile-address"
                      className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                    >
                      기본 배송지
                    </label>
                    <textarea
                      id="edit-profile-address"
                      rows={2}
                      maxLength={200}
                      value={addressInput}
                      onChange={(e) => setAddressInput(e.target.value)}
                      placeholder="서울시 마포구 연남동 123-45"
                      className="w-full p-3 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>
                </div>

                {/* Reading Preferences Edit */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-xs font-semibold text-[#b84f27] tracking-wide uppercase">
                    독서 취향 설정
                  </h2>

                  <div>
                    <p className="text-xs font-medium text-[#4a5a78] mb-2">
                      선호 장르 선택 (복수 선택 가능 · 홈 추천에 반영됩니다)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {PREFERRED_GENRE_OPTIONS.map((genre) => {
                        const active = genreDraft.includes(genre);
                        return (
                          <button
                            key={genre}
                            type="button"
                            onClick={() => toggleGenreDraft(genre)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#d66f45] border-[#d66f45] text-[#fcf9f2]'
                                : 'bg-[#fcf9f2] border-[#c4b393] text-[#23324f] hover:border-[#d66f45]'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                            <span>{genre}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="max-w-xs">
                    <label
                      htmlFor="edit-profile-goal"
                      className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                    >
                      월간 독서 목표 (0~30권)
                    </label>
                    <input
                      id="edit-profile-goal"
                      type="number"
                      min={0}
                      max={30}
                      value={goalDraft}
                      onChange={(e) =>
                        setGoalDraft(
                          Math.min(
                            30,
                            Math.max(0, Number(e.target.value) || 0),
                          ),
                        )
                      }
                      className="tabular-nums w-full h-10 px-3.5 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-medium text-[#4a5a78] mb-2">
                      선호하는 독서 호흡
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {READING_PACE_OPTIONS.map((opt) => {
                        const active = paceDraft === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPaceDraft(opt.id)}
                            className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#e2d5bb] border-[#d66f45] text-[#23324f]'
                                : 'bg-[#f3ecdd] border-[#c4b393] text-[#4a5a78] hover:border-[#d66f45]'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#23324f]">
                              {opt.label}
                            </p>
                            <p className="mt-1 text-[11px] text-[#4a5a78] leading-snug">
                              {opt.description}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <LoadingSuccessButton
                  phase={profileSaveMotion.phase}
                  idleLabel="개인 정보 및 취향 저장"
                  doneLabel="저장 완료"
                  loadingAriaLabel="개인 정보 및 취향 저장 중"
                  variant="dark"
                  height={40}
                />
                <button
                  type="button"
                  disabled={profileSaveMotion.phase !== 'idle'}
                  onClick={() => setIsEditingProfile(false)}
                  className="px-4 h-10 rounded-full border border-[#c4b393] text-xs font-medium text-[#4a5a78] cursor-pointer disabled:opacity-40"
                >
                  취소
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* Reading Calendar Section */}
      <ReadingCalendar
        userProfile={userProfile}
        bookshelfEntries={bookshelfEntries}
        onSelectBook={onSelectBook}
        onUpdateBookshelf={onUpdateBookshelf}
        onOpenAuth={onOpenAuth}
      />

      {/* My Bookshelf & Reading History */}
      <section aria-labelledby="shelf-heading" className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2
              id="shelf-heading"
              className="font-serif-kr text-xl font-bold text-[#23324f]"
            >
              내 서재 및 독서 기록
            </h2>
            <p className="text-xs text-[#4a5a78] mt-1">
              읽고 싶은 책, 읽는 중인 책, 완독한 책의 독서 이력을 관리하세요.
            </p>
          </div>

          <SpringCategoryBar
            ariaLabel="내 서재 및 독서 기록 필터"
            value={shelfTab}
            onChange={(nextTab) => setShelfTab(nextTab)}
            items={
              [
                {id: 'all', label: `전체 (${bookshelfEntries.length})`},
                {
                  id: 'reading',
                  label: `읽는 중 (${bookshelfEntries.filter((e) => e.status === 'reading').length})`,
                },
                {
                  id: 'completed',
                  label: `완독 (${bookshelfEntries.filter((e) => e.status === 'completed').length})`,
                },
                {
                  id: 'saved',
                  label: `읽고 싶은 책 (${bookshelfEntries.filter((e) => e.status === 'saved').length})`,
                },
                {id: 'orders', label: `주문 도서 (${purchasedBooks.length})`},
              ] as const
            }
          />
        </div>

        {/* Quick Add to Reading History (Available when logged in) */}
        {userProfile && shelfTab !== 'orders' && (
          <form
            onSubmit={handleQuickAddHistory}
            className="bg-[#dce3ef] border border-[#9aa9c7] rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3">
              <label
                htmlFor="history-book-select"
                className="block text-xs font-medium text-[#4a5a78] mb-1"
              >
                도서 선택
              </label>
              <ReadingStatusDropdown
                id="history-book-select"
                ariaLabel="도서 선택"
                options={BOOK_SELECT_OPTIONS}
                value={addBookId}
                onChange={(nextBookId) => setAddBookId(nextBookId)}
                height={40}
                rowHeight={38}
                maxMenuHeight={280}
                fullWidth
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="history-status-select"
                className="block text-xs font-medium text-[#4a5a78] mb-1"
              >
                독서 상태
              </label>
              <ReadingStatusDropdown
                id="history-status-select"
                ariaLabel="독서 상태"
                options={READING_STATUS_OPTIONS}
                value={addStatus}
                onChange={(nextStatus) => setAddStatus(nextStatus)}
                height={40}
                rowHeight={38}
                fullWidth
              />
            </div>

            {addStatus === 'completed' && (
              <div className="md:col-span-2">
                <label
                  htmlFor="history-finished-date"
                  className="block text-xs font-medium text-[#4a5a78] mb-1"
                >
                  완독일
                </label>
                <input
                  id="history-finished-date"
                  type="date"
                  value={addFinishedAt}
                  onChange={(e) => setAddFinishedAt(e.target.value)}
                  className="tabular-nums w-full h-10 px-2.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-xs text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                />
              </div>
            )}

            <div
              className={
                addStatus === 'completed' ? 'md:col-span-3' : 'md:col-span-5'
              }
            >
              <label
                htmlFor="history-note-input"
                className="block text-xs font-medium text-[#4a5a78] mb-1"
              >
                한 줄 독서 기록 (선택)
              </label>
              <input
                id="history-note-input"
                type="text"
                maxLength={500}
                value={addProgressNote}
                onChange={(e) => setAddProgressNote(e.target.value)}
                placeholder="예: 3장까지 읽음 · 문장이 참 따뜻하다"
                className="w-full h-10 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
              />
            </div>

            <div className="md:col-span-2">
              <LoadingSuccessButton
                phase={quickAddMotion.phase}
                idleLabel="서재에 기록"
                doneLabel="기록 완료"
                loadingAriaLabel="서재에 독서 기록 저장 중"
                variant="dark"
                height={40}
                fullWidth
              />
            </div>
          </form>
        )}

        {/* Shelf List */}
        {shelfTab !== 'orders' ? (
          filteredShelfEntries.length === 0 ? (
            <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-10 text-center">
              <Bookmark
                className="w-7 h-7 text-[#667591] mx-auto mb-3"
                strokeWidth={1.5}
              />
              <p className="text-base font-medium text-[#23324f]">
                {userProfile
                  ? '해당 상태의 도서가 아직 서재에 없습니다.'
                  : '로그인하시면 나만의 서재가 이곳에 표시됩니다.'}
              </p>
              <p className="mt-1 text-sm text-[#4a5a78]">
                도서 상세 페이지나 위 기록 추가 양식을 통해 읽은 책과 관심 도서를 담아보세요.
              </p>
              <button
                type="button"
                onClick={
                  userProfile ? onBrowseCuration : () => onOpenAuth('login')
                }
                className="mt-5 px-5 py-2.5 rounded-lg border border-[#d66f45] text-[#b84f27] hover:bg-[#d66f45] hover:text-[#fcf9f2] text-sm font-semibold transition-colors cursor-pointer"
              >
                {userProfile ? '큐레이션 도서 둘러보기' : '로그인하기'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredShelfEntries.map((entry) => {
                const book = BOOKS.find((b) => b.id === entry.bookId);
                if (!book) return null;
                return (
                  <article
                    key={entry.bookId}
                    className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-4 sm:p-5 flex gap-4 items-start"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="w-20 aspect-[3/4] rounded-lg overflow-hidden bg-[#e2d5bb] border border-[#c4b393] shrink-0 cursor-pointer"
                    >
                      <BookImage
                        src={book.coverImage}
                        alt={book.title}
                        title={book.title}
                        tone={book.coverTone}
                        className="w-full h-full object-cover"
                      />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-[#4a5a78]">
                            {book.category} · {STATUS_BADGE_TEXT[entry.status]}
                            {entry.finishedAt ? ` · ${entry.finishedAt}` : ''}
                          </p>
                          <button
                            type="button"
                            onClick={() => onSelectBook(book)}
                            className="text-left cursor-pointer"
                          >
                            <h3 className="text-base font-semibold text-[#23324f] hover:text-[#b84f27] truncate">
                              {book.title}
                            </h3>
                          </button>
                          <p className="text-xs text-[#4a5a78]">{book.author}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void onRemoveBookshelf(book.id)}
                          aria-label={`${book.title} 서재에서 삭제`}
                          className="p-1.5 text-[#667591] hover:text-[#b84f27] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {entry.progressNote && (
                        <p className="mt-2.5 text-xs text-[#23324f] bg-[#e2d5bb] px-3 py-2 rounded-lg">
                          {entry.progressNote}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <ReadingStatusDropdown
                          ariaLabel={`${book.title} 독서 상태`}
                          options={READING_STATUS_OPTIONS}
                          value={entry.status}
                          onChange={(nextStatus) =>
                            void onUpdateBookshelf(
                              book.id,
                              nextStatus,
                              entry.progressNote,
                              nextStatus === 'completed'
                                ? parseFinishedDateKey(
                                    entry.finishedAt,
                                    entry.updatedAtMs,
                                  ) || formatLocalDateKey(new Date())
                                : '',
                            )
                          }
                          height={34}
                          rowHeight={36}
                          className="w-full sm:w-[154px]"
                        />

                        {entry.status === 'completed' && (
                          <input
                            type="date"
                            aria-label={`${book.title} 완독일 변경`}
                            value={
                              parseFinishedDateKey(
                                entry.finishedAt,
                                entry.updatedAtMs,
                              ) || formatLocalDateKey(new Date())
                            }
                            onChange={(e) => {
                              if (e.target.value) {
                                void onUpdateBookshelf(
                                  book.id,
                                  'completed',
                                  entry.progressNote,
                                  e.target.value,
                                );
                              }
                            }}
                            className="tabular-nums h-[34px] px-2.5 rounded-xl bg-[#f3ecdd] border border-[#c4b393] text-xs text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                          />
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : purchasedBooks.length === 0 ? (
          <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-10 text-center">
            <p className="text-base font-medium text-[#23324f]">
              아직 주문 내역이 없습니다.
            </p>
            <p className="mt-1 text-sm text-[#4a5a78]">
              장바구니에서 주문을 완료하면 소장 도서가 이곳에 자동으로 등록됩니다.
            </p>
          </div>
        ) : (
          <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#23324f] mb-3">
              주문 기록 ({orders.length})
            </h3>
            <ul className="divide-y divide-[#d3c4a7] text-sm">
              {orders.map((ord) => (
                <li
                  key={ord.orderNumber}
                  className="py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="tabular-nums font-semibold text-[#23324f]">
                      #{ord.orderNumber}
                    </span>
                    <span className="mx-2 text-[#667591]">·</span>
                    <span className="text-[#4a5a78]">{ord.recipientName}</span>
                  </div>
                  <div className="tabular-nums text-[#4a5a78]">
                    {ord.orderedAt} · {ord.totalAmount.toLocaleString('ko-KR')}원
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Reading Notes Journal */}
      <section
        aria-labelledby="reading-journal-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8"
      >
        <div className="lg:col-span-5">
          <form
            onSubmit={handleNoteSubmit}
            className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <PenLine className="w-4 h-4 text-[#d66f45]" />
              <h2
                id="reading-journal-heading"
                className="font-serif-kr text-lg font-bold text-[#23324f]"
              >
                나의 독서 노트 남기기
              </h2>
            </div>

            <div>
              <label
                htmlFor="note-book-select"
                className="block text-xs font-medium text-[#4a5a78] mb-1.5"
              >
                도서 선택
              </label>
              <ReadingStatusDropdown
                id="note-book-select"
                ariaLabel="도서 선택"
                options={BOOK_SELECT_OPTIONS}
                value={noteBookId}
                onChange={(nextBookId) => setNoteBookId(nextBookId)}
                height={40}
                rowHeight={38}
                maxMenuHeight={280}
                fullWidth
              />
            </div>

            <div>
              <label
                htmlFor="note-quote-input"
                className="block text-xs font-medium text-[#4a5a78] mb-1.5"
              >
                기억하고 싶은 문장
              </label>
              <textarea
                id="note-quote-input"
                rows={2}
                maxLength={500}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="책 속에서 밑줄 긋고 싶은 문장을 적어보세요."
                className="w-full p-3 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
              />
            </div>

            <div>
              <label
                htmlFor="note-thought-input"
                className="block text-xs font-medium text-[#4a5a78] mb-1.5"
              >
                오늘의 감상
              </label>
              <textarea
                id="note-thought-input"
                rows={3}
                maxLength={1000}
                value={thought}
                onChange={(e) => setThought(e.target.value)}
                placeholder="읽고 난 뒤 떠오른 생각이나 여운을 기록해 두세요."
                className="w-full p-3 rounded-lg bg-[#f3ecdd] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
              />
            </div>

            <LoadingSuccessButton
              phase={noteSaveMotion.phase}
              idleLabel="서재 노트에 저장하기"
              doneLabel="저장 완료"
              loadingAriaLabel="독서 노트 저장 중"
              variant="dark"
              height={44}
              fullWidth
              disabled={!quote.trim() && !thought.trim()}
            />
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h3 className="font-serif-kr text-lg font-bold text-[#23324f]">
            기록된 문장들 ({readingNotes.length})
          </h3>

          {readingNotes.length === 0 ? (
            <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-8 text-sm text-[#4a5a78]">
              아직 작성한 독서 노트가 없습니다. 왼쪽 양식에서 첫 문장을 기록해 보세요.
            </div>
          ) : (
            readingNotes.map((note) => {
              const targetBook = BOOKS.find((b) => b.id === note.bookId);
              return (
                <article
                  key={note.id}
                  className="bg-[#fcf9f2] border border-[#c4b393] rounded-xl p-5"
                >
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="text-xs text-[#4a5a78]">
                      <span className="font-semibold text-[#b84f27]">
                        {targetBook?.title ?? '도서'}
                      </span>
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      <span className="tabular-nums">{note.createdAt}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteNote(note.id)}
                      aria-label="노트 삭제"
                      className="w-8 h-8 flex items-center justify-center rounded-md text-[#667591] hover:text-[#b84f27] hover:bg-[#e2d5bb] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {note.quote && (
                    <blockquote className="font-serif-kr italic text-[15px] text-[#23324f] mb-2">
                      “{note.quote}”
                    </blockquote>
                  )}
                  {note.thought && (
                    <p className="text-sm text-[#4a5a78] leading-relaxed">
                      {note.thought}
                    </p>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
