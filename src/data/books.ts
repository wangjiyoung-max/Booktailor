export type NavTab = 'home' | 'test' | 'curation' | 'library';

export type MoodId =
  | 'all'
  | 'cafe'
  | 'rainy'
  | 'evening'
  | 'intellectual'
  | 'healing';

export type PersonaId =
  | 'quiet-contemplator'
  | 'warm-storyteller'
  | 'deep-inquirer'
  | 'lyrical-wanderer';

export type BookCategory =
  | '한국 소설'
  | '해외 문학'
  | '에세이'
  | '시·희곡'
  | '인문·철학'
  | '자연·과학'
  | '예술·디자인'
  | '라이프·습관';

export const BOOK_CATEGORIES: BookCategory[] = [
  '한국 소설',
  '해외 문학',
  '에세이',
  '시·희곡',
  '인문·철학',
  '자연·과학',
  '예술·디자인',
  '라이프·습관',
];

export const PREFERRED_GENRE_OPTIONS = [
  '한국 소설',
  '해외 문학',
  '에세이',
  '시·희곡',
  '인문·철학',
  '자연·과학',
  '예술·디자인',
  '라이프·습관',
] as const;

export type PreferredGenre = (typeof PREFERRED_GENRE_OPTIONS)[number];

export type BookshelfStatus = 'saved' | 'reading' | 'completed';

export interface MoodOption {
  id: MoodId;
  label: string;
  description: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher: string;
  category: BookCategory;
  price: number;
  originalPrice: number;
  pages: number;
  binding: string;
  publishedYear: number;
  coverImage: string;
  coverTone: string;
  moods: MoodId[];
  personaIds: PersonaId[];
  curatorNote: string;
  synopsis: string;
  excerpt: string;
  toc: string[];
  featuredRank: number;
}

export interface QuizOption {
  id: string;
  label: string;
  detail: string;
  scores: Record<PersonaId, number>;
  dimensions: {
    narrative: number;
    warmth: number;
    depth: number;
  };
}

export interface QuizQuestion {
  id: string;
  stepLabel: string;
  question: string;
  options: QuizOption[];
}

export interface PersonaProfile {
  id: PersonaId;
  title: string;
  titleLines: string[];
  subtitle: string;
  subtitleLines: string[];
  summary: string;
  readingPace: string;
  preferredProse: string;
  atmosphere: string;
}

export interface CurationCollection {
  id: string;
  title: string;
  subtitle: string;
  curatorLetter: string;
  moodId: MoodId;
  bookIds: string[];
}

export interface CartItem {
  bookId: string;
  quantity: number;
}

export interface OrderRecord {
  orderNumber: string;
  orderedAt: string;
  recipientName: string;
  address: string;
  totalAmount: number;
  bookIds: string[];
}

export interface ReadingNote {
  id: string;
  bookId: string;
  quote: string;
  thought: string;
  createdAt: string;
}

export type ReadingPacePreference = 'light' | 'steady' | 'deep';

export const READING_PACE_OPTIONS: {
  id: ReadingPacePreference;
  label: string;
  description: string;
}[] = [
  {
    id: 'light',
    label: '가볍고 술술 읽히는 호흡',
    description: '출퇴근길이나 카페에서 부담 없이 완독하기 좋은 이야기',
  },
  {
    id: 'steady',
    label: '매일 조금씩 꾸준히',
    description: '하루 한두 챕터씩 차분히 일상에 곁들이는 독서',
  },
  {
    id: 'deep',
    label: '깊이 사유하며 밑줄 긋는 호흡',
    description: '여운이 긴 문장과 묵직한 주제를 오래 곱씹는 독서',
  },
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  phone: string;
  defaultAddress: string;
  preferredGenres: PreferredGenre[];
  preferredMood: MoodId;
  readingPace: ReadingPacePreference;
  monthlyGoal: number;
  personaId: PersonaId | 'none';
}

export interface BookshelfEntry {
  uid: string;
  bookId: string;
  status: BookshelfStatus;
  progressNote: string;
  finishedAt: string;
  updatedAtMs: number;
}

export interface BookReview {
  id: string;
  uid: string;
  bookId: string;
  authorName: string;
  rating: number;
  comment: string;
  updatedAtLabel: string;
  updatedAtMs: number;
}

const BASE_URL = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const withBaseUrl = (assetPath: string) =>
  `${BASE_URL}${assetPath.replace(/^\/+/, '')}`;

