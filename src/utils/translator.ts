import {
  CONVERSATION_SCENARIOS,
  COURSE_LESSONS,
  LISTENING_DATA,
  READING_PASSAGES,
  SPEAKING_DATA,
  VOCAB_DATA,
  WRITING_DATA,
} from '../data';
import { normalizeLoose } from './textCompare';

export interface DictionaryHit {
  es: string;
  tr: string;
}

export interface TranslationResult {
  query: string;
  translation: string;
  source: 'dictionary' | 'online' | 'word_by_word' | 'not_found';
  wordNotes: DictionaryHit[];
}

const CACHE_KEY = 'hola_arcade_es_tr_cache_v1';

/** High-frequency everyday Spanish -> Turkish words for instant offline lookup & sentence breakdown */
const CORE_SPANISH_DICT: Record<string, string> = {
  hola: 'merhaba / selam',
  adios: 'hoşça kal',
  gracias: 'teşekkürler',
  por: 'için / tarafından / boyunca',
  para: 'için / -e doğru / -e kadar',
  favor: 'iyilik (por favor: lütfen)',
  si: 'evet (eğer)',
  no: 'hayır / değil',
  que: 'ne / ki / hangi',
  quien: 'kim',
  donde: 'nerede / nereye',
  cuando: 'ne zaman / -dığında',
  como: 'nasıl / gibi',
  cual: 'hangisi',
  cuanto: 'ne kadar',
  cuantos: 'kaç tane',
  porque: 'çünkü',
  'por que': 'neden / niçin',
  y: 've',
  o: 'veya / ya da',
  pero: 'ama / fakat',
  sino: 'bilakis / aksine',
  tambien: 'ayrıca / de, da',
  tampoco: 'de ... değil',
  muy: 'çok (sıfat/zarf önünde)',
  mucho: 'çok / fazla',
  muchos: 'birçok / çok sayıda',
  poco: 'az / biraz',
  mas: 'daha / daha fazla',
  menos: 'daha az',
  todo: 'her şey / tüm',
  todos: 'herkes / bütün',
  siempre: 'her zaman',
  nunca: 'asla / hiç',
  a: '-e, -a',
  de: '-den, -dan / -ın, -in',
  en: '-de, -da / içinde',
  con: 'ile / -li',
  sin: '-sız / olmadan',
  sobre: 'üzerinde / hakkında',
  entre: 'arasında',
  hasta: '-e kadar',
  desde: '-den beri / -den itibaren',
  antes: 'önce',
  despues: 'sonra',
  durante: 'boyunca / sırasında',
  hacia: '-e doğru',
  cerca: 'yakın',
  lejos: 'uzak',
  aqui: 'burada',
  alli: 'orada',
  hoy: 'bugün',
  ayer: 'dün',
  manana: 'yarın / sabah',
  ahora: 'şimdi',
  luego: 'sonra',
  pronto: 'yakında / çabuk',
  tarde: 'geç / öğleden sonra',
  temprano: 'erken',
  dia: 'gün',
  dias: 'günler',
  noche: 'gece / akşam',
  semana: 'hafta',
  mes: 'ay',
  ano: 'yıl',
  anos: 'yıllar',
  hora: 'saat',
  horas: 'saatler',
  minuto: 'dakika',
  minutos: 'dakikalar',
  tiempo: 'zaman / hava durumu',
  vez: 'kez / defa',
  veces: 'kez / defalar',
  casa: 'ev',
  piso: 'apartman dairesi / kat',
  calle: 'sokak / cadde',
  ciudad: 'şehir',
  pueblo: 'kasaba / köy',
  pais: 'ülke',
  mundo: 'dünya',
  lugar: 'yer / mekân',
  sitio: 'yer / koltuk',
  persona: 'kişi / insan',
  gente: 'insanlar / halk',
  amigo: 'arkadaş (erkek)',
  amiga: 'arkadaş (kadın)',
  amigos: 'arkadaşlar',
  familia: 'aile',
  madre: 'anne',
  padre: 'baba',
  hermano: 'erkek kardeş / abi',
  hermana: 'kız kardeş / abla',
  abuela: 'babaanne / anneanne',
  primo: 'kuzen',
  vecino: 'komşu',
  vecinos: 'komşular',
  nino: 'çocuk',
  senor: 'beyefendi / bay',
  senora: 'hanımefendi / bayan',
  trabajo: 'iş / çalışma',
  oficina: 'ofis',
  escuela: 'okul',
  universidad: 'üniversite',
  tienda: 'dükkân / mağaza',
  mercado: 'pazar / çarşı',
  bar: 'bar / kafe',
  restaurante: 'restoran',
  cafeteria: 'kafeterya / kafe',
  hotel: 'otel',
  estacion: 'istasyon / mevsim',
  tren: 'tren',
  metro: 'metro',
  autobus: 'otobüs',
  coche: 'araba / tren vagonu',
  avion: 'uçak',
  playa: 'plaj',
  mar: 'deniz',
  sol: 'güneş',
  lluvia: 'yağmur',
  viento: 'rüzgâr',
  calor: 'sıcaklık',
  frio: 'soğuk',
  agua: 'su',
  cafe: 'kahve',
  leche: 'süt',
  te: 'çay',
  pan: 'ekmek',
  comida: 'yemek / yiyecek',
  desayuno: 'kahvaltı',
  cena: 'akşam yemeği',
  plato: 'tabak / yemek',
  platos: 'tabaklar / yemekler',
  fruta: 'meyve',
  pescado: 'balık',
  carne: 'et',
  queso: 'peynir',
  vino: 'şarap',
  cuenta: 'hesap',
  precio: 'fiyat',
  dinero: 'para',
  euro: 'avro',
  euros: 'avro',
  tarjeta: 'kart',
  billete: 'bilet / banknot',
  libro: 'kitap',
  libros: 'kitaplar',
  novela: 'roman',
  idioma: 'dil',
  idiomas: 'diller',
  espanol: 'İspanyolca / İspanyol',
  turco: 'Türk / Türkçe',
  turca: 'Türk (kadın)',
  palabra: 'kelime',
  frase: 'cümle',
  texto: 'metin',
  pregunta: 'soru',
  respuesta: 'cevap',
  ejemplo: 'örnek',
  consejo: 'tavsiye / ipucu',
  motivo: 'sebep / neden',
  razon: 'sebep / haklılık',
  ventaja: 'avantaj / artı',
  reto: 'zorluk / meydan okuma',
  problema: 'sorun / problem',
  solucion: 'çözüm',
  secreto: 'sır',
  costumbre: 'gelenek / alışkanlık',
  verdad: 'gerçek / doğru',
  miedo: 'korku',
  error: 'hata',
  errores: 'hatalar',
  vida: 'hayat / yaşam',
  cosa: 'şey',
  cosas: 'şeyler',
  parte: 'bölüm / kısım',
  nombre: 'isim / ad',
  numero: 'numara / sayı',
  color: 'renk',
  musica: 'música / müzik',
  pelicula: 'film',
  fiesta: 'parti / şenlik',
  viaje: 'yolculuk / seyahat',
  vacaciones: 'tatil',
  bueno: 'iyi',
  buen: 'iyi',
  buena: 'iyi (dişil)',
  malo: 'kötü',
  grande: 'büyük',
  gran: 'büyük',
  pequeno: 'küçük',
  pequena: 'küçük (dişil)',
  nuevo: 'yeni',
  nueva: 'yeni (dişil)',
  viejo: 'eski / yaşlı',
  antiguo: 'eski / tarihî',
  mayor: 'daha büyük / yaşlı',
  mejor: 'daha iyi / en iyi',
  peor: 'daha kötü',
  bonito: 'güzel / hoş',
  precioso: 'çok güzel / harika',
  rico: 'lezzetli / zengin',
  feliz: 'mutlu',
  contento: 'memnun / mutlu',
  cansado: 'yorgun',
  rapido: 'hızlı',
  lento: 'yavaş',
  facil: 'kolay',
  dificil: 'zor',
  importante: 'önemli',
  primero: 'ilk / birinci',
  primera: 'ilk / birinci (dişil)',
  ultimo: 'son / sonuncu',
  ultima: 'son / sonuncu (dişil)',
  mismo: 'aynı',
  otro: 'diğer / başka',
  otra: 'diğer / başka (dişil)',
  solo: 'sadece / yalnız',
  gratis: 'ücretsiz',
  abierto: 'açık',
  cerrado: 'kapalı',
  lleno: 'dolu',
  vacio: 'boş',
  caliente: 'sıcak',
  dulce: 'tatlı',
  fresco: 'taze / serin',
  natural: 'doğal',
  sencillo: 'basit / sade',
  principal: 'temel / ana',
  verdadero: 'gerçek / asıl',
  real: 'gerçek',
  segun: '-e göre',
  autor: 'yazar',
  articulo: 'makale / yazı',
  parrafo: 'paragraf',
  significa: 'anlamına gelir',
  ocurre: 'olur / gerçekleşir',
  pasa: 'olur / geçer',
  ser: 'olmak (kalıcı)',
  soy: 'ben ...-ım',
  eres: 'sen ...-sın',
  es: 'o ...-dır',
  somos: 'biz ...-ız',
  son: 'onlar ...-dır',
  era: 'idi',
  fue: 'oldu / gitti',
  estar: 'olmak (konum/durum)',
  estoy: 'ben ... durumdayım',
  estas: 'sen ... durumdasın',
  esta: 'bulunuyor / ... durumda',
  estaba: '... durumdaydı',
  tener: 'sahip olmak',
  tengo: 'sahibim / var',
  tienes: 'sahipsin / var',
  tiene: 'sahip / var',
  tenia: 'vardı',
  hacer: 'yapmak',
  hago: 'yapıyorum',
  hace: 'yapıyor / (hava) oluyor',
  hacen: 'yapıyorlar',
  hecho: 'yapılmış / yapmış',
  ir: 'gitmek',
  voy: 'gidiyorum',
  vas: 'gidiyorsun',
  va: 'gidiyor',
  vamos: 'gidiyoruz',
  van: 'gidiyorlar',
  fui: 'gittim / idim',
  venir: 'gelmek',
  vengo: 'geliyorum',
  viene: 'geliyor',
  ver: 'görmek / izlemek',
  veo: 'görüyorum',
  vimos: 'gördük',
  dar: 'vermek',
  da: 'veriyor',
  saber: 'bilmek',
  se: 'biliyorum',
  sabe: 'biliyor',
  poder: '-ebilmek',
  puedo: 'yapabilirim',
  puedes: 'yapabilirsin',
  puede: 'yapabilir',
  querer: 'istemek / sevmek',
  quiero: 'istiyorum',
  quiere: 'istiyor',
  quieren: 'istiyorlar',
  decir: 'söylemek / demek',
  dice: 'diyor / söylüyor',
  hablar: 'konuşmak',
  hablo: 'konuşuyorum',
  habla: 'konuşuyor',
  comer: 'yemek yemek',
  beber: 'içmek',
  tomar: 'almak / içmek',
  vivir: 'yaşamak',
  vivo: 'yaşıyorum',
  vive: 'yaşıyor',
  trabajar: 'çalışmak',
  estudiar: 'ders çalışmak',
  leer: 'okumak',
  escribir: 'yazmak',
  comprar: 'satın almak',
  pagar: 'ödemek',
  cuesta: 'tutuyor (fiyat)',
  llegar: 'varmak / ulaşmak',
  salir: 'çıkmak',
  volver: 'geri dönmek',
  pasar: 'geçirmek / geçmek / olmak',
  quedar: 'buluşmak / kalmak',
  gustar: 'hoşuna gitmek',
  gusta: 'hoşuna gidiyor',
  encanta: 'bayılıyor',
  encontrar: 'bulmak',
  buscar: 'aramak',
  pensar: 'düşünmek',
  creer: 'inanmak / sanmak',
  sentir: 'hissetmek',
  llevar: 'götürmek / giymek / taşımak',
  traer: 'getirmek',
  dejar: 'bırakmak / izin vermek',
  empezar: 'başlamak',
  comienza: 'başlıyor',
  terminar: 'bitirmek / bitmek',
  ayudar: 'yardım etmek',
  ayuda: 'yardım / yardım eder',
  esperar: 'beklemek / ummak',
  llamar: 'aramak / çağırmak',
  necesitar: 'ihtiyaç duymak',
  preguntar: 'sormak',
  responder: 'cevaplamak',
  entender: 'anlamak',
  aprender: 'öğrenmek',
  olvidar: 'unutmak',
  recordar: 'hatırlamak',
  elegir: 'seçmek',
  cambiar: 'değiştirmek',
  compartir: 'paylaşmak',
  disfrutar: 'tadını çıkarmak',
  dormir: 'uyumak',
  caminar: 'yürümek',
  subir: 'çıkmak / binmek',
  bajar: 'inmek',
  entrar: 'girmek',
  abrir: 'açmak',
  cerrar: 'kapatmak',
  pedir: 'istemek / sipariş vermek',
  servir: 'servis etmek / işe yaramak',
  cocinar: 'yemek pişirmek',
  probar: 'denemek / tatmak',
  recomendar: 'tavsiye etmek',
  recomienda: 'tavsiye ediyor',
  propone: 'öneriyor',
  descubrir: 'keşfetmek',
  descubrieron: 'keşfettiler',
  ahorrar: 'tasarruf etmek / kurtarmak',
  despertarse: 'uyanmak',
  despierta: 'uyanıyor',
  saluda: 'selam veriyor',
  regala: 'hediye ediyor / ikram ediyor',
  funciona: 'çalışıyor / işliyor',
  coge: 'alıyor / biniyor',
  cogi: 'bindim / aldım',
  subio: 'bindi / çıktı',
  entro: 'girdi',
  volvio: 'geri döndü',
  compro: 'satın aldı',
  pago: 'ödedi',
  alarga: 'uzar',
  soltar: 'bırakmak / salıvermek',
  comunicarse: 'iletişim kurmak',
  mi: 'benim',
  mis: 'benim (çoğul)',
  tu: 'senin / sen',
  su: 'onun / onların',
  sus: 'onun (çoğul)',
  nuestro: 'bizim',
  este: 'bu (eril)',
  esta_dem: 'bu (dişil)',
  ese: 'şu',
  el: '(belirli artikel - eril) / o',
  la: '(belirli artikel - dişil)',
  los: '(belirli artikel - eril çoğul)',
  las: '(belirli artikel - dişil çoğul)',
  un: 'bir (eril)',
  una: 'bir (dişil)',
  unos: 'birkaç (eril)',
  unas: 'birkaç (dişil)',
  al: '-e (a + el)',
  del: '-ın / -den (de + el)',
  me: 'beni / bana',
  te_pron: 'seni / sana',
  le: 'ona',
  nos: 'bizi / bize',
  lo: 'onu',
  uno: 'bir',
  dos: 'iki',
  tres: 'üç',
  cuatro: 'dört',
  cinco: 'beş',
  seis: 'altı',
  siete: 'yedi',
  ocho: 'sekiz',
  nueve: 'dokuz',
  diez: 'on',
  quince: 'on beş',
  veinte: 'yirmi',
  media: 'buçuk / yarım',
  cuarto: 'çeyrek / oda',
};

