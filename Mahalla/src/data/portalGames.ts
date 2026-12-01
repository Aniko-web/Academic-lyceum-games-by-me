import { GameItem } from '../types/portal';

export const PORTAL_GAMES: GameItem[] = [
  {
    id: 'cyber',
    title: 'Kiber-Qalqon: Raqamli Xavfsizlik',
    subtitle: 'Shaxsiy ma’lumotlar va kiber-tahdidlar simulyatori',
    description: 'Litsey o‘quvchilari uchun interaktiv kiber-detektiv o‘yini. 15 ta real kiber-hujum, fishing, shubhali parollar va 2FA vaziyatlarini tahlil qiling, tizimni buzulishdan saqlang.',
    category: 'cyber',
    categoryName: 'Kiberxavfsizlik',
    iconType: 'shield',
    status: 'active',
    difficulty: 'O‘rtacha',
    duration: '10-12 daqiqa',
    playersCount: 1680,
    rating: 4.95,
    tags: ['Kiberxavfsizlik', 'Fishing', 'Parollar', '2FA', 'Raqamli gigiyena'],
    learningOutcomes: [
      'Kuchli parollar yaratish va shaxsiy ma’lumotlar xavfsizligini ta’minlash',
      'Fishing (soxta xabarlar, shubhali havolalar) tuzoqlarini darhol aniqlash',
      'Ikki bosqichli autentifikatsiya (2FA) va kirish nazorati madaniyatini shakllantirish',
      'Raqamli gigiyena va internet xavflariga qarshi hushyorlikni oshirish'
    ]
  },
  {
    id: 'kosmik',
    title: 'Kosmik Missiya: Impuls Manevri',
    subtitle: 'Impulsning saqlanish qonuni · Fizika simulyatori',
    description: 'Reaktiv harakat, noelastik va elastik to‘qnashuvlar hamda raketa bo‘linishi bo‘yicha 5 bosqichli interaktiv kosmik laboratoriya. Jonli vektorlar, telemetriya va reyting jadvali.',
    category: 'stem',
    categoryName: 'Fizika & STEM',
    iconType: 'rocket',
    status: 'active',
    difficulty: 'O‘rtacha',
    duration: '12-15 daqiqa',
    playersCount: 940,
    rating: 4.9,
    tags: ['Fizika', 'Impuls', 'Simulyatsiya', 'STEM', 'Mexanika'],
    learningOutcomes: [
      'Impulsning saqlanish qonunini reaktiv harakat va to‘qnashuvlarda amaliy qo‘llash',
      'Mutlaq elastik va noelastik to‘qnashuv tezliklarini aniq hisoblash',
      'Kosmik manevr parametrlarini tanlab, jonli vektorlar va telemetriyani tahlil qilish',
      'Fizik xatolarni sabab-oqibat tahlili orqali mustaqil tuzatish'
    ]
  },
  {
    id: 'mahalla',
    title: 'Mahalla: Bir Kun',
    subtitle: 'Ijtimoiy qarorlar va ma’naviy qadriyatlar',
    description: 'Mahalla muhitidagi 9 ta hayotiy vaziyat. To‘g‘ri qarorlar qabul qiling, mezonlarni muvozanatlang va fuqarolik mas’uliyatini his eting.',
    category: 'values',
    categoryName: 'Ma’naviyat',
    iconType: 'building',
    status: 'active',
    difficulty: 'O‘rtacha',
    duration: '10 daqiqa',
    playersCount: 1420,
    rating: 4.9,
    tags: ['Qadriyat', 'Qaror qabuli', 'Jamoat'],
    learningOutcomes: [
      'Kattalarga hurmat va ehtirom madaniyatini shakllantirish',
      'Jamoaviy hamjihatlik va hashar qadriyatlarini chuqur anglash',
      'Axborot madaniyati va xolislik tamoyillarini o‘rganish',
      'Mahalla obodligi va ekologik mas’uliyatni oshirish'
    ]
  },
  {
    id: 'zakovat',
    title: 'Zakovat: Litsey Ringi',
    subtitle: 'Blits-savollar va intellektual bellashuv',
    description: 'Fanlararo intellektual bahs. Qisqa vaqt ichida mantiqiy savollarga to‘g‘ri javob topish ko‘nikmasini rivojlantiring.',
    category: 'history',
    categoryName: 'Zakovat',
    iconType: 'brain',
    status: 'upcoming',
    difficulty: 'Murakkab',
    duration: '15 daqiqa',
    playersCount: 890,
    rating: 4.8,
    tags: ['Mantiq', 'Eruditsiya', 'Blits'],
    learningOutcomes: [
      'Tezkor mantiqiy fikrlash va tahlil qobiliyati',
      'Dunyoqarash va ensiklopedik bilimlarni kengaytirish',
      'Bosim ostida to‘g‘ri xulosa chiqarish ko‘nikmasi'
    ]
  },
  {
    id: 'al-xorazmiy',
    title: 'Al-Xorazmiy: Mantiq Labirinti',
    subtitle: 'Algoritmik jumboqlar va fazoviy mantiq',
    description: 'Muhammad al-Xorazmiy merosiga asoslangan mantiqiy masalalar, algoritmlar va kombinatorika topshiriqlari.',
    category: 'logic',
    categoryName: 'Mantiq',
    iconType: 'compass',
    status: 'upcoming',
    difficulty: 'Murakkab',
    duration: '10 daqiqa',
    playersCount: 650,
    rating: 4.9,
    tags: ['Matematika', 'Algoritmlar'],
    learningOutcomes: [
      'Fazoviy tasavvur va fazoviy mantiqni o‘stirish',
      'Algoritmik ketma-ketlikni to‘g‘ri tuzish',
      'Olimpiada darajasidagi mantiqiy usullarni o‘rganish'
    ]
  },
  {
    id: 'jadidlar',
    title: 'Jadidlar Izidan',
    subtitle: 'Tarixiy-ma’rifiy kvest',
    description: 'XX asr boshidagi ma’rifatparvarlik harakati, ilk maktablar va milliy matbuot tarixi bo‘ylab interaktiv sayohat.',
    category: 'literature',
    categoryName: 'Adabiyot & Tarix',
    iconType: 'book',
    status: 'upcoming',
    difficulty: 'O‘rtacha',
    duration: '12 daqiqa',
    playersCount: 720,
    rating: 4.9,
    tags: ['Tarix', 'Adabiyot', 'Ma’rifat'],
    learningOutcomes: [
      'Jadidchilik harakati va ma’rifatparvarlik g‘oyalarini o‘rganish',
      'Milliy adabiyot durdonalari bilan tanishish',
      'Vatanparvarlik va fuqarolik pozitsiyasini mustahkamlash'
    ]
  },
  {
    id: 'stem',
    title: 'STEM Laboratoriya',
    subtitle: 'Virtual fizika-kimyo tajribalari',
    description: 'Tabiiy-ilmiy qonuniyatlar va jarayonlarni virtual muhitda xavfsiz modellashtirish hamda sinovdan o‘tkazish.',
    category: 'stem',
    categoryName: 'STEM',
    iconType: 'atom',
    status: 'upcoming',
    difficulty: 'O‘rtacha',
    duration: '15 daqiqa',
    playersCount: 510,
    rating: 4.7,
    tags: ['Fizika', 'Kimyo', 'Simulyatsiya'],
    learningOutcomes: [
      'Amaliy tabiiy-ilmiy tajribalarni virtual modellashtirish',
      'Fizik-kimyoviy qonuniyatlarni ko‘rgazmali tushunish',
      'Muammoli vaziyatlarni ilmiy metodlar orqali yechish'
    ]
  }
];

export const CATEGORIES = [
  { id: 'all', name: 'Barchasi' },
  { id: 'values', name: 'Ma’naviyat' },
  { id: 'cyber', name: 'Kiberxavfsizlik' },
  { id: 'logic', name: 'Mantiq' },
  { id: 'literature', name: 'Adabiyot & Tarix' },
  { id: 'history', name: 'Zakovat' },
  { id: 'stem', name: 'STEM' },
] as const;
