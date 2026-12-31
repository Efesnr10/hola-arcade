import type { Level } from '../types/game';

export type MalagaCharacterId = 'sofia' | 'mateo' | 'carmen';

export interface MalagaCharacter {
  id: MalagaCharacterId;
  name: string;
  roleTr: string;
  locationTr: string;
  imagePath: string;
  bioTr: string;
}

export interface ConversationOption {
  id: string;
  es: string;
  tr: string;
  /** Warm natural reaction from the Málaga character before their next question */
  reactionEs: string;
  reactionTr: string;
}

export interface ConversationTurn {
  id: string;
  speakerEs: string;
  speakerTr: string;
  tipTr: string;
  options: ConversationOption[];
}

export interface ConversationScenario {
  id: string;
  level: Level;
  characterId: MalagaCharacterId;
  titleTr: string;
  locationTagTr: string;
  summaryTr: string;
  turns: ConversationTurn[];
  closingEs: string;
  closingTr: string;
}

export const MALAGA_CHARACTERS: Record<MalagaCharacterId, MalagaCharacter> = {
  sofia: {
    id: 'sofia',
    name: 'Sofía',
    roleTr: 'Málagalı Tasarımcı & Kahve Tutkunu',
    locationTr: 'Calle Marqués de Larios, Málaga',
    imagePath: 'images/malaga-sofia.jpg',
    bioTr: 'Calle Larios’ta yürüyüş yapmayı, sinemayı ve yeni insanlarla sohbet etmeyi çok sever.',
  },
  mateo: {
    id: 'mateo',
    name: 'Mateo',
    roleTr: 'Yerel Rehber & Tapas Gurmesi',
    locationTr: 'Eski Şehir Tapas Sokağı, Málaga',
    imagePath: 'images/malaga-mateo.jpg',
    bioTr: 'Málaga’nın en gizli tapas barlarını, tarihî sokaklarını ve gezi rotalarını bilir.',
  },
  carmen: {
    id: 'carmen',
    name: 'Carmen',
    roleTr: 'Atarazanas Meydanı Müdavimi & Yazar',
    locationTr: 'Mercado de Atarazanas, Málaga',
    imagePath: 'images/malaga-carmen.jpg',
    bioTr: 'Endülüs kültürü, taze pazar alışverişi ve günlük yaşam üzerine sıcak sohbetler açar.',
  },
};