export const HERO_BOOKSTORE_IMAGE = withBaseUrl(
  '/src/assets/images/hero_booktailor_nook_1794896289036.jpg',
);

export const MOOD_OPTIONS: MoodOption[] = [
  {
    id: 'all',
    label: '전체 보기',
    description: '북테이어 큐레이터가 엄선한 8개 분야의 도서 컬렉션입니다.',
  },
  {
    id: 'cafe',
    label: '카페에서 여유롭게',
    description: '따뜻한 커피 한 잔과 함께 부담 없이 페이지를 넘기기 좋은 책들입니다.',
  },
  {
    id: 'rainy',
    label: '비 오는 날 감성 폭발',
    description: '빗소리를 배경 삼아 문장의 결을 오래 음미할 수 있는 서정적인 작품들입니다.',
  },
  {
    id: 'evening',
    label: '퇴근길 머리 식힐 소설',
    description: '복잡한 하루를 내려놓고 이야기의 리듬에 자연스럽게 스며드는 소설입니다.',
  },
  {
    id: 'intellectual',
    label: '지적 자극이 필요한 밤',
    description: '일상의 관성을 깨우고 사유의 지평을 넓혀주는 단단한 인문·과학·예술서입니다.',
  },
  {
    id: 'healing',
    label: '위로와 치유가 필요할 때',
    description: '지친 마음을 다정하게 안아주며 조용한 용기를 건네는 문장들을 모았습니다.',
  },
];