let builtDictionary: Map<string, DictionaryHit> | null = null;
let allEntriesList: DictionaryHit[] | null = null;

function getDictionary(): { map: Map<string, DictionaryHit>; list: DictionaryHit[] } {
  if (builtDictionary && allEntriesList) {
    return { map: builtDictionary, list: allEntriesList };
  }

  const map = new Map<string, DictionaryHit>();

  const register = (esRaw: string, trRaw: string, preferOverride = false) => {
    const es = esRaw.trim();
    const tr = trRaw.trim();
    if (!es || !tr) return;
    const key = normalizeLoose(es);
    if (!key) return;
    if (preferOverride || !map.has(key)) {
      map.set(key, { es, tr });
    }
  };

  // 1. High-value app datasets first (exact natural Turkish translations)
  for (const v of VOCAB_DATA) {
    register(v.es, v.tr, true);
    register(v.exampleEs, v.exampleTr, false);
  }
  for (const p of READING_PASSAGES) {
    register(p.titleEs, p.titleTr, true);
    for (const g of p.glossary) {
      register(g.word, g.tr, true);
    }
    for (const q of p.questions) {
      register(q.promptEs, q.promptTr, true);
    }
  }
  for (const lesson of COURSE_LESSONS) {
    for (const kv of lesson.keyVocab) {
      register(kv.es, kv.tr, true);
    }
  }
  for (const s of SPEAKING_DATA) {
    register(s.es, s.tr, false);
  }
  for (const l of LISTENING_DATA) {
    register(l.audioText, l.translationTr, false);
  }
  for (const w of WRITING_DATA) {
    if (w.type === 'translate_full') {
      register(w.expectedEs, w.promptTr, false);
    }
  }
  for (const sc of CONVERSATION_SCENARIOS) {
    register(sc.closingEs, sc.closingTr, false);
    for (const turn of sc.turns) {
      register(turn.speakerEs, turn.speakerTr, false);
      for (const opt of turn.options) {
        register(opt.es, opt.tr, false);
        register(opt.reactionEs, opt.reactionTr, false);
      }
    }
  }

  // 2. Core single-word & high-frequency dictionary
  for (const [k, tr] of Object.entries(CORE_SPANISH_DICT)) {
    const cleanKey = k.replace(/_(dem|pron)$/, '');
    register(cleanKey, tr, false);
  }

  builtDictionary = map;
  allEntriesList = Array.from(map.values());
  return { map, list: allEntriesList };
}