export const CONVERSATION_SCENARIOS: ConversationScenario[] = [
  // ================= A1 SCENARIOS (4) =================
  {
    id: 'conv-a1-larios-cafe',
    level: 'A1',
    characterId: 'sofia',
    titleTr: 'Calle Larios’ta Kahve & Tanışma',
    locationTagTr: 'Calle Larios · Kafe',
    summaryTr: 'Sofía ile güneşli Calle Larios’ta tanış, nereden geldiğini söyle ve birlikte kahve seç.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola! Qué buen tiempo hace hoy en Málaga, ¿verdad? Me llamo Sofía, ¿y tú cómo te llamas?',
        speakerTr: 'Merhaba! Bugün Málaga’da hava ne güzel değil mi? Benim adım Sofía, senin adın ne?',
        tipTr: 'Kendini tanıtırken "Me llamo..." veya "Soy..." kalıbını kullanabilirsin.',
        options: [
          { id: 'o1', es: '¡Hola Sofía! Mucho gusto, soy estudiante de español.', tr: 'Merhaba Sofía! Memnun oldum, İspanyolca öğrencisiyim.', reactionEs: '¡Qué bien! Hablas muy claro.', reactionTr: 'Ne güzel! Çok anlaşılır konuşuyorsun.' },
          { id: 'o2', es: '¡Hola! Encantado de conocerte, me encanta Málaga.', tr: 'Merhaba! Tanıştığımıza memnun oldum, Málaga’ya bayıldım.', reactionEs: '¡Muchas gracias! Es una ciudad llena de luz.', reactionTr: 'Çok teşekkürler! Işık dolu bir şehirdir.' },
          { id: 'o3', es: '¡Buenos días! Estoy practicando español hoy.', tr: 'Günaydın! Bugün İspanyolca pratik yapıyorum.', reactionEs: '¡Genial! Pues hoy practicamos juntos.', reactionTr: 'Harika! O zaman bugün birlikte pratik yapalım.' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿De dónde eres y cuánto tiempo llevas aquí en la ciudad?',
        speakerTr: 'Nerelisin ve ne zamandır buradasın?',
        tipTr: 'Köken için "Soy de..." (Ser fiili) kullanılır.',
        options: [
          { id: 'o1', es: 'Soy de Turquía y estoy aquí de vacaciones.', tr: 'Türkiyeliyim ve burada tatildeyim.', reactionEs: '¡Qué maravilla! Turquía es un país precioso.', reactionTr: 'Ne harika! Türkiye çok güzel bir ülke.' },
          { id: 'o2', es: 'Vengo de Estambul, llegué ayer por la tarde.', tr: 'İstanbul’dan geliyorum, dün öğleden sonra vardım.', reactionEs: '¡Bienvenido entonces! Acabas de llegar.', reactionTr: 'O hâlde hoş geldin! Daha yeni gelmişsin.' },
          { id: 'o3', es: 'Soy de Turquía y quiero quedarme una semana.', tr: 'Türkiyeliyim ve bir hafta kalmak istiyorum.', reactionEs: 'Una semana es perfecta para disfrutar de la costa.', reactionTr: 'Sahilin tadını çıkarmak için bir hafta mükemmel.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Hay una cafetería estupenda justo aquí al lado. ¿Qué te gusta tomar por la mañana?',
        speakerTr: 'Hemen şurada şahane bir kafe var. Sabahları ne içmeyi seversin?',
        tipTr: '"Me gusta..." veya "Quiero..." ile sipariş tercihini söyle.',
        options: [
          { id: 'o1', es: 'Me gusta tomar un café con leche y una tostada.', tr: 'Bir sütlü kahve ve kızarmış ekmek almayı severim.', reactionEs: '¡Un desayuno clásico andaluz, qué rico!', reactionTr: 'Klasik bir Endülüs kahvaltısı, ne lezzetli!' },
          { id: 'o2', es: 'Prefiero un zumo de naranja natural, por favor.', tr: 'Taze portakal suyu tercih ederim lütfen.', reactionEs: 'Aquí las naranjas son dulcísimas.', reactionTr: 'Buradaki portakallar çok tatlıdır.' },
          { id: 'o3', es: 'Quiero probar unos churros con chocolate caliente.', tr: 'Sıcak çikolatalı churros denemek istiyorum.', reactionEs: '¡Buena elección! En Calle Larios los hacen increíbles.', reactionTr: 'Harika seçim! Calle Larios’ta muhteşem yapıyorlar.' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿Y qué planes tienes para esta tarde? ¿Vas a visitar la playa o el centro?',
        speakerTr: 'Peki bu öğleden sonra ne planın var? Plaja mı yoksa merkeze mi gideceksin?',
        tipTr: 'Yakın gelecek planları için "Voy a + mastar" kullan.',
        options: [
          { id: 'o1', es: 'Voy a caminar por la playa de la Malagueta.', tr: 'Malagueta plajında yürüyüş yapacağım.', reactionEs: 'El mar está supertranquilo hoy, ¡te va a encantar!', reactionTr: 'Deniz bugün çok sakin, bayılacaksın!' },
          { id: 'o2', es: 'Quiero visitar el Museo Picasso y pasear un poco.', tr: 'Picasso Müzesi’ni gezip biraz dolaşmak istiyorum.', reactionEs: 'Está muy cerca de aquí, a cinco minutos a pie.', reactionTr: 'Buraya çok yakın, yürüyerek beş dakika.' },
          { id: 'o3', es: 'Todavía no tengo plan, ¿qué me recomiendas tú?', tr: 'Henüz planım yok, sen bana ne önerirsin?', reactionEs: 'Te recomiendo subir a la Alcazaba al atardecer.', reactionTr: 'Gün batımında Alcazaba’ya çıkmanı öneririm.' },
        ],
      },
      {
        id: 't5',
        speakerEs: '¡Ha sido un placer charlar contigo! ¿Nos vemos otro día para practicar más?',
        speakerTr: 'Seninle sohbet etmek çok keyifliydi! Daha fazla pratik yapmak için başka bir gün görüşür müyüz?',
        tipTr: 'Vedalaşırken "¡Claro!" ve "¡Hasta pronto!" çok doğaldır.',
        options: [
          { id: 'o1', es: '¡Por supuesto, Sofía! Muchas gracias y hasta pronto.', tr: 'Elbette Sofía! Çok teşekkürler, yakında görüşürüz.', reactionEs: '¡Genial, que disfrutes muchísimo de Málaga!', reactionTr: 'Harika, Málaga’nın tadını doyasıya çıkar!' },
          { id: 'o2', es: '¡Sí, me encantaría! Que tengas un buen día.', tr: 'Evet, çok isterim! İyi günler dilerim.', reactionEs: '¡Igualmente, hasta luego!', reactionTr: 'Sana da, görüşürüz!' },
          { id: 'o3', es: '¡Claro que sí! Te mando un mensaje mañana.', tr: 'Tabii ki! Yarın sana mesaj atarım.', reactionEs: '¡Perfecto! Aquí te espero.', reactionTr: 'Mükemmel! Haberini bekliyorum.' },
        ],
      },
    ],
    closingEs: '¡Excelente charla en Calle Larios! Has hablado con mucha naturalidad.',
    closingTr: 'Calle Larios’ta harika bir sohbetti! Çok doğal konuştun.',
  },

  {
    id: 'conv-a1-oldtown-directions',
    level: 'A1',
    characterId: 'mateo',
    titleTr: 'Eski Şehirde Yol Tarifi & Tapas',
    locationTagTr: 'Eski Şehir · Sokak',
    summaryTr: 'Mateo ile dar Endülüs sokaklarında karşılaş, Alcazaba’ya yolu sor ve akşam yemeği önerisi al.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola amigo! Parece que miras el mapa, ¿buscas algún sitio en especial?',
        speakerTr: 'Selam dostum! Haritaya bakıyor gibisin, özel bir yer mi arıyorsun?',
        tipTr: '"Busco..." (arıyorum) doğrudan nesne alır.',
        options: [
          { id: 'o1', es: 'Sí, por favor. ¿Dónde está la Alcazaba?', tr: 'Evet lütfen. Alcazaba nerede?', reactionEs: '¡Muy fácil! Sigue todo recto por esta calle.', reactionTr: 'Çok kolay! Bu sokaktan dümdüz devam et.' },
          { id: 'o2', es: 'Hola, busco la plaza de la Constitución.', tr: 'Merhaba, Constitución Meydanı’nı arıyorum.', reactionEs: 'Está a dos minutos, justo a la izquierda.', reactionTr: 'İki dakika mesafede, hemen solda.' },
          { id: 'o3', es: 'Busco un buen bar de tapas cerca de aquí.', tr: 'Buralarda iyi bir tapas barı arıyorum.', reactionEs: '¡Has encontrado a la persona perfecta!', reactionTr: 'Tam doğru kişiyi buldun!' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Es tu primera vez en Andalucía o ya conoces otras ciudades de España?',
        speakerTr: 'Endülüs’e ilk gelişin mi yoksa İspanya’nın başka şehirlerini de biliyor musun?',
        tipTr: '"Es mi primera vez" (ilk seferim) kalıbı çok kullanışlıdır.',
        options: [
          { id: 'o1', es: 'Es mi primera vez en España y me encanta.', tr: 'İspanya’ya ilk gelişim ve bayıldım.', reactionEs: '¡Qué ilusión! Vas a enamorarte del sur.', reactionTr: 'Ne heyecan verici! Güneye âşık olacaksın.' },
          { id: 'o2', es: 'Ya conozco Madrid, pero Málaga es nueva para mí.', tr: 'Madrid’i biliyorum ama Málaga benim için yeni.', reactionEs: 'Aquí el ritmo es más tranquilo y tenemos mar.', reactionTr: 'Burada tempo daha sakin ve denizimiz var.' },
          { id: 'o3', es: 'También quiero visitar Granada y Sevilla.', tr: 'Granada ve Sevilla’yı da gezmek istiyorum.', reactionEs: 'Son dos joyas, están muy cerca en tren.', reactionTr: 'İkisi de mücevher gibi, trenle çok yakınlar.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Si tienes hambre ahora, aquí tenemos aceitunas y tortilla. ¿Qué comida española te gusta más?',
        speakerTr: 'Şu an acıktıysan burada zeytin ve tortilla var. En çok hangi İspanyol yemeğini seversin?',
        tipTr: 'Yiyecek tercihi için "Me gusta mucho..." veya "Prefiero..." kullan.',
        options: [
          { id: 'o1', es: 'Me gusta mucho la paella y el gazpacho.', tr: 'Paellayı ve gazpachoyu çok seviyorum.', reactionEs: 'En días de sol el gazpacho frío es lo mejor.', reactionTr: 'Güneşli günlerde soğuk gazpacho en iyisidir.' },
          { id: 'o2', es: 'Quiero probar las croquetas y las patatas bravas.', tr: 'Kroketleri ve patatas bravası denemek istiyorum.', reactionEs: 'Las croquetas caseras de esta calle son famosas.', reactionTr: 'Bu sokağın ev yapımı kroketleri meşhurdur.' },
          { id: 'o3', es: 'Me encanta el pescado fresco con limón.', tr: 'Limonlu taze balığa bayılırım.', reactionEs: 'Entonces tienes que ir a los chiringuitos de la playa.', reactionTr: 'Öyleyse sahildeki balık restoranlarına gitmelisin.' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿A qué hora sueles cenar normalmente en tu país?',
        speakerTr: 'Ülkende normalde akşam yemeğini saat kaçta yersin?',
        tipTr: 'Saat söylerken "a las + sayı" kullanılır.',
        options: [
          { id: 'o1', es: 'Normalmente ceno a las ocho de la noche.', tr: 'Normalde akşam saat sekizde yemek yerim.', reactionEs: 'Aquí en España cenamos un poco más tarde, sobre las nueve o diez.', reactionTr: 'Burada İspanya’da biraz daha geç, dokuz-on gibi yeriz.' },
          { id: 'o2', es: 'Ceno temprano, a las siete y media.', tr: 'Erken yerim, yedi buçukta.', reactionEs: '¡Qué sano! Aquí a esa hora todavía estamos tomando café.', reactionTr: 'Ne sağlıklı! Biz o saatte hâlâ kahve içiyoruz.' },
          { id: 'o3', es: 'Los fines de semana ceno tarde, a las nueve.', tr: 'Hafta sonları geç yerim, saat dokuzda.', reactionEs: '¡Entonces te adaptas rápido al horario malagueño!', reactionTr: 'O hâlde Málaga saatlerine çabuk alışırsın!' },
        ],
      },
      {
        id: 't5',
        speakerEs: '¡Buen paseo por el casco antiguo! ¿Necesitas algo más antes de irte?',
        speakerTr: 'Eski şehirde iyi yürüyüşler! Gitmeden önce başka bir şeye ihtiyacın var mı?',
        tipTr: '"Muchas gracias por tu ayuda" (yardımın için çok teşekkürler).',
        options: [
          { id: 'o1', es: 'No, todo está muy claro. ¡Muchas gracias, Mateo!', tr: 'Hayır, her şey çok net. Çok teşekkürler Mateo!', reactionEs: '¡De nada! ¡Disfruta de la tarde!', reactionTr: 'Rica ederim! Akşamüstünün tadını çıkar!' },
          { id: 'o2', es: 'Gracias por tus consejos, eres muy amable.', tr: 'Tavsiyelerin için teşekkürler, çok naziksin.', reactionEs: '¡Para eso estamos! ¡Hasta la próxima!', reactionTr: 'Ne demek! Bir dahaki sefere görüşürüz!' },
          { id: 'o3', es: '¿A qué hora cierra la Alcazaba hoy?', tr: 'Alcazaba bugün saat kaçta kapanıyor?', reactionEs: 'Cierra a las ocho, así que tienes tiempo de sobra.', reactionTr: 'Saat sekizde kapanıyor, bol bol vaktin var.' },
        ],
      },
    ],
    closingEs: '¡Bravo! Ya te mueves por el centro de Málaga como un local.',
    closingTr: 'Harika! Artık Málaga merkezinde bir yerli gibi dolaşıyorsun.',
  },

  {
    id: 'conv-a1-atarazanas-market',
    level: 'A1',
    characterId: 'carmen',
    titleTr: 'Atarazanas Pazarında Meyve Alışverişi',
    locationTagTr: 'Mercado de Atarazanas',
    summaryTr: 'Carmen ile tarihî Atarazanas pazarı önünde taze meyve, fiyatlar ve akşam yemeği üzerine sohbet et.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Buenos días! Este es el Mercado de Atarazanas, el corazón de Málaga. ¿Vienes a comprar fruta fresca?',
        speakerTr: 'Günaydın! Burası Málaga’nın kalbi Atarazanas Pazarı. Taze meyve almaya mı geldin?',
        tipTr: '"Sí, quiero comprar..." ile cevap verebilirsin.',
        options: [
          { id: 'o1', es: 'Sí, quiero comprar naranjas y fresas frescas.', tr: 'Evet, taze portakal ve çilek almak istiyorum.', reactionEs: '¡Qué buena idea! Ahora las fresas huelen de maravilla.', reactionTr: 'Ne güzel fikir! Şu an çilekler harika kokuyor.' },
          { id: 'o2', es: 'Solo miro el edificio, las vidrieras son preciosas.', tr: 'Sadece binaya bakıyorum, vitraylar çok güzel.', reactionEs: 'Es un mercado histórico con más de cien años.', reactionTr: 'Yüz yıldan eski tarihî bir pazar burası.' },
          { id: 'o3', es: 'Busco un poco de queso y pan para el desayuno.', tr: 'Kahvaltı için biraz peynir ve ekmek arıyorum.', reactionEs: 'Dentro hay un puesto de queso artesanal buenísimo.', reactionTr: 'İçeride şahane bir el yapımı peynir tezgâhı var.' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Te gusta cocinar en casa o prefieres comer en restaurantes?',
        speakerTr: 'Evde yemek pişirmeyi mi seversin yoksa restoranlarda yemeyi mi tercih edersin?',
        tipTr: '"Me gusta cocinar..." veya "Prefiero comer..." kullan.',
        options: [
          { id: 'o1', es: 'Me gusta cocinar en casa con ingredientes frescos.', tr: 'Evde taze malzemelerle yemek pişirmeyi severim.', reactionEs: 'Entonces este mercado te va a parecer el paraíso.', reactionTr: 'O zaman bu pazar sana cennet gibi gelecek.' },
          { id: 'o2', es: 'Cuando viajo, prefiero probar restaurantes locales.', tr: 'Seyahat ederken yerel restoranları denemeyi tercih ederim.', reactionEs: '¡Claro! Dentro del mercado también sirven tapas recién hechas.', reactionTr: 'Tabii! Pazarın içinde de taze yapılmış tapas servis ediyorlar.' },
          { id: 'o3', es: 'Un poco de todo, depende del día.', tr: 'Her ikisinden biraz, gününe göre değişir.', reactionEs: '¡Equilibrio perfecto! Así nunca te aburres.', reactionTr: 'Mükemmel denge! Böylece hiç sıkılmazsın.' },
        ],
      },
      {
        id: 't3',
        speakerEs: '¿Cuánto cuesta normalmente un kilo de fruta en tu barrio?',
        speakerTr: 'Senin mahallende bir kilo meyve normalde ne kadar tutar?',
        tipTr: '"Cuesta..." (tekil) veya "Es barato / caro" kullan.',
        options: [
          { id: 'o1', es: 'En mi barrio la fruta de temporada es bastante barata.', tr: 'Benim mahallemde mevsim meyvesi epey ucuz.', reactionEs: 'Aquí también conviene comprar siempre fruta de temporada.', reactionTr: 'Burada da her zaman mevsim meyvesi almak en iyisi.' },
          { id: 'o2', es: 'Cuesta unos dos o tres euros el kilo.', tr: 'Kilosu yaklaşık iki-üç euro tutuyor.', reactionEs: '¡Más o menos igual que aquí en Málaga!', reactionTr: 'Aşağı yukarı burada Málaga’dakiyle aynı!' },
          { id: 'o3', es: 'No sé exactamente, pero compro en el mercado local.', tr: 'Tam bilmiyorum ama yerel pazardan alıyorum.', reactionEs: 'El mercado local siempre tiene mejor sabor.', reactionTr: 'Yerel pazarın tadı her zaman daha güzeldir.' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿Tomas un zumo conmigo antes de seguir tu paseo?',
        speakerTr: 'Gezine devam etmeden önce benimle bir meyve suyu içer misin?',
        tipTr: '"¡Sí, con mucho gusto!" (Evet, büyük memnuniyetle!).',
        options: [
          { id: 'o1', es: '¡Sí, con mucho gusto! Me apetece uno de mango.', tr: 'Evet, büyük zevkle! Canım bir mango suyu istiyor.', reactionEs: '¡Los mangos de la Axarquía malagueña son únicos!', reactionTr: 'Málaga Axarquía bölgesinin mangoları eşsizdir!' },
          { id: 'o2', es: '¡Claro! Uno de naranja natural, por favor.', tr: 'Tabii! Bir taze portakal suyu lütfen.', reactionEs: '¡Marchando dos zumos bien fríos!', reactionTr: 'İki buz gibi meyve suyu hemen geliyor!' },
          { id: 'o3', es: 'Gracias Carmen, eres muy generosa.', tr: 'Teşekkürler Carmen, çok cömertsin.', reactionEs: '¡Un placer! Así practicas un poquito más.', reactionTr: 'Ne demek! Böylece biraz daha pratik yaparsın.' },
        ],
      },
    ],
    closingEs: '¡Qué compra tan buena en Atarazanas! Tu español suena muy amable.',
    closingTr: 'Atarazanas’ta harika bir alışveriş sohbetiydi! İspanyolcan çok kibar duyuluyor.',
  },

  {
    id: 'conv-a1-hobbies-beach',
    level: 'A1',
    characterId: 'sofia',
    titleTr: 'Güneşli Meydanda Hobiler & Müzik',
    locationTagTr: 'Calle Larios · Öğleden Sonra',
    summaryTr: 'Sofía ile boş zaman aktiviteleri, sevdiğin müzikler ve hafta sonu rutinin hakkında sohbet et.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola de nuevo! ¿Qué te gusta hacer en tu tiempo libre los fines de semana?',
        speakerTr: 'Tekrar merhaba! Hafta sonları boş zamanında ne yapmayı seversin?',
        tipTr: '"Me gusta + mastar" ile hobilerini sırala.',
        options: [
          { id: 'o1', es: 'Me gusta caminar, leer libros y escuchar música.', tr: 'Yürümeyi, kitap okumayı ve müzik dinlemeyi severim.', reactionEs: '¡Qué planes tan relajantes! A mí también me encanta leer.', reactionTr: 'Ne dinlendirici planlar! Ben de okumaya bayılırım.' },
          { id: 'o2', es: 'Hago deporte y quedo con mis amigos.', tr: 'Spor yaparım ve arkadaşlarımla buluşurum.', reactionEs: '¡Qué energía! Aquí mucha gente corre por la playa.', reactionTr: 'Ne enerji! Burada pek çok kişi sahilde koşuyor.' },
          { id: 'o3', es: 'Veo películas y practico idiomas nuevos.', tr: 'Film izler ve yeni diller pratik ederim.', reactionEs: '¡Ver cine en español ayuda muchísimo!', reactionTr: 'İspanyolca film izlemek çok fayda sağlar!' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Escuchas canciones en español para aprender palabras nuevas?',
        speakerTr: 'Yeni kelimeler öğrenmek için İspanyolca şarkılar dinliyor musun?',
        tipTr: '"Sí, escucho..." veya "A veces..." (bazen) kullanabilirsin.',
        options: [
          { id: 'o1', es: 'Sí, escucho pop español todos los días.', tr: 'Evet, her gün İspanyolca pop dinliyorum.', reactionEs: '¡Qué bien! Así el oído se acostumbra rápido.', reactionTr: 'Ne iyi! Böylece kulak çabucak alışıyor.' },
          { id: 'o2', es: 'Me encanta el sonido de la guitarra flamenca.', tr: 'Flamenko gitarının sesine bayılıyorum.', reactionEs: 'En Málaga tenemos guitarristas con muchísimo arte.', reactionTr: 'Málaga’da çok yetenekli gitaristlerimiz var.' },
          { id: 'o3', es: 'A veces, cuando camino hacia el trabajo.', tr: 'Bazen, işe doğru yürürken.', reactionEs: 'Es la mejor manera de empezar el día con ritmo.', reactionTr: 'Güne ritimle başlamanın en güzel yolu.' },
        ],
      },
      {
        id: 't3',
        speakerEs: '¿Practicas algún deporte o prefieres pasear tranquilo?',
        speakerTr: 'Herhangi bir spor yapıyor musun yoksa sakin yürüyüşleri mi tercih edersin?',
        tipTr: '"Prefiero..." veya "Juego al..." kalıbını seç.',
        options: [
          { id: 'o1', es: 'Prefiero nadar en el mar y caminar al sol.', tr: 'Denizde yüzmeyi ve güneşte yürümeyi tercih ederim.', reactionEs: '¡El clima de Málaga está hecho para ti!', reactionTr: 'Málaga iklimi tam sana göreymiş!' },
          { id: 'o2', es: 'Juego al fútbol con mis amigos cada semana.', tr: 'Her hafta arkadaşlarımla futbol oynarım.', reactionEs: 'Aquí el fútbol también se vive con mucha pasión.', reactionTr: 'Burada da futbol büyük tutkuyla yaşanır.' },
          { id: 'o3', es: 'Voy al gimnasio tres veces por semana.', tr: 'Haftada üç kez spor salonuna giderim.', reactionEs: '¡Qué disciplina tan admirable!', reactionTr: 'Ne takdire şayan bir disiplin!' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¡Muy bien! Antes de irnos, ¿cuál es tu palabra favorita en español hasta ahora?',
        speakerTr: 'Çok güzel! Ayrılmadan önce şu ana kadar en sevdiğin İspanyolca kelime hangisi?',
        tipTr: '"Mi palabra favorita es..." kalıbını kullan.',
        options: [
          { id: 'o1', es: 'Mi palabra favorita es «sobremesa», suena preciosa.', tr: 'En sevdiğim kelime "sobremesa", kulağa çok hoş geliyor.', reactionEs: '¡Qué bonita elección! Resume nuestra cultura.', reactionTr: 'Ne güzel seçim! Kültürümüzü özetliyor.' },
          { id: 'o2', es: 'Me encanta la palabra «mariposa» y «amanecer».', tr: '"Mariposa" (kelebek) ve "amanecer" (gün doğumu) kelimelerine bayılıyorum.', reactionEs: '¡Tienen una música especial al pronunciarlas!', reactionTr: 'Telaffuz ederken özel bir müzikleri var!' },
          { id: 'o3', es: 'Me gusta «vale», porque sirve para todo.', tr: '"Vale" kelimesini seviyorum çünkü her şeye yarıyor.', reactionEs: '¡Jaja, totalmente cierto! ¡Vale, hasta pronto!', reactionTr: 'Haha, kesinlikle doğru! Tamam, yakında görüşürüz!' },
        ],
      },
    ],
    closingEs: '¡Fantástico! Ya mantienes conversaciones diarias con soltura.',
    closingTr: 'Harika! Artık günlük sohbetleri akıcı biçimde sürdürüyorsun.',
  },

  // ================= A2 SCENARIOS (4) =================
  {
    id: 'conv-a2-tapas-evening',
    level: 'A2',
    characterId: 'mateo',
    titleTr: 'Tapas Barında Akşam Planı',
    locationTagTr: 'Eski Şehir · Tapas Terası',
    summaryTr: 'Mateo ile akşam yemeği için yer seç, alerji/tercih belirt ve günün nasıl geçtiğini anlat.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Buenas tardes! Qué alegría verte por aquí. ¿Qué tal ha ido tu día por Málaga?',
        speakerTr: 'İyi akşamlar! Seni buralarda görmek ne güzel. Málaga’da günün nasıl geçti?',
        tipTr: 'Bugün için İspanya’da Pretérito Perfecto ("ha sido / he visitado") kullanılır.',
        options: [
          { id: 'o1', es: 'Ha sido genial, he caminado mucho por el puerto.', tr: 'Harikaydı, limanda çok yürüdüm.', reactionEs: 'El Muelle Uno al atardecer es una pasada.', reactionTr: 'Gün batımında Muelle Uno (liman) şahanedir.' },
          { id: 'o2', es: 'Estoy un poco cansado, pero lo he pasado fenomenal.', tr: 'Biraz yorgunum ama müthiş vakit geçirdim.', reactionEs: 'Nada mejor que unas tapas para recuperar fuerzas.', reactionTr: 'Güç toplamak için biraz tapastan iyisi yok.' },
          { id: 'o3', es: 'He visitado dos museos y luego he tomado un helado.', tr: 'İki müze gezdim ve sonra dondurma yedim.', reactionEs: '¡Qué día tan completo y cultural!', reactionTr: 'Ne dolu dolu ve kültürel bir gün!' },
        ],
      },
      {
        id: 't2',
        speakerEs: 'Tenemos mesa libre en la terraza. ¿Pedimos varias raciones para compartir o platos individuales?',
        speakerTr: 'Terasta boş masamız var. Paylaşmak için birkaç porsiyon mu söyleyelim yoksa tek tek tabak mı?',
        tipTr: '"Prefiero..." veya "¿Por qué no...?" öneri kalıbını kullan.',
        options: [
          { id: 'o1', es: '¿Por qué no pedimos tres tapas diferentes para compartir?', tr: 'Paylaşmak için neden üç farklı tapas söylemiyoruz?', reactionEs: '¡Me parece una idea estupenda! Así probamos más sabores.', reactionTr: 'Şahane fikir! Böylece daha çok tat deneriz.' },
          { id: 'o2', es: 'Prefiero compartir, me encantaría probar el ajoblanco malagueño.', tr: 'Paylaşmayı tercih ederim, Málaga’nın ajoblanco çorbasını denemeye bayılırım.', reactionEs: '¡Qué buen gusto! Es una sopa fría de almendras riquísima.', reactionTr: 'Ne güzel zevk! Çok lezzetli soğuk bir badem çorbasıdır.' },
          { id: 'o3', es: 'Me da igual, confío totalmente en tu recomendación.', tr: 'Fark etmez, senin tavsiyene tamamen güveniyorum.', reactionEs: 'Entonces pido boquerones fritos y ensaladilla rusa.', reactionTr: 'O zaman kızarmış hamsi ve Rus salatası söylüyorum.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Por cierto, ¿tienes alguna alergia o hay algo que no comas?',
        speakerTr: 'Bu arada herhangi bir alerjin ya da yemediğin bir şey var mı?',
        tipTr: '"No tengo alergias" veya "Prefiero evitar..." kullanabilirsin.',
        options: [
          { id: 'o1', es: 'No tengo ninguna alergia, como prácticamente de todo.', tr: 'Hiçbir alerjim yok, neredeyse her şeyi yerim.', reactionEs: '¡Genial! Eso hace elegir mucho más fácil.', reactionTr: 'Harika! Bu seçmeyi çok kolaylaştırıyor.' },
          { id: 'o2', es: 'Prefiero platos sin carne, pero me encanta el pescado.', tr: 'Etsiz yemekleri tercih ederim ama balığa bayılırım.', reactionEs: 'Perfecto, aquí en la costa el pescado es el rey.', reactionTr: 'Mükemmel, burada sahilde balık kraldır.' },
          { id: 'o3', es: 'No me gusta la comida muy picante, mejor algo suave.', tr: 'Çok acı yemek sevmem, daha yumuşak bir şey olsun.', reactionEs: 'Tranquilo, la cocina andaluza casi nunca pica.', reactionTr: 'Rahat ol, Endülüs mutfağı neredeyse hiç acı olmaz.' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿Y qué te ha parecido la gente de aquí hasta ahora?',
        speakerTr: 'Peki şu ana kadar buranın insanlarını nasıl buldun?',
        tipTr: '"Me parece que..." (Bana öyle geliyor ki...) kalıbı çok doğaldır.',
        options: [
          { id: 'o1', es: 'Todos han sido muy abiertos y pacientes con mi español.', tr: 'Herkes İspanyolcama karşı çok sıcakkanlı ve sabırlıydı.', reactionEs: 'Aquí nos encanta cuando alguien intenta hablar nuestro idioma.', reactionTr: 'Burada birinin dilimizi konuşmaya çalışmasına bayılırız.' },
          { id: 'o2', es: 'Hablan un poco rápido, pero siempre sonríen y ayudan.', tr: 'Biraz hızlı konuşuyorlar ama hep gülümseyip yardım ediyorlar.', reactionEs: '¡Jaja, el acento andaluz es rápido, pero con cariño se entiende!', reactionTr: 'Haha, Endülüs aksanı hızlıdır ama samimiyetle anlaşılır!' },
          { id: 'o3', es: 'El ambiente en las calles es superalegre y acogedor.', tr: 'Sokaklardaki atmosfer aşırı neşeli ve samimi.', reactionEs: '¡Brindemos por eso y por una gran noche!', reactionTr: 'Bunun ve harika bir akşamın şerefine!' },
        ],
      },
      {
        id: 't5',
        speakerEs: 'Al terminar la cena, ¿pagamos a medias o prefieres que pida la cuenta ya?',
        speakerTr: 'Yemek bitince yarı yarıya mı ödeyelim yoksa hesabı şimdi isteyeyim mi?',
        tipTr: '"Pagar a medias" (hesabı yarı yarıya bölüşmek) çok yaygın bir ifadedir.',
        options: [
          { id: 'o1', es: 'Pagamos a medias, por supuesto. ¿Aceptan tarjeta aquí?', tr: 'Yarı yarıya ödeyelim elbette. Burada kart geçiyor mu?', reactionEs: 'Sí, se puede pagar con tarjeta sin ningún problema.', reactionTr: 'Evet, sorunsuz kartla ödenebiliyor.' },
          { id: 'o2', es: 'Primero tomemos un café y luego pedimos la cuenta.', tr: 'Önce bir kahve içelim, sonra hesabı isteriz.', reactionEs: '¡Esa es la verdadera sobremesa española!', reactionTr: 'İşte gerçek İspanyol yemek sonrası sohbeti bu!' },
          { id: 'o3', es: 'Hoy invito yo como agradecimiento por el recorrido.', tr: 'Gezi için teşekkür olarak bugün benden olsun.', reactionEs: '¡Qué detalle tan bonito, muchísimas gracias!', reactionTr: 'Ne zarif bir jest, çok teşekkür ederim!' },
        ],
      },
    ],
    closingEs: '¡Qué cena más agradable! Te defiendes genial en situaciones reales.',
    closingTr: 'Ne keyifli bir akşam yemeğiydi! Gerçek durumlarda harika idare ediyorsun.',
  },

  {
    id: 'conv-a2-weekend-trip',
    level: 'A2',
    characterId: 'sofia',
    titleTr: 'Hafta Sonu Ronda & Nerja Gezi Planı',
    locationTagTr: 'Calle Larios · Gezi Sohbeti',
    summaryTr: 'Sofía ile geçen hafta sonunu konuş ve birlikte Ronda veya Nerja’ya günübirlik gezi planla.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola! ¿Qué hiciste el fin de semana pasado? ¿Fuiste a algún pueblo cercano?',
        speakerTr: 'Selam! Geçen hafta sonu ne yaptın? Yakındaki bir kasabaya gittin mi?',
        tipTr: 'Geçen hafta sonu için Pretérito Indefinido ("fui", "hice", "visité") kullanılır.',
        options: [
          { id: 'o1', es: 'El sábado fui a Nerja y vi el Balcón de Europa.', tr: 'Cumartesi Nerja’ya gittim ve Avrupa Balkonu’nu gördüm.', reactionEs: '¡Qué vistas tiene ese mirador! ¿Te bañaste en la cala?', reactionTr: 'O seyir terasının ne manzarası var! Koyda yüzdün mü?' },
          { id: 'o2', es: 'Me quedé en Málaga descansando y leyendo en la terraza.', tr: 'Málaga’da kalıp terasta dinlendim ve kitap okudum.', reactionEs: 'A veces un fin de semana tranquilo es necesario.', reactionTr: 'Bazen sakin bir hafta sonu şarttır.' },
          { id: 'o3', es: 'Hice una excursión a Ronda y crucé el Puente Nuevo.', tr: 'Ronda’ya bir gezi yaptım ve Yeni Köprü’yü geçtim.', reactionEs: '¡Ronda parece sacada de una postal!', reactionTr: 'Ronda kartpostaldan fırlamış gibidir!' },
        ],
      },
      {
        id: 't2',
        speakerEs: 'Este domingo quiero hacer otra escapada. ¿Prefieres ir en tren o alquilar un coche?',
        speakerTr: 'Bu pazar başka bir kaçamak yapmak istiyorum. Trenle gitmeyi mi yoksa araba kiralamayı mı tercih edersin?',
        tipTr: 'Ulaşım araçlarında "en tren / en coche / en autobús" kullanılır.',
        options: [
          { id: 'o1', es: 'Prefiero ir en tren porque es cómodo y relajante.', tr: 'Rahat ve dinlendirici olduğu için trenle gitmeyi tercih ederim.', reactionEs: 'Además, el tren sale puntual desde la estación María Zambrano.', reactionTr: 'Üstelik tren María Zambrano istasyonundan tam vaktinde kalkıyor.' },
          { id: 'o2', es: 'Si alquilamos un coche, podemos parar en los pueblos blancos.', tr: 'Araba kiralarsak beyaz Endülüs köylerinde durabiliriz.', reactionEs: '¡Buena idea! Frigiliana tiene calles llenas de flores.', reactionTr: 'Harika fikir! Frigiliana çiçek dolu sokaklara sahip.' },
          { id: 'o3', es: 'El autobús también sale barato y llega muy rápido.', tr: 'Otobüs de ucuz oluyor ve çok hızlı varıyor.', reactionEs: 'Cierto, y nos deja justo en el centro del pueblo.', reactionTr: 'Doğru, bizi tam kasaba merkezinde bırakıyor.' },
        ],
      },
      {
        id: 't3',
        speakerEs: '¿A qué hora te viene bien quedar el domingo? ¿Te importa madrugar un poco?',
        speakerTr: 'Pazar günü saat kaçta buluşmak sana uyar? Biraz erken kalkmak sorun olur mu?',
        tipTr: '"Me viene bien..." (bana uyar) çok doğal bir A2 ifadesidir.',
        options: [
          { id: 'o1', es: 'No me importa madrugar, a las ocho y media me viene bien.', tr: 'Erken kalkmak sorun değil, sekiz buçuk bana uyar.', reactionEs: '¡Perfecto! Así evitamos el calor del mediodía.', reactionTr: 'Mükemmel! Böylece öğle sıcağından kurtuluruz.' },
          { id: 'o2', es: 'Prefiero salir sobre las diez para desayunar con calma.', tr: 'Sakin sakin kahvaltı yapmak için on gibi çıkmayı tercih ederim.', reactionEs: 'Vale, a las diez quedamos en la puerta de la estación.', reactionTr: 'Tamam, onda istasyonun kapısında buluşalım.' },
          { id: 'o3', es: 'Me adapto a tu horario, dime tú qué prefieres.', tr: 'Senin programına uyarım, sen ne tercih edersen söyle.', reactionEs: 'Quedemos a las nueve, ¡ni muy pronto ni muy tarde!', reactionTr: 'Dokuzda buluşalım, ne çok erken ne çok geç!' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿Qué debería llevar en la mochila además de agua y gafas de sol?',
        speakerTr: 'Su ve güneş gözlüğü dışında sırt çantama ne almalıyım?',
        tipTr: '"Tienes que llevar..." veya "No olvides..." kullan.',
        options: [
          { id: 'o1', es: 'No olvides llevar calzado cómodo y crema solar.', tr: 'Rahat ayakkabı ve güneş kremi almayı unutma.', reactionEs: '¡Tienes toda la razón! El sol andaluz pega fuerte.', reactionTr: 'Çok haklısın! Endülüs güneşi kuvvetli vurur.' },
          { id: 'o2', es: 'Lleva una chaqueta ligera por si refresca por la tarde.', tr: 'Akşamüstü serinlerse diye ince bir ceket al.', reactionEs: 'Muy práctico, sobre todo si subimos a la montaña.', reactionTr: 'Çok pratik, özellikle dağa çıkarsak.' },
          { id: 'o3', es: '¡Y una batería externa para hacer muchas fotos!', tr: 'Ve bol bol fotoğraf çekmek için bir powerbank!', reactionEs: '¡Imprescindible! ¡Nos va a salir un domingo inolvidable!', reactionTr: 'Olmazsa olmaz! Unutulmaz bir pazar olacak!' },
        ],
      },
    ],
    closingEs: '¡Planazo cerrado! Dominas las conversaciones de viaje y tiempo libre.',
    closingTr: 'Müthiş plan hazır! Seyahat ve boş zaman sohbetlerine hâkimsin.',
  },

  {
    id: 'conv-a2-neighborhood-life',
    level: 'A2',
    characterId: 'carmen',
    titleTr: 'Málaga’da Mahalle & Günlük Rutin',
    locationTagTr: 'Atarazanas Meydanı · Komşuluk',
    summaryTr: 'Carmen ile günlük düzenin, ev arama deneyimleri ve mahalle yaşamı üzerine sohbet et.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola! Te veo muy cómodo por el barrio. ¿Cómo es un día normal en tu vida?',
        speakerTr: 'Merhaba! Mahallede çok rahat görünüyorsun. Hayatında normal bir gün nasıl geçer?',
        tipTr: 'Rutinleri "Normalmente..." ve "Luego..." ile bağla.',
        options: [
          { id: 'o1', es: 'Trabajo por la mañana y por la tarde estudio español.', tr: 'Sabahları çalışırım, öğleden sonra İspanyolca çalışırım.', reactionEs: '¡Qué rutina tan equilibrada y productiva!', reactionTr: 'Ne dengeli ve verimli bir rutin!' },
          { id: 'o2', es: 'Me levanto temprano, hago café y salgo a caminar.', tr: 'Erken kalkarım, kahve yaparım ve yürüyüşe çıkarım.', reactionEs: 'Empezar el día caminando despeja mucho la mente.', reactionTr: 'Güne yürüyerek başlamak zihni çok açar.' },
          { id: 'o3', es: 'Cada día es distinto, pero nunca falto a mi paseo.', tr: 'Her gün farklı ama yürüyüşümü hiç aksatmam.', reactionEs: 'Aquí pasear es casi una filosofía de vida.', reactionTr: 'Burada yürüyüş yapmak neredeyse bir yaşam felsefesidir.' },
        ],
      },
      {
        id: 't2',
        speakerEs: 'Antes de vivir donde estás ahora, ¿vivías en una ciudad grande o pequeña?',
        speakerTr: 'Şu an yaşadığın yerden önce büyük bir şehirde mi yoksa küçük bir şehirde mi yaşıyordun?',
        tipTr: 'Geçmişteki durumlar için Imperfecto ("vivía", "había", "era") kullanılır.',
        options: [
          { id: 'o1', es: 'Antes vivía en una ciudad enorme con mucho tráfico.', tr: 'Eskiden çok trafikli dev bir şehirde yaşardım.', reactionEs: 'Entonces notarás enseguida lo cómodo que es caminar aquí.', reactionTr: 'O zaman burada yürümenin rahatlığını hemen fark edersin.' },
          { id: 'o2', es: 'Crecí en una ciudad costera muy parecida a Málaga.', tr: 'Málaga’ya çok benzeyen bir sahil şehrinde büyüdüm.', reactionEs: '¡Por eso te sientes tan a gusto junto al Mediterráneo!', reactionTr: 'Akdeniz kıyısında bu kadar rahat hissetmen bundan!' },
          { id: 'o3', es: 'Vivía en un barrio tranquilo pero lejos del centro.', tr: 'Sakin ama merkeze uzak bir mahallede yaşardım.', reactionEs: 'Estar bien comunicado ahorra muchísimo tiempo.', reactionTr: 'Ulaşımın iyi olması çok zaman kazandırır.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Si tuvieras que elegir piso en Málaga, ¿qué sería lo más importante para ti?',
        speakerTr: 'Málaga’da daire seçmen gerekse senin için en önemli şey ne olurdu?',
        tipTr: '"Lo más importante para mí es..." kalıbını kullan.',
        options: [
          { id: 'o1', es: 'Lo más importante es que tenga mucha luz natural y balcón.', tr: 'En önemlisi bol doğal ışık ve balkonunun olması.', reactionEs: 'Con trescientos días de sol al año, un balcón es oro.', reactionTr: 'Yılda üç yüz güneşli günle balkon altın değerindedir.' },
          { id: 'o2', es: 'Busco una zona tranquila y cerca del transporte público.', tr: 'Sakin ve toplu taşımaya yakın bir bölge ararım.', reactionEs: 'El Soho o Pedregalejo te encantarían.', reactionTr: 'Soho veya Pedregalejo semtlerine bayılırsın.' },
          { id: 'o3', es: 'Que el alquiler sea razonable y el barrio seguro.', tr: 'Kiranın makul ve mahallenin güvenli olması.', reactionEs: 'Es lo más sensato, conviene comparar varias zonas.', reactionTr: 'En mantıklısı, birkaç bölgeyi kıyaslamak iyi olur.' },
        ],
      },
      {
        id: 't4',
        speakerEs: '¿Has hecho ya amigos nuevos o te has apuntado a alguna actividad en la ciudad?',
        speakerTr: 'Şehirde yeni arkadaşlar edindin mi ya da bir etkinliğe katıldın mı?',
        tipTr: '"He conocido..." veya "Quiero apuntarme a..." kullan.',
        options: [
          { id: 'o1', es: 'He conocido a gente muy simpática en un intercambio de idiomas.', tr: 'Bir dil takası buluşmasında çok cana yakın insanlarla tanıştım.', reactionEs: '¡Qué gran idea para practicar y hacer amigos a la vez!', reactionTr: 'Hem pratik yapmak hem arkadaş edinmek için harika fikir!' },
          { id: 'o2', es: 'Todavía no, pero quiero apuntarme a un club de lectura.', tr: 'Henüz değil ama bir okuma kulübüne yazılmak istiyorum.', reactionEs: 'En la librería de la plaza se reúnen todos los jueves.', reactionTr: 'Meydandaki kitapçıda her perşembe toplanıyorlar.' },
          { id: 'o3', es: 'Me llevo muy bien con mis vecinos, siempre charlamos.', tr: 'Komşularımla çok iyi anlaşıyorum, hep sohbet ederiz.', reactionEs: 'Tener buenos vecinos hace la vida mucho más feliz.', reactionTr: 'İyi komşulara sahip olmak hayatı çok daha mutlu kılar.' },
        ],
      },
    ],
    closingEs: '¡Conversación redonda! Has combinado presente y pasado con mucha naturalidad.',
    closingTr: 'Kusursuz bir sohbetti! Şimdiki ve geçmiş zamanı çok doğal harmanladın.',
  },

  {
    id: 'conv-a2-train-station',
    level: 'A2',
    characterId: 'mateo',
    titleTr: 'Tren İstasyonunda Rötar & Sohbet',
    locationTagTr: 'Málaga · Seyahat Molası',
    summaryTr: 'Mateo ile tren beklerken seyahat alışkanlıkları, unutulan eşyalar ve favori duraklar hakkında konuş.',
    turns: [
      {
        id: 't1',
        speakerEs: 'Vaya, acaban de anunciar que el tren a Córdoba sale con quince minutos de retraso. ¿Viajas a menudo en tren?',
        speakerTr: 'Tüh, Córdoba treninin on beş dakika rötarlı kalkacağını anons ettiler. Sık sık trenle seyahat eder misin?',
        tipTr: '"A menudo" (sık sık), "de vez en cuando" (ara sıra).',
        options: [
          { id: 'o1', es: 'Sí, me encanta el tren porque puedo leer mirando el paisaje.', tr: 'Evet, manzaraya bakıp kitap okuyabildiğim için trene bayılırım.', reactionEs: 'Totalmente de acuerdo, el paisaje andaluz de olivos es precioso.', reactionTr: 'Tamamen katılıyorum, Endülüs zeytinlik manzarası harikadır.' },
          { id: 'o2', es: 'De vez en cuando, pero normalmente viajo en avión.', tr: 'Ara sıra ama normalde uçakla seyahat ederim.', reactionEs: 'Para distancias medias el tren de alta velocidad es más cómodo.', reactionTr: 'Orta mesafelerde hızlı tren daha rahat oluyor.' },
          { id: 'o3', es: 'No mucho, pero hoy quería probar el AVE.', tr: 'Çok değil ama bugün hızlı treni (AVE) denemek istedim.', reactionEs: '¡Verás qué rápido y silencioso va!', reactionTr: 'Ne kadar hızlı ve sessiz gittiğini göreceksin!' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Alguna vez has perdido un tren o has olvidado algo importante en un viaje?',
        speakerTr: 'Hiç tren kaçırdığın ya da bir yolculukta önemli bir şey unuttuğun oldu mu?',
        tipTr: 'Deneyim anlatırken "Una vez..." + Indefinido kullan.',
        options: [
          { id: 'o1', es: 'Una vez olvidé mi cargador en el hotel y me di cuenta en el aeropuerto.', tr: 'Bir keresinde şarj aletimi otelde unuttum ve havaalanında fark ettim.', reactionEs: '¡Uf, clásico error de viaje! A mí me pasó con las gafas de sol.', reactionTr: 'Ah, klasik seyahat hatası! Bana da güneş gözlüğümle oldu.' },
          { id: 'o2', es: 'Por suerte nunca he perdido un vuelo, siempre llego pronto.', tr: 'Şansıma hiç uçuş kaçırmadım, hep erken giderim.', reactionEs: '¡Qué envidia! Yo siempre salgo corriendo en el último minuto.', reactionTr: 'Ne güzel! Ben hep son dakika koşturarak çıkarım.' },
          { id: 'o3', es: 'Sí, una vez me equivoqué de andén por ir con prisa.', tr: 'Evet, bir keresinde acele ettiğim için yanlış perona gittim.', reactionEs: 'Menos mal que aquí los paneles son bien claros.', reactionTr: 'Neyse ki buradaki panolar oldukça net.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Mientras esperamos, ¿quieres que coja dos cafés para llevar?',
        speakerTr: 'Beklerken al-götür iki kahve alayım mı?',
        tipTr: '"Para llevar" (al-götür / paket) kafelerde çok kullanılır.',
        options: [
          { id: 'o1', es: '¡Sí, por favor! Un cortado sin azúcar para mí.', tr: 'Evet lütfen! Benim için şekersiz bir cortado.', reactionEs: '¡Un cortado malagueño, perfecto para el camino!', reactionTr: 'Yol için mükemmel bir Málaga cortadosu!' },
          { id: 'o2', es: 'Mejor un té verde o agua fría, ya tomé café.', tr: 'Yeşil çay veya soğuk su daha iyi olur, kahve içmiştim.', reactionEs: '¡Oído cocina! Te traigo un té bien fresquito.', reactionTr: 'Anlaşıldı! Sana ferah bir çay getiriyorum.' },
          { id: 'o3', es: 'Muchas gracias, voy contigo para estirar las piernas.', tr: 'Çok teşekkürler, bacaklarımı açmak için seninle geliyorum.', reactionEs: '¡Vamos allá, que ya casi llaman al embarque!', reactionTr: 'Hadi gidelim, neredeyse biniş çağrısı yapacaklar!' },
        ],
      },
    ],
    closingEs: '¡Buen viaje! Has manejado el vocabulario de transporte como un experto.',
    closingTr: 'İyi yolculuklar! Ulaşım kelime hazinesini ustaca kullandın.',
  },

  // ================= B1 SCENARIOS (4) =================
  {
    id: 'conv-b1-soho-remote-work',
    level: 'B1',
    characterId: 'sofia',
    titleTr: 'Soho’da Uzaktan Çalışma & Yaşam Dengesi',
    locationTagTr: 'Málaga Soho · Modern Kafe',
    summaryTr: 'Sofía ile uzaktan çalışma, verimlilik alışkanlıkları ve iş-yaşam dengesi üzerine derin sohbet et.',
    turns: [
      {
        id: 't1',
        speakerEs: '¡Hola! Últimamente veo a muchísima gente teletrabajando desde Málaga. ¿A ti qué te parece el teletrabajo?',
        speakerTr: 'Selam! Son zamanlarda Málaga’dan uzaktan çalışan çok insan görüyorum. Uzaktan çalışma hakkında ne düşünüyorsun?',
        tipTr: '"Para mí..." veya "Desde mi punto de vista..." ile görüş bildir.',
        options: [
          { id: 'o1', es: 'Para mí es una gran ventaja porque ahorras tiempo de atascos.', tr: 'Bana göre büyük bir avantaj çünkü trafik sıkışıklığından zaman kazanıyorsun.', reactionEs: 'Totalmente, ganar dos horas al día cambia la calidad de vida.', reactionTr: 'Kesinlikle, günde iki saat kazanmak yaşam kalitesini değiştiriyor.' },
          { id: 'o2', es: 'Aunque es cómodo, a veces echo de menos hablar cara a cara con el equipo.', tr: 'Rahat olsa da bazen ekiple yüz yüze konuşmayı özlüyorum.', reactionEs: 'Por eso un modelo híbrido suele ser el equilibrio ideal.', reactionTr: 'O yüzden hibrit model genellikle ideal denge oluyor.' },
          { id: 'o3', es: 'Creo que funciona de maravilla siempre que sepas organizar tu horario.', tr: 'Programını organize edebildiğin sürece harika işlediğini düşünüyorum.', reactionEs: '¡Exacto! Sin disciplina es fácil trabajar hasta muy tarde.', reactionTr: 'Aynen! Disiplin olmadan çok geç saatlere kadar çalışmak kolay.' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Qué truco usas para desconectar del ordenador cuando termina tu jornada?',
        speakerTr: 'Mesain bitince bilgisayardan kopmak için hangi yöntemi kullanıyorsun?',
        tipTr: '"Suelo + mastar" alışkanlıklarını akıcı şekilde anlatır.',
        options: [
          { id: 'o1', es: 'Suelo apagar las notificaciones y salir a caminar junto al mar.', tr: 'Genellikle bildirimleri kapatıp deniz kenarında yürüyüşe çıkarım.', reactionEs: 'Es el mejor ritual para cambiar el chip mental.', reactionTr: 'Zihni sıfırlamak için en iyi ritüel.' },
          { id: 'o2', es: 'Me ayuda mucho hacer deporte o cocinar algo sin prisas.', tr: 'Spor yapmak ya da acele etmeden bir şeyler pişirmek bana çok iyi geliyor.', reactionEs: 'Cocinar escuchando música relaja muchísimo.', reactionTr: 'Müzik dinleyerek yemek yapmak çok rahatlatıyor.' },
          { id: 'o3', es: 'Intento quedar con amigos para que no todo gire en torno al trabajo.', tr: 'Her şeyin iş etrafında dönmemesi için arkadaşlarımla buluşmaya çalışıyorum.', reactionEs: '¡Fundamental! La conciliación empieza por cuidar los vínculos.', reactionTr: 'Çok temel! İş-yaşam dengesi bağları korumakla başlar.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Si pudieras trabajar desde cualquier ciudad del mundo durante un año, ¿dónde irías?',
        speakerTr: 'Bir yıl boyunca dünyanın herhangi bir şehrinden çalışabilseydin nereye giderdin?',
        tipTr: 'Hayali seçim için Condicional ("iría", "elegiría", "me gustaría") kullan.',
        options: [
          { id: 'o1', es: 'Sin duda elegiría Málaga por el clima, la luz y el ambiente.', tr: 'İklimi, ışığı ve ortamı için şüphesiz Málaga’yı seçerdim.', reactionEs: '¡Me alegra muchísimo oírlo! Aquí siempre serás bienvenido.', reactionTr: 'Bunu duyduğuma çok sevindim! Burada her zaman baş tacısın.' },
          { id: 'o2', es: 'Me gustaría dividir el año entre Andalucía y el norte de España.', tr: 'Yılı Endülüs ile İspanya’nın kuzeyi arasında bölmek isterdim.', reactionEs: '¡Qué contraste tan bonito: sol en invierno y verde en verano!', reactionTr: 'Ne güzel kontrast: kışın güneş, yazın yeşillik!' },
          { id: 'o3', es: 'Probaría una ciudad tranquila cerca de la montaña y el mar.', tr: 'Dağa ve denize yakın sakin bir şehri denerdim.', reactionEs: '¡Entonces la Costa del Sol te queda como anillo al dedo!', reactionTr: 'O hâlde Costa del Sol tam sana göre!' },
        ],
      },
      {
        id: 't4',
        speakerEs: 'Espero que algún día puedas cumplir ese plan. ¿Qué paso darías primero?',
        speakerTr: 'Umarım bir gün bu planını gerçekleştirebilirsin. İlk hangi adımı atardın?',
        tipTr: '"Lo primero que haría sería..." (Yapacağım ilk şey ... olurdu).',
        options: [
          { id: 'o1', es: 'Lo primero que haría sería mejorar todavía más mi español.', tr: 'Yapacağım ilk şey İspanyolcamı daha da geliştirmek olurdu.', reactionEs: '¡Pues vas por muy buen camino! Tu nivel B1 ya brilla.', reactionTr: 'Çok doğru yoldasın! B1 seviyen şimdiden parlıyor.' },
          { id: 'o2', es: 'Ajustaría mi presupuesto y buscaría un alojamiento bien comunicado.', tr: 'Bütçemi ayarlar ve ulaşımı iyi bir konaklama arardım.', reactionEs: 'Planificar con calma evita cualquier imprevisto.', reactionTr: 'Sakin planlama her türlü aksiliği önler.' },
          { id: 'o3', es: 'Contactaría con comunidades locales para hacer red desde el primer día.', tr: 'İlk günden çevre edinmek için yerel topluluklarla iletişime geçerdim.', reactionEs: '¡Esa actitud abierta te abrirá todas las puertas!', reactionTr: 'Bu açık tutum sana bütün kapıları açacak!' },
        ],
      },
    ],
    closingEs: '¡Impresionante nivel! Has expresado opiniones complejas y condiciones con total naturalidad.',
    closingTr: 'Etkileyici seviye! Karmaşık görüşleri ve koşul cümlelerini büyük doğallıkla ifade ettin.',
  },

  {
    id: 'conv-b1-culture-sobremesa',
    level: 'B1',
    characterId: 'carmen',
    titleTr: 'Endülüs Kültürü & Sobremesa Sohbeti',
    locationTagTr: 'Atarazanas · Kültür Sohbeti',
    summaryTr: 'Carmen ile İspanyol ve Türk kültürlerinin ortak yönleri, misafirperverlik ve gelenekler üzerine konuş.',
    turns: [
      {
        id: 't1',
        speakerEs: 'Siempre me ha fascinado el parecido entre la cultura mediterránea de España y la de Turquía. ¿Qué costumbres te llaman más la atención aquí?',
        speakerTr: 'İspanya ve Türkiye’nin Akdeniz kültürleri arasındaki benzerlik beni hep büyülemiştir. Burada en çok hangi gelenekler dikkatini çekiyor?',
        tipTr: '"Lo que más me llama la atención es..." harika bir B1 girişidir.',
        options: [
          { id: 'o1', es: 'Lo que más me llama la atención es la vida en la calle y la sobremesa.', tr: 'En çok dikkatimi çeken sokak yaşamı ve yemek sonrası uzun sohbetler.', reactionEs: 'Sí, para nosotros compartir tiempo sin mirar el reloj es un lujo diario.', reactionTr: 'Evet, bizim için saate bakmadan vakit paylaşmak günlük bir lükstür.' },
          { id: 'o2', es: 'Me sorprende lo tarde que se cena en comparación con otros países.', tr: 'Diğer ülkelere kıyasla akşam yemeğinin ne kadar geç yenmesi beni şaşırtıyor.', reactionEs: '¡Es verdad! Con tantas horas de sol, el día se alarga muchísimo.', reactionTr: 'Doğru! Bu kadar uzun güneşle gün çok uzuyor.' },
          { id: 'o3', es: 'La hospitalidad y el amor por la comida compartida nos unen mucho.', tr: 'Misafirperverlik ve paylaşarak yemek yeme sevgisi bizi çok birleştiriyor.', reactionEs: '¡Exacto! Las tapas y los mezes nacen del mismo espíritu.', reactionTr: 'Aynen! Tapaslar ve mezeler aynı ruhtan doğuyor.' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Crees que aprender un idioma te cambia también la forma de ver el mundo?',
        speakerTr: 'Sence bir dil öğrenmek dünyaya bakış açını da değiştiriyor mu?',
        tipTr: 'Olumlu "Creo que..." Indicativo; olumsuz "No creo que..." Subjuntivo alır.',
        options: [
          { id: 'o1', es: 'Sin duda, cada idioma tiene matices y expresiones que reflejan otra cultura.', tr: 'Şüphesiz, her dilin başka bir kültürü yansıtan nüansları ve deyimleri var.', reactionEs: '¡Qué bien expresado! Entender una broma local es un gran logro.', reactionTr: 'Ne güzel ifade ettin! Yerel bir şakayı anlamak büyük başarıdır.' },
          { id: 'o2', es: 'Creo que te hace más empático y te ayuda a escuchar mejor.', tr: 'Seni daha empatik yaptığını ve daha iyi dinlemene yardım ettiğini düşünüyorum.', reactionEs: 'Coincido plenamente contigo, viajar sabiendo el idioma multiplica la experiencia.', reactionTr: 'Sana tamamen katılıyorum, dili bilerek gezmek deneyimi katlıyor.' },
          { id: 'o3', es: 'Al principio cuesta, pero cuando piensas en español sientes libertad.', tr: 'Başta zor geliyor ama İspanyolca düşününce özgürlük hissediyorsun.', reactionEs: 'Ese momento mágico en el que dejas de traducir en tu cabeza.', reactionTr: 'Kafanda çevirmeyi bıraktığın o büyülü an!' },
        ],
      },
      {
        id: 't3',
        speakerEs: '¿Qué consejo le darías a alguien que tiene miedo de cometer errores al hablar español?',
        speakerTr: 'İspanyolca konuşurken hata yapmaktan korkan birine ne tavsiye ederdin?',
        tipTr: '"Le aconsejaría que + Subjuntivo" veya "Lo importante es..." kullan.',
        options: [
          { id: 'o1', es: 'Le aconsejaría que se atreva a hablar desde el primer día sin vergüenza.', tr: 'İlk günden çekinmeden konuşmaya cesaret etmesini tavsiye ederdim.', reactionEs: '¡Brillante! Quien no se equivoca nunca aprende de verdad.', reactionTr: 'Harika! Hata yapmayan asla gerçekten öğrenemez.' },
          { id: 'o2', es: 'Le diría que practique diez minutos cada día y celebre cada avance.', tr: 'Her gün on dakika pratik yapmasını ve her ilerlemeyi kutlamasını söylerdim.', reactionEs: 'La constancia siempre gana a la perfección.', reactionTr: 'İstikrar her zaman mükemmeliyetçiliği yener.' },
          { id: 'o3', es: 'Que escuche mucho y repita en voz alta expresiones reales.', tr: 'Çok dinlemesini ve gerçek ifadeleri yüksek sesle tekrar etmesini önerirdim.', reactionEs: '¡Justo lo que estás haciendo hoy aquí en Málaga!', reactionTr: 'Tam da bugün burada Málaga’da yaptığın gibi!' },
        ],
      },
    ],
    closingEs: '¡Qué conversación tan inspiradora! Hablas español con profundidad y calidez.',
    closingTr: 'Ne ilham verici bir sohbetti! İspanyolcayı derinlik ve sıcaklıkla konuşuyorsun.',
  },

  {
    id: 'conv-b1-cinema-festival',
    level: 'B1',
    characterId: 'mateo',
    titleTr: 'Málaga Film Festivali & Kültür Tartışması',
    locationTagTr: 'Eski Şehir · Kültür Akşamı',
    summaryTr: 'Mateo ile Málaga Film Festivali, İspanyol sineması ve kültürel öneriler hakkında fikir alışverişi yap.',
    turns: [
      {
        id: 't1',
        speakerEs: '¿Sabías que cada primavera se celebra aquí el Festival de Cine de Málaga? ¿Te gusta ver películas en versión original?',
        speakerTr: 'Her bahar burada Málaga Film Festivali düzenlendiğini biliyor muydun? Filmleri orijinal dilinde izlemeyi sever misin?',
        tipTr: '"En versión original" (orijinal dilinde) ve "con subtítulos" (altyazılı).',
        options: [
          { id: 'o1', es: 'Sí, siempre veo las series en versión original con subtítulos en español.', tr: 'Evet, dizileri hep İspanyolca altyazılı orijinal dilinde izlerim.', reactionEs: 'Es uno de los mejores trucos para pillar el ritmo natural.', reactionTr: 'Doğal ritmi kapmak için en iyi yöntemlerden biridir.' },
          { id: 'o2', es: 'Me encanta, aunque a veces tengo que pausar para buscar alguna expresión.', tr: 'Bayılırım, bazen bir deyime bakmak için durdurmam gerekse de.', reactionEs: '¡Eso significa que estás aprendiendo vocabulario vivo!', reactionTr: 'Bu yaşayan kelime hazinesi öğrendiğin anlamına gelir!' },
          { id: 'o3', es: 'Prefiero el cine independiente y las historias cotidianas.', tr: 'Bağımsız sinemayı ve günlük yaşam hikâyelerini tercih ederim.', reactionEs: '¡Entonces el cine español contemporáneo te va a fascinar!', reactionTr: 'O hâlde çağdaş İspanyol sineması seni büyüleyecek!' },
        ],
      },
      {
        id: 't2',
        speakerEs: 'Si te pidiera que recomendaras una película o un libro inolvidable, ¿cuál elegirías?',
        speakerTr: 'Senden unutulmaz bir film veya kitap önermeni istesem hangisini seçerdin?',
        tipTr: '"Te recomendaría..." (Sana ... önerirdim).',
        options: [
          { id: 'o1', es: 'Te recomendaría una novela de misterio que te atrapa desde el principio.', tr: 'Seni en başından yakalayan bir gizem romanı önerirdim.', reactionEs: '¡Me encantan las historias con giros inesperados!', reactionTr: 'Beklenmedik sürprizli hikâyelere bayılırım!' },
          { id: 'o2', es: 'Elegiría una comedia inteligente que refleje la vida real.', tr: 'Gerçek hayatı yansıtan zeki bir komedi seçerdim.', reactionEs: 'Reírse mientras piensas es la mejor combinación.', reactionTr: 'Düşünürken gülmek en iyi birleşimdir.' },
          { id: 'o3', es: 'Un documental sobre viajes y gastronomía por el Mediterráneo.', tr: 'Akdeniz boyunca seyahat ve gastronomi üzerine bir belgesel.', reactionEs: '¡Apuntado! Verlo antes de cenar debe dar mucha hambre.', reactionTr: 'Not alındı! Akşam yemeğinden önce izlemek çok acıktırır.' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Ojalá podamos coincidir durante el festival el año que viene. ¿Te animarías a volver?',
        speakerTr: 'Keşke gelecek yıl festival sırasında denk gelebilsek. Tekrar gelmeye var mısın?',
        tipTr: '"¡Por supuesto que me animaría!" (Elbette varım!).',
        options: [
          { id: 'o1', es: '¡Ojalá pueda volver! Prometo llegar con un español aún más fluido.', tr: 'Keşke dönebilsem! Daha da akıcı bir İspanyolcayla gelmeye söz veriyorum.', reactionEs: '¡Trato hecho! Te reservaré entradas con antelación.', reactionTr: 'Anlaştık! Biletleri sana önceden ayırtırım.' },
          { id: 'o2', es: 'Me encantaría, me ha fascinado el ambiente cultural de la ciudad.', tr: 'Çok isterim, şehrin kültürel ortamı beni büyüledi.', reactionEs: 'En primavera las calles se llenan de cine y música.', reactionTr: 'Baharda sokaklar sinema ve müzikle dolar.' },
          { id: 'o3', es: 'Si el trabajo me lo permite, aquí estaré sin falta.', tr: 'İşim izin verirse kesinlikle burada olacağım.', reactionEs: '¡Crucemos los dedos! ¡Hasta pronto, amigo!', reactionTr: 'Şans dileyelim! Yakında görüşürüz dostum!' },
        ],
      },
    ],
    closingEs: '¡De película! Has usado subjuntivo y condicional con elegancia.',
    closingTr: 'Film gibi bir sohbetti! Subjuntivo ve koşul kipini zarafetle kullandın.',
  },

  {
    id: 'conv-b1-future-dreams',
    level: 'B1',
    characterId: 'sofia',
    titleTr: 'Gelecek Hayalleri & Yeni Başlangıçlar',
    locationTagTr: 'Calle Larios · Gün Batımı',
    summaryTr: 'Sofía ile yeni hedeflerin, dil öğrenme yolculuğun ve gelecek planların hakkında keyifli bir akşam sohbeti yap.',
    turns: [
      {
        id: 't1',
        speakerEs: 'Me da curiosidad: ¿qué te motivó a empezar a estudiar español?',
        speakerTr: 'Merak ediyorum: seni İspanyolca öğrenmeye başlatan motivasyon neydi?',
        tipTr: '"Empecé porque..." veya "Siempre he querido..." kullan.',
        options: [
          { id: 'o1', es: 'Siempre he querido viajar por España y entender a la gente local.', tr: 'Hep İspanya’yı gezmek ve yerel halkı anlamak istemişimdir.', reactionEs: 'Es la motivación más bonita y la que más lejos te lleva.', reactionTr: 'En güzel ve seni en uzağa götürecek motivasyon bu.' },
          { id: 'o2', es: 'Me apasiona la música, el cine y el sonido tan cálido del idioma.', tr: 'Müziğine, sinemasına ve dilin sıcak tınısına tutkunum.', reactionEs: 'Cuando disfrutas del idioma, estudiar deja de ser una obligación.', reactionTr: 'Dilden keyif alınca çalışmak zorunluluk olmaktan çıkar.' },
          { id: 'o3', es: 'También quiero que me abra nuevas oportunidades profesionales.', tr: 'Bana yeni mesleki fırsatlar açmasını da istiyorum.', reactionEs: 'Hablar español te conecta con más de veinte países.', reactionTr: 'İspanyolca konuşmak seni yirmiden fazla ülkeye bağlar.' },
        ],
      },
      {
        id: 't2',
        speakerEs: '¿Qué parte del español te resulta más fácil y cuál te supone un mayor reto?',
        speakerTr: 'İspanyolcanın hangi kısmı sana en kolay geliyor ve hangisi en büyük meydan okuma?',
        tipTr: '"Me resulta fácil..." / "Lo que más me cuesta es..."',
        options: [
          { id: 'o1', es: 'Leer y entender me resulta bastante natural, pero el subjuntivo es todo un reto.', tr: 'Okumak ve anlamak epey doğal geliyor ama Subjuntivo tam bir meydan okuma.', reactionEs: '¡Les pasa a todos! Pero con ejemplos reales se le pilla el truco rápido.', reactionTr: 'Herkese oluyor! Ama gerçek örneklerle püf noktası çabuk kapılıyor.' },
          { id: 'o2', es: 'Me encantan las palabras nuevas, aunque a veces dudo entre por y para.', tr: 'Yeni kelimelere bayılıyorum ama bazen por ve para arasında tereddüt ediyorum.', reactionEs: 'Pasa muchísimo, es cuestión de oírlos en contexto una y otra vez.', reactionTr: 'Çok sık olur, bağlam içinde tekrar tekrar duymakla oturur.' },
          { id: 'o3', es: 'Lo que más me cuesta es hablar rápido sin traducir antes.', tr: 'Beni en çok zorlayan, önce çevirmeden hızlı konuşmak.', reactionEs: '¡Pues hoy lo has hecho fenomenal, casi sin pausas!', reactionTr: 'Bugün bunu şahane yaptın, neredeyse hiç duraksamadan!' },
        ],
      },
      {
        id: 't3',
        speakerEs: 'Dentro de un año, ¿qué te gustaría haber logrado con tu español?',
        speakerTr: 'Bir yıl içinde İspanyolcanla neyi başarmış olmayı istersin?',
        tipTr: '"Me gustaría poder..." (... yapabilmek isterim).',
        options: [
          { id: 'o1', es: 'Me gustaría poder leer una novela entera y charlar sin esfuerzo.', tr: 'Koca bir roman okuyabilmek ve zorlanmadan sohbet edebilmek isterim.', reactionEs: '¡Con tu ritmo diario seguro que lo consigues antes del año!', reactionTr: 'Günlük temponla bir yıldan önce kesin başarırsın!' },
          { id: 'o2', es: 'Quiero sentirme completamente seguro viajando solo por España.', tr: 'İspanya’da tek başıma seyahat ederken kendimi tamamen güvende hissetmek istiyorum.', reactionEs: '¡Ya casi lo tienes! Te espera un viaje inolvidable.', reactionTr: 'Neredeyse başardın bile! Seni unutulmaz bir yolculuk bekliyor.' },
          { id: 'o3', es: 'Espero mantener la racha diaria y llegar a un nivel B2 sólido.', tr: 'Günlük seriyi koruyup sağlam bir B2 seviyesine ulaşmayı umuyorum.', reactionEs: '¡A por ese B2! ¡Nos vemos muy pronto en Málaga!', reactionTr: 'Haydi o B2’ye doğru! Málaga’da çok yakında görüşürüz!' },
        ],
      },
    ],
    closingEs: '¡Enhorabuena! Has superado esta charla de nivel B1 en el corazón de Málaga.',
    closingTr: 'Tebrikler! Málaga’nın kalbindeki bu B1 sohbetini başarıyla tamamladın.',
  },
];
