import {useEffect, useState} from 'react';
import {Check, Copy, LogIn, X} from 'lucide-react';
import {
  MOOD_OPTIONS,
  PREFERRED_GENRE_OPTIONS,
  READING_PACE_OPTIONS,
  type MoodId,
  type PreferredGenre,
  type ReadingPacePreference,
  type UserProfile,
} from '../data/books';
import {
  formatGoogleAuthError,
  getAuthErrorCode,
  signInWithGooglePopup,
  updateUserProfileDocument,
} from '../lib/firebase';
import {
  LoadingSuccessButton,
  useLoadingSuccess,
} from './LoadingSuccessButton';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  onProfileUpdated: (next: UserProfile) => void;
  initialMode?: 'login' | 'signup';
}

export function AuthModal({
  isOpen,
  onClose,
  userProfile,
  onProfileUpdated,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [isLoading, setIsLoading] = useState(false);
  const [pendingLoginClose, setPendingLoginClose] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  // Onboarding / Profile setup state once signed in
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<PreferredGenre[]>([]);
  const [preferredMood, setPreferredMood] = useState<MoodId>('all');
  const [readingPace, setReadingPace] = useState<ReadingPacePreference>('steady');
  const profileMotion = useLoadingSuccess();
  const resetProfileMotion = profileMotion.reset;

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg(null);
    setUnauthorizedHost(null);
    setCopiedHost(false);
    setPendingLoginClose(false);
    resetProfileMotion();
  }, [initialMode, isOpen, resetProfileMotion]);

  useEffect(() => {
    if (!userProfile) return;
    setDisplayName(userProfile.displayName);
    setBio(userProfile.bio);
    setSelectedGenres(userProfile.preferredGenres);
    setPreferredMood(userProfile.preferredMood);
    setReadingPace(userProfile.readingPace);

    if (
      isOpen &&
      pendingLoginClose &&
      mode === 'login' &&
      userProfile.preferredGenres.length > 0
    ) {
      setPendingLoginClose(false);
      onClose();
    }
  }, [userProfile, isOpen, pendingLoginClose, mode, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setUnauthorizedHost(null);
    setCopiedHost(false);
    setPendingLoginClose(mode === 'login');
    try {
      const result = await signInWithGooglePopup();
      if (result === null) {
        // Redirect fallback initiated on standalone window
        return;
      }
    } catch (err) {
      console.error('Google sign-in error:', err);
      setPendingLoginClose(false);
      if (
        getAuthErrorCode(err) === 'auth/unauthorized-domain' &&
        typeof window !== 'undefined'
      ) {
        setUnauthorizedHost(window.location.hostname);
      }
      setErrorMsg(formatGoogleAuthError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 1800);
    } catch {
      // Ignore clipboard write errors
    }
  };

  const toggleGenre = (genre: PreferredGenre) => {
    setSelectedGenres((prev) =>
      prev.includes(genre)
        ? prev.filter((g) => g !== genre)
        : prev.length < 8
          ? [...prev, genre]
          : prev,
    );
  };

  const handleSaveProfileSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    setPendingLoginClose(false);
    setErrorMsg(null);
    try {
      const cleanName = displayName.trim() || userProfile.displayName;
      const cleanBio = bio.trim();
      await profileMotion.run(
        async () => {
          await updateUserProfileDocument(userProfile.uid, {
            displayName: cleanName,
            bio: cleanBio,
            preferredGenres: selectedGenres,
            preferredMood,
            readingPace,
          });
        },
        {
          minLoadMs: 650,
          doneHoldMs: 950,
          onBeforeReset: () => {
            onProfileUpdated({
              ...userProfile,
              displayName: cleanName,
              bio: cleanBio,
              preferredGenres: selectedGenres,
              preferredMood,
              readingPace,
            });
            onClose();
          },
        },
      );
    } catch {
      setErrorMsg('프로필 저장 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#23324f]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[90vh] flex flex-col bg-[#f3ecdd] border border-[#c4b393] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-[#fcf9f2] border-b border-[#c4b393] flex items-center justify-between shrink-0">
          <span className="font-serif-kr text-base font-bold text-[#b84f27] tracking-wider uppercase">
            Booktailor
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="창 닫기"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#4a5a78] hover:bg-[#e2d5bb] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 overflow-y-auto">
          {!userProfile ? (
            <>
              <div className="flex items-center gap-1 p-1 bg-[#435a86]/12 border border-[#9aa9c7] rounded-lg mb-6">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#d66f45] text-[#fcf9f2] shadow-xs'
                      : 'text-[#23324f] hover:text-[#b84f27]'
                  }`}
                >
                  로그인
                </button>
                <button
                  type="button"
                  onClick={() => setMode('signup')}
                  className={`flex-1 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#d66f45] text-[#fcf9f2] shadow-xs'
                      : 'text-[#23324f] hover:text-[#b84f27]'
                  }`}
                >
                  회원가입
                </button>
              </div>

              <h2
                id="auth-modal-title"
                className="font-serif-kr text-2xl font-bold text-[#23324f] mb-2"
              >
                {mode === 'login'
                  ? '다시 오신 것을 환영해요'
                  : '나만의 독서 취향을 저장해 보세요'}
              </h2>
              <p className="text-sm text-[#4a5a78] leading-relaxed mb-6">
                {mode === 'login'
                  ? 'Google 계정으로 로그인하면 내 서재, 독서 기록, 개인 정보와 독서 취향이 모든 기기에서 안전하게 동기화됩니다.'
                  : '간편하게 계정을 만들고 개인 프로필과 선호 장르, 독서 호흡, 나만의 서재 기록을 시작해 보세요.'}
              </p>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-lg bg-[#fae8df] border border-[#d66f45]/45 text-xs text-[#b84f27] space-y-2">
                  <p className="leading-relaxed">{errorMsg}</p>
                  {unauthorizedHost && (
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#d66f45]/25">
                      <code className="px-2 py-1 rounded bg-[#fcf9f2] border border-[#c4b393] text-[11px] font-mono text-[#b84f27] truncate">
                        {unauthorizedHost}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyHost()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#fcf9f2] border border-[#d66f45]/45 text-[11px] font-semibold text-[#b84f27] hover:bg-[#e2d5bb] shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedHost ? '복사됨' : '도메인 복사'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                disabled={isLoading}
                onClick={handleGoogleSignIn}
                className="w-full h-12 px-5 rounded-xl bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>
                  {isLoading
                    ? '계정 연결 중...'
                    : mode === 'login'
                      ? 'Google 계정으로 로그인'
                      : 'Google 계정으로 회원가입'}
                </span>
              </button>
            </>
          ) : (
            <form onSubmit={handleSaveProfileSetup} className="space-y-5">
              <div>
                <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-1.5">
                  독서 프로필 설정
                </p>
                <h2
                  id="auth-modal-title"
                  className="font-serif-kr text-xl font-bold text-[#23324f]"
                >
                  개인 정보와 독서 취향을 설정해 주세요
                </h2>
                <p className="mt-1 text-xs text-[#667591]">
                  연결된 계정: {userProfile.email} (마이페이지에서 언제든 수정할 수 있습니다)
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label
                    htmlFor="profile-nickname"
                    className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                  >
                    독자 닉네임 (리뷰 작성 시 표시됩니다)
                  </label>
                  <input
                    id="profile-nickname"
                    type="text"
                    required
                    maxLength={40}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-bio"
                    className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                  >
                    한 줄 소개 (선택)
                  </label>
                  <input
                    id="profile-bio"
                    type="text"
                    maxLength={160}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="예: 주말 아침 따뜻한 커피와 함께 에세이를 즐겨 읽습니다."
                    className="w-full h-10 px-3.5 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none focus:border-[#d66f45]"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#4a5a78] mb-2">
                  선호하는 도서 장르 (복수 선택 가능)
                </p>
                <div className="flex flex-wrap gap-2">
                  {PREFERRED_GENRE_OPTIONS.map((genre) => {
                    const active = selectedGenres.includes(genre);
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => toggleGenre(genre)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="profile-mood"
                    className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                  >
                    선호하는 독서 무드
                  </label>
                  <select
                    id="profile-mood"
                    value={preferredMood}
                    onChange={(e) => setPreferredMood(e.target.value as MoodId)}
                    className="w-full h-10 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                  >
                    {MOOD_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-pace"
                    className="block text-xs font-medium text-[#4a5a78] mb-1.5"
                  >
                    선호하는 독서 호흡
                  </label>
                  <select
                    id="profile-pace"
                    value={readingPace}
                    onChange={(e) =>
                      setReadingPace(e.target.value as ReadingPacePreference)
                    }
                    className="w-full h-10 px-3 rounded-lg bg-[#fcf9f2] border border-[#c4b393] text-sm text-[#23324f] focus:outline-none focus:border-[#d66f45]"
                  >
                    {READING_PACE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {errorMsg && (
                <p className="p-3 rounded-lg bg-[#fae8df] border border-[#d66f45]/45 text-xs text-[#b84f27]">
                  {errorMsg}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={profileMotion.phase !== 'idle'}
                  onClick={onClose}
                  className="h-11 px-4 rounded-full border border-[#c4b393] text-sm font-medium text-[#4a5a78] hover:text-[#23324f] cursor-pointer disabled:opacity-40"
                >
                  나중에
                </button>
                <LoadingSuccessButton
                  phase={profileMotion.phase}
                  idleLabel="프로필 저장하고 시작하기"
                  doneLabel="저장 완료"
                  loadingAriaLabel="독서 프로필 저장 중"
                  variant="accent"
                  height={44}
                  fullWidth
                  className="flex-1"
                />
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
