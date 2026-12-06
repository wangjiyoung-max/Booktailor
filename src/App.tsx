import {useEffect, useMemo, useRef, useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {onAuthStateChanged} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  BOOK_CATEGORIES,
  BOOKS,
  PERSONA_PROFILES,
  type Book,
  type BookCategory,
  type BookReview,
  type BookshelfEntry,
  type BookshelfStatus,
  type CartItem,
  type MoodId,
  type NavTab,
  type OrderRecord,
  type PersonaId,
  type PreferredGenre,
  type ReadingNote,
  type UserProfile,
} from './data/books';
import {
  auth,
  createBookReview,
  createOrderRecordDoc,
  createReadingNoteDoc,
  db,
  deleteBookReview,
  deleteReadingNoteDoc,
  ensureUserProfileDocument,
  formatGoogleAuthError,
  formatTimestampLabel,
  handleFirestoreError,
  OperationType,
  removeBookshelfItem,
  removeBookLike,
  resolveGoogleRedirectResult,
  sanitizeMonthlyGoal,
  sanitizeMood,
  sanitizeReadingPace,
  setBookLike,
  signOutUser,
  updateBookReview,
  updateUserProfileDocument,
  upsertBookshelfItem,
} from './lib/firebase';
import {
  clearPendingEasyPayOrder,
  readPendingEasyPayOrder,
  verifyPaymentIfConfigured,
} from './lib/payments';
import {formatLocalDateKey, parseFinishedDateKey} from './lib/date';
import {Header} from './components/Header';
import {HeroSection} from './components/HeroSection';
import {MoodSelector} from './components/MoodSelector';
import {BookCard} from './components/BookCard';
import {BookDetailModal} from './components/BookDetailModal';
import {PersonalityTestView} from './components/PersonalityTestView';
import {CurationView} from './components/CurationView';
import {LibraryView, type ProfileUpdatePayload} from './components/LibraryView';
import {SearchModal} from './components/SearchModal';
import {CartDrawer} from './components/CartDrawer';
import {AuthModal} from './components/AuthModal';
import {Footer} from './components/Footer';
import {SpringCategoryBar} from './components/SpringCategoryBar';

