import type { BadgeDef, GameModeId, Level, ThemeFilter, ThemeId } from '../types/game';

export const LEVELS: {
  id: Level;
  labelTr: string;
  subtitleTr: string;
  esTag: string;
}[] = [
  {
    id: 'A1',
    labelTr: 'A1 Başlangıç',
    subtitleTr: 'İlk adımlar & temel kalıplar',
    esTag: 'Principiante',
  },
  {
    id: 'A2',
    labelTr: 'A2 Temel',
    subtitleTr: 'Günlük sohbet & geçmiş zaman',
    esTag: 'Elemental',
  },
  {
    id: 'B1',
    labelTr: 'B1 Orta',
    subtitleTr: 'Akıcı ifadeler & karmaşık cümleler',
    esTag: 'Intermedio',
  },
];

export const THEMES: {
  id: ThemeFilter;
  labelTr: string;
  emoji: string;
}[] = [
  { id: 'all', labelTr: 'Tüm Temalar', emoji: '✨' },
  { id: 'daily', labelTr: 'Günlük Hayat', emoji: '☀️' },
  { id: 'travel', labelTr: 'Seyahat & Kafe', emoji: '☕' },
  { id: 'social', labelTr: 'Sosyalleşme', emoji: '🎉' },
  { id: 'verbs', labelTr: 'Temel Fiiller', emoji: '⚡' },
];

export const THEME_LABELS: Record<ThemeId, string> = {
  daily: 'Günlük Hayat',
  travel: 'Seyahat & Kafe',
  social: 'Sosyalleşme',
  verbs: 'Temel Fiiller',
};

export interface GameModeMeta {
  id: GameModeId;
  skillLabelTr: string;
  titleTr: string;
  englishSubtitle: string;
  descriptionTr: string;
  emoji: string;
  accentBg: string;
  accentShadow: string;
  accentHex: string;
  badgeText: string;
}

export const GAME_MODES: GameModeMeta[] = [
  {
    id: 'match_rush',
    skillLabelTr: 'Kelime Bilgisi',
    titleTr: 'Hızlı Eşleştirme',
    englishSubtitle: 'Match Rush',
    descriptionTr: 'Süreye karşı İspanyolca kelimeleri eşleştir, x4 kombo çarpanıyla XP topla!',
    emoji: '⚡',
    accentBg: 'bg-[#E85D3F]',
    accentShadow: '#B83C22',
    accentHex: '#E85D3F',
    badgeText: 'Süreli + Kombo',
  },
  {
    id: 'audio_detective',
    skillLabelTr: 'Dinleme',
    titleTr: 'Kulak Kesil',
    englishSubtitle: 'Audio Detective',
    descriptionTr: 'İspanyolca cümle ve diyalogları dinle, doğru anlamı veya eksik kelimeyi yakala.',
    emoji: '🎧',
    accentBg: 'bg-[#14A3A8]',
    accentShadow: '#0C7579',
    accentHex: '#14A3A8',
    badgeText: '1.0x / 0.7x Ses',
  },
  {
    id: 'pronunciation_arena',
    skillLabelTr: 'Konuşma',
    titleTr: 'Mikrofon Sende',
    englishSubtitle: 'Pronunciation Arena',
    descriptionTr: 'Mikrofonu aç, İspanyolca ifadeyi seslendir ve kelime bazlı telaffuz skorunu gör.',
    emoji: '🎙️',
    accentBg: 'bg-[#E08E00]',
    accentShadow: '#AD6B00',
    accentHex: '#E08E00',
    badgeText: 'Canlı Skor %',
  },
  {
    id: 'grammar_lab',
    skillLabelTr: 'Gramer',
    titleTr: 'Cümle İnşaatı & Fiil Düellosu',
    englishSubtitle: 'Grammar Lab',
    descriptionTr: 'Bloklarla cümle kur, Ser/Estar & Por/Para düellolarında hızını test et.',
    emoji: '🧩',
    accentBg: 'bg-[#22A06B]',
    accentShadow: '#16754D',
    accentHex: '#22A06B',
    badgeText: 'İpuçlu Düello',
  },
  {
    id: 'accent_master',
    skillLabelTr: 'Yazma',
    titleTr: 'Çeviri Sprinti',
    englishSubtitle: 'Accent Master',
    descriptionTr: 'Özel İspanyolca tuş takımıyla çevirini yaz, aksanları (á, ñ, ¿) ustaca yakala.',
    emoji: '✍️',
    accentBg: 'bg-[#D94862]',
    accentShadow: '#A62D43',
    accentHex: '#D94862',
    badgeText: 'Aksan Dedektörü',
  },
];

export const MODE_TITLES: Record<GameModeId, string> = {
  match_rush: 'Hızlı Eşleştirme',
  audio_detective: 'Kulak Kesil',
  pronunciation_arena: 'Mikrofon Sende',
  grammar_lab: 'Cümle İnşaatı & Fiil Düellosu',
  accent_master: 'Çeviri Sprinti',
};