export const BOOKS: Book[] = [
  {
    id: 'almond',
    title: '아몬드',
    author: '손원평',
    publisher: '창비',
    category: '한국 소설',
    price: 12600,
    originalPrice: 14000,
    pages: 268,
    binding: '양장본',
    publishedYear: 2023,
    coverImage: withBaseUrl('/src/assets/images/book_cover_almond_1794896289531.jpg'),
    coverTone: '#495e52',
    moods: ['cafe', 'evening', 'healing'],
    personaIds: ['warm-storyteller', 'quiet-contemplator'],
    curatorNote: '감정을 느끼지 못하는 소년의 시선을 통해 오히려 인간다움의 온도를 되묻는 작품입니다.',
    synopsis:
      '선천적 뇌 편도체 이상으로 공포도 분노도 느끼지 못하는 열여섯 살 윤재가 타인과의 부딪힘 속에서 조용히 성장해 가는 과정을 간결하고 단단한 문장으로 그려냈습니다.',
    excerpt:
      '멀면 먼 대로 할 수 있는 게 없었다. 가까이 다가가지 않는 한 아무것도 변하지 않았다. 구원이라는 말은 거창했지만, 결국 누군가의 손을 한 번 더 잡는 일에 가까웠다.',
    toc: [
      '1장. 열여섯, 감정이 없는 아이',
      '2장. 헌책방의 낡은 온기',
      '3장. 곤이와 마주한 오후',
      '4장. 마음이 자라는 속도',
    ],
    featuredRank: 1,
  },
  {
    id: 'ordinary-words',
    title: '보통의 언어들',
    author: '김이나',
    publisher: '위즈덤하우스',
    category: '에세이',
    price: 15300,
    originalPrice: 17000,
    pages: 288,
    binding: '양장본',
    publishedYear: 2020,
    coverImage: withBaseUrl('/src/assets/images/book_cover_ordinary_words_1794896290875.jpg'),
    coverTone: '#a65c52',
    moods: ['cafe', 'rainy', 'healing'],
    personaIds: ['lyrical-wanderer', 'quiet-contemplator'],
    curatorNote: '우리가 무심코 지나쳤던 일상 단어들 속에 숨은 섬세한 감정의 무늬를 길어 올립니다.',
    synopsis:
      '작사가 김이나가 오래도록 수집해 온 평범한 낱말들의 이면을 들여다보며, 관계와 사랑, 자존감에 대해 다정하면서도 명징한 언어로 말을 건네는 에세이입니다.',
    excerpt:
      '어쩌면 다정함이란 거창한 배려가 아니라, 상대의 말꼬리에 묻어 있는 작은 망설임을 끝까지 기다려 주는 태도일지도 모른다.',
    toc: [
      '1부. 마음을 닮은 단어들',
      '2부. 관계의 적정한 거리',
      '3부. 나에게 건네는 문장',
    ],
    featuredRank: 2,
  },
  {
    id: 'convenience-store',
    title: '불편한 편의점',
    author: '김호연',
    publisher: '나무옆의자',
    category: '한국 소설',
    price: 13500,
    originalPrice: 15000,
    pages: 268,
    binding: '무선제본',
    publishedYear: 2021,
    coverImage: withBaseUrl('/src/assets/images/book_cover_convenience_store_1794896290055.jpg'),
    coverTone: '#2c3d55',
    moods: ['evening', 'healing', 'cafe'],
    personaIds: ['warm-storyteller'],
    curatorNote: '서울역 골목의 작은 편의점을 오가는 사람들의 사연이 따뜻한 국물처럼 마음을 데워줍니다.',
    synopsis:
      '청파동 골목 모퉁이 작은 편의점에 야간 알바로 취직한 노숙인 독고 씨와 각자의 고민을 안고 들르는 이웃들이 서로의 작은 버팀목이 되어주는 유쾌하고 따뜻한 이야기입니다.',
    excerpt:
      '결국 삶이란 버티는 것이 아니라, 오늘 밤 불 켜진 편의점 앞에서 누군가와 따뜻한 참깨라면 한 그릇을 나누는 일인지도 몰랐다.',
    toc: [
      '산해진미 도시락',
      '제이에스 오브 제이에스',
      '삼각김밥의 용도',
      '원플러스원',
      '네 캔에 만 원',
    ],
    featuredRank: 3,
  },
  {
    id: 'basics',
    title: '모든 것은 기본에서 시작한다',
    author: '손웅정',
    publisher: '수오서재',
    category: '인문·철학',
    price: 15750,
    originalPrice: 17500,
    pages: 304,
    binding: '양장본',
    publishedYear: 2021,
    coverImage: withBaseUrl('/src/assets/images/book_cover_basics_1794896289915.jpg'),
    coverTone: '#6b655e',
    moods: ['intellectual', 'cafe'],
    personaIds: ['deep-inquirer', 'quiet-contemplator'],
    curatorNote: '화려한 성취 뒤에 놓인 매일의 성실함과 단단한 삶의 태도를 차분히 돌아보게 합니다.',
    synopsis:
      '치열한 훈련과 묵묵한 독서 노트 속에서 단련된 삶의 원칙들을 담담하게 풀어내며, 요행보다 기본을 지키는 시간이 어떻게 사람을 단단하게 만드는지 전합니다.',
    excerpt:
      '기본이 흔들리면 어떤 기술도 모래성처럼 무너진다. 남이 보지 않는 새벽 운동장에서 공과 마주한 시간만이 결국 나를 지킨다.',
    toc: [
      '1장. 기본을 지키는 고집',
      '2장. 흔들리지 않는 태도에 대하여',
      '3장. 매일의 작은 축적',
    ],
    featuredRank: 4,
  },
  {
    id: 'outside-summer',
    title: '바깥은 여름',
    author: '김애란',
    publisher: '문학동네',
    category: '한국 소설',
    price: 14400,
    originalPrice: 16000,
    pages: 272,
    binding: '무선제본',
    publishedYear: 2017,
    coverImage: withBaseUrl('/src/assets/images/book_cover_outside_summer_1794896290827.jpg'),
    coverTone: '#4d6173',
    moods: ['rainy', 'healing', 'evening'],
    personaIds: ['lyrical-wanderer', 'quiet-contemplator'],
    curatorNote: '상실 이후에도 계속되는 계절을 응시하는 섬세하고 서늘한 문장의 힘이 오래 남습니다.',
    synopsis:
      '일곱 편의 단편을 통해 사랑과 이별, 기억의 온도를 정밀하게 포착하며, 우리가 지나온 계절의 그림자를 조용히 어루만지는 현대 한국 소설의 수작입니다.',
    excerpt:
      '창밖은 온통 여름인데 내 안의 시간만은 여전히 늦겨울 어귀에 서 있었다. 그럼에도 빛은 매일 아침 가장 먼저 창틀을 찾아왔다.',
    toc: [
      '입동',
      '노찬성과 에반',
      '건너편',
      '침묵의 미래',
      '어디로 가고 싶으신가요',
    ],
    featuredRank: 5,
  },
  {
    id: 'why-fish',
    title: '물고기는 존재하지 않는다',
    author: '룰루 밀러',
    publisher: '곰출판',
    category: '자연·과학',
    price: 15300,
    originalPrice: 17000,
    pages: 300,
    binding: '양장본',
    publishedYear: 2021,
    coverImage: withBaseUrl('/src/assets/images/book_cover_why_fish_1794896291286.jpg'),
    coverTone: '#1f535a',
    moods: ['intellectual', 'rainy', 'evening'],
    personaIds: ['deep-inquirer', 'lyrical-wanderer'],
    curatorNote: '한 과학자의 집념을 추적하다 끝내 삶의 의미를 뒤집어 보이는 놀라운 논픽션입니다.',
    synopsis:
      '과학 저널리스트 룰루 밀러가 19세기 어류학자 데이비드 스타 조던의 삶을 파헤치며, 혼돈 속에서 질서를 믿으려 했던 인간의 오만과 희망을 에세이처럼 아름답게 엮었습니다.',
    excerpt:
      '우리가 이름을 붙이고 칸을 나눈 순간, 세상은 조금 더 안전해 보이지만 그 경계 너머의 경이로움은 종종 시야에서 사라지고 만다.',
    toc: [
      '프롤로그. 별에 관하여',
      '1부. 유리병 속의 질서',
      '2부. 무너진 분류표',
      '3부. 물고기를 포기하는 일',
    ],
    featuredRank: 6,
  },
  {
    id: 'demian',
    title: '데미안',
    author: '헤르만 헤세',
    publisher: '민음사',
    category: '해외 문학',
    price: 10800,
    originalPrice: 12000,
    pages: 248,
    binding: '양장본',
    publishedYear: 2019,
    coverImage: withBaseUrl('/src/assets/images/book_cover_demian_1794897610329.jpg'),
    coverTone: '#5a2b32',
    moods: ['rainy', 'intellectual', 'healing'],
    personaIds: ['quiet-contemplator', 'deep-inquirer'],
    curatorNote: '내면의 알을 깨고 자신만의 길을 향해 나아가는 청춘의 영원한 고전입니다.',
    synopsis:
      '소년 싱클레어가 데미안을 만나 선과 악의 경계를 넘어 진정한 자아를 찾아가는 과정을 시적이고 철학적인 문체로 담아낸 세계문학의 걸작입니다.',
    excerpt:
      '새는 알에서 나오려고 투쟁한다. 알은 세계다. 태어나려는 자는 하나의 세계를 깨뜨려야 한다.',
    toc: [
      '1장. 두 세계',
      '2장. 카인',
      '3장. 강도',
      '4장. 베아트리체',
    ],
    featuredRank: 7,
  },
  {
    id: 'flower-see',
    title: '꽃을 보듯 너를 본다',
    author: '나태주',
    publisher: '지혜',
    category: '시·희곡',
    price: 10800,
    originalPrice: 12000,
    pages: 176,
    binding: '양장본',
    publishedYear: 2022,
    coverImage: withBaseUrl('/src/assets/images/book_cover_poetry_flower_1794897613360.jpg'),
    coverTone: '#6f7e68',
    moods: ['cafe', 'rainy', 'healing'],
    personaIds: ['lyrical-wanderer', 'warm-storyteller'],
    curatorNote: '짧지만 다정한 시어들이 지친 하루 끝의 마음을 조용히 어루만져 줍니다.',
    synopsis:
      '오래 보아야 예쁘고 자세히 보아야 사랑스럽다고 말하는 시인의 따뜻한 시선으로 일상의 작은 풀꽃과 사랑의 순간들을 담아낸 시선집입니다.',
    excerpt:
      '자세히 보아야 예쁘다. 오래 보아야 사랑스럽다. 너도 그렇다.',
    toc: [
      '1부. 풀꽃',
      '2부. 내가 너를',
      '3부. 멀리서 빈다',
      '4부. 행복',
    ],
    featuredRank: 8,
  },
  {
    id: 'socrates-express',
    title: '소크라테스 익스프레스',
    author: '에릭 와이너',
    publisher: '어크로스',
    category: '인문·철학',
    price: 16200,
    originalPrice: 18000,
    pages: 456,
    binding: '양장본',
    publishedYear: 2021,
    coverImage: withBaseUrl('/src/assets/images/book_cover_socrates_1794897612164.jpg'),
    coverTone: '#7a5e3b',
    moods: ['cafe', 'intellectual', 'evening'],
    personaIds: ['deep-inquirer', 'quiet-contemplator'],
    curatorNote: '새벽 기차를 타고 열네 명의 철학자를 찾아 떠나는 유쾌하고 지적인 사유 여행기입니다.',
    synopsis:
      '아침에 눈을 뜨는 법부터 늙고 사랑하고 질문하는 법까지, 삶의 가장 현실적인 고민들을 철학자들의 고향에서 길어 올린 인문 에세이입니다.',
    excerpt:
      '철학은 서재 안에 갇힌 추상어가 아니라, 흔들리는 기차 창밖을 바라보며 오늘을 어떻게 살지 묻는 가장 다정한 기술이다.',
    toc: [
      '새벽: 마르쿠스 아우렐리우스처럼 침대에서 나오는 법',
      '정오: 소크라테스처럼 궁금해하는 법',
      '황혼: 쇼펜하우어처럼 듣는 법',
    ],
    featuredRank: 9,
  },
  {
    id: 'cosmos',
    title: '코스모스',
    author: '칼 세이건',
    publisher: '사이언스북스',
    category: '자연·과학',
    price: 17910,
    originalPrice: 19900,
    pages: 720,
    binding: '양장본',
    publishedYear: 2020,
    coverImage: withBaseUrl('/src/assets/images/book_cover_cosmos_1794897613610.jpg'),
    coverTone: '#233252',
    moods: ['intellectual', 'rainy'],
    personaIds: ['deep-inquirer', 'lyrical-wanderer'],
    curatorNote: '우주의 광활함과 인간 이성의 아름다움을 시적 문장으로 노래한 과학의 고전입니다.',
    synopsis:
      '천문학자 칼 세이건이 우주의 탄생과 생명의 진화, 인류의 탐험사를 웅장하면서도 따뜻한 시선으로 엮어내며 우리가 어디에서 왔는지 들려줍니다.',
    excerpt:
      '우리 몸을 이루는 질소와 칼슘과 철은 모두 오래전 타오르던 별들의 심장에서 만들어졌다. 우리는 별의 먼지로 빚어진 존재다.',
    toc: [
      '1장. 코스모스의 바닷가에서',
      '2장. 우주 생명의 푸가',
      '3장. 지상과 천상의 하모니',
    ],
    featuredRank: 10,
  },
  {
    id: 'art-museum',
    title: '방구석 미술관',
    author: '조원재',
    publisher: '블랙피쉬',
    category: '예술·디자인',
    price: 15120,
    originalPrice: 16800,
    pages: 336,
    binding: '무선제본',
    publishedYear: 2018,
    coverImage: withBaseUrl('/src/assets/images/book_cover_art_museum_1794897611990.jpg'),
    coverTone: '#3c536e',
    moods: ['cafe', 'evening', 'intellectual'],
    personaIds: ['lyrical-wanderer', 'warm-storyteller'],
    curatorNote: '어렵게 느껴지던 거장들의 작품을 인간적인 일화와 함께 쉽고 흥미롭게 풀어냅니다.',
    synopsis:
      '고흐, 모네, 피카소, 프리다 칼로 등 미술사를 빛낸 화가들의 삶과 사랑, 고통을 편하고 친근한 어조로 소개하는 예술 교양 입문서입니다.',
    excerpt:
      '그림을 이해하는 가장 좋은 방법은 미술사 연표를 외우는 것이 아니라, 그 그림을 그린 한 사람의 마음을 들여다보는 일이다.',
    toc: [
      '빈센트 반 고흐 · 불꽃 같은 삶',
      '클로드 모네 · 빛을 사랑한 눈',
      '프리다 칼로 · 고통을 딛고 핀 꽃',
    ],
    featuredRank: 11,
  },
  {
    id: 'atomic-habits',
    title: '아주 작은 습관의 힘',
    author: '제임스 클리어',
    publisher: '비즈니스북스',
    category: '라이프·습관',
    price: 14400,
    originalPrice: 16000,
    pages: 360,
    binding: '무선제본',
    publishedYear: 2019,
    coverImage: withBaseUrl('/src/assets/images/book_cover_habits_1794897612780.jpg'),
    coverTone: '#666a6e',
    moods: ['cafe', 'intellectual', 'healing'],
    personaIds: ['deep-inquirer', 'warm-storyteller'],
    curatorNote: '거창한 결심 대신 매일 1%의 작은 루틴을 설계해 삶을 바꾸는 구체적인 안내서입니다.',
    synopsis:
      '습관이 형성되는 네 가지 법칙을 뇌과학과 행동심리학 연구를 바탕으로 명쾌하게 정리하여, 누구나 꾸준히 실천할 수 있는 일상의 시스템을 제시합니다.',
    excerpt:
      '목표는 당신이 도달하고자 하는 결과이고, 시스템은 그 결과로 이끄는 과정이다. 매일의 1%가 쌓이면 복리의 마법이 시작된다.',
    toc: [
      '기본 원리: 작은 습관이 만드는 극적인 변화',
      '1법칙: 분명하게 만들어라',
      '2법칙: 매력적으로 만들어라',
    ],
    featuredRank: 12,
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    stepLabel: '질문 1 · 독서 환경',
    question: '지금 가장 머물고 싶은 독서 공간의 풍경은 어떤가요?',
    options: [
      {
        id: 'q1-a',
        label: '창가에 빗방울이 맺히는 조용한 오후의 서재',
        detail: '차분한 호흡으로 문장의 여운을 오래 따라가고 싶어요.',
        scores: {
          'quiet-contemplator': 2,
          'lyrical-wanderer': 2,
          'warm-storyteller': 0,
          'deep-inquirer': 1,
        },
        dimensions: {narrative: 60, warmth: 75, depth: 85},
      },
      {
        id: 'q1-b',
        label: '따뜻한 라떼 향이 감도는 동네 카페의 나무 테이블',
        detail: '기분 좋은 생활 소음 속에서 편안하게 이야기에 빠져들고 싶어요.',
        scores: {
          'warm-storyteller': 3,
          'lyrical-wanderer': 1,
          'quiet-contemplator': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 85, warmth: 90, depth: 55},
      },
      {
        id: 'q1-c',
        label: '불빛이 잦아든 늦은 밤, 스탠드 하나만 켠 책상',
        detail: '새로운 관점이나 단단한 지식을 머릿속에 정리하고 싶어요.',
        scores: {
          'deep-inquirer': 3,
          'quiet-contemplator': 2,
          'warm-storyteller': 0,
          'lyrical-wanderer': 0,
        },
        dimensions: {narrative: 45, warmth: 55, depth: 95},
      },
    ],
  },
  {
    id: 'q2',
    stepLabel: '질문 2 · 문장의 온도',
    question: '책장을 넘기다 멈춰서 밑줄을 긋게 되는 순간은 언제인가요?',
    options: [
      {
        id: 'q2-a',
        label: '평범한 일상을 낯설고 아름답게 비추는 감각적인 비유',
        detail: '계절이나 공기의 결이 고스란히 느껴지는 문장을 사랑해요.',
        scores: {
          'lyrical-wanderer': 3,
          'quiet-contemplator': 1,
          'warm-storyteller': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 70, warmth: 80, depth: 75},
      },
      {
        id: 'q2-b',
        label: '서툰 사람들이 서로를 이해하고 손을 내미는 장면',
        detail: '인물의 감정에 이입해 마음이 따뜻해지는 순간이 좋아요.',
        scores: {
          'warm-storyteller': 3,
          'quiet-contemplator': 1,
          'lyrical-wanderer': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 90, warmth: 95, depth: 60},
      },
      {
        id: 'q2-c',
        label: '당연하게 믿어온 생각에 균열을 내는 날카로운 통찰',
        detail: '세상을 바라보는 새로운 기준이나 원칙을 발견할 때 희열을 느껴요.',
        scores: {
          'deep-inquirer': 3,
          'quiet-contemplator': 2,
          'warm-storyteller': 0,
          'lyrical-wanderer': 0,
        },
        dimensions: {narrative: 50, warmth: 50, depth: 95},
      },
    ],
  },
  {
    id: 'q3',
    stepLabel: '질문 3 · 독서 호흡',
    question: '이번 주말, 한 권의 책을 고른다면 어떤 속도감이 좋으신가요?',
    options: [
      {
        id: 'q3-a',
        label: '앉은 자리에서 단숨에 끝까지 읽히는 몰입감 있는 서사',
        detail: '다음 장이 궁금해서 손에서 놓기 어려운 책이 필요해요.',
        scores: {
          'warm-storyteller': 3,
          'deep-inquirer': 1,
          'lyrical-wanderer': 1,
          'quiet-contemplator': 0,
        },
        dimensions: {narrative: 95, warmth: 80, depth: 60},
      },
      {
        id: 'q3-b',
        label: '하루에 한 챕터씩 아껴 읽으며 생각에 잠기는 느린 호흡',
        detail: '책을 덮고 난 뒤에도 여운이 천천히 번지는 구성을 선호해요.',
        scores: {
          'quiet-contemplator': 3,
          'lyrical-wanderer': 2,
          'deep-inquirer': 1,
          'warm-storyteller': 0,
        },
        dimensions: {narrative: 55, warmth: 75, depth: 90},
      },
      {
        id: 'q3-c',
        label: '실제 사례와 사유가 촘촘히 맞물려 밀도가 높은 전개',
        detail: '인생의 태도나 지적 호기심을 채워주는 단단한 책이 좋아요.',
        scores: {
          'deep-inquirer': 3,
          'quiet-contemplator': 1,
          'warm-storyteller': 0,
          'lyrical-wanderer': 1,
        },
        dimensions: {narrative: 60, warmth: 60, depth: 95},
      },
    ],
  },
  {
    id: 'q4',
    stepLabel: '질문 4 · 오늘의 감정',
    question: '요즘 당신의 마음 상태에 가장 가까운 문장은 무엇인가요?',
    options: [
      {
        id: 'q4-a',
        label: '바쁘게 달려온 나를 다정하게 다독여줄 온기가 필요해요.',
        detail: '큰 자극보다 편안한 위로와 공감이 깃든 책이 끌립니다.',
        scores: {
          'warm-storyteller': 2,
          'quiet-contemplator': 2,
          'lyrical-wanderer': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 75, warmth: 95, depth: 65},
      },
      {
        id: 'q4-b',
        label: '흐트러진 삶의 기준을 다시 단단하게 세우고 싶어요.',
        detail: '본질과 태도에 대해 다시 묻는 단단한 메시지가 필요해요.',
        scores: {
          'deep-inquirer': 3,
          'quiet-contemplator': 2,
          'warm-storyteller': 0,
          'lyrical-wanderer': 0,
        },
        dimensions: {narrative: 50, warmth: 65, depth: 90},
      },
      {
        id: 'q4-c',
        label: '무뎌진 감각을 깨우고 잊고 있던 섬세한 감정을 느끼고 싶어요.',
        detail: '문학적 상상력과 고요한 울림을 주는 작품이 좋습니다.',
        scores: {
          'lyrical-wanderer': 3,
          'quiet-contemplator': 2,
          'warm-storyteller': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 75, warmth: 80, depth: 85},
      },
    ],
  },
  {
    id: 'q5',
    stepLabel: '질문 5 · 마지막 여운',
    question: '마지막 페이지를 덮었을 때 어떤 기분으로 남았으면 하나요?',
    options: [
      {
        id: 'q5-a',
        label: '오랜 친구와 깊은 대화를 나눈 듯 포근하고 든든한 마음',
        detail: '주변 사람들에게도 기분 좋게 추천하고 싶어지는 책이에요.',
        scores: {
          'warm-storyteller': 3,
          'lyrical-wanderer': 1,
          'quiet-contemplator': 1,
          'deep-inquirer': 0,
        },
        dimensions: {narrative: 85, warmth: 95, depth: 65},
      },
      {
        id: 'q5-b',
        label: '창밖 풍경이 조금 다르게 보일 만큼 조용하고 깊은 울림',
        detail: '내 안의 작은 생각들이 차분하게 정돈되는 느낌을 원해요.',
        scores: {
          'quiet-contemplator': 3,
          'lyrical-wanderer': 2,
          'deep-inquirer': 1,
          'warm-storyteller': 0,
        },
        dimensions: {narrative: 65, warmth: 80, depth: 90},
      },
      {
        id: 'q5-c',
        label: '바로 노트를 펴고 새로운 질문을 적어 내려가고 싶은 지적 영감',
        detail: '세계와 나를 이해하는 새로운 프레임을 얻고 싶어요.',
        scores: {
          'deep-inquirer': 3,
          'quiet-contemplator': 1,
          'lyrical-wanderer': 1,
          'warm-storyteller': 0,
        },
        dimensions: {narrative: 55, warmth: 60, depth: 95},
      },
    ],
  },
];