function stripLeadingArticle(normalized: string): string {
  return normalized.replace(/^(el|la|los|las|un|una|unos|unas)\s+/, '').trim();
}

function lookupLocalExact(query: string): DictionaryHit | null {
  const { map } = getDictionary();
  const key = normalizeLoose(query);
  if (!key) return null;

  const direct = map.get(key);
  if (direct) return direct;

  const withoutArticle = stripLeadingArticle(key);
  if (withoutArticle && withoutArticle !== key) {
    const hit = map.get(withoutArticle);
    if (hit) return hit;
  }

  // Simple plural -> singular fallback (e.g., "manzanas" -> "manzana")
  if (!key.includes(' ') && key.length > 4) {
    if (key.endsWith('es') && map.has(key.slice(0, -2))) {
      return map.get(key.slice(0, -2)) ?? null;
    }
    if (key.endsWith('s') && map.has(key.slice(0, -1))) {
      return map.get(key.slice(0, -1)) ?? null;
    }
  }

  return null;
}

export function extractWordNotes(text: string): DictionaryHit[] {
  const { map } = getDictionary();
  const words = normalizeLoose(text)
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  const seen = new Set<string>();
  const notes: DictionaryHit[] = [];

  for (const w of words) {
    if (seen.has(w)) continue;
    seen.add(w);
    const hit =
      map.get(w) ??
      (w.length > 4 && w.endsWith('es') ? map.get(w.slice(0, -2)) : undefined) ??
      (w.length > 4 && w.endsWith('s') ? map.get(w.slice(0, -1)) : undefined);
    if (hit) {
      notes.push({ es: w, tr: hit.tr });
    }
    if (notes.length >= 8) break;
  }
  return notes;
}

