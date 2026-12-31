import type { GameModeId, Level } from '../types/game';

export type PlacementQuestionKind =
  | 'vocab'
  | 'listening'
  | 'speaking'
  | 'grammar'
  | 'writing';

export interface PlacementQuestion {
  id: string;
  skill: GameModeId;
  kind: PlacementQuestionKind;
  level: Level;
  /** Weight in points (A1=25, A2=35, B1=40 -> 100 total per skill) */
  weight: number;
  promptTr: string;
  /** Spanish text displayed or spoken */
  spanishText?: string;
  /** Audio text for listening / vocab / speaking */
  audioText?: string;
  /** Optional emoji for vocab */
  emoji?: string;
  /** Multiple choice options (vocab, listening, grammar) */
  options?: string[];
  /** Correct answer (or expected Spanish for writing/speaking) */
  correctAnswer: string;
  /** Accepted variants for writing */
  acceptedVariants?: string[];
  /** Helpful tip */
  hintTr?: string;
}

export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  // ============== 1. KELİME BİLGİSİ (match_rush: 25 + 35 + 40 = 100) ==============
  {
    id: 'p-vocab-a1',
    skill: 'match_rush',
    kind: 'vocab',
    level: 'A1',
    weight: 25,
    emoji: '🥐',
    spanishText: 'el desayuno',
    audioText: 'el desayuno',
    promptTr: 'Bu İspanyolca kelimenin Türkçe anlamı nedir?',
    options: ['kahvaltı', 'akşam yemeği', 'anahtar', 'bavul'],
    correctAnswer: 'kahvaltı',
  },
  {
    id: 'p-vocab-a2',
    skill: 'match_rush',
    kind: 'vocab',
    level: 'A2',
    weight: 35,
    emoji: '🚆',
    spanishText: 'el andén',
    audioText: 'el andén',
    promptTr: 'Seyahat ederken sıkça göreceğin bu kelime ne anlama gelir?',
    options: ['peron', 'uçuş bileti', 'bahşiş', 'rezervasyon'],
    correctAnswer: 'peron',
  },
  {
    id: 'p-vocab-b1',
    skill: 'match_rush',
    kind: 'vocab',
    level: 'B1',
    weight: 40,
    emoji: '📊',
    spanishText: 'el presupuesto',
    audioText: 'el presupuesto',
    promptTr: 'Bu B1 seviye kelimenin doğru Türkçe karşılığını seç:',
    options: ['bütçe', 'alışkanlık', 'aktarma', 'para iadesi'],
    correctAnswer: 'bütçe',
  },

  // ============== 2. DİNLEME (audio_detective: 25 + 35 + 40 = 100) ==============
  {
    id: 'p-listen-a1',
    skill: 'audio_detective',
    kind: 'listening',
    level: 'A1',
    weight: 25,
    audioText: 'Me levanto a las siete todos los días.',
    promptTr: 'Ses kaydını dinle ve doğru Türkçe karşılığını seç:',
    options: [
      'Her gün saat yedide kalkarım.',
      'Her gece saat yedide uyurum.',
      'Saat sekizde işe giderim.',
      'Hafta sonları geç kalkarım.',
    ],
    correctAnswer: 'Her gün saat yedide kalkarım.',
  },
  {
    id: 'p-listen-a2',
    skill: 'audio_detective',
    kind: 'listening',
    level: 'A2',
    weight: 35,
    audioText: '¿Te apetece tomar algo después del trabajo?',
    promptTr: 'Ses kaydını dinle ve konuşmacının ne sorduğunu bul:',
    options: [
      'İşten sonra bir şeyler içmek ister misin?',
      'Yarın sabah kahvaltıda buluşalım mı?',
      'İşten sonra spor salonuna gidiyor musun?',
      'Bu akşam evde film izlemek ister misin?',
    ],
    correctAnswer: 'İşten sonra bir şeyler içmek ister misin?',
  },
  {
    id: 'p-listen-b1',
    skill: 'audio_detective',
    kind: 'listening',
    level: 'B1',
    weight: 40,
    audioText: 'Aunque teletrabajo dos días a la semana, prefiero ir a la oficina.',
    promptTr: 'Bu akıcı B1 cümlesini dinle ve tam karşılığını seç:',
    options: [
      'Haftada iki gün uzaktan çalışsam da ofise gitmeyi tercih ediyorum.',
      'Haftanın her günü evden çalışmak bana daha verimli geliyor.',
      'Ofise gitmek yerine iki gün izin almayı tercih ederim.',
      'Uzaktan çalışmaya başladıktan sonra daha az yoruluyorum.',
    ],
    correctAnswer:
      'Haftada iki gün uzaktan çalışsam da ofise gitmeyi tercih ediyorum.',
  },

  // ============== 3. KONUŞMA (pronunciation_arena: 25 + 35 + 40 = 100) ==============
  {
    id: 'p-speak-a1',
    skill: 'pronunciation_arena',
    kind: 'speaking',
    level: 'A1',
    weight: 25,
    spanishText: 'Un café con leche, por favor.',
    audioText: 'Un café con leche, por favor.',
    promptTr: 'Bir sütlü kahve lütfen.',
    correctAnswer: 'Un café con leche, por favor.',
    hintTr: '"leche" -> "leçe", "café" sonunda vurgulu okunur.',
  },
  {
    id: 'p-speak-a2',
    skill: 'pronunciation_arena',
    kind: 'speaking',
    level: 'A2',
    weight: 35,
    spanishText: '¿A qué hora abre la farmacia?',
    audioText: '¿A qué hora abre la farmacia?',
    promptTr: 'Eczane saat kaçta açılıyor?',
    correctAnswer: '¿A qué hora abre la farmacia?',
    hintTr: '"hora" kelimesindeki "h" sessiz okunur.',
  },
  {
    id: 'p-speak-b1',
    skill: 'pronunciation_arena',
    kind: 'speaking',
    level: 'B1',
    weight: 40,
    spanishText: 'Espero que tengas un viaje inolvidable.',
    audioText: 'Espero que tengas un viaje inolvidable.',
    promptTr: 'Unutulmaz bir yolculuk geçirmeni umuyorum.',
    correctAnswer: 'Espero que tengas un viaje inolvidable.',
    hintTr: '"viaje"deki "j" harfi gırtlaktan hafif "h" sesiyle çıkar.',
  },

  // ============== 4. GRAMER (grammar_lab: 25 + 35 + 40 = 100) ==============
  {
    id: 'p-grammar-a1',
    skill: 'grammar_lab',
    kind: 'grammar',
    level: 'A1',
    weight: 25,
    spanishText: 'Perdone, ¿dónde ___ la estación de tren?',
    promptTr: 'Konum belirtirken doğru fiili seç (Ser vs. Estar):',
    options: ['está', 'es', 'son', 'hay'],
    correctAnswer: 'está',
    hintTr: 'Konum bildirirken kalıcı yerler için bile "estar" kullanılır.',
  },
  {
    id: 'p-grammar-a2',
    skill: 'grammar_lab',
    kind: 'grammar',
    level: 'A2',
    weight: 35,
    spanishText: 'Necesito terminar este trabajo ___ el viernes.',
    promptTr: 'Son teslim tarihini belirtmek için doğru edatı seç (Por vs. Para):',
    options: ['para', 'por', 'desde', 'en'],
    correctAnswer: 'para',
    hintTr: 'Teslim tarihleri için "para + gün" kullanılır.',
  },
  {
    id: 'p-grammar-b1',
    skill: 'grammar_lab',
    kind: 'grammar',
    level: 'B1',
    weight: 40,
    spanishText: 'Cuando ___ a Granada, tienes que visitar la Alhambra.',
    promptTr: 'Gelecek zamanlı "cuando" cümlesinde doğru fiil formunu seç:',
    options: ['vayas', 'vas', 'fuiste', 'ibas'],
    correctAnswer: 'vayas',
    hintTr: 'Geleceğe dönük "cuando" yan cümlesi Subjuntivo (vayas) alır.',
  },

  // ============== 5. YAZMA (accent_master: 25 + 35 + 40 = 100) ==============
  {
    id: 'p-write-a1',
    skill: 'accent_master',
    kind: 'writing',
    level: 'A1',
    weight: 25,
    promptTr: 'Günaydın, nasılsın?',
    correctAnswer: 'Buenos días, ¿cómo estás?',
    acceptedVariants: ['Buenos días, cómo estás', '¡Buenos días! ¿Cómo estás?'],
    hintTr: '"días", "cómo" ve "estás" kelimelerindeki aksanlara dikkat!',
  },
  {
    id: 'p-write-a2',
    skill: 'accent_master',
    kind: 'writing',
    level: 'A2',
    weight: 35,
    promptTr: 'Metro istasyonu nerede?',
    correctAnswer: '¿Dónde está la estación de metro?',
    acceptedVariants: ['¿Dónde está la estación del metro?', 'Dónde está la estación de metro'],
    hintTr: '"Dónde", "está" ve "estación" aksanlı yazılır.',
  },
  {
    id: 'p-write-b1',
    skill: 'accent_master',
    kind: 'writing',
    level: 'B1',
    weight: 40,
    promptTr: 'Bana göre bu en iyi karar.',
    correctAnswer: 'Para mí, esta es la mejor decisión.',
    acceptedVariants: ['Para mí esta es la mejor decisión.'],
    hintTr: '"Para mí" (bana göre) ve "decisión" (ó) aksanlarını unutma!',
  },
];