export const SKILL_SHORT_LABELS: Record<GameModeId, string> = {
  match_rush: 'Kelime',
  audio_detective: 'Dinleme',
  pronunciation_arena: 'Konuşma',
  grammar_lab: 'Gramer',
  accent_master: 'Yazma',
};

export const LEVEL_TITLES = [
  'Meraklı Turist',
  'Tapas Kaşifi',
  'Plaza Sohbetçisi',
  'Flamenko Ritmi',
  'Barselona Gezgini',
  'Madrid Yıldızı',
  'Aksan Ustası',
  'İspanyolca Efsanesi',
];

export const SPANISH_SPECIAL_CHARS = ['á', 'é', 'í', 'ó', 'ú', 'ñ', '¿', '¡'] as const;

export const STREAK_MILESTONES = [3, 7, 14, 30] as const;

export const BADGES: BadgeDef[] = [
  {
    id: 'placement_explorer',
    titleTr: 'Seviye Kaşifi',
    descriptionTr: '5 becerilik Seviye Tespit Sınavını tamamla.',
    icon: '🎯',
    accentColor: '#14A3A8',
  },
  {
    id: 'first_step',
    titleTr: 'İlk Adım',
    descriptionTr: 'İlk oyun oturumunu tamamla.',
    icon: '🌟',
    accentColor: '#F5B700',
  },
  {
    id: 'streak_3',
    titleTr: '3 Günlük Ateş',
    descriptionTr: 'Üst üste 3 gün giriş yaparak serini koru.',
    icon: '🔥',
    accentColor: '#E85D3F',
  },
  {
    id: 'streak_7',
    titleTr: 'Haftalık Seri Efsanesi',
    descriptionTr: 'Üst üste 7 gün boyunca serini sürdür.',
    icon: '👑',
    accentColor: '#F5B700',
  },
  {
    id: 'combo_fire',
    titleTr: 'Kombo Ateşi x4',
    descriptionTr: 'Art arda en az 4 doğru yaparak x4 komboya ulaş.',
    icon: '⚡',
    accentColor: '#E85D3F',
  },
  {
    id: 'match_pro',
    titleTr: 'Eşleştirme Şampiyonu',
    descriptionTr: 'Hızlı Eşleştirme modunda bir turu tamamla.',
    icon: '🃏',
    accentColor: '#E85D3F',
  },
  {
    id: 'audio_pro',
    titleTr: 'Keskin Kulak',
    descriptionTr: 'Kulak Kesil modunda en az 5 doğru cevap ver.',
    icon: '🎧',
    accentColor: '#14A3A8',
  },
  {
    id: 'speaking_star',
    titleTr: 'Sahne Yıldızı',
    descriptionTr: 'Mikrofon Sende modunda bir turu tamamla.',
    icon: '🎙️',
    accentColor: '#E08E00',
  },
  {
    id: 'grammar_architect',
    titleTr: 'Gramer Mimarı',
    descriptionTr: 'Grammar Lab modunda en az 5 doğru cevap ver.',
    icon: '🧩',
    accentColor: '#22A06B',
  },
  {
    id: 'accent_hunter',
    titleTr: 'Aksan Avcısı',
    descriptionTr: 'Çeviri Sprinti modunda en az 5 doğru cevap ver.',
    icon: '✍️',
    accentColor: '#D94862',
  },
  {
    id: 'daily_champion',
    titleTr: 'Günlük Meydan Okuyucu',
    descriptionTr: '12 soruluk Karışık Günlük Görevi tamamla.',
    icon: '🏆',
    accentColor: '#F5B700',
  },
  {
    id: 'malaga_talker',
    titleTr: 'Málaga Sohbetçisi',
    descriptionTr: 'Málaga sokaklarında en az 1 canlı sohbeti tamamla.',
    icon: '🌴',
    accentColor: '#E85D3F',
  },
  {
    id: 'avid_reader',
    titleTr: 'İspanyolca Okur',
    descriptionTr: 'Günlük Okuma Köşesinde en az 1 metni ve sorularını tamamla.',
    icon: '📖',
    accentColor: '#14A3A8',
  },
  {
    id: 'academy_grad',
    titleTr: 'Akademi Yıldızı',
    descriptionTr: 'İspanyolca Akademi öğrenme yolunda en az 3 ders tamamla.',
    icon: '🎓',
    accentColor: '#22A06B',
  },
  {
    id: 'mistake_cleaner',
    titleTr: 'Hata Avcısı',
    descriptionTr: 'Hata Defterinden en az 3 soruyu doğru çözerek temizle.',
    icon: '🧹',
    accentColor: '#14A3A8',
  },
  {
    id: 'xp_500',
    titleTr: '500 XP Kulübü',
    descriptionTr: 'Toplam 500 XP topla ve seviye atla.',
    icon: '💎',
    accentColor: '#22A06B',
  },
];