export function searchLocalSuggestions(query: string, limit = 5): DictionaryHit[] {
  const clean = normalizeLoose(query);
  if (clean.length < 2) return [];
  const { list } = getDictionary();

  const startsWith: DictionaryHit[] = [];
  const includes: DictionaryHit[] = [];

  for (const entry of list) {
    const normEs = normalizeLoose(entry.es);
    if (normEs === clean) continue;
    // Prefer shorter words/phrases in live suggestions
    if (entry.es.length > 52) continue;
    if (normEs.startsWith(clean)) {
      startsWith.push(entry);
    } else if (normEs.includes(clean)) {
      includes.push(entry);
    }
  }

  startsWith.sort((a, b) => a.es.length - b.es.length);
  includes.sort((a, b) => a.es.length - b.es.length);

  return [...startsWith, ...includes].slice(0, limit);
}

const memoryCache = new Map<string, string>();

function readCachedTranslation(key: string): string | null {
  if (memoryCache.has(key)) return memoryCache.get(key) ?? null;
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed[key]) {
      memoryCache.set(key, parsed[key]);
      return parsed[key];
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCachedTranslation(key: string, value: string): void {
  memoryCache.set(key, value);
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    const parsed: Record<string, string> = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    const keys = Object.keys(parsed);
    if (keys.length > 120) {
      delete parsed[keys[0]];
    }
    parsed[key] = value;
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore storage errors
  }
}