export const PERSONA_PROFILES: Record<PersonaId, PersonaProfile> = {
  'quiet-contemplator': {
    id: 'quiet-contemplator',
    title: '고요한 사색가',
    titleLines: ['고요한', '사색가'],
    subtitle: '문장 사이의 여백을 오래 음미하는 깊이 있는 독자',
    subtitleLines: ['문장 사이의 여백을 오래 음미하는', '깊이 있는 독자'],
    summary:
      '빠른 자극보다 차분한 사유와 진정성 있는 목소리를 선호하십니다. 인물이나 화자의 내면이 조용히 변화하는 지점에서 가장 깊은 공감을 느끼며, 독서 후 한동안 곱씹을 수 있는 책을 사랑합니다.',
    readingPace: '하루 한 장씩 천천히, 밑줄과 함께',
    preferredProse: '절제되면서도 여운이 긴 단정한 문체',
    atmosphere: '오후의 햇살이 스미는 조용한 창가',
  },
  'warm-storyteller': {
    id: 'warm-storyteller',
    title: '다정한 이야기 수집가',
    titleLines: ['다정한', '이야기', '수집가'],
    subtitle: '사람과 사람 사이의 온기를 따라가는 서사 애호가',
    subtitleLines: ['사람과 사람 사이의', '온기를 따라가는', '서사 애호가'],
    summary:
      '생생한 인물들의 관계와 따뜻한 서사가 주는 위로의 힘을 믿으십니다. 읽는 동안 자연스럽게 미소가 번지거나 먹먹한 울림을 안겨주어, 누군가에게도 선뜻 선물하고 싶은 책을 고르는 편입니다.',
    readingPace: '이야기의 리듬을 타고 편안하게 완독',
    preferredProse: '다정하고 몰입감 있는 생동감 있는 서사',
    atmosphere: '따뜻한 커피 한 잔이 놓인 동네 카페',
  },
  'deep-inquirer': {
    id: 'deep-inquirer',
    title: '지적 탐구자',
    titleLines: ['지적', '탐구자'],
    subtitle: '세상의 질서와 본질적 질문을 파고드는 사유의 항해자',
    subtitleLines: ['세상의 질서와 본질적 질문을 파고드는', '사유의 항해자'],
    summary:
      '단순한 위로를 넘어 단단한 관점과 새로운 지평을 열어주는 책을 선호하십니다. 삶의 원칙, 과학적 통찰, 인간 본성에 대한 치열한 탐구가 담긴 문장에서 가장 큰 지적 희열을 얻으십니다.',
    readingPace: '핵심 문장을 노트에 정리하며 밀도 있게',
    preferredProse: '명징하고 논리적이며 통찰이 빛나는 문체',
    atmosphere: '고요히 집중할 수 있는 늦은 밤의 서재',
  },
  'lyrical-wanderer': {
    id: 'lyrical-wanderer',
    title: '감각적인 문장 산책자',
    titleLines: ['감각적인', '문장', '산책자'],
    subtitle: '계절의 온도와 언어가 빚어내는 미학을 사랑하는 독자',
    subtitleLines: ['계절의 온도와 언어가 빚어내는', '미학을 사랑하는', '독자'],
    summary:
      '단어 하나, 문장 한 줄이 만들어내는 고유한 리듬과 감각적인 이미지에 민감하게 반응하십니다. 일상의 미세한 감정을 예리하고 아름답게 길어 올리는 에세이와 시, 문학 작품이 잘 어울립니다.',
    readingPace: '기분과 날씨에 맞춰 자유롭게 넘기는 호흡',
    preferredProse: '섬세하고 서정적이며 감각이 살아있는 문체',
    atmosphere: '빗소리가 창을 두드리는 차분한 오후',
  },
};

