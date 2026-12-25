// Languages, UI strings and commentary templates for MalaabNow.
const ALL_LANGS = [
  { code: 'ar', name: 'العربية', dir: 'rtl', locale: 'ar_MA', country: 'MA' },
  { code: 'en', name: 'English', dir: 'ltr', locale: 'en_GB', country: 'GB' },
  { code: 'fr', name: 'Français', dir: 'ltr', locale: 'fr_FR', country: 'FR' },
  { code: 'es', name: 'Español', dir: 'ltr', locale: 'es_ES', country: 'ES' },
  { code: 'pt', name: 'Português', dir: 'ltr', locale: 'pt_BR', country: 'BR' },
  { code: 'de', name: 'Deutsch', dir: 'ltr', locale: 'de_DE', country: 'DE' },
  { code: 'it', name: 'Italiano', dir: 'ltr', locale: 'it_IT', country: 'IT' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr', locale: 'tr_TR', country: 'TR' },
];
// A second site built from this engine can carry one language (or a few) and one
// set of leagues. Empty means the full site, which is what MalaabNow runs.
const LANG_FILTER = (process.env.SITE_LANGS || '').split(',').map((x) => x.trim()).filter(Boolean);
const LEAGUE_FILTER = (process.env.SITE_LEAGUES || '').split(',').map((x) => x.trim()).filter(Boolean);

export const LANGS = LANG_FILTER.length ? ALL_LANGS.filter((l) => LANG_FILTER.includes(l.code)) : ALL_LANGS;


export const DEFAULT_LANG = (process.env.SITE_LANGS || '').split(',')[0].trim() || 'en';

const S = {
  ar: {
    tagline: 'نتائج مباشرة، مواعيد، ترتيب وأخبار كرة القدم',
    home: 'الرئيسية', scores: 'النتائج', news: 'الأخبار', leagues: 'الدوريات', about: 'عن الموقع',
    liveNow: 'مباشر الآن', today: 'اليوم', yesterday: 'أمس', tomorrow: 'غداً',
    matches: 'المباريات', noMatches: 'لا مباريات في هذا اليوم.',
    fixtures: 'المواعيد', results: 'النتائج', standings: 'الترتيب', table: 'جدول الترتيب',
    pos: 'م', team: 'الفريق', played: 'لعب', won: 'فاز', drawn: 'تعادل', lost: 'خسر',
    gf: 'له', ga: 'عليه', gd: 'الفرق', pts: 'النقاط', form: 'آخر 5',
    kickoff: 'انطلاق', fullTime: 'نهاية المباراة', halfTime: 'نهاية الشوط الأول',
    live: 'مباشر', postponed: 'مؤجلة', cancelled: 'ملغاة', notStarted: 'لم تبدأ',
    matchCentre: 'مركز المباراة', commentary: 'التعليق المباشر', lineups: 'التشكيلتان',
    stats: 'الإحصائيات', whereToWatch: 'أين تشاهد المباراة', venue: 'الملعب', competition: 'المسابقة',
    relatedNews: 'أخبار ذات صلة', backToMatches: 'كل مباريات اليوم', viewMatch: 'مركز المباراة',
    teamsInNews: 'الفرق في هذا الخبر',
    sports: 'الرياضات',
    live: 'البث المباشر',
    starters: 'الأساسيون', substitutes: 'البدلاء', coach: 'المدرب', formation: 'الخطة',
    latestNews: 'آخر الأخبار', readAtSource: 'اقرأ الخبر كاملاً في', source: 'المصدر', published: 'نُشر',
    noCommentary: 'التعليق المباشر يبدأ عند صافرة البداية.',
    updated: 'آخر تحديث', autoRefresh: 'تحديث تلقائي كل دقيقة', allTimesNote: 'كل الأوقات بتوقيت المغرب',
    advertisement: 'إعلان', dataSources: 'مصادر البيانات', legalNote: 'لا نبث أي مباراة. الموقع يعرض النتائج والأخبار والتشكيلات فقط، مع روابط للناقل الرسمي في بلدك.',
    whereWatchNote: 'حقوق البث تختلف من بلد لآخر. القنوات أدناه من بيانات ESPN، وقد لا تغطي بلدك.',
    officialList: 'قائمة الناقلين الرسمية للمسابقة', allLeagues: 'كل الدوريات', allNews: 'كل الأخبار',
    moreMatches: 'مباريات أخرى', topLeagues: 'أهم الدوريات', readMore: 'اقرأ المزيد',
    metaHome: (n) => `${n} مباراة اليوم: نتائج مباشرة، مواعيد، ترتيب وأخبار كرة القدم`,
    metaMatch: (h, a) => `${h} ضد ${a}: النتيجة المباشرة، التشكيلتان، الإحصائيات والتعليق`,
    metaLeague: (l) => `${l}: الترتيب، النتائج والمواعيد`,
    metaNews: (t) => t,
    langSwitch: 'اللغة', adsFreeNote: '',
    watchTitle: 'أين تشاهد', tv: 'تلفزيون', stream: 'بث', region: 'المنطقة',
    goals: 'الأهداف', kickoffTime: 'توقيت البداية', status: 'الحالة', minute: 'دقيقة',
  },
  en: {
    tagline: 'Live scores, fixtures, tables and football news',
    home: 'Home', scores: 'Scores', news: 'News', leagues: 'Leagues', about: 'About',
    liveNow: 'Live now', today: 'Today', yesterday: 'Yesterday', tomorrow: 'Tomorrow',
    matches: 'Matches', noMatches: 'No matches on this day.',
    fixtures: 'Fixtures', results: 'Results', standings: 'Standings', table: 'League table',
    pos: 'Pos', team: 'Team', played: 'P', won: 'W', drawn: 'D', lost: 'L',
    gf: 'GF', ga: 'GA', gd: 'GD', pts: 'Pts', form: 'Last 5',
    kickoff: 'Kick-off', fullTime: 'Full time', halfTime: 'Half time',
    live: 'Live', postponed: 'Postponed', cancelled: 'Cancelled', notStarted: 'Not started',
    matchCentre: 'Match centre', commentary: 'Live commentary', lineups: 'Line-ups',
    stats: 'Stats', whereToWatch: 'Where to watch', venue: 'Venue', competition: 'Competition',
    relatedNews: 'Related news', backToMatches: "Today's matches", viewMatch: 'Match centre',
    teamsInNews: 'Teams in this story',
    sports: 'Sports',
    live: 'Live',
    starters: 'Starting XI', substitutes: 'Substitutes', coach: 'Coach', formation: 'Formation',
    latestNews: 'Latest news', readAtSource: 'Read the full story at', source: 'Source', published: 'Published',
    noCommentary: 'Live commentary starts at kick-off.',
    updated: 'Updated', autoRefresh: 'Refreshes automatically every minute', allTimesNote: 'All times in Morocco time',
    advertisement: 'Advertisement', dataSources: 'Data sources', legalNote: 'We do not stream any match. This site shows scores, news and line-ups, with links to the official broadcaster in your country.',
    whereWatchNote: 'Broadcast rights vary by country. The channels below come from ESPN data and may not cover yours.',
    officialList: 'Official broadcaster list', allLeagues: 'All leagues', allNews: 'All news',
    moreMatches: 'More matches', topLeagues: 'Top leagues', readMore: 'Read more',
    metaHome: (n) => `Today's football: ${n} matches, live scores, fixtures and results`,
    metaMatch: (h, a) => `${h} vs ${a}: live score, line-ups, stats and commentary`,
    metaLeague: (l) => `${l}: table, results and fixtures`,
    metaNews: (t) => t,
    langSwitch: 'Language',
    watchTitle: 'Where to watch', tv: 'TV', stream: 'Stream', region: 'Region',
    goals: 'Goals', kickoffTime: 'Kick-off', status: 'Status', minute: 'Minute',
  },
  fr: {
    tagline: 'Scores en direct, calendrier, classements et actualités du football',
    home: 'Accueil', scores: 'Scores', news: 'Actualités', leagues: 'Championnats', about: 'À propos',
    liveNow: 'En direct', today: "Aujourd'hui", yesterday: 'Hier', tomorrow: 'Demain',
    matches: 'Matchs', noMatches: 'Aucun match ce jour.',
    fixtures: 'Calendrier', results: 'Résultats', standings: 'Classement', table: 'Classement',
    pos: 'Pos', team: 'Équipe', played: 'J', won: 'G', drawn: 'N', lost: 'P',
    gf: 'BP', ga: 'BC', gd: 'Diff', pts: 'Pts', form: '5 derniers',
    kickoff: 'Coup d’envoi', fullTime: 'Fin du match', halfTime: 'Mi-temps',
    live: 'Direct', postponed: 'Reporté', cancelled: 'Annulé', notStarted: 'Pas encore commencé',
    matchCentre: 'Centre du match', commentary: 'Commentaire en direct', lineups: 'Compositions',
    stats: 'Statistiques', whereToWatch: 'Où regarder', venue: 'Stade', competition: 'Compétition',
    relatedNews: 'Actualités liées', backToMatches: 'Les matchs du jour', viewMatch: 'Centre du match',
    teamsInNews: 'Équipes concernées',
    sports: 'Sports',
    live: 'Direct',
    starters: 'Titulaires', substitutes: 'Remplaçants', coach: 'Entraîneur', formation: 'Système',
    latestNews: 'Dernières actualités', readAtSource: 'Lire l’article complet sur', source: 'Source', published: 'Publié',
    noCommentary: 'Le commentaire en direct commence au coup d’envoi.',
    updated: 'Mis à jour', autoRefresh: 'Actualisation automatique chaque minute', allTimesNote: 'Heures à l’heure du Maroc',
    advertisement: 'Publicité', dataSources: 'Sources des données', legalNote: 'Nous ne diffusons aucun match. Ce site affiche les scores, les actualités et les compositions, avec des liens vers le diffuseur officiel de votre pays.',
    whereWatchNote: 'Les droits de diffusion varient selon les pays. Les chaînes ci-dessous proviennent des données ESPN et peuvent ne pas couvrir le vôtre.',
    officialList: 'Liste officielle des diffuseurs', allLeagues: 'Tous les championnats', allNews: 'Toutes les actualités',
    moreMatches: 'Autres matchs', topLeagues: 'Championnats majeurs', readMore: 'Lire la suite',
    metaHome: (n) => `Football du jour : ${n} matchs, scores en direct, résultats et calendrier`,
    metaMatch: (h, a) => `${h} - ${a} : score en direct, compositions, statistiques et commentaire`,
    metaLeague: (l) => `${l} : classement, résultats et calendrier`,
    metaNews: (t) => t,
    langSwitch: 'Langue',
    watchTitle: 'Où regarder', tv: 'TV', stream: 'Streaming', region: 'Région',
    goals: 'Buts', kickoffTime: 'Coup d’envoi', status: 'Statut', minute: 'Minute',
  },
  es: {
    tagline: 'Resultados en vivo, calendario, clasificaciones y noticias de fútbol',
    home: 'Inicio', scores: 'Resultados', news: 'Noticias', leagues: 'Ligas', about: 'Acerca de',
    liveNow: 'En vivo', today: 'Hoy', yesterday: 'Ayer', tomorrow: 'Mañana',
    matches: 'Partidos', noMatches: 'No hay partidos este día.',
    fixtures: 'Calendario', results: 'Resultados', standings: 'Clasificación', table: 'Clasificación',
    pos: 'Pos', team: 'Equipo', played: 'PJ', won: 'G', drawn: 'E', lost: 'P',
    gf: 'GF', ga: 'GC', gd: 'DG', pts: 'Pts', form: 'Últimos 5',
    kickoff: 'Inicio', fullTime: 'Final', halfTime: 'Descanso',
    live: 'En vivo', postponed: 'Aplazado', cancelled: 'Cancelado', notStarted: 'Sin empezar',
    matchCentre: 'Centro del partido', commentary: 'Narración en vivo', lineups: 'Alineaciones',
    stats: 'Estadísticas', whereToWatch: 'Dónde verlo', venue: 'Estadio', competition: 'Competición',
    relatedNews: 'Noticias relacionadas', backToMatches: 'Partidos de hoy', viewMatch: 'Centro del partido',
    teamsInNews: 'Equipos en esta noticia',
    sports: 'Deportes',
    live: 'En directo',
    starters: 'Titulares', substitutes: 'Suplentes', coach: 'Entrenador', formation: 'Sistema',
    latestNews: 'Últimas noticias', readAtSource: 'Lee la noticia completa en', source: 'Fuente', published: 'Publicado',
    noCommentary: 'La narración empieza en el pitido inicial.',
    updated: 'Actualizado', autoRefresh: 'Se actualiza cada minuto', allTimesNote: 'Horários na hora de Marrocos',
    advertisement: 'Publicidad', dataSources: 'Fuentes de datos', legalNote: 'No emitimos ningún partido. Esta web muestra resultados, noticias y alineaciones, con enlaces al emisor oficial de tu país.',
    whereWatchNote: 'Los derechos de emisión cambian según el país. Los canales de abajo vienen de datos de ESPN y puede que no cubran el tuyo.',
    officialList: 'Lista oficial de emisores', allLeagues: 'Todas las ligas', allNews: 'Todas las noticias',
    moreMatches: 'Más partidos', topLeagues: 'Ligas principales', readMore: 'Leer más',
    metaHome: (n) => `Fútbol de hoy: ${n} partidos, resultados en vivo, calendario y clasificación`,
    metaMatch: (h, a) => `${h} vs ${a}: resultado en vivo, alineaciones, estadísticas y narración`,
    metaLeague: (l) => `${l}: clasificación, resultados y calendario`,
    metaNews: (t) => t,
    langSwitch: 'Idioma',
    watchTitle: 'Dónde verlo', tv: 'TV', stream: 'Streaming', region: 'Región',
    goals: 'Goles', kickoffTime: 'Inicio', status: 'Estado', minute: 'Minuto',
  },
  pt: {
    tagline: 'Resultados ao vivo, jogos, classificações e notícias de futebol',
    home: 'Início', scores: 'Resultados', news: 'Notícias', leagues: 'Ligas', about: 'Sobre',
    liveNow: 'Ao vivo', today: 'Hoje', yesterday: 'Ontem', tomorrow: 'Amanhã',
    matches: 'Jogos', noMatches: 'Não há jogos neste dia.',
    fixtures: 'Jogos', results: 'Resultados', standings: 'Classificação', table: 'Classificação',
    pos: 'Pos', team: 'Equipa', played: 'J', won: 'V', drawn: 'E', lost: 'D',
    gf: 'GM', ga: 'GS', gd: 'DG', pts: 'Pts', form: 'Últimos 5',
    kickoff: 'Início', fullTime: 'Fim do jogo', halfTime: 'Intervalo',
    live: 'Ao vivo', postponed: 'Adiado', cancelled: 'Cancelado', notStarted: 'Não começou',
    matchCentre: 'Centro do jogo', commentary: 'Comentário ao vivo', lineups: 'Escalações',
    stats: 'Estatísticas', whereToWatch: 'Onde ver', venue: 'Estádio', competition: 'Competição',
    relatedNews: 'Notícias relacionadas', backToMatches: 'Jogos de hoje', viewMatch: 'Centro do jogo',
    teamsInNews: 'Equipes nesta notícia',
    sports: 'Esportes',
    live: 'Ao vivo',
    starters: 'Titulares', substitutes: 'Suplentes', coach: 'Treinador', formation: 'Sistema',
    latestNews: 'Últimas notícias', readAtSource: 'Leia a notícia completa em', source: 'Fonte', published: 'Publicado',
    noCommentary: 'O comentário começa no apito inicial.',
    updated: 'Atualizado', autoRefresh: 'Atualiza automaticamente a cada minuto', allTimesNote: 'Horários na hora de Marrocos',
    advertisement: 'Publicidade', dataSources: 'Fontes de dados', legalNote: 'Não transmitimos nenhum jogo. Este site mostra resultados, notícias e escalações, com links para o emissor oficial do seu país.',
    whereWatchNote: 'Os direitos de transmissão variam por país. Os canais abaixo vêm dos dados da ESPN e podem não cobrir o seu.',
    officialList: 'Lista oficial de emissores', allLeagues: 'Todas as ligas', allNews: 'Todas as notícias',
    moreMatches: 'Mais jogos', topLeagues: 'Principais ligas', readMore: 'Ler mais',
    metaHome: (n) => `Futebol de hoje: ${n} jogos, resultados ao vivo, calendário e classificação`,
    metaMatch: (h, a) => `${h} x ${a}: resultado ao vivo, escalações, estatísticas e comentário`,
    metaLeague: (l) => `${l}: classificação, resultados e jogos`,
    metaNews: (t) => t,
    langSwitch: 'Idioma',
    watchTitle: 'Onde ver', tv: 'TV', stream: 'Streaming', region: 'Região',
    goals: 'Golos', kickoffTime: 'Início', status: 'Estado', minute: 'Minuto',
  },
  de: {
    tagline: 'Live-Ergebnisse, Spielplan, Tabellen und Fußball-News',
    home: 'Start', scores: 'Ergebnisse', news: 'News', leagues: 'Ligen', about: 'Über uns',
    liveNow: 'Jetzt live', today: 'Heute', yesterday: 'Gestern', tomorrow: 'Morgen',
    matches: 'Spiele', noMatches: 'An diesem Tag keine Spiele.',
    fixtures: 'Spielplan', results: 'Ergebnisse', standings: 'Tabelle', table: 'Tabelle',
    pos: 'Pl', team: 'Team', played: 'Sp', won: 'S', drawn: 'U', lost: 'N',
    gf: 'T', ga: 'GT', gd: 'Diff', pts: 'Pkt', form: 'Letzte 5',
    kickoff: 'Anstoß', fullTime: 'Spielende', halfTime: 'Halbzeit',
    live: 'Live', postponed: 'Verlegt', cancelled: 'Abgesagt', notStarted: 'Noch nicht begonnen',
    matchCentre: 'Spielzentrum', commentary: 'Live-Ticker', lineups: 'Aufstellungen',
    stats: 'Statistik', whereToWatch: 'Wo ansehen', venue: 'Stadion', competition: 'Wettbewerb',
    relatedNews: 'Verwandte News', backToMatches: 'Spiele von heute', viewMatch: 'Spielzentrum',
    teamsInNews: 'Vereine in dieser Meldung',
    sports: 'Sport',
    live: 'Live',
    starters: 'Startelf', substitutes: 'Ersatzbank', coach: 'Trainer', formation: 'System',
    latestNews: 'Neueste News', readAtSource: 'Ganzen Artikel lesen bei', source: 'Quelle', published: 'Veröffentlicht',
    noCommentary: 'Der Live-Ticker startet mit dem Anpfiff.',
    updated: 'Aktualisiert', autoRefresh: 'Aktualisiert sich jede Minute', allTimesNote: 'Alle Zeiten in marokkanischer Zeit',
    advertisement: 'Anzeige', dataSources: 'Datenquellen', legalNote: 'Wir übertragen kein Spiel. Diese Seite zeigt Ergebnisse, News und Aufstellungen, mit Links zum offiziellen Sender in deinem Land.',
    whereWatchNote: 'Übertragungsrechte sind je nach Land unterschiedlich. Die Sender unten stammen aus ESPN-Daten und decken dein Land möglicherweise nicht ab.',
    officialList: 'Offizielle Senderliste', allLeagues: 'Alle Ligen', allNews: 'Alle News',
    moreMatches: 'Weitere Spiele', topLeagues: 'Top-Ligen', readMore: 'Weiterlesen',
    metaHome: (n) => `Fußball heute: ${n} Spiele, Live-Ergebnisse, Spielplan und Tabellen`,
    metaMatch: (h, a) => `${h} gegen ${a}: Live-Ergebnis, Aufstellungen, Statistik und Ticker`,
    metaLeague: (l) => `${l}: Tabelle, Ergebnisse und Spielplan`,
    metaNews: (t) => t,
    langSwitch: 'Sprache',
    watchTitle: 'Wo ansehen', tv: 'TV', stream: 'Stream', region: 'Region',
    goals: 'Tore', kickoffTime: 'Anstoß', status: 'Status', minute: 'Minute',
  },
  it: {
    tagline: 'Risultati in diretta, calendario, classifiche e notizie di calcio',
    home: 'Home', scores: 'Risultati', news: 'Notizie', leagues: 'Campionati', about: 'Chi siamo',
    liveNow: 'In diretta', today: 'Oggi', yesterday: 'Ieri', tomorrow: 'Domani',
    matches: 'Partite', noMatches: 'Nessuna partita in questo giorno.',
    fixtures: 'Calendario', results: 'Risultati', standings: 'Classifica', table: 'Classifica',
    pos: 'Pos', team: 'Squadra', played: 'G', won: 'V', drawn: 'N', lost: 'P',
    gf: 'GF', ga: 'GS', gd: 'DR', pts: 'Pti', form: 'Ultime 5',
    kickoff: 'Calcio d’inizio', fullTime: 'Fine partita', halfTime: 'Intervallo',
    live: 'Diretta', postponed: 'Rinviata', cancelled: 'Annullata', notStarted: 'Non iniziata',
    matchCentre: 'Centro partita', commentary: 'Cronaca in diretta', lineups: 'Formazioni',
    stats: 'Statistiche', whereToWatch: 'Dove vederla', venue: 'Stadio', competition: 'Competizione',
    relatedNews: 'Notizie correlate', backToMatches: 'Partite di oggi', viewMatch: 'Centro partita',
    teamsInNews: 'Squadre nella notizia',
    sports: 'Sport',
    live: 'Diretta',
    starters: 'Titolari', substitutes: 'Panchina', coach: 'Allenatore', formation: 'Modulo',
    latestNews: 'Ultime notizie', readAtSource: 'Leggi l’articolo completo su', source: 'Fonte', published: 'Pubblicato',
    noCommentary: 'La cronaca inizia al fischio d’inizio.',
    updated: 'Aggiornato', autoRefresh: 'Si aggiorna ogni minuto', allTimesNote: 'Orari nell’ora del Marocco',
    advertisement: 'Pubblicità', dataSources: 'Fonti dei dati', legalNote: 'Non trasmettiamo nessuna partita. Il sito mostra risultati, notizie e formazioni, con link all’emittente ufficiale del tuo paese.',
    whereWatchNote: 'I diritti tv cambiano da paese a paese. I canali qui sotto vengono dai dati ESPN e potrebbero non coprire il tuo.',
    officialList: 'Elenco ufficiale degli emittenti', allLeagues: 'Tutti i campionati', allNews: 'Tutte le notizie',
    moreMatches: 'Altre partite', topLeagues: 'Campionati principali', readMore: 'Leggi di più',
    metaHome: (n) => `Calcio di oggi: ${n} partite, risultati in diretta, calendario e classifiche`,
    metaMatch: (h, a) => `${h} contro ${a}: risultato in diretta, formazioni, statistiche e cronaca`,
    metaLeague: (l) => `${l}: classifica, risultati e calendario`,
    metaNews: (t) => t,
    langSwitch: 'Lingua',
    watchTitle: 'Dove vederla', tv: 'TV', stream: 'Streaming', region: 'Regione',
    goals: 'Gol', kickoffTime: 'Calcio d’inizio', status: 'Stato', minute: 'Minuto',
  },
  tr: {
    tagline: 'Canlı skorlar, fikstür, puan durumu ve futbol haberleri',
    home: 'Ana sayfa', scores: 'Skorlar', news: 'Haberler', leagues: 'Ligler', about: 'Hakkında',
    liveNow: 'Şu an canlı', today: 'Bugün', yesterday: 'Dün', tomorrow: 'Yarın',
    matches: 'Maçlar', noMatches: 'Bu günde maç yok.',
    fixtures: 'Fikstür', results: 'Sonuçlar', standings: 'Puan durumu', table: 'Puan durumu',
    pos: 'S', team: 'Takım', played: 'O', won: 'G', drawn: 'B', lost: 'M',
    gf: 'A', ga: 'Y', gd: 'AV', pts: 'P', form: 'Son 5',
    kickoff: 'Başlama', fullTime: 'Maç sonu', halfTime: 'İlk yarı',
    live: 'Canlı', postponed: 'Ertelendi', cancelled: 'İptal', notStarted: 'Başlamadı',
    matchCentre: 'Maç merkezi', commentary: 'Canlı anlatım', lineups: 'Kadrolar',
    stats: 'İstatistik', whereToWatch: 'Nerede izlenir', venue: 'Stadyum', competition: 'Turnuva',
    relatedNews: 'İlgili haberler', backToMatches: 'Bugünün maçları', viewMatch: 'Maç merkezi',
    teamsInNews: 'Bu haberdeki takımlar',
    sports: 'Sporlar',
    live: 'Canlı',
    starters: 'İlk 11', substitutes: 'Yedekler', coach: 'Teknik direktör', formation: 'Diziliş',
    latestNews: 'Son haberler', readAtSource: 'Haberin tamamı:', source: 'Kaynak', published: 'Yayın',
    noCommentary: 'Canlı anlatım başlama düdüğüyle başlar.',
    updated: 'Güncellendi', autoRefresh: 'Her dakika otomatik yenilenir', allTimesNote: 'Tüm saatler Fas saatine göredir',
    advertisement: 'Reklam', dataSources: 'Veri kaynakları', legalNote: 'Hiçbir maçı yayınlamıyoruz. Site yalnızca skor, haber ve kadroları gösterir; ülkenizdeki resmi yayıncıya bağlantı verir.',
    whereWatchNote: 'Yayın hakları ülkeye göre değişir. Aşağıdaki kanallar ESPN verisinden gelir ve ülkenizi kapsamayabilir.',
    officialList: 'Resmi yayıncı listesi', allLeagues: 'Tüm ligler', allNews: 'Tüm haberler',
    moreMatches: 'Diğer maçlar', topLeagues: 'Öne çıkan ligler', readMore: 'Devamını oku',
    metaHome: (n) => `Bugünün futbolu: ${n} maç, canlı skorlar, fikstür ve sonuçlar`,
    metaMatch: (h, a) => `${h} - ${a}: canlı skor, kadrolar, istatistikler ve anlatım`,
    metaLeague: (l) => `${l}: puan durumu, sonuçlar ve fikstür`,
    metaNews: (t) => t,
    langSwitch: 'Dil',
    watchTitle: 'Nerede izlenir', tv: 'TV', stream: 'Yayın', region: 'Bölge',
    goals: 'Goller', kickoffTime: 'Başlama', status: 'Durum', minute: 'Dakika',
  },
};

// Section headings that were hard-coded as "Arabic or English" and left English words
// inside the French, Spanish, German, Italian, Turkish and Portuguese match pages.
Object.assign(S.fr, { matchFacts: 'Fiche du match', lastFive: 'Cinq derniers matchs' });
Object.assign(S.es, { matchFacts: 'Ficha del partido', lastFive: 'Últimos cinco partidos' });
Object.assign(S.pt, { matchFacts: 'Ficha do jogo', lastFive: 'Últimos cinco jogos' });
Object.assign(S.de, { matchFacts: 'Spieldaten', lastFive: 'Letzte fünf Spiele' });
Object.assign(S.it, { matchFacts: 'Scheda partita', lastFive: 'Ultime cinque partite' });
Object.assign(S.tr, { matchFacts: 'Maç bilgileri', lastFive: 'Son beş maç' });
Object.assign(S.ar, { matchFacts: 'بطاقة المباراة', lastFive: 'آخر خمس مباريات' });
Object.assign(S.en, { matchFacts: 'Match facts', lastFive: 'Last five' });
Object.assign(S.ar, { inTable: 'في الترتيب' });
Object.assign(S.en, { inTable: 'In the table' });
Object.assign(S.fr, { inTable: 'Au classement' });
Object.assign(S.es, { inTable: 'En la tabla' });
Object.assign(S.pt, { inTable: 'Na tabela' });
Object.assign(S.de, { inTable: 'In der Tabelle' });
Object.assign(S.it, { inTable: 'In classifica' });
Object.assign(S.tr, { inTable: 'Puan durumunda' });
// Fact-table labels for the match page.
Object.assign(S.ar, { round: 'الدور', attendance: 'الحضور' });
Object.assign(S.en, { round: 'Round', attendance: 'Attendance' });
Object.assign(S.fr, { round: 'Tour', attendance: 'Affluence' });
Object.assign(S.es, { round: 'Ronda', attendance: 'Asistencia' });
Object.assign(S.pt, { round: 'Fase', attendance: 'Público' });
Object.assign(S.de, { round: 'Runde', attendance: 'Zuschauer' });
Object.assign(S.it, { round: 'Turno', attendance: 'Spettatori' });
Object.assign(S.tr, { round: 'Tur', attendance: 'Seyirci' });

// Team page and pinned-team strings. These were arabic-or-english ternaries, which put
// English headings on six editions.
Object.assign(S.ar, { position: 'المركز', recentResults: 'آخر النتائج', nextMatches: 'المباريات القادمة', pinTeam: 'ثبّت فريقي', pinnedTeam: 'فريقك مثبّت', unpin: 'أزل التثبيت', myTeam: 'فريقي' });
Object.assign(S.en, { position: 'Position', recentResults: 'Recent results', nextMatches: 'Next matches', pinTeam: 'Pin my team', pinnedTeam: 'Pinned', unpin: 'Unpin', myTeam: 'My team' });
Object.assign(S.fr, { position: 'Position', recentResults: 'Derniers résultats', nextMatches: 'Prochains matchs', pinTeam: 'Épingler mon équipe', pinnedTeam: 'Épinglée', unpin: 'Détacher', myTeam: 'Mon équipe' });
Object.assign(S.es, { position: 'Posición', recentResults: 'Últimos resultados', nextMatches: 'Próximos partidos', pinTeam: 'Fijar mi equipo', pinnedTeam: 'Fijado', unpin: 'Quitar', myTeam: 'Mi equipo' });
Object.assign(S.pt, { position: 'Posição', recentResults: 'Últimos resultados', nextMatches: 'Próximos jogos', pinTeam: 'Fixar a minha equipa', pinnedTeam: 'Fixada', unpin: 'Remover', myTeam: 'A minha equipa' });
Object.assign(S.de, { position: 'Platz', recentResults: 'Letzte Ergebnisse', nextMatches: 'Nächste Spiele', pinTeam: 'Mein Verein', pinnedTeam: 'Angeheftet', unpin: 'Lösen', myTeam: 'Mein Verein' });
Object.assign(S.it, { position: 'Posizione', recentResults: 'Ultimi risultati', nextMatches: 'Prossime partite', pinTeam: 'Fissa la mia squadra', pinnedTeam: 'Fissata', unpin: 'Rimuovi', myTeam: 'La mia squadra' });
Object.assign(S.tr, { position: 'Sıra', recentResults: 'Son sonuçlar', nextMatches: 'Sonraki maçlar', pinTeam: 'Takımımı sabitle', pinnedTeam: 'Sabitlendi', unpin: 'Kaldır', myTeam: 'Takımım' });

// Match page: the two blocks a visitor opens a match for.
Object.assign(S.ar, { headToHead: 'المواجهات المباشرة' });
Object.assign(S.en, { headToHead: 'Head to head' });
Object.assign(S.fr, { headToHead: 'Confrontations' });
Object.assign(S.es, { headToHead: 'Enfrentamientos' });
Object.assign(S.pt, { headToHead: 'Confrontos' });
Object.assign(S.de, { headToHead: 'Direkter Vergleich' });
Object.assign(S.it, { headToHead: 'Precedenti' });
Object.assign(S.tr, { headToHead: 'Karşılaşmalar' });

// Reels: our own vertical videos, played in the page.
Object.assign(S.ar, { reels: 'ريلز', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.en, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.fr, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.es, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.pt, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.de, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.it, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });
Object.assign(S.tr, { reels: 'Reels', reelsIntro: 'Local stories from Moroccan and African football. Stay right here to hit play. Start with the full-length feature at the top. New phone-shaped clips land below as production finishes.' });






export function t(lang, key, ...args) {
  const dict = S[lang] || S.en;
  const v = dict[key] !== undefined ? dict[key] : (S.en[key] !== undefined ? S.en[key] : key);
  return typeof v === 'function' ? v(...args) : v;
}

// Live commentary lines, built from structured match events (never copied text).
const C = {
  ar: {
    kickoff: (h, a) => `انطلاق المباراة بين ${h} و${a}.`,
    halfTime: (h, a, s) => `نهاية الشوط الأول: ${s}.`,
    secondHalf: () => 'انطلاق الشوط الثاني.',
    fullTime: (h, a, s) => `نهاية المباراة: ${s}.`,
    goal: (p, team, s, m) => `هدف! ${p} يسجل لـ${team} في الدقيقة ${m}. النتيجة ${s}.`,
    ownGoal: (p, team, s, m) => `هدف في مرماه! ${p} (${team}) في الدقيقة ${m}. النتيجة ${s}.`,
    penalty: (p, team, s, m) => `هدف من ركلة جزاء! ${p} لـ${team} في الدقيقة ${m}. النتيجة ${s}.`,
    penaltyMissed: (p, team, m) => `ركلة جزاء مهدرة من ${p} (${team}) في الدقيقة ${m}.`,
    yellow: (p, team, m) => `بطاقة صفراء لـ${p} (${team}) في الدقيقة ${m}.`,
    red: (p, team, m) => `بطاقة حمراء! ${p} (${team}) يخرج في الدقيقة ${m}.`,
    sub: (pin, pout, team, m) => `تبديل في ${team}: ${pin} يدخل مكان ${pout} (د ${m}).`,
    var: (team, m) => `مراجعة الفيديو (VAR) لصالح ${team} في الدقيقة ${m}.`,
    delay: (m) => `توقف اللعب في الدقيقة ${m}.`,
    extra: () => 'انطلاق الوقت الإضافي.',
    score: (s) => `النتيجة الآن ${s}.`,
  },
  en: {
    kickoff: (h, a) => `Kick-off: ${h} vs ${a}.`,
    halfTime: (h, a, s) => `Half time: ${s}.`,
    secondHalf: () => 'Second half under way.',
    fullTime: (h, a, s) => `Full time: ${s}.`,
    goal: (p, team, s, m) => `GOAL! ${p} scores for ${team} in the ${m}th minute. ${s}.`,
    ownGoal: (p, team, s, m) => `Own goal! ${p} (${team}) in the ${m}th minute. ${s}.`,
    penalty: (p, team, s, m) => `Penalty scored! ${p} for ${team} in the ${m}th minute. ${s}.`,
    penaltyMissed: (p, team, m) => `Penalty missed by ${p} (${team}) in the ${m}th minute.`,
    yellow: (p, team, m) => `Yellow card for ${p} (${team}), ${m}th minute.`,
    red: (p, team, m) => `Red card! ${p} (${team}) is off in the ${m}th minute.`,
    sub: (pin, pout, team, m) => `${team} substitution: ${pin} replaces ${pout} (${m}th minute).`,
    var: (team, m) => `VAR check involving ${team}, ${m}th minute.`,
    delay: (m) => `Play stopped in the ${m}th minute.`,
    extra: () => 'Extra time under way.',
    score: (s) => `Score now ${s}.`,
  },
  fr: {
    kickoff: (h, a) => `Coup d’envoi : ${h} - ${a}.`,
    halfTime: (h, a, s) => `Mi-temps : ${s}.`,
    secondHalf: () => 'La seconde période commence.',
    fullTime: (h, a, s) => `Fin du match : ${s}.`,
    goal: (p, team, s, m) => `BUT ! ${p} marque pour ${team} à la ${m}e minute. ${s}.`,
    ownGoal: (p, team, s, m) => `But contre son camp de ${p} (${team}), ${m}e minute. ${s}.`,
    penalty: (p, team, s, m) => `But sur penalty de ${p} (${team}), ${m}e minute. ${s}.`,
    penaltyMissed: (p, team, m) => `Penalty manqué par ${p} (${team}), ${m}e minute.`,
    yellow: (p, team, m) => `Carton jaune pour ${p} (${team}), ${m}e minute.`,
    red: (p, team, m) => `Carton rouge ! ${p} (${team}) expulsé à la ${m}e minute.`,
    sub: (pin, pout, team, m) => `Changement pour ${team} : ${pin} remplace ${pout} (${m}e).`,
    var: (team, m) => `Arbitrage vidéo (VAR) pour ${team}, ${m}e minute.`,
    delay: (m) => `Jeu interrompu à la ${m}e minute.`,
    extra: () => 'Prolongations.',
    score: (s) => `Score : ${s}.`,
  },
  es: {
    kickoff: (h, a) => `Comienza el partido: ${h} - ${a}.`,
    halfTime: (h, a, s) => `Descanso: ${s}.`,
    secondHalf: () => 'Comienza la segunda parte.',
    fullTime: (h, a, s) => `Final: ${s}.`,
    goal: (p, team, s, m) => `¡GOL! ${p} marca para ${team} en el minuto ${m}. ${s}.`,
    ownGoal: (p, team, s, m) => `Gol en propia puerta de ${p} (${team}), minuto ${m}. ${s}.`,
    penalty: (p, team, s, m) => `Gol de penalti de ${p} (${team}), minuto ${m}. ${s}.`,
    penaltyMissed: (p, team, m) => `Penalti fallado por ${p} (${team}), minuto ${m}.`,
    yellow: (p, team, m) => `Tarjeta amarilla para ${p} (${team}), minuto ${m}.`,
    red: (p, team, m) => `¡Roja! ${p} (${team}) expulsado en el minuto ${m}.`,
    sub: (pin, pout, team, m) => `Cambio en ${team}: ${pin} por ${pout} (min. ${m}).`,
    var: (team, m) => `Revisión del VAR para ${team}, minuto ${m}.`,
    delay: (m) => `Juego detenido en el minuto ${m}.`,
    extra: () => 'Prórroga en juego.',
    score: (s) => `Resultado: ${s}.`,
  },
  pt: {
    kickoff: (h, a) => `Começa o jogo: ${h} - ${a}.`,
    halfTime: (h, a, s) => `Intervalo: ${s}.`,
    secondHalf: () => 'Começa a segunda parte.',
    fullTime: (h, a, s) => `Fim do jogo: ${s}.`,
    goal: (p, team, s, m) => `GOLO! ${p} marca pelo ${team} aos ${m} minutos. ${s}.`,
    ownGoal: (p, team, s, m) => `Golo contra de ${p} (${team}), aos ${m} minutos. ${s}.`,
    penalty: (p, team, s, m) => `Golo de penálti de ${p} (${team}), aos ${m} minutos. ${s}.`,
    penaltyMissed: (p, team, m) => `Penálti falhado por ${p} (${team}), aos ${m} minutos.`,
    yellow: (p, team, m) => `Cartão amarelo para ${p} (${team}), aos ${m} minutos.`,
    red: (p, team, m) => `Cartão vermelho! ${p} (${team}) expulso aos ${m} minutos.`,
    sub: (pin, pout, team, m) => `Substituição no ${team}: ${pin} entra, sai ${pout} (${m} min).`,
    var: (team, m) => `Revisão do VAR para ${team}, aos ${m} minutos.`,
    delay: (m) => `Jogo parado aos ${m} minutos.`,
    extra: () => 'Prolongamento em curso.',
    score: (s) => `Resultado: ${s}.`,
  },
  de: {
    kickoff: (h, a) => `Anpfiff: ${h} gegen ${a}.`,
    halfTime: (h, a, s) => `Halbzeit: ${s}.`,
    secondHalf: () => 'Zweite Halbzeit läuft.',
    fullTime: (h, a, s) => `Spielende: ${s}.`,
    goal: (p, team, s, m) => `TOR! ${p} trifft für ${team} in der ${m}. Minute. ${s}.`,
    ownGoal: (p, team, s, m) => `Eigentor von ${p} (${team}), ${m}. Minute. ${s}.`,
    penalty: (p, team, s, m) => `Elfmeter verwandelt! ${p} für ${team}, ${m}. Minute. ${s}.`,
    penaltyMissed: (p, team, m) => `Elfmeter verschossen von ${p} (${team}), ${m}. Minute.`,
    yellow: (p, team, m) => `Gelbe Karte für ${p} (${team}), ${m}. Minute.`,
    red: (p, team, m) => `Rote Karte! ${p} (${team}) fliegt in der ${m}. Minute.`,
    sub: (pin, pout, team, m) => `Wechsel bei ${team}: ${pin} kommt für ${pout} (${m}.).`,
    var: (team, m) => `VAR-Check zu ${team}, ${m}. Minute.`,
    delay: (m) => `Spiel unterbrochen in der ${m}. Minute.`,
    extra: () => 'Verlängerung läuft.',
    score: (s) => `Spielstand: ${s}.`,
  },
  it: {
    kickoff: (h, a) => `Calcio d’inizio: ${h} contro ${a}.`,
    halfTime: (h, a, s) => `Intervallo: ${s}.`,
    secondHalf: () => 'Inizia il secondo tempo.',
    fullTime: (h, a, s) => `Fine partita: ${s}.`,
    goal: (p, team, s, m) => `GOL! ${p} segna per ${team} al ${m}’. ${s}.`,
    ownGoal: (p, team, s, m) => `Autogol di ${p} (${team}) al ${m}’. ${s}.`,
    penalty: (p, team, s, m) => `Rigore segnato! ${p} per ${team} al ${m}’. ${s}.`,
    penaltyMissed: (p, team, m) => `Rigore sbagliato da ${p} (${team}) al ${m}’.`,
    yellow: (p, team, m) => `Cartellino giallo per ${p} (${team}) al ${m}’.`,
    red: (p, team, m) => `Cartellino rosso! ${p} (${team}) espulso al ${m}’.`,
    sub: (pin, pout, team, m) => `Cambio nel ${team}: ${pin} per ${pout} (${m}’).`,
    var: (team, m) => `Controllo VAR per ${team} al ${m}’.`,
    delay: (m) => `Gioco fermo al ${m}’.`,
    extra: () => 'Supplementari in corso.',
    score: (s) => `Risultato: ${s}.`,
  },
  tr: {
    kickoff: (h, a) => `Maç başladı: ${h} - ${a}.`,
    halfTime: (h, a, s) => `İlk yarı: ${s}.`,
    secondHalf: () => 'İkinci yarı başladı.',
    fullTime: (h, a, s) => `Maç sonu: ${s}.`,
    goal: (p, team, s, m) => `GOL! ${m}. dakikada ${p} ${team} adına ağları havalandırdı. ${s}.`,
    ownGoal: (p, team, s, m) => `Kendi kalesine gol! ${p} (${team}), ${m}. dakika. ${s}.`,
    penalty: (p, team, s, m) => `Penaltı golü! ${p} (${team}), ${m}. dakika. ${s}.`,
    penaltyMissed: (p, team, m) => `${p} (${team}) penaltıyı kaçırdı, ${m}. dakika.`,
    yellow: (p, team, m) => `Sarı kart: ${p} (${team}), ${m}. dakika.`,
    red: (p, team, m) => `Kırmızı kart! ${p} (${team}) oyundan atıldı, ${m}. dakika.`,
    sub: (pin, pout, team, m) => `${team} değişikliği: ${pin} girdi, ${pout} çıktı (${m}.).`,
    var: (team, m) => `VAR incelemesi: ${team}, ${m}. dakika.`,
    delay: (m) => `Oyun durdu, ${m}. dakika.`,
    extra: () => 'Uzatmalar başladı.',
    score: (s) => `Skor: ${s}.`,
  },
};

export function commentary(lang) { return C[lang] || C.en; }

// Competition names per language (English fallback).
const ALL_LEAGUES = [
  { slug: 'eng.1', ar: 'الدوري الإنجليزي الممتاز', en: 'Premier League', country: 'England', countryAr: 'إنجلترا', tier: 1 },
  { slug: 'esp.1', ar: 'الدوري الإسباني', en: 'LaLiga', country: 'Spain', countryAr: 'إسبانيا', tier: 1 },
  { slug: 'ita.1', ar: 'الدوري الإيطالي', en: 'Serie A', country: 'Italy', countryAr: 'إيطاليا', tier: 1 },
  { slug: 'ger.1', ar: 'الدوري الألماني', en: 'Bundesliga', country: 'Germany', countryAr: 'ألمانيا', tier: 1 },
  { slug: 'fra.1', ar: 'الدوري الفرنسي', en: 'Ligue 1', country: 'France', countryAr: 'فرنسا', tier: 1 },
  { slug: 'uefa.champions', ar: 'دوري أبطال أوروبا', en: 'UEFA Champions League', country: 'Europe', countryAr: 'أوروبا', tier: 1 },
  { slug: 'uefa.europa', ar: 'الدوري الأوروبي', en: 'UEFA Europa League', country: 'Europe', countryAr: 'أوروبا', tier: 2 },
  { slug: 'por.1', ar: 'الدوري البرتغالي', en: 'Primeira Liga', country: 'Portugal', countryAr: 'البرتغال', tier: 2 },
  { slug: 'ned.1', ar: 'الدوري الهولندي', en: 'Eredivisie', country: 'Netherlands', countryAr: 'هولندا', tier: 2 },
  { slug: 'tur.1', ar: 'الدوري التركي', en: 'Süper Lig', country: 'Turkey', countryAr: 'تركيا', tier: 2 },
  { slug: 'ksa.1', ar: 'الدوري السعودي', en: 'Saudi Pro League', country: 'Saudi Arabia', countryAr: 'السعودية', tier: 2 },
  { slug: 'bel.1', ar: 'الدوري البلجيكي', en: 'Belgian Pro League', country: 'Belgium', countryAr: 'بلجيكا', tier: 3 },
  { slug: 'gre.1', ar: 'الدوري اليوناني', en: 'Super League Greece', country: 'Greece', countryAr: 'اليونان', tier: 3 },
  { slug: 'sco.1', ar: 'الدوري الاسكتلندي', en: 'Scottish Premiership', country: 'Scotland', countryAr: 'اسكتلندا', tier: 3 },
  { slug: 'usa.1', ar: 'الدوري الأمريكي', en: 'MLS', country: 'USA', countryAr: 'أمريكا', tier: 2 },
  { slug: 'mex.1', ar: 'الدوري المكسيكي', en: 'Liga MX', country: 'Mexico', countryAr: 'المكسيك', tier: 2 },
  { slug: 'bra.1', ar: 'الدوري البرازيلي', en: 'Brasileirão', country: 'Brazil', countryAr: 'البرازيل', tier: 2 },
  { slug: 'arg.1', ar: 'الدوري الأرجنتيني', en: 'Liga Profesional', country: 'Argentina', countryAr: 'الأرجنتين', tier: 2 },
  { slug: 'caf.champions', ar: 'دوري أبطال أفريقيا', en: 'CAF Champions League', country: 'Africa', countryAr: 'أفريقيا', tier: 2 },
  { slug: 'aut.1', ar: 'الدوري النمساوي', en: 'Austrian Bundesliga', country: 'Austria', countryAr: 'النمسا', tier: 3 },
  { slug: 'den.1', ar: 'الدوري الدنماركي', en: 'Danish Superliga', country: 'Denmark', countryAr: 'الدنمارك', tier: 3 },
  // Continental competitions the feed already carries and we published nothing for.
  // Every one of these is in ESPN's index, so they are real pages, not placeholders.
  { slug: 'caf.nations', ar: 'كأس أمم أفريقيا', en: 'Africa Cup of Nations', country: 'Africa', countryAr: 'أفريقيا', tier: 1 },
  { slug: 'caf.nations_qual', ar: 'تصفيات كأس أمم أفريقيا', en: 'AFCON qualifying', country: 'Africa', countryAr: 'أفريقيا', tier: 2 },
  { slug: 'caf.confed', ar: 'كأس الكونفدرالية الأفريقية', en: 'CAF Confederation Cup', country: 'Africa', countryAr: 'أفريقيا', tier: 2 },
  { slug: 'caf.championship', ar: 'بطولة أمم أفريقيا للمحليين', en: 'African Nations Championship', country: 'Africa', countryAr: 'أفريقيا', tier: 3 },
  { slug: 'caf.w.nations', ar: 'كأس أمم أفريقيا للسيدات', en: "Women's Africa Cup of Nations", country: 'Africa', countryAr: 'أفريقيا', tier: 3 },
  { slug: 'afc.asian.cup', ar: 'كأس آسيا', en: 'AFC Asian Cup', country: 'Asia', countryAr: 'آسيا', tier: 1 },
  { slug: 'afc.champions', ar: 'دوري أبطال آسيا', en: 'AFC Champions League', country: 'Asia', countryAr: 'آسيا', tier: 1 },
  { slug: 'afc.cup', ar: 'كأس الاتحاد الآسيوي', en: 'AFC Cup', country: 'Asia', countryAr: 'آسيا', tier: 2 },
  { slug: 'fifa.world', ar: 'كأس العالم 2026', en: 'World Cup 2026', country: 'World', countryAr: 'العالم', tier: 1 },
  { slug: 'fifa.worldq.caf', ar: 'تصفيات كأس العالم — أفريقيا', en: 'World Cup qualifying — Africa', country: 'World', countryAr: 'العالم', tier: 2 },
  { slug: 'fifa.worldq.afc', ar: 'تصفيات كأس العالم — آسيا', en: 'World Cup qualifying — Asia', country: 'World', countryAr: 'العالم', tier: 2 },
  { slug: 'fifa.worldq.uefa', ar: 'تصفيات كأس العالم — أوروبا', en: 'World Cup qualifying — Europe', country: 'World', countryAr: 'العالم', tier: 2 },
  { slug: 'fifa.worldq.conmebol', ar: 'تصفيات كأس العالم — أمريكا الجنوبية', en: 'World Cup qualifying — South America', country: 'World', countryAr: 'العالم', tier: 3 },
  { slug: 'fifa.intercontinental_cup', ar: 'كأس القارات للأندية', en: 'FIFA Intercontinental Cup', country: 'World', countryAr: 'العالم', tier: 3 },
  { slug: 'conmebol.libertadores', ar: 'كأس ليبرتادوريس', en: 'Copa Libertadores', country: 'South America', countryAr: 'أمريكا الجنوبية', tier: 2 },
  { slug: 'concacaf.champions', ar: 'دوري أبطال الكونكاكاف', en: 'CONCACAF Champions Cup', country: 'North America', countryAr: 'أمريكا الشمالية', tier: 3 },
  // Second tiers of the five big leagues plus the continental and world competitions
  // whose tables ESPN serves. Every slug here was checked against the standings endpoint
  // on 22 Dec 2026: a slug that answers with no table is left out rather than given an
  // empty page.
  { slug: 'eng.2', ar: 'دوري البطولة الإنجليزي', en: 'EFL Championship', country: 'England', countryAr: 'إنجلترا', tier: 3 },
  { slug: 'esp.2', ar: 'دوري الدرجة الثانية الإسباني', en: 'LaLiga 2', country: 'Spain', countryAr: 'إسبانيا', tier: 3 },
  { slug: 'ita.2', ar: 'دوري الدرجة الثانية الإيطالي', en: 'Serie B', country: 'Italy', countryAr: 'إيطاليا', tier: 3 },
  { slug: 'ger.2', ar: 'دوري الدرجة الثانية الألماني', en: '2. Bundesliga', country: 'Germany', countryAr: 'ألمانيا', tier: 3 },
  { slug: 'fra.2', ar: 'دوري الدرجة الثانية الفرنسي', en: 'Ligue 2', country: 'France', countryAr: 'فرنسا', tier: 3 },
  { slug: 'ned.2', ar: 'دوري الدرجة الثانية الهولندي', en: 'Eerste Divisie', country: 'Netherlands', countryAr: 'هولندا', tier: 3 },
  { slug: 'jpn.1', ar: 'الدوري الياباني', en: 'J1 League', country: 'Japan', countryAr: 'اليابان', tier: 3 },
  { slug: 'aus.1', ar: 'الدوري الأسترالي', en: 'A-League Men', country: 'Australia', countryAr: 'أستراليا', tier: 3 },
  { slug: 'uefa.nations', ar: 'دوري الأمم الأوروبية', en: 'UEFA Nations League', country: 'Europe', countryAr: 'أوروبا', tier: 2 },
  { slug: 'uefa.euro', ar: 'كأس أمم أوروبا', en: 'UEFA European Championship', country: 'Europe', countryAr: 'أوروبا', tier: 1 },
  { slug: 'uefa.euroq', ar: 'تصفيات كأس أمم أوروبا', en: 'Euro qualifying', country: 'Europe', countryAr: 'أوروبا', tier: 3 },
  { slug: 'uefa.wchampions', ar: 'دوري أبطال أوروبا للسيدات', en: "UEFA Women's Champions League", country: 'Europe', countryAr: 'أوروبا', tier: 3 },
  { slug: 'conmebol.america', ar: 'كوبا أمريكا', en: 'Copa América', country: 'South America', countryAr: 'أمريكا الجنوبية', tier: 1 },
  { slug: 'conmebol.sudamericana', ar: 'كأس سود أمريكا', en: 'Copa Sudamericana', country: 'South America', countryAr: 'أمريكا الجنوبية', tier: 2 },
  { slug: 'concacaf.gold', ar: 'الكأس الذهبية', en: 'Concacaf Gold Cup', country: 'North America', countryAr: 'أمريكا الشمالية', tier: 2 },
  { slug: 'fifa.cwc', ar: 'كأس العالم للأندية', en: 'FIFA Club World Cup', country: 'World', countryAr: 'العالم', tier: 1 },
  { slug: 'fifa.wwc', ar: 'كأس العالم للسيدات', en: "FIFA Women's World Cup", country: 'World', countryAr: 'العالم', tier: 2 },
];
export const LEAGUES = LEAGUE_FILTER.length ? ALL_LEAGUES.filter((l) => LEAGUE_FILTER.includes(l.slug)) : ALL_LEAGUES;


// Competitions we do not have a working feed for. They still get a page: it names the
// competition and says plainly that we do not carry live data for it yet, which is
// better for a visitor and for search than a 404 or an empty table.
export const NO_SOURCE_LEAGUES = [
  { slug: 'mar.1', ar: 'البطولة الاحترافية المغربية', en: 'Botola Pro', country: 'Morocco', countryAr: 'المغرب' },
  { slug: 'egy.1', ar: 'الدوري المصري الممتاز', en: 'Egyptian Premier League', country: 'Egypt', countryAr: 'مصر' },
  { slug: 'alg.1', ar: 'الدوري الجزائري', en: 'Algerian Ligue 1', country: 'Algeria', countryAr: 'الجزائر' },
  { slug: 'tun.1', ar: 'الدوري التونسي', en: 'Tunisian Ligue 1', country: 'Tunisia', countryAr: 'تونس' },
  { slug: 'jor.1', ar: 'الدوري الأردني', en: 'Jordanian Pro League', country: 'Jordan', countryAr: 'الأردن' },
  { slug: 'qat.1', ar: 'دوري نجوم قطر', en: 'Qatar Stars League', country: 'Qatar', countryAr: 'قطر' },
  { slug: 'uae.1', ar: 'دوري أدنوك الإماراتي', en: 'UAE Pro League', country: 'UAE', countryAr: 'الإمارات' },
  { slug: 'kuw.1', ar: 'الدوري الكويتي', en: 'Kuwait Premier League', country: 'Kuwait', countryAr: 'الكويت' },
  { slug: 'irq.1', ar: 'الدوري العراقي', en: 'Iraq Stars League', country: 'Iraq', countryAr: 'العراق' },
];

const OTHER_LEAGUE = {
  ar: 'بطولات أخرى', en: 'Other competitions', fr: 'Autres compétitions', es: 'Otras competiciones',
  pt: 'Outras competições', de: 'Weitere Wettbewerbe', it: 'Altre competizioni', tr: 'Diğer turnuvalar',
};
export function leagueName(lang, slug, fallback) {
  if (!slug || slug === 'other' || slug === 'none') return OTHER_LEAGUE[lang] || OTHER_LEAGUE.en;
  const l = LEAGUES.find((x) => x.slug === slug);
  if (!l) return fallback || OTHER_LEAGUE[lang] || OTHER_LEAGUE.en;
  if (lang === 'ar') return l.ar;
  return l.en;
}
