import {useEffect, useMemo, useRef, useState} from 'react';
import {Search, X} from 'lucide-react';
import {BOOKS, formatKRW, type Book} from '../data/books';
import {BookImage} from './BookImage';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectBook: (book: Book) => void;
  initialQuery?: string;
}

export function SearchModal({
  isOpen,
  onClose,
  onSelectBook,
  initialQuery = '',
}: SearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen, initialQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return BOOKS;
    return BOOKS.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.curatorNote.toLowerCase().includes(q),
    );
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-[#23324f]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="도서 검색"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#f3ecdd] border border-[#c4b393] rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-5 py-4 border-b border-[#c4b393] bg-[#fcf9f2]">
          <Search className="w-5 h-5 text-[#667591] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="도서명, 저자, 문장 키워드로 검색하세요"
            className="flex-1 text-base text-[#23324f] placeholder:text-[#667591]/80 focus:outline-none bg-transparent"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="검색 닫기"
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#4a5a78] hover:bg-[#e2d5bb] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-5 divide-y divide-[#c4b393]/60">
          {results.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#4a5a78]">
              ‘{query}’에 해당하는 도서를 찾지 못했습니다.
            </p>
          ) : (
            results.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => {
                  onSelectBook(book);
                  onClose();
                }}
                className="w-full py-3.5 px-2 flex items-center gap-4 text-left hover:bg-[#e2d5bb]/80 rounded-xl transition-colors cursor-pointer"
              >
                <div className="w-12 aspect-[3/4] rounded-md overflow-hidden bg-[#e2d5bb] shrink-0 border border-[#c4b393]">
                  <BookImage
                    src={book.coverImage}
                    alt={book.title}
                    title={book.title}
                    tone={book.coverTone}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#4a5a78]">
                    <span className="font-semibold text-[#b84f27]">{book.category}</span> · {book.publisher}
                  </p>
                  <p className="text-[15px] font-semibold text-[#23324f] truncate">
                    {book.title}
                  </p>
                  <p className="text-xs text-[#4a5a78]">{book.author} 지음</p>
                </div>
                <span className="tabular-nums text-sm font-bold text-[#23324f] shrink-0">
                  {formatKRW(book.price)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