/**
 * Translates Spanish -> Turkish using:
 * 1. Instant local dictionary (app datasets + core everyday Spanish dictionary)
 * 2. Persistent cache
 * 3. Free no-key MyMemory public translation API (es|tr) for full sentences & arbitrary words
 * 4. Offline word-by-word breakdown fallback
 */
export async function translateSpanishToTurkish(rawInput: string): Promise<TranslationResult> {
  const query = rawInput.trim();
  if (!query) {
    return { query: '', translation: '', source: 'not_found', wordNotes: [] };
  }

  const wordNotes = extractWordNotes(query);

  // 1. Instant local exact match
  const exact = lookupLocalExact(query);
  if (exact) {
    return {
      query,
      translation: exact.tr,
      source: 'dictionary',
      wordNotes: query.includes(' ') ? wordNotes : [],
    };
  }

  // 2. Cache lookup
  const cacheKey = normalizeLoose(query);
  const cached = readCachedTranslation(cacheKey);
  if (cached) {
    return {
      query,
      translation: cached,
      source: 'online',
      wordNotes,
    };
  }

  // 3. Free public CORS-enabled MyMemory API (zero API key required)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(query)}&langpair=es|tr`;
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const translated = data.responseData?.translatedText?.trim();
      if (
        data.responseStatus === 200 &&
        translated &&
        !/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)
      ) {
        writeCachedTranslation(cacheKey, translated);
        return {
          query,
          translation: translated,
          source: 'online',
          wordNotes,
        };
      }
    }
  } catch {
    // Gracefully fall back to offline word-by-word breakdown
  }

  // 4. Offline word-by-word fallback
  if (wordNotes.length > 0) {
    const joined = wordNotes.map((w) => `${w.es}: ${w.tr}`).join(' · ');
    return {
      query,
      translation: joined,
      source: 'word_by_word',
      wordNotes,
    };
  }

  return {
    query,
    translation:
      'Bu ifade çevrimdışı sözlükte bulunamadı. İnternet bağlantın varken tekrar dene veya kelimeyi tek tek ara.',
    source: 'not_found',
    wordNotes: [],
  };
}

