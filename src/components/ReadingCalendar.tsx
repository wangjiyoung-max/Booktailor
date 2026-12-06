import {useMemo, useState} from 'react';
import {
  BookOpenCheck,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  BOOKS,
  type Book,
  type BookshelfEntry,
  type BookshelfStatus,
  type UserProfile,
} from '../data/books';
import {
  formatKoreanDateFromKey,
  formatLocalDateKey,
  parseFinishedDateKey,
} from '../lib/date';
import {BookImage} from './BookImage';
import {
  ReadingStatusDropdown,
  type ReadingStatusOption,
} from './ReadingStatusDropdown';

const BOOK_SELECT_OPTIONS: ReadingStatusOption<string>[] = BOOKS.map((b) => ({
  value: b.id,
  label: `${b.title} — ${b.author}`,
}));

interface ReadingCalendarProps {
  userProfile: UserProfile | null;
  bookshelfEntries: BookshelfEntry[];
  onSelectBook: (book: Book) => void;
  onUpdateBookshelf: (
    bookId: string,
    status: BookshelfStatus,
    progressNote?: string,
    finishedAt?: string,
  ) => Promise<void>;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

interface CompletedBookRecord {
  book: Book;
  entry: BookshelfEntry;
  dateKey: string;
}

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function ReadingCalendar({
  userProfile,
  bookshelfEntries,
  onSelectBook,
  onUpdateBookshelf,
  onOpenAuth,
}: ReadingCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => formatLocalDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [quickBookId, setQuickBookId] = useState(BOOKS[0].id);
  const [isAddingForDate, setIsAddingForDate] = useState(false);

  // Map YYYY-MM-DD -> completed book records
  const completedByDate = useMemo(() => {
    const map = new Map<string, CompletedBookRecord[]>();

    for (const entry of bookshelfEntries) {
      if (entry.status !== 'completed') continue;
      const book = BOOKS.find((b) => b.id === entry.bookId);
      if (!book) continue;
      const dateKey = parseFinishedDateKey(entry.finishedAt, entry.updatedAtMs);
      if (!dateKey) continue;

      const list = map.get(dateKey) ?? [];
      list.push({book, entry, dateKey});
      map.set(dateKey, list);
    }

    return map;
  }, [bookshelfEntries]);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const monthCompletedCount = useMemo(() => {
    let count = 0;
    completedByDate.forEach((records, key) => {
      if (key.startsWith(monthPrefix)) {
        count += records.length;
      }
    });
    return count;
  }, [completedByDate, monthPrefix]);

  const totalCompletedCount = useMemo(() => {
    let count = 0;
    completedByDate.forEach((records) => {
      count += records.length;
    });
    return count;
  }, [completedByDate]);

  // Build 35 or 42 day grid cells for the viewed month
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDayOfMonth.getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

    const cells: {
      dateKey: string;
      dayNumber: number;
      inCurrentMonth: boolean;
      weekday: number;
    }[] = [];

    for (let i = 0; i < totalCells; i += 1) {
      const cellDate = new Date(viewYear, viewMonth, 1 - startWeekday + i);
      cells.push({
        dateKey: formatLocalDateKey(cellDate),
        dayNumber: cellDate.getDate(),
        inCurrentMonth:
          cellDate.getFullYear() === viewYear &&
          cellDate.getMonth() === viewMonth,
        weekday: cellDate.getDay(),
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(todayKey);
  };

  const selectedDayRecords = completedByDate.get(selectedDateKey) ?? [];

  const handleQuickCompleteOnDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onOpenAuth('login');
      return;
    }
    setIsAddingForDate(true);
    try {
      const existing = bookshelfEntries.find((b) => b.bookId === quickBookId);
      await onUpdateBookshelf(
        quickBookId,
        'completed',
        existing?.progressNote ?? '',
        selectedDateKey,
      );
    } finally {
      setIsAddingForDate(false);
    }
  };

  return (
    <section
      aria-labelledby="reading-calendar-heading"
      className="bg-[#fcf9f2] border border-[#c4b393] rounded-2xl p-4 sm:p-8 space-y-5 sm:space-y-6"
    >
      {/* Header & Month Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="inline-block px-2 py-0.5 rounded bg-[#435a86]/12 text-xs font-semibold text-[#435a86] mb-1.5">
            Reading Calendar · 완독 기록
          </p>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id="reading-calendar-heading"
              className="font-serif-kr text-xl sm:text-2xl font-bold text-[#23324f] tabular-nums"
            >
              {viewYear}년 {viewMonth + 1}월
            </h2>
            <p className="text-xs text-[#4a5a78] tabular-nums">
              이번 달 완독 {monthCompletedCount}권
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              누적 완독 {totalCompletedCount}권
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="이전 달"
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#c4b393] text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleGoToday}
            className="h-10 px-3.5 rounded-lg border border-[#c4b393] text-xs font-semibold text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            오늘
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="다음 달"
            className="w-10 h-10 flex items-center justify-center rounded-lg border border-[#c4b393] text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="border border-[#c4b393] rounded-xl overflow-hidden bg-[#c4b393]">
        {/* Weekday Labels */}
        <div className="grid grid-cols-7 gap-px bg-[#c4b393] border-b border-[#c4b393]">
          {WEEKDAY_LABELS.map((day, idx) => (
            <div
              key={day}
              className={`bg-[#e2d5bb] py-2.5 text-center text-xs font-semibold ${
                idx === 0
                  ? 'text-[#b84f27]'
                  : idx === 6
                    ? 'text-[#435a86]'
                    : 'text-[#23324f]'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-px bg-[#c4b393]">
          {calendarDays.map((cell) => {
            const records = completedByDate.get(cell.dateKey) ?? [];
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const visibleRecords = records.slice(0, 2);
            const overflowCount = Math.max(0, records.length - 2);

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => {
                  setSelectedDateKey(cell.dateKey);
                  if (!cell.inCurrentMonth) {
                    const [y, m] = cell.dateKey.split('-').map(Number);
                    setViewYear(y);
                    setViewMonth(m - 1);
                  }
                }}
                aria-label={`${formatKoreanDateFromKey(cell.dateKey)}${
                  records.length > 0
                    ? ` 완독 ${records.length}권 (${records.map((r) => r.book.title).join(', ')})`
                    : ''
                }`}
                className={`min-w-0 min-h-[76px] sm:min-h-[118px] p-1 sm:p-2.5 flex flex-col items-start justify-between text-left overflow-hidden transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d66f45] ${
                  isSelected
                    ? 'bg-[#e8edf5] ring-2 ring-inset ring-[#d66f45]'
                    : cell.inCurrentMonth
                      ? 'bg-[#fcf9f2] hover:bg-[#f3ecdd]'
                      : 'bg-[#f3ecdd]/85 text-[#667591]/75 hover:bg-[#e2d5bb]/70'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1">
                  <span
                    className={`tabular-nums text-xs leading-none ${
                      isToday
                        ? 'font-bold text-[#b84f27] underline underline-offset-4'
                        : !cell.inCurrentMonth
                          ? 'text-[#667591]/75'
                          : cell.weekday === 0
                            ? 'font-medium text-[#b84f27]'
                            : cell.weekday === 6
                              ? 'font-medium text-[#435a86]'
                              : 'font-medium text-[#23324f]'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>
                  {records.length > 0 && (
                    <span className="tabular-nums text-[10px] font-semibold text-[#b84f27] hidden sm:inline">
                      {records.length}권
                    </span>
                  )}
                </div>

                {/* Book Titles & Authors on Completed Dates */}
                {records.length > 0 && (
                  <div className="mt-1 sm:mt-1.5 w-full min-w-0 flex flex-col gap-0.5 sm:gap-1">
                    {visibleRecords.map(({book}) => (
                      <div
                        key={book.id}
                        title={`${book.title} — ${book.author}`}
                        className="w-full px-1 sm:px-1.5 py-0.5 sm:py-1 rounded-[3px] sm:rounded-[4px] bg-[#dce3ef] border border-[#9aa9c7] text-left leading-tight"
                      >
                        <span className="block text-[9px] sm:text-[11px] font-semibold text-[#23324f] truncate">
                          {book.title}
                        </span>
                        <span className="block text-[8px] sm:text-[10px] text-[#4a5a78] truncate sm:mt-0.5">
                          {book.author}
                        </span>
                      </div>
                    ))}
                    {overflowCount > 0 && (
                      <span className="tabular-nums text-[9px] sm:text-[10px] font-semibold text-[#b84f27] leading-none px-0.5">
                        +{overflowCount}권
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Detail Panel */}
      <div className="pt-5 border-t border-[#d3c4a7] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-[#d66f45]" />
            <h3 className="text-sm font-semibold text-[#23324f] tabular-nums">
              {formatKoreanDateFromKey(selectedDateKey)} 완독 도서
            </h3>
          </div>
          {selectedDayRecords.length > 0 && (
            <span className="tabular-nums text-xs text-[#4a5a78]">
              총 {selectedDayRecords.length}권 완독
            </span>
          )}
        </div>

        {!userProfile ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 text-sm text-[#4a5a78]">
            <p>
              로그인 후 도서를 ‘완독’ 상태로 변경하면 해당 날짜에 완독한 책 제목과 저자가 자동으로 기록됩니다.
            </p>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              로그인하고 기록 시작하기
            </button>
          </div>
        ) : (
          <>
            {selectedDayRecords.length === 0 ? (
              <p className="text-sm text-[#4a5a78]">
                이 날짜에 완독으로 기록된 책이 없습니다. 도서 상세 또는 아래 양식에서 책을 ‘완독’으로 기록하면 캘린더에 책 제목과 저자가 표시됩니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedDayRecords.map(({book, entry}) => (
                  <div
                    key={book.id}
                    className="flex flex-wrap sm:flex-nowrap items-start gap-3 sm:gap-3.5 p-3.5 rounded-xl bg-[#f3ecdd]/85 border border-[#c4b393]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="w-12 aspect-[3/4] rounded-[4px] overflow-hidden border border-[#c4b393] bg-[#e2d5bb] shrink-0 cursor-pointer"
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
                      <p className="text-[11px] font-medium text-[#435a86]">
                        {book.category} · 완독
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectBook(book)}
                        className="text-left cursor-pointer max-w-full"
                      >
                        <h4 className="text-sm font-semibold text-[#23324f] hover:text-[#b84f27] truncate">
                          {book.title}
                        </h4>
                      </button>
                      <p className="text-xs text-[#4a5a78]">{book.author}</p>
                      {entry.progressNote && (
                        <p className="mt-1.5 text-xs text-[#4a5a78] line-clamp-2">
                          {entry.progressNote}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectBook(book)}
                      className="px-3 py-1.5 rounded-lg border border-[#c4b393] text-xs font-medium text-[#23324f] hover:border-[#d66f45] hover:text-[#b84f27] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      도서 보기
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Complete on Selected Date */}
            <form
              onSubmit={handleQuickCompleteOnDate}
              className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2.5"
            >
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4a5a78] shrink-0">
                <BookOpenCheck className="w-3.5 h-3.5 text-[#d66f45]" />
                <span>선택한 날짜에 완독 추가:</span>
              </div>
              <ReadingStatusDropdown
                ariaLabel="선택한 날짜에 완독할 도서"
                options={BOOK_SELECT_OPTIONS}
                value={quickBookId}
                onChange={(nextBookId) => setQuickBookId(nextBookId)}
                height={36}
                rowHeight={36}
                maxMenuHeight={260}
                fullWidth
                className="w-full sm:flex-1 min-w-0"
              />
              <button
                type="submit"
                disabled={isAddingForDate}
                className="h-9 px-3.5 rounded-lg bg-[#435a86] hover:bg-[#33476d] text-[#fcf9f2] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAddingForDate ? '기록 중...' : '완독으로 기록'}</span>
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