const HOME_CATEGORY_ITEMS: readonly {id: '전체' | BookCategory; label: string}[] =
  (['전체', ...BOOK_CATEGORIES] as const).map((cat) => ({
    id: cat,
    label: cat,
  }));

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [selectedMood, setSelectedMood] = useState<MoodId>('all');
  const [selectedHomeCategory, setSelectedHomeCategory] = useState<
    '전체' | BookCategory
  >('전체');
  const [retakeSessionId, setRetakeSessionId] = useState(0);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');

  // Firebase Auth & Profile State
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Local fallback state for guests + cart
  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>('booktailor_cart', []),
  );
  const [userPersona, setUserPersona] = useState<PersonaId | null>(() =>
    readStorage<PersonaId | null>('booktailor_persona', null),
  );
  const [userDimensions, setUserDimensions] = useState<{
    narrative: number;
    warmth: number;
    depth: number;
  } | null>(() => readStorage('booktailor_dimensions', null));

  // Firestore-backed collections
  const [bookshelfEntries, setBookshelfEntries] = useState<BookshelfEntry[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>('booktailor_orders', []),
  );
  const [readingNotes, setReadingNotes] = useState<ReadingNote[]>(() =>
    readStorage<ReadingNote[]>('booktailor_notes', []),
  );
  const [allReviews, setAllReviews] = useState<BookReview[]>([]);
  const [allBookLikes, setAllBookLikes] = useState<
    {bookId: string; uid: string}[]
  >([]);
  const [guestLikedBookIds, setGuestLikedBookIds] = useState<string[]>(() =>
    readStorage<string[]>('booktailor_guest_likes', []),
  );
  const [optimisticLikes, setOptimisticLikes] = useState<
    Record<string, boolean>
  >({});

  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const justAddedTimerRef = useRef<number | null>(null);
  const reduceMotion = useReducedMotion();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [paymentRedirectDone, setPaymentRedirectDone] = useState(false);

  // Persist local guest preferences & cart
  useEffect(() => {
    window.localStorage.setItem('booktailor_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    window.localStorage.setItem('booktailor_persona', JSON.stringify(userPersona));
  }, [userPersona]);

  useEffect(() => {
    window.localStorage.setItem('booktailor_dimensions', JSON.stringify(userDimensions));
  }, [userDimensions]);

  useEffect(() => {
    if (!userProfile) {
      window.localStorage.setItem('booktailor_orders', JSON.stringify(orders));
    }
  }, [orders, userProfile]);

  useEffect(() => {
    if (!userProfile) {
      window.localStorage.setItem('booktailor_notes', JSON.stringify(readingNotes));
    }
  }, [readingNotes, userProfile]);

  useEffect(() => {
    window.localStorage.setItem(
      'booktailor_guest_likes',
      JSON.stringify(guestLikedBookIds),
    );
  }, [guestLikedBookIds]);

  // 1. Public Book Reviews real-time subscription
  useEffect(() => {
    const reviewsPath = 'reviews';
    const unsubscribe = onSnapshot(
      collection(db, reviewsPath),
      (snapshot) => {
        const list: BookReview[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const ts = formatTimestampLabel(data.updatedAt ?? data.createdAt);
          return {
            id: docSnap.id,
            uid: String(data.uid ?? ''),
            bookId: String(data.bookId ?? ''),
            authorName: String(data.authorName ?? '북테이어 독자'),
            rating: Number(data.rating ?? 5),
            comment: String(data.comment ?? ''),
            updatedAtLabel: ts.label,
            updatedAtMs: ts.ms,
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setAllReviews(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, reviewsPath);
      },
    );
    return () => unsubscribe();
  }, []);

  // 1b. Public Book Likes real-time subscription
  useEffect(() => {
    const likesPath = 'bookLikes';
    const unsubscribe = onSnapshot(
      collection(db, likesPath),
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            bookId: String(data.bookId ?? ''),
            uid: String(data.uid ?? ''),
          };
        });
        setAllBookLikes(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, likesPath);
      },
    );
    return () => unsubscribe();
  }, []);

  // 2. Firebase Authentication State Listener & Redirect Result Handler
  useEffect(() => {
    void resolveGoogleRedirectResult()
      .then((result) => {
        if (result?.user) {
          setToastMessage('Google 계정으로 로그인되었습니다.');
        }
      })
      .catch((error) => {
        console.error('Google redirect result error:', error);
        setToastMessage(formatGoogleAuthError(error));
      });

    let unsubProfile: (() => void) | null = null;
    let unsubShelf: (() => void) | null = null;
    let unsubNotes: (() => void) | null = null;
    let unsubOrders: (() => void) | null = null;

    const cleanupUserListeners = () => {
      unsubProfile?.();
      unsubShelf?.();
      unsubNotes?.();
      unsubOrders?.();
      unsubProfile = null;
      unsubShelf = null;
      unsubNotes = null;
      unsubOrders = null;
    };

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      cleanupUserListeners();

      if (!firebaseUser) {
        setUserProfile(null);
        setBookshelfEntries([]);
        setOrders(readStorage<OrderRecord[]>('booktailor_orders', []));
        setReadingNotes(readStorage<ReadingNote[]>('booktailor_notes', []));
        setAuthReady(true);
        return;
      }

      try {
        const ensured = await ensureUserProfileDocument({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName ?? '',
          email: firebaseUser.email ?? '',
          fallbackPersona: userPersona,
        });
        setUserProfile(ensured);
        if (ensured.personaId !== 'none') {
          setUserPersona(ensured.personaId);
        }
        setAuthReady(true);

        // Live Profile Listener
        const profilePath = `users/${firebaseUser.uid}`;
        unsubProfile = onSnapshot(
          doc(db, 'users', firebaseUser.uid),
          (snap) => {
            if (snap.exists()) {
              const d = snap.data();
              setUserProfile({
                uid: firebaseUser.uid,
                displayName: String(d.displayName ?? ensured.displayName),
                email: String(d.email ?? ensured.email),
                bio: String(d.bio ?? ''),
                phone: String(d.phone ?? ''),
                defaultAddress: String(d.defaultAddress ?? ''),
                preferredGenres: Array.isArray(d.preferredGenres)
                  ? (d.preferredGenres as PreferredGenre[])
                  : [],
                preferredMood: sanitizeMood(d.preferredMood),
                readingPace: sanitizeReadingPace(d.readingPace),
                monthlyGoal:
                  d.monthlyGoal !== undefined
                    ? sanitizeMonthlyGoal(d.monthlyGoal)
                    : 2,
                personaId: (d.personaId as PersonaId | 'none') ?? 'none',
              });
            }
          },
          (error) => handleFirestoreError(error, OperationType.GET, profilePath),
        );

        // Live Bookshelf & Reading History Listener
        const shelfPath = `users/${firebaseUser.uid}/bookshelf`;
        unsubShelf = onSnapshot(
          query(
            collection(db, 'users', firebaseUser.uid, 'bookshelf'),
            where('uid', '==', firebaseUser.uid),
          ),
          (snap) => {
            const entries: BookshelfEntry[] = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              const ts = formatTimestampLabel(d.updatedAt ?? d.createdAt);
              return {
                uid: String(d.uid ?? firebaseUser.uid),
                bookId: String(d.bookId ?? docSnap.id),
                status: (d.status as BookshelfStatus) ?? 'saved',
                progressNote: String(d.progressNote ?? ''),
                finishedAt: String(d.finishedAt ?? ''),
                updatedAtMs: ts.ms,
              };
            });
            entries.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
            setBookshelfEntries(entries);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, shelfPath),
        );

        // Live Reading Notes Listener
        const notesPath = `users/${firebaseUser.uid}/notes`;
        unsubNotes = onSnapshot(
          query(
            collection(db, 'users', firebaseUser.uid, 'notes'),
            where('uid', '==', firebaseUser.uid),
          ),
          (snap) => {
            const notesList: ReadingNote[] = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                bookId: String(d.bookId ?? BOOKS[0].id),
                quote: String(d.quote ?? ''),
                thought: String(d.thought ?? ''),
                createdAt: String(d.createdAtLabel ?? ''),
              };
            });
            setReadingNotes(notesList);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, notesPath),
        );

        // Live Orders Listener
        const ordersPath = `users/${firebaseUser.uid}/orders`;
        unsubOrders = onSnapshot(
          query(
            collection(db, 'users', firebaseUser.uid, 'orders'),
            where('uid', '==', firebaseUser.uid),
          ),
          (snap) => {
            const orderList: OrderRecord[] = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                orderNumber: String(d.orderNumber ?? ''),
                orderedAt: String(d.orderedAt ?? ''),
                recipientName: String(d.recipientName ?? ''),
                address: String(d.address ?? ''),
                totalAmount: Number(d.totalAmount ?? 0),
                bookIds: Array.isArray(d.bookIds) ? (d.bookIds as string[]) : [],
              };
            });
            setOrders(orderList);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, ordersPath),
        );
      } catch (err) {
        console.error('Auth profile sync failed:', err);
        setAuthReady(true);
      }
    });

    return () => {
      cleanupUserListeners();
      unsubAuth();
    };
  }, []);

  const handleNavigate = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleRetakeTestFromMyPage = () => {
    setRetakeSessionId((n) => n + 1);
    handleNavigate('test');
  };

  const openAuthModal = (mode: 'login' | 'signup' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthOpen(true);
  };

  const cartMap = useMemo(() => {
    const map: Record<string, number> = {};
    cartItems.forEach((item) => {
      map[item.bookId] = item.quantity;
    });
    return map;
  }, [cartItems]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  // Aggregate review stats per book
  const reviewStats = useMemo(() => {
    const grouped: Record<string, {sum: number; count: number}> = {};
    allReviews.forEach((rev) => {
      if (!grouped[rev.bookId]) {
        grouped[rev.bookId] = {sum: 0, count: 0};
      }
      grouped[rev.bookId].sum += rev.rating;
      grouped[rev.bookId].count += 1;
    });

    const stats: Record<string, {avg: number; count: number}> = {};
    Object.entries(grouped).forEach(([bookId, val]) => {
      stats[bookId] = {
        avg: val.sum / val.count,
        count: val.count,
      };
    });
    return stats;
  }, [allReviews]);

  const handleAddToCart = (bookId: string, quantity = 1) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.bookId === bookId);
      if (existing) {
        return prev.map((item) =>
          item.bookId === bookId
            ? {...item, quantity: Math.min(20, item.quantity + quantity)}
            : item,
        );
      }
      return [...prev, {bookId, quantity}];
    });

    const book = BOOKS.find((b) => b.id === bookId);
    setJustAddedId(bookId);
    if (book) {
      setToastMessage(`‘${book.title}’을 장바구니에 담았습니다.`);
    }
    if (justAddedTimerRef.current !== null) {
      window.clearTimeout(justAddedTimerRef.current);
    }
    justAddedTimerRef.current = window.setTimeout(() => {
      setJustAddedId((curr) => (curr === bookId ? null : curr));
      justAddedTimerRef.current = null;
    }, 1400);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleUpdateCartQuantity = (bookId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.bookId === bookId
            ? {...item, quantity: item.quantity + delta}
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveCartItem = (bookId: string) => {
    setCartItems((prev) => prev.filter((item) => item.bookId !== bookId));
  };

  const handleCompleteOrder = async (order: OrderRecord) => {
    setCartItems([]);
    if (userProfile) {
      await createOrderRecordDoc(userProfile.uid, order);
    } else {
      setOrders((prev) => [order, ...prev]);
    }
  };

  // Handle EasyPay redirect return (?paymentStatus=success / fail)
  useEffect(() => {
    if (!authReady || paymentRedirectDone) return;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('paymentStatus');
    if (!paymentStatus) return;

    setPaymentRedirectDone(true);

    const cleanUrl = `${window.location.pathname}${window.location.hash}`;
    const finishClean = () => window.history.replaceState({}, '', cleanUrl);

    if (paymentStatus === 'fail') {
      const msg = params.get('message') || '결제가 취소되었거나 실패했습니다.';
      clearPendingEasyPayOrder();
      finishClean();
      setToastMessage(msg);
      return;
    }

    if (paymentStatus === 'success') {
      const paymentKey = params.get('paymentKey') ?? '';
      const orderId = params.get('orderId') ?? '';
      const amount = Number(params.get('amount') ?? '0');
      const pending = readPendingEasyPayOrder();

      if (
        !pending ||
        pending.orderId !== orderId ||
        pending.order.totalAmount !== amount
      ) {
        clearPendingEasyPayOrder();
        finishClean();
        setToastMessage('결제 정보 확인에 실패했습니다.');
        return;
      }

      void (async () => {
        try {
          await verifyPaymentIfConfigured({paymentKey, orderId, amount});
          await handleCompleteOrder(pending.order);
          setToastMessage(
            `${pending.paymentMethod} 결제가 완료되어 주문(#${pending.order.orderNumber})이 접수되었습니다.`,
          );
        } catch (err) {
          setToastMessage(
            err instanceof Error
              ? err.message
              : '결제 승인 확인 중 오류가 발생했습니다.',
          );
        } finally {
          clearPendingEasyPayOrder();
          finishClean();
        }
      })();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, paymentRedirectDone]);

  const handleCompleteTest = async (
    personaId: PersonaId,
    dimensions: {narrative: number; warmth: number; depth: number},
  ) => {
    setUserPersona(personaId);
    setUserDimensions(dimensions);
    if (userProfile) {
      await updateUserProfileDocument(userProfile.uid, {personaId});
    }
  };

  const handleUpdateProfile = async (updates: ProfileUpdatePayload) => {
    if (!userProfile) return;
    await updateUserProfileDocument(userProfile.uid, updates);
    setToastMessage('개인 정보와 독서 취향이 저장되었습니다.');
  };

  const handleUpdateBookshelf = async (
    bookId: string,
    status: BookshelfStatus,
    progressNote?: string,
    finishedAt?: string,
  ) => {
    if (!userProfile) {
      openAuthModal('login');
      return;
    }

    const existing = bookshelfEntries.find((entry) => entry.bookId === bookId);
    const resolvedNote =
      progressNote !== undefined ? progressNote : (existing?.progressNote ?? '');

    let resolvedFinishedAt = '';
    if (status === 'completed') {
      if (finishedAt !== undefined && finishedAt.trim() !== '') {
        resolvedFinishedAt =
          parseFinishedDateKey(finishedAt) ?? formatLocalDateKey(new Date());
      } else if (existing?.status === 'completed' && existing.finishedAt) {
        resolvedFinishedAt =
          parseFinishedDateKey(existing.finishedAt, existing.updatedAtMs) ??
          formatLocalDateKey(new Date());
      } else {
        resolvedFinishedAt = formatLocalDateKey(new Date());
      }
    }

    await upsertBookshelfItem({
      uid: userProfile.uid,
      bookId,
      status,
      progressNote: resolvedNote,
      finishedAt: resolvedFinishedAt,
    });
    setToastMessage(
      status === 'completed'
        ? '완독 처리되어 독서 달력에 표지가 기록되었습니다.'
        : '내 서재에 기록되었습니다.',
    );
  };

  const handleRemoveBookshelf = async (bookId: string) => {
    if (!userProfile) return;
    await removeBookshelfItem(userProfile.uid, bookId);
    setToastMessage('서재에서 삭제되었습니다.');
  };

  const handleAddNote = async (bookId: string, quote: string, thought: string) => {
    if (userProfile) {
      await createReadingNoteDoc({
        uid: userProfile.uid,
        bookId,
        quote,
        thought,
      });
    } else {
      const newNote: ReadingNote = {
        id: `note-${Date.now()}`,
        bookId,
        quote,
        thought,
        createdAt: new Date().toLocaleDateString('ko-KR'),
      };
      setReadingNotes((prev) => [newNote, ...prev]);
    }
    setToastMessage('독서 노트가 저장되었습니다.');
  };

  const handleDeleteNote = async (noteId: string) => {
    if (userProfile) {
      await deleteReadingNoteDoc(userProfile.uid, noteId);
    } else {
      setReadingNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  };

  const handleCreateReview = async (
    bookId: string,
    rating: number,
    comment: string,
  ) => {
    if (!userProfile) {
      openAuthModal('login');
      return;
    }
    await createBookReview({
      uid: userProfile.uid,
      bookId,
      authorName: userProfile.displayName,
      rating,
      comment,
    });
    setToastMessage('새 리뷰가 등록되었습니다.');
  };

  const handleUpdateReview = async (
    reviewId: string,
    rating: number,
    comment: string,
  ) => {
    if (!userProfile) {
      openAuthModal('login');
      return;
    }
    await updateBookReview({
      reviewId,
      authorName: userProfile.displayName,
      rating,
      comment,
    });
    setToastMessage('리뷰가 수정되었습니다.');
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!userProfile) return;
    await deleteBookReview(reviewId);
    setToastMessage('리뷰가 삭제되었습니다.');
  };

  const getBookLikeState = (bookId: string) => {
    const bookLikes = allBookLikes.filter((l) => l.bookId === bookId);
    if (!userProfile) {
      const guestLiked = guestLikedBookIds.includes(bookId);
      return {
        isLiked: guestLiked,
        count: bookLikes.length + (guestLiked ? 1 : 0),
      };
    }

    const serverLiked = bookLikes.some((l) => l.uid === userProfile.uid);
    const optimistic = optimisticLikes[bookId];
    const effectiveLiked = optimistic !== undefined ? optimistic : serverLiked;
    const baseCount = serverLiked
      ? Math.max(0, bookLikes.length - 1)
      : bookLikes.length;
    return {
      isLiked: effectiveLiked,
      count: baseCount + (effectiveLiked ? 1 : 0),
    };
  };

  const handleToggleBookLike = async (bookId: string) => {
    if (!userProfile) {
      setGuestLikedBookIds((prev) =>
        prev.includes(bookId)
          ? prev.filter((id) => id !== bookId)
          : [...prev, bookId],
      );
      return;
    }

    const currentlyLiked = getBookLikeState(bookId).isLiked;
    const nextLiked = !currentlyLiked;
    setOptimisticLikes((prev) => ({...prev, [bookId]: nextLiked}));

    try {
      if (nextLiked) {
        await setBookLike(userProfile.uid, bookId);
      } else {
        await removeBookLike(userProfile.uid, bookId);
      }
    } catch {
      // Revert optimistic state on failure
    } finally {
      setOptimisticLikes((prev) => {
        if (prev[bookId] !== nextLiked) return prev;
        const next = {...prev};
        delete next[bookId];
        return next;
      });
    }
  };

  const effectivePersona =
    userProfile && userProfile.personaId !== 'none'
      ? userProfile.personaId
      : userPersona;

  const personaMatchedBooks = useMemo(() => {
    if (!effectivePersona) return [];
    const preferredGenres = userProfile?.preferredGenres ?? [];
    const preferredMood = userProfile?.preferredMood ?? 'all';

    return BOOKS.filter((b) => b.personaIds.includes(effectivePersona)).sort(
      (a, b) => {
        const aGenre = preferredGenres.includes(a.category) ? 0 : 1;
        const bGenre = preferredGenres.includes(b.category) ? 0 : 1;
        if (aGenre !== bGenre) return aGenre - bGenre;

        if (preferredMood !== 'all') {
          const aMood = a.moods.includes(preferredMood) ? 0 : 1;
          const bMood = b.moods.includes(preferredMood) ? 0 : 1;
          if (aMood !== bMood) return aMood - bMood;
        }

        return a.featuredRank - b.featuredRank;
      },
    );
  }, [effectivePersona, userProfile]);

  const homeCatalogBooks = useMemo(() => {
    const filtered = BOOKS.filter((b) => {
      const matchesMood =
        selectedMood === 'all' || b.moods.includes(selectedMood);
      const matchesCategory =
        selectedHomeCategory === '전체' || b.category === selectedHomeCategory;
      return matchesMood && matchesCategory;
    });

    const preferredGenres = userProfile?.preferredGenres ?? [];
    const preferredMood = userProfile?.preferredMood ?? 'all';

    return [...filtered].sort((a, b) => {
      const aGenre = preferredGenres.includes(a.category) ? 0 : 1;
      const bGenre = preferredGenres.includes(b.category) ? 0 : 1;
      if (aGenre !== bGenre) return aGenre - bGenre;

      if (selectedMood === 'all' && preferredMood !== 'all') {
        const aMood = a.moods.includes(preferredMood) ? 0 : 1;
        const bMood = b.moods.includes(preferredMood) ? 0 : 1;
        if (aMood !== bMood) return aMood - bMood;
      }

      return a.featuredRank - b.featuredRank;
    });
  }, [selectedMood, selectedHomeCategory, userProfile]);

  const personaTitle = effectivePersona
    ? PERSONA_PROFILES[effectivePersona].title
    : null;

  const selectedBookReviews = useMemo(() => {
    if (!selectedBook) return [];
    return allReviews.filter((r) => r.bookId === selectedBook.id);
  }, [allReviews, selectedBook]);

  const selectedBookShelfEntry = useMemo(() => {
    if (!selectedBook) return null;
    return (
      bookshelfEntries.find((entry) => entry.bookId === selectedBook.id) ?? null
    );
  }, [bookshelfEntries, selectedBook]);

  const selectedBookLikeState = selectedBook
    ? getBookLikeState(selectedBook.id)
    : {isLiked: false, count: 0};

  return (
    <div className="min-h-screen flex flex-col bg-[#f3ecdd] text-[#23324f]">
      <Header
        activeTab={activeTab}
        onNavigate={handleNavigate}
        onOpenSearch={(q) => {
          setSearchInitialQuery(q ?? '');
          setIsSearchOpen(true);
        }}
        onSelectBook={(book) => setSelectedBook(book)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenAuth={() => openAuthModal('login')}
        cartCount={totalCartCount}
        userProfile={userProfile}
      />

      <main className="flex-1">
        {activeTab === 'home' && (
          <>
            <HeroSection
              onStartTest={() => handleNavigate('test')}
              onViewCuration={() => handleNavigate('curation')}
              onGoMyPage={() => handleNavigate('library')}
              userPersona={effectivePersona}
            />

            {/* Similar-Personality Book Recommendations (Unlocked after Personality Test) */}
            <section
              aria-labelledby="recommended-books-heading"
              className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 pb-12 md:pb-14"
            >
              {effectivePersona && personaTitle ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
                    <div>
                      <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-1.5">
                        {PERSONA_PROFILES[effectivePersona].subtitle} · 성향 맞춤 추천
                      </p>
                      <h2
                        id="recommended-books-heading"
                        className="font-serif-kr text-xl md:text-2xl font-bold text-[#23324f] text-balance"
                      >
                        {personaTitle}님과 닮은 독자들이 많이 담았어요
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleNavigate('test')}
                      className="text-sm font-medium text-[#4a5a78] hover:text-[#b84f27] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
                    >
                      내 성향 리포트 보기 →
                    </button>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-7">
                    {personaMatchedBooks.map((book) => (
                      <BookCard
                        key={book.id}
                        book={book}
                        onSelectBook={setSelectedBook}
                        onAddToCart={(id) => handleAddToCart(id, 1)}
                        inCartQuantity={cartMap[book.id] ?? 0}
                        justAdded={justAddedId === book.id}
                        averageRating={reviewStats[book.id]?.avg ?? null}
                        reviewCount={reviewStats[book.id]?.count ?? 0}
                      />
                    ))}
                  </div>
                </>
              ) : (
                <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="max-w-xl">
                    <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-2">
                      성향 기반 도서 추천
                    </p>
                    <h2
                      id="recommended-books-heading"
                      className="font-serif-kr text-xl md:text-2xl font-bold text-[#23324f] text-balance"
                    >
                      나와 비슷한 성향의 유저들이 많이 담았어요
                    </h2>
                    <p className="mt-2 text-sm text-[#4a5a78] leading-relaxed">
                      아직 독서 성향 테스트를 완료하지 않으셨습니다. 1분 성향 테스트를 진행하시면, 나와 닮은 독서 성향의 유저들이 가장 많이 담은 책을 추천해 드려요.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigate('test')}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[44px] rounded-lg border border-[#d66f45] bg-[#fcf9f2] text-[#b84f27] hover:bg-[#d66f45] hover:text-[#fcf9f2] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>성향 테스트 시작하기</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              )}
            </section>

            <MoodSelector
              selectedMood={selectedMood}
              onSelectMood={setSelectedMood}
            />

            {/* General Mood & Category Storefront Grid */}
            <section
              aria-labelledby="catalog-books-heading"
              className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 pb-12 md:pb-14"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
                <h2
                  id="catalog-books-heading"
                  className="font-serif-kr text-xl md:text-2xl font-bold text-[#23324f] text-balance"
                >
                  오늘의 무드 · 분야별 도서 둘러보기
                </h2>

                <button
                  type="button"
                  onClick={() => handleNavigate('curation')}
                  className="text-sm font-medium text-[#4a5a78] hover:text-[#b84f27] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
                >
                  전체 도서 보기 →
                </button>
              </div>

              {/* Subdivided 8-Category Filter Strip with Spring Motion */}
              <SpringCategoryBar
                ariaLabel="도서 분야 선택"
                items={HOME_CATEGORY_ITEMS}
                value={selectedHomeCategory}
                onChange={(nextCat) => setSelectedHomeCategory(nextCat)}
                className="mb-6 sm:mb-7"
              />

              {homeCatalogBooks.length === 0 ? (
                <div className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-10 text-center">
                  <p className="text-base font-medium text-[#23324f]">
                    선택하신 무드와 분야에 해당하는 도서가 없습니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMood('all');
                      setSelectedHomeCategory('전체');
                    }}
                    className="mt-4 px-5 py-2.5 rounded-lg bg-[#d66f45] hover:bg-[#b84f27] text-[#fcf9f2] text-sm font-semibold cursor-pointer"
                  >
                    전체 도서 보기
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-7">
                  {homeCatalogBooks.map((book) => (
                    <BookCard
                      key={book.id}
                      book={book}
                      onSelectBook={setSelectedBook}
                      onAddToCart={(id) => handleAddToCart(id, 1)}
                      inCartQuantity={cartMap[book.id] ?? 0}
                      justAdded={justAddedId === book.id}
                      averageRating={reviewStats[book.id]?.avg ?? null}
                      reviewCount={reviewStats[book.id]?.count ?? 0}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Editorial Craftsmanship Philosophy */}
            <section
              aria-labelledby="craft-heading"
              className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 py-10 md:py-12 border-t border-[#c4b393]"
            >
              <div className="max-w-xl mb-10">
                <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-2">
                  Booktailor Curation Standard
                </p>
                <h2
                  id="craft-heading"
                  className="font-serif-kr text-xl md:text-2xl font-bold text-[#23324f] text-balance"
                >
                  북테이어가 한 권을 고르는 세 가지 기준
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
                <div>
                  <p className="tabular-nums text-xs font-semibold text-[#435a86] mb-2">
                    01. 문장의 온도
                  </p>
                  <h3 className="text-base font-semibold text-[#23324f] mb-2">
                    오늘의 감정에 닿는 어조
                  </h3>
                  <p className="text-sm text-[#4a5a78] leading-relaxed">
                    유행하는 신간이라는 이유보다, 지금 독자가 감당할 수 있는 다정함과 서늘함의 균형을 먼저 살핍니다.
                  </p>
                </div>

                <div>
                  <p className="tabular-nums text-xs font-semibold text-[#435a86] mb-2">
                    02. 독서의 호흡
                  </p>
                  <h3 className="text-base font-semibold text-[#23324f] mb-2">
                    부담 없이 이어지는 리듬
                  </h3>
                  <p className="text-sm text-[#4a5a78] leading-relaxed">
                    퇴근길 지하철에서 단숨에 읽히는 서사부터, 주말 아침 천천히 밑줄 긋는 사유서까지 호흡별로 구분합니다.
                  </p>
                </div>

                <div>
                  <p className="tabular-nums text-xs font-semibold text-[#435a86] mb-2">
                    03. 오래 남는 여운
                  </p>
                  <h3 className="text-base font-semibold text-[#23324f] mb-2">
                    덮은 뒤에 시작되는 질문
                  </h3>
                  <p className="text-sm text-[#4a5a78] leading-relaxed">
                    마지막 페이지를 넘긴 뒤에도 내 서재의 독서 노트에 한 문장쯤은 옮겨 적고 싶어지는 책만 소개합니다.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'test' && (
          <PersonalityTestView
            savedPersona={effectivePersona}
            savedDimensions={userDimensions}
            retakeSessionId={retakeSessionId}
            onCompleteTest={(pid, dims) => void handleCompleteTest(pid, dims)}
            onGoToMyPage={() => handleNavigate('library')}
            onGoHome={() => handleNavigate('home')}
            onSelectBook={setSelectedBook}
            onAddToCart={(id) => handleAddToCart(id, 1)}
            cartMap={cartMap}
            justAddedId={justAddedId}
            reviewStats={reviewStats}
          />
        )}

        {activeTab === 'curation' && (
          <CurationView
            onSelectBook={setSelectedBook}
            onAddToCart={(id) => handleAddToCart(id, 1)}
            cartMap={cartMap}
            justAddedId={justAddedId}
            reviewStats={reviewStats}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            userProfile={userProfile}
            authReady={authReady}
            userPersona={effectivePersona}
            bookshelfEntries={bookshelfEntries}
            orders={orders}
            readingNotes={readingNotes}
            onOpenAuth={openAuthModal}
            onSignOut={signOutUser}
            onUpdateProfile={handleUpdateProfile}
            onUpdateBookshelf={handleUpdateBookshelf}
            onRemoveBookshelf={handleRemoveBookshelf}
            onStartTest={() => handleNavigate('test')}
            onRetakeTest={handleRetakeTestFromMyPage}
            onBrowseCuration={() => handleNavigate('curation')}
            onSelectBook={setSelectedBook}
            onAddNote={handleAddNote}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />

      {/* Modals & Drawers */}
      <BookDetailModal
        book={selectedBook}
        onClose={() => setSelectedBook(null)}
        onAddToCart={handleAddToCart}
        bookshelfEntry={selectedBookShelfEntry}
        onUpdateBookshelf={(id, status, finishedAt) =>
          handleUpdateBookshelf(id, status, undefined, finishedAt)
        }
        onRemoveBookshelf={handleRemoveBookshelf}
        userProfile={userProfile}
        onRequestAuth={() => openAuthModal('login')}
        reviews={selectedBookReviews}
        onCreateReview={handleCreateReview}
        onUpdateReview={handleUpdateReview}
        onDeleteReview={handleDeleteReview}
        isLiked={selectedBookLikeState.isLiked}
        likeCount={selectedBookLikeState.count}
        onToggleLike={(bookId) => void handleToggleBookLike(bookId)}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectBook={(book) => setSelectedBook(book)}
        initialQuery={searchInitialQuery}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        userProfile={userProfile}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onCompleteOrder={(order) => void handleCompleteOrder(order)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        userProfile={userProfile}
        onProfileUpdated={(next) => setUserProfile(next)}
        initialMode={authModalMode}
      />

      {/* Cart & Action Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            aria-live="polite"
            initial={
              reduceMotion ? {opacity: 0} : {opacity: 0, y: 18, scale: 0.96}
            }
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={
              reduceMotion ? {opacity: 0} : {opacity: 0, y: 12, scale: 0.96}
            }
            transition={{type: 'spring', stiffness: 460, damping: 28}}
            className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-40 flex items-center justify-between sm:justify-start gap-3 px-4 py-3 rounded-xl bg-[#435a86] text-[#fcf9f2] text-xs sm:text-sm shadow-lg border border-[#c4b393]/45"
          >
            <span>{toastMessage}</span>
            {toastMessage.includes('장바구니') && (
              <button
                type="button"
                onClick={() => {
                  setToastMessage(null);
                  setIsCartOpen(true);
                }}
                className="text-xs font-semibold text-[#f3ecdd] hover:text-white underline whitespace-nowrap cursor-pointer"
              >
                장바구니 보기
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