/** Dispatches a Spanish phrase straight into the always-available right-side translator dock */
export function sendToSpanishTranslator(text: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<string>('hola:translate', { detail: text }));
}

let cachedSpanishWordSet: Set<string> | null = null;

function getKnownSpanishWordSet(): Set<string> {
  if (cachedSpanishWordSet) return cachedSpanishWordSet;
  const set = new Set<string>();
  const { list } = getDictionary();
  for (const entry of list) {
    for (const token of normalizeLoose(entry.es).split(/\s+/)) {
      if (token.length >= 1) set.add(token);
    }
  }
  const extraCommon = [
    'yo', 'tu', 'el', 'ella', 'nosotros', 'vosotros', 'ellos', 'ellas', 'usted',
    'me', 'te', 'se', 'le', 'les', 'lo', 'la', 'los', 'las', 'nos', 'os',
    'un', 'una', 'unos', 'unas', 'mi', 'mis', 'su', 'sus', 'del', 'al',
    'y', 'e', 'o', 'u', 'a', 'de', 'en', 'con', 'sin', 'por', 'para', 'que',
    'si', 'no', 'ni', 'ya', 'muy', 'mas', 'tan', 'bien', 'mal', 'aqui', 'alli',
    'claro', 'vale', 'genial', 'perfecto', 'estupendo', 'seguro', 'bueno', 'hola',
    'encantado', 'encantada', 'gracias', 'perdona', 'perdone', 'disculpa', 'porfa',
    'soy', 'eres', 'es', 'somos', 'son', 'estoy', 'estas', 'esta', 'estamos', 'estan',
    'tengo', 'tienes', 'tiene', 'tenemos', 'tienen', 'quiero', 'quieres', 'quiere', 'queremos',
    'puedo', 'puedes', 'puede', 'podemos', 'prefiero', 'prefieres', 'voy', 'vas', 'va', 'vamos',
    'vengo', 'vienes', 'viene', 'vivo', 'vives', 'vive', 'hablo', 'hablas', 'habla',
    'trabajo', 'estudio', 'busco', 'necesito', 'creo', 'pienso', 'parece', 'gusta', 'gustan',
    'gustaria', 'encanta', 'encantan', 'apetece', 'llamo', 'llamamos', 'como', 'bebo', 'tomo',
    'he', 'has', 'ha', 'hemos', 'han', 'fui', 'fuiste', 'fue', 'fuimos', 'era', 'iba',
    'hay', 'hace', 'hacer', 'ir', 'ver', 'dar', 'ser', 'estar', 'tener', 'saber', 'poder',
    'turco', 'turca', 'turquia', 'estambul', 'ankara', 'izmir', 'espana', 'malaga', 'madrid',
  ];
  for (const w of extraCommon) set.add(w);
  cachedSpanishWordSet = set;
  return set;
}

