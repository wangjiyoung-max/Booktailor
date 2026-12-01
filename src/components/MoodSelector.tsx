import {MOOD_OPTIONS, type MoodId} from '../data/books';

interface MoodSelectorProps {
  selectedMood: MoodId;
  onSelectMood: (mood: MoodId) => void;
}

export function MoodSelector({selectedMood, onSelectMood}: MoodSelectorProps) {
  const activeOption = MOOD_OPTIONS.find((m) => m.id === selectedMood);

  return (
    <section
      aria-labelledby="mood-selector-heading"
      className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-10 pb-8 md:pb-10"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
        <h2
          id="mood-selector-heading"
          className="font-serif-kr text-lg md:text-xl font-bold text-[#24211f]"
        >
          오늘의 무드 셀렉터
        </h2>
        {activeOption && (
          <p className="text-xs sm:text-sm text-[#5c5651]">
            {activeOption.description}
          </p>
        )}
      </div>

      <div
        role="tablist"
        aria-label="오늘의 독서 무드 선택"
        className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-2"
      >
        {MOOD_OPTIONS.map((mood) => {
          const isSelected = selectedMood === mood.id;
          return (
            <button
              key={mood.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectMood(mood.id)}
              className={`px-4 py-2.5 min-h-[42px] rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b54949] focus-visible:ring-offset-2 ${
                isSelected
                  ? 'bg-[#b54949] text-white border border-[#b54949]'
                  : 'bg-[#ffffff] text-[#3d3834] border border-[#e7e1d8] hover:border-[#b54949] hover:text-[#b54949]'
              }`}
            >
              {mood.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
