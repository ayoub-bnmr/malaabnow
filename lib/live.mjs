// Official channels we may embed, and the broadcaster we can stand behind for Morocco.
// Only YouTube's own player is used, and only for channels listed here.

export const CHANNELS = [
  { id: 'UCpcTrCXblq78GZrTUTLWeBw', name: 'FIFA', sports: ['football'] },
  { id: 'UC61AhoFr12rhaz4D_XjDYjQ', name: 'CAF', sports: ['football'] },
  { id: 'UCTl3QQTvqHFjurroKxexy2Q', name: 'Olympics', sports: ['football', 'basketball', 'tennis', 'motorsport', 'combat', 'handball', 'volleyball', 'athletics'] },
  { id: 'UCtInrnU3QbWqFGsdKT1GZtg', name: 'FIBA', sports: ['basketball'] },
  { id: 'UCNMg6XDhRZI2QzL4pWOvP_w', name: 'Volleyball World', sports: ['volleyball'] },
];

// Competitions where we know the Moroccan rights holder. Anything not listed
// gets no broadcaster claim at all, rather than a guess.
export const MOROCCO_RIGHTS = {
  'eng.1': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'esp.1': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'ita.1': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'ger.1': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'fra.1': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'uefa.champions': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'uefa.europa': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
  'caf.champions': { label: 'beIN Sports', url: 'https://www.beinsports.com/' },
};

// Rights are only claimed for a country whose broadcaster we have verified.
// Anything else gets an honest "rights differ by country" line, never a guess.
export const RIGHTS_BY_COUNTRY = { MA: MOROCCO_RIGHTS };

export const rightsFor = (slug, country = 'MA') =>
  (RIGHTS_BY_COUNTRY[country] || {})[slug] || null;
export const channelsFor = (sportId) => CHANNELS.filter((c) => c.sports.includes(sportId));