const TURKISH_ONLY_WORDS = new Set([
  'merhaba', 'selam', 'evet', 'hayir', 'tamam', 'tesekkurler', 'tesekkur',
  'bilmiyorum', 'guzel', 'iyiyim', 'nasilsin', 'naber', 'gunaydin', 'lutfen',
  'ozur', 'turkum', 'benim', 'senin', 'cok', 'var', 'yok', 'olur', 'peki',
  'istiyorum', 'gidiyorum', 'geliyorum', 'anlamadim', 'bilmem', 'evde', 'bugun',
  'yarin', 'kahve', 'yemek', 'su', 'bir', 've', 'ama', 'cunku', 'nerede', 'nasil',
]);

const STANDALONE_VALID_REPLIES = new Set([
  'hola', 'vale', 'claro', 'genial', 'perfecto', 'estupendo', 'gracias',
  'si', 'bueno', 'encantado', 'encantada', 'seguro', 'igualmente', 'fenomenal',
]);

const CONVERSATIONAL_ANCHORS = new Set([
  'hola', 'buenos', 'buenas', 'gracias', 'perdona', 'perdone', 'disculpa',
  'claro', 'vale', 'genial', 'perfecto', 'estupendo', 'si', 'no', 'bien',
  'soy', 'eres', 'es', 'somos', 'estoy', 'esta', 'estamos', 'tengo', 'tiene', 'tenemos',
  'quiero', 'queremos', 'puedo', 'podemos', 'prefiero', 'voy', 'vamos', 'vengo',
  'vivo', 'trabajo', 'estudio', 'hablo', 'busco', 'necesito', 'creo', 'pienso',
  'parece', 'gusta', 'gustan', 'gustaria', 'encanta', 'apetece', 'llamo',
  'como', 'bebo', 'tomo', 'pido', 'llevo', 'traigo', 'visito', 'conozco', 'recomiendas',
  'me', 'te', 'nos', 'mi', 'con', 'para', 'porque', 'por', 'de', 'en', 'un', 'una', 'el', 'la',
  'he', 'hemos', 'fui', 'fuimos', 'hay', 'hace', 'mucho', 'mucha', 'encantado', 'encantada',
]);

export interface ReplyCoherenceResult {
  valid: boolean;
  reason?: 'empty' | 'gibberish' | 'turkish' | 'incoherent';
  hintTr?: string;
}

