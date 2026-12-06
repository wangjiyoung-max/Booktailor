import {AnimatePresence, motion} from 'motion/react';
import {MOOD_OPTIONS, type MoodId} from '../data/books';
import {SpringCategoryBar} from './SpringCategoryBar';

interface MoodSelectorProps {
  selectedMood: MoodId;
  onSelectMood: (mood: MoodId) => void;
}

const MOOD_ITEMS = MOOD_OPTIONS.map((mood) => ({
  id: mood.id,
  label: mood.label,
}));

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
          className="font-serif-kr text-lg md:text-xl font-bold text-[#23324f]"
        >
          오늘의 무드 셀렉터
        </h2>
        {activeOption && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={activeOption.id}
              initial={{opacity: 0, y: 4}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -4}}
              transition={{type: 'spring', stiffness: 420, damping: 32}}
              className="text-xs sm:text-sm text-[#4a5a78]"
            >
              {activeOption.description}
            </motion.p>
          </AnimatePresence>
        )}
      </div>

      <SpringCategoryBar
        variant="mood"
        ariaLabel="오늘의 독서 무드 선택"
        items={MOOD_ITEMS}
        value={selectedMood}
        onChange={onSelectMood}
      />
    </section>
  );
}