// ---------------------------------------------------------------------------
// Per-edition wording. The live page is not one page translated loosely: each
// language edition carries its own commentary, competition names (through the
// i18n name tables) and the broadcaster its own audience can actually watch.
// ---------------------------------------------------------------------------
export const LIVE_STR = {
  ar: {
    country: 'MA', countryName: 'المغرب',
    subtitle: 'ما يُلعب الآن وما يبدأ قريباً، وأين تشاهده قانونياً في المغرب.',
    nowSoon: 'الآن وقريباً',
    official: 'قنوات رسمية',
    officialNote: 'مشغّل يوتيوب الرسمي فقط. إذا لم يعمل المشغّل فالقناة لا تبث الآن، أو البث غير متاح في بلدك.',
    channelOffline: 'لا بث مباشر الآن على هذه القناة',
    channelPage: 'صفحة القناة',
    noPiracy: 'لا نعرض أي بث مقرصن. حين تكون المباراة على قناة مدفوعة نقول أين تُنقل ولا نضمّن شيئاً.',
    nothingLive: 'لا مباريات مباشرة في هذه اللحظة. عد بعد قليل.',
    watchOn: (net, url) => `تُنقل في المغرب على <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'حقوق النقل تختلف من بلد إلى آخر. تحقّق من قائمة الناقلين الرسمية للمسابقة.',
    titleSuffix: 'مباريات اليوم وأين تشاهدها في المغرب',
    descHub: 'البث المباشر: ما يُلعب الآن وما يبدأ قريباً، والقناة القانونية لكل مباراة في المغرب، مع قنوات رسمية فقط.',
    descSport: (s) => `البث المباشر ل${s}: ما يُلعب الآن، والقناة القانونية في المغرب، وقنوات رسمية فقط.`,
    status: { HT: 'استراحة', FT: 'انتهت', Pens: 'ركلات الترجيح', Postponed: 'مؤجلة', Delayed: 'متأخرة' },
  },
  en: {
    country: 'GB', countryName: 'the UK',
    subtitle: 'What is on now and what starts soon, and where it is legally shown in the UK.',
    nowSoon: 'Now and soon',
    official: 'Official channels',
    officialNote: 'Official YouTube player only. If nothing plays, the channel is not live right now, or the stream is not available in your country.',
    channelOffline: 'Not live right now on this channel',
    channelPage: 'Channel page',
    noPiracy: 'No pirated streams. When a match is on a pay channel we say where it is shown and embed nothing.',
    nothingLive: 'Nothing live at this moment. Check back shortly.',
    watchOn: (net, url) => `Shown in the UK on <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'Broadcast rights differ by country. Check the competition\'s official broadcaster list.',
    titleSuffix: "today's matches and where to watch in the UK",
    descHub: 'Live: what is on now and what starts soon, the legal broadcaster for each match in the UK, official channels only.',
    descSport: (s) => `Live ${s}: what is on now, the legal broadcaster in the UK, official channels only.`,
    status: { HT: 'HT', FT: 'FT', Pens: 'Pens', Postponed: 'Postponed', Delayed: 'Delayed' },
  },
  fr: {
    country: 'FR', countryName: 'en France',
    subtitle: 'Ce qui se joue maintenant et ce qui commence bientôt, et où le voir légalement en France.',
    nowSoon: 'Maintenant et bientôt',
    official: 'Chaînes officielles',
    officialNote: 'Lecteur YouTube officiel uniquement. Si rien ne se lance, la chaîne n\'est pas en direct, ou le flux n\'est pas disponible dans votre pays.',
    channelOffline: 'Pas de direct sur cette chaîne en ce moment',
    channelPage: 'Page de la chaîne',
    noPiracy: 'Aucun flux piraté. Quand un match est sur une chaîne payante, nous indiquons où il est diffusé sans rien intégrer.',
    nothingLive: 'Aucun match en direct pour le moment. Revenez dans un instant.',
    watchOn: (net, url) => `Diffusé en France sur <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'Les droits de diffusion varient selon le pays. Consultez la liste officielle des diffuseurs de la compétition.',
    titleSuffix: 'les matchs du jour et où les voir en France',
    descHub: 'Direct : ce qui se joue maintenant, le diffuseur légal de chaque match en France, chaînes officielles uniquement.',
    descSport: (s) => `Direct ${s} : ce qui se joue maintenant, le diffuseur légal en France, chaînes officielles uniquement.`,
    status: { HT: 'Mi-temps', FT: 'Terminé', Pens: 'TAB', Postponed: 'Reporté', Delayed: 'Retardé' },
  },
  es: {
    country: 'ES', countryName: 'en España',
    subtitle: 'Lo que se juega ahora y lo que empieza pronto, y dónde verlo legalmente en España.',
    nowSoon: 'Ahora y pronto',
    official: 'Canales oficiales',
    officialNote: 'Solo el reproductor oficial de YouTube. Si no se reproduce, el canal no está en directo o la emisión no está disponible en tu país.',
    channelOffline: 'Ahora mismo no hay directo en este canal',
    channelPage: 'Página del canal',
    noPiracy: 'Ninguna emisión pirata. Cuando un partido va por un canal de pago decimos dónde se emite y no incrustamos nada.',
    nothingLive: 'No hay partidos en directo ahora mismo. Vuelve en un momento.',
    watchOn: (net, url) => `Se emite en España en <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'Los derechos de emisión cambian según el país. Consulta la lista oficial de operadores de la competición.',
    titleSuffix: 'partidos de hoy y dónde verlos en España',
    descHub: 'En directo: lo que se juega ahora, el operador legal de cada partido en España, solo canales oficiales.',
    descSport: (s) => `${s} en directo: lo que se juega ahora, el operador legal en España, solo canales oficiales.`,
    status: { HT: 'Descanso', FT: 'Final', Pens: 'Penaltis', Postponed: 'Aplazado', Delayed: 'Retrasado' },
  },
  pt: {
    country: 'BR', countryName: 'no Brasil',
    subtitle: 'O que está a acontecer agora e o que começa em breve, e onde ver legalmente no Brasil.',
    nowSoon: 'Agora e em breve',
    official: 'Canais oficiais',
    officialNote: 'Apenas o player oficial do YouTube. Se nada abrir, o canal não está ao vivo ou a transmissão não está disponível no seu país.',
    channelOffline: 'Sem transmissão ao vivo neste canal agora',
    channelPage: 'Página do canal',
    noPiracy: 'Nenhuma transmissão pirateada. Quando o jogo está num canal pago dizemos onde passa e não incorporamos nada.',
    nothingLive: 'Nenhum jogo ao vivo neste momento. Volte daqui a pouco.',
    watchOn: (net, url) => `Passa no Brasil em <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'Os direitos de transmissão variam por país. Consulte a lista oficial de emissoras da competição.',
    titleSuffix: 'jogos de hoje e onde assistir no Brasil',
    descHub: 'Ao vivo: o que está a acontecer agora, a emissora legal de cada jogo no Brasil, apenas canais oficiais.',
    descSport: (s) => `${s} ao vivo: o que está a acontecer agora, a emissora legal no Brasil, apenas canais oficiais.`,
    status: { HT: 'Intervalo', FT: 'Final', Pens: 'Pênaltis', Postponed: 'Adiado', Delayed: 'Atrasado' },
  },
  de: {
    country: 'DE', countryName: 'in Deutschland',
    subtitle: 'Was jetzt läuft und was bald beginnt, und wo es in Deutschland legal zu sehen ist.',
    nowSoon: 'Jetzt und bald',
    official: 'Offizielle Kanäle',
    officialNote: 'Nur der offizielle YouTube-Player. Wenn nichts startet, ist der Kanal gerade nicht live oder der Stream ist in Ihrem Land nicht verfügbar.',
    channelOffline: 'Auf diesem Kanal gerade nicht live',
    channelPage: 'Kanalseite',
    noPiracy: 'Keine Raubkopie-Streams. Läuft ein Spiel auf einem Bezahlsender, sagen wir wo, und betten nichts ein.',
    nothingLive: 'Gerade läuft nichts live. Schauen Sie gleich noch einmal vorbei.',
    watchOn: (net, url) => `In Deutschland bei <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'Die Übertragungsrechte unterscheiden sich je Land. Prüfen Sie die offizielle Senderliste des Wettbewerbs.',
    titleSuffix: 'heutige Spiele und wo man sie in Deutschland sieht',
    descHub: 'Live: was jetzt läuft, der legale Sender für jedes Spiel in Deutschland, nur offizielle Kanäle.',
    descSport: (s) => `${s} live: was jetzt läuft, der legale Sender in Deutschland, nur offizielle Kanäle.`,
    status: { HT: 'HZ', FT: 'Ende', Pens: 'Elfmeter', Postponed: 'Verschoben', Delayed: 'Verzögert' },
  },
  it: {
    country: 'IT', countryName: 'in Italia',
    subtitle: 'Cosa si gioca adesso e cosa inizia presto, e dove vederlo legalmente in Italia.',
    nowSoon: 'Adesso e a breve',
    official: 'Canali ufficiali',
    officialNote: 'Solo il player ufficiale di YouTube. Se non parte nulla, il canale non è in diretta o lo stream non è disponibile nel tuo paese.',
    channelOffline: 'Nessuna diretta su questo canale adesso',
    channelPage: 'Pagina del canale',
    noPiracy: 'Nessuno streaming pirata. Quando una partita è su un canale a pagamento diciamo dove va in onda e non incorporiamo nulla.',
    nothingLive: 'Nessuna partita in diretta in questo momento. Torna tra poco.',
    watchOn: (net, url) => `In onda in Italia su <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a>`,
    watchVaries: 'I diritti di trasmissione cambiano da paese a paese. Controlla la lista ufficiale degli operatori della competizione.',
    titleSuffix: 'partite di oggi e dove vederle in Italia',
    descHub: 'Diretta: cosa si gioca adesso, l\'operatore legale di ogni partita in Italia, solo canali ufficiali.',
    descSport: (s) => `${s} in diretta: cosa si gioca adesso, l'operatore legale in Italia, solo canali ufficiali.`,
    status: { HT: 'Intervallo', FT: 'Finale', Pens: 'Rigori', Postponed: 'Rinviata', Delayed: 'In ritardo' },
  },
  tr: {
    country: 'TR', countryName: 'Türkiye’de',
    subtitle: 'Şu an oynananlar ve birazdan başlayacaklar, ve Türkiye’de yasal olarak nerede izleneceği.',
    nowSoon: 'Şimdi ve yakında',
    official: 'Resmî kanallar',
    officialNote: 'Yalnızca resmî YouTube oynatıcısı. Bir şey başlamıyorsa kanal şu an canlı değildir veya yayın ülkenizde yoktur.',
    channelOffline: 'Bu kanalda şu an canlı yayın yok',
    channelPage: 'Kanal sayfası',
    noPiracy: 'Korsan yayın yok. Maç ücretli bir kanaldaysa nerede olduğunu söyleriz, hiçbir şey gömmedik.',
    nothingLive: 'Şu an canlı maç yok. Birazdan tekrar bakın.',
    watchOn: (net, url) => `Türkiye’de <a href="${url}" rel="noopener nofollow" target="_blank">${net}</a> yayınlıyor`,
    watchVaries: 'Yayın hakları ülkeye göre değişir. Yarışmanın resmî yayıncı listesine bakın.',
    titleSuffix: 'bugünün maçları ve Türkiye’de nerede izleneceği',
    descHub: 'Canlı: şu an ne oynanıyor, Türkiye’de her maçın yasal yayıncısı, yalnızca resmî kanallar.',
    descSport: (s) => `${s} canlı: şu an ne oynanıyor, Türkiye’deki yasal yayıncı, yalnızca resmî kanallar.`,
    status: { HT: 'İY', FT: 'Bitti', Pens: 'Penaltılar', Postponed: 'Ertelendi', Delayed: 'Gecikmeli' },
  },
};

export const liveStr = (lang) => LIVE_STR[lang] || LIVE_STR.en;

// Live status text in the edition's own language. ESPN sends minutes ("67'")
// and short labels ("HT", "FT"); the labels get translated, the minutes stay.
export const localizeStatus = (lang, detail) => {
  if (!detail) return '';
  const s = liveStr(lang).status;
  const key = String(detail).trim();
  return s[key] || key;
};

// Kickoff times are resolved once against the tz database and shown in Morocco
// time everywhere on the site, so every edition says whose clock it is.
export const TZ_NOTE = {
  ar: 'كل المواعيد بتوقيت المغرب.',
  en: 'All times are Morocco time.',
  fr: 'Toutes les heures sont à l’heure du Maroc.',
  es: 'Todas las horas son hora de Marruecos.',
  pt: 'Todos os horários são hora de Marrocos.',
  de: 'Alle Zeiten sind marokkanische Zeit.',
  it: 'Tutti gli orari sono nell’ora del Marocco.',
  tr: 'Tüm saatler Fas saatidir.',
};
export const tzNote = (lang) => TZ_NOTE[lang] || TZ_NOTE.en;