export const CURATION_COLLECTIONS: CurationCollection[] = [
  {
    id: 'rainy-sentences',
    title: '비 오는 날, 창가에 펼쳐두기 좋은 문장들',
    subtitle: '서늘한 빗소리와 잘 어울리는 한국 문학과 시집, 에세이',
    curatorLetter:
      '유난히 하늘이 낮게 내려앉는 날에는 큰 목소리보다 조용히 말을 건네는 책이 필요합니다. 언어의 온도가 과하지 않으면서도 마음 한구석을 오래 데워주는 작품들을 엮었습니다.',
    moodId: 'rainy',
    bookIds: ['outside-summer', 'ordinary-words', 'flower-see'],
  },
  {
    id: 'midnight-inquiry',
    title: '사유의 근육을 깨우는 고요한 밤의 서가',
    subtitle: '일상의 관성을 멈추고 본질적인 질문을 던지는 철학·과학·예술 큐레이션',
    curatorLetter:
      '하루의 소음이 모두 잦아든 밤, 내 삶을 지탱하는 기본기와 세상을 바라보는 새로운 눈을 선물하는 책들을 골랐습니다. 가볍게 시작해 묵직한 울림으로 남는 여정입니다.',
    moodId: 'intellectual',
    bookIds: ['socrates-express', 'cosmos', 'art-museum'],
  },
];

export function formatKRW(amount: number): string {
  return `${amount.toLocaleString('ko-KR')}원`;
}