/**
 * Validates whether a user's spoken or typed reply in Málaga Street Chat
 * is coherent, meaningful Spanish rather than gibberish, Turkish, or random noise.
 */
export function evaluateSpanishReplyCoherence(
  rawInput: string,
  contextPhrases: readonly string[],
  bestOptionSimilarityScore: number
): ReplyCoherenceResult {
  const cleaned = rawInput.trim();
  if (!cleaned) {
    return {
      valid: false,
      reason: 'empty',
      hintTr: 'Boş bir cevap gönderilemez; lütfen İspanyolca yanıtla.',
    };
  }

  // If it closely matches one of the natural Spanish options, accept immediately
  if (bestOptionSimilarityScore >= 50) {
    return { valid: true };
  }

  const normalized = normalizeLoose(cleaned);
  const tokens = normalized
    .split(/\s+/)
    .filter((t) => /^[a-z]+$/.test(t));

  if (tokens.length === 0) {
    return {
      valid: false,
      reason: 'gibberish',
      hintTr: 'Sadece sayı veya anlamsız karakter algılandı. İspanyolca bir cümle kurmayı dene!',
    };
  }

  // Detect obvious keyboard mash / repeated letter gibberish
  const gibberishPattern = /(.)\1{3,}|^(asdf|qwer|zxcv|hjkl|bla|blabla|hmm+|uh+|eh+|test|aaa+|xxx+)/i;
  if (tokens.some((t) => gibberishPattern.test(t))) {
    return {
      valid: false,
      reason: 'gibberish',
      hintTr: 'Anlamsız bir ifade algılandı. Aşağıdaki doğal İspanyolca cevaplardan ilham alabilirsin!',
    };
  }

  const knownSpanish = getKnownSpanishWordSet();
  const contextWords = new Set<string>();
  for (const phrase of contextPhrases) {
    for (const w of normalizeLoose(phrase).split(/\s+/)) {
      if (w.length >= 3) contextWords.add(w);
    }
  }

  let spanishCount = 0;
  let turkishCount = 0;
  let hasAnchor = false;

  for (const tok of tokens) {
    const isEs =
      knownSpanish.has(tok) ||
      contextWords.has(tok) ||
      (tok.length > 4 && tok.endsWith('es') && knownSpanish.has(tok.slice(0, -2))) ||
      (tok.length > 4 && tok.endsWith('s') && knownSpanish.has(tok.slice(0, -1)));

    if (isEs) {
      spanishCount += 1;
      if (CONVERSATIONAL_ANCHORS.has(tok) || contextWords.has(tok)) {
        hasAnchor = true;
      }
    } else if (TURKISH_ONLY_WORDS.has(tok)) {
      turkishCount += 1;
    }
  }

  // Reject Turkish-language replies politely
  if (turkishCount > 0 && spanishCount < 2) {
    return {
      valid: false,
      reason: 'turkish',
      hintTr: 'Türkçe konuşma algılandı — lütfen cevabını İspanyolca vermeyi dene!',
    };
  }

  // Reject repeated single word (e.g. "hola hola hola") or unclear 1-word non-greetings
  const uniqueTokens = new Set(tokens);
  if (tokens.length === 1 || uniqueTokens.size === 1) {
    if (tokens.length === 1 && STANDALONE_VALID_REPLIES.has(tokens[0])) {
      return { valid: true };
    }
    return {
      valid: false,
      reason: 'incoherent',
      hintTr: 'Cevap çok kısa veya belirsiz kaldı. En az 2-3 kelimelik anlaşılır bir İspanyolca cümle söylemeyi dene!',
    };
  }

  const spanishRatio = spanishCount / tokens.length;

  // Require at least 2 recognized Spanish words, >= 50% Spanish ratio, and a conversational/topic anchor
  if (spanishCount < 2 || spanishRatio < 0.5 || !hasAnchor) {
    return {
      valid: false,
      reason: 'incoherent',
      hintTr: 'Bu cevap İspanyolca sohbet akışına pek uymadı. İstersen aşağıdaki doğal kalıplardan birini okuyarak dene!',
    };
  }

  return { valid: true };
}
