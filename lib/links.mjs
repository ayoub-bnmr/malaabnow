// Link-in-bio: one short URL for the Instagram bio, on our own domain.
// Only accounts we actually run appear here. A slot stays empty until its handle
// exists, because a link to an account that does not exist is worse than none.
export const SOCIALS = [
  { id: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/kooranowfootball/' },
  // MalaabNow's own Facebook page. The slot stays empty until the page URL is
  // confirmed: a link to a page that does not exist is worse than none.
  { id: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/1533416493188069' },
  { id: 'tiktok', label: 'TikTok', url: '' },
  { id: 'x', label: 'X', url: '' },
  { id: 'telegram', label: 'Telegram', url: '' },
  { id: 'pinterest', label: 'Pinterest', url: '' },
];

export const liveSocials = () => SOCIALS.filter((s) => s.url);

export const LINKS_STR = {
  ar: {
    title: 'كل روابط MalaabNow',
    lead: 'الموقع، والتطبيق، والدورات، وحساباتنا. رابط واحد يكفي.',
    site: 'الموقع: نتائج ومباريات اليوم',
    live: 'البث المباشر: أين تشاهد اليوم',
    app: 'ثبّت التطبيق على هاتفك',
    courses: 'الدورات: تحليل المباراة والإحصاءات',
    follow: 'تابعنا',
    note: 'كل ما هنا رسمي. لا روابط بث مقرصن.',
  },
  en: {
    title: 'All MalaabNow links',
    lead: 'The site, the app, the courses, and our accounts. One link is enough.',
    site: "The site: today's scores and fixtures",
    live: 'Live: where to watch today',
    app: 'Install the app on your phone',
    courses: 'Courses: match analysis and stats',
    follow: 'Follow us',
    note: 'Everything here is official. No pirated streams.',
  },
  fr: {
    title: 'Tous les liens MalaabNow',
    lead: 'Le site, l’app, les cours et nos comptes. Un seul lien suffit.',
    site: 'Le site : scores et matchs du jour',
    live: 'Direct : où regarder aujourd’hui',
    app: 'Installer l’app sur votre téléphone',
    courses: 'Cours : analyse de match et statistiques',
    follow: 'Suivez-nous',
    note: 'Tout ici est officiel. Aucun flux piraté.',
  },
  es: {
    title: 'Todos los enlaces de MalaabNow',
    lead: 'El sitio, la app, los cursos y nuestras cuentas. Un solo enlace basta.',
    site: 'El sitio: resultados y partidos de hoy',
    live: 'En directo: dónde verlo hoy',
    app: 'Instala la app en tu teléfono',
    courses: 'Cursos: análisis de partidos y estadísticas',
    follow: 'Síguenos',
    note: 'Todo aquí es oficial. Ninguna emisión pirata.',
  },
  pt: {
    title: 'Todos os links do MalaabNow',
    lead: 'O site, a app, os cursos e as nossas contas. Um link basta.',
    site: 'O site: resultados e jogos de hoje',
    live: 'Ao vivo: onde ver hoje',
    app: 'Instale a app no seu telefone',
    courses: 'Cursos: análise de jogos e estatísticas',
    follow: 'Siga-nos',
    note: 'Tudo aqui é oficial. Nenhuma transmissão pirateada.',
  },
  de: {
    title: 'Alle MalaabNow-Links',
    lead: 'Die Seite, die App, die Kurse und unsere Konten. Ein Link genügt.',
    site: 'Die Seite: heutige Ergebnisse und Spiele',
    live: 'Live: wo man heute zuschaut',
    app: 'App auf dem Handy installieren',
    courses: 'Kurse: Spielanalyse und Statistiken',
    follow: 'Folgen Sie uns',
    note: 'Alles hier ist offiziell. Keine Raubkopie-Streams.',
  },
  it: {
    title: 'Tutti i link di MalaabNow',
    lead: 'Il sito, l’app, i corsi e i nostri account. Un link basta.',
    site: 'Il sito: risultati e partite di oggi',
    live: 'Diretta: dove vederla oggi',
    app: 'Installa l’app sul telefono',
    courses: 'Corsi: analisi delle partite e statistiche',
    follow: 'Seguici',
    note: 'Tutto qui è ufficiale. Nessuno streaming pirata.',
  },
  tr: {
    title: 'Tüm MalaabNow bağlantıları',
    lead: 'Site, uygulama, kurslar ve hesaplarımız. Tek bağlantı yeter.',
    site: 'Site: bugünün sonuçları ve maçları',
    live: 'Canlı: bugün nerede izlenir',
    app: 'Uygulamayı telefonuna kur',
    courses: 'Kurslar: maç analizi ve istatistik',
    follow: 'Bizi takip et',
    note: 'Buradaki her şey resmîdir. Korsan yayın yok.',
  },
};

export const linksStr = (lang) => LINKS_STR[lang] || LINKS_STR.en;
