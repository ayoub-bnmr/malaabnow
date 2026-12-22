// Sports registry: one place that says which sports we cover, which ESPN path
// each one lives on, and what it is called in each edition.
export const SPORTS = [
  {
    id: 'football', path: 'soccer', football: true,
    name: { ar: 'كرة القدم', en: 'Football', fr: 'Football', es: 'Fútbol', pt: 'Futebol', de: 'Fußball', it: 'Calcio', tr: 'Futbol' },
    comps: [], // football uses the LEAGUES registry
  },
  {
    id: 'basketball', path: 'basketball',
    name: { ar: 'كرة السلة', en: 'Basketball', fr: 'Basket-ball', es: 'Baloncesto', pt: 'Basquete', de: 'Basketball', it: 'Pallacanestro', tr: 'Basketbol' },
    comps: [
      { slug: 'nba', name: { ar: 'الدوري الأمريكي', en: 'NBA', fr: 'NBA', es: 'NBA', pt: 'NBA', de: 'NBA', it: 'NBA', tr: 'NBA' } },
      { slug: 'mens-college-basketball', name: { ar: 'دوري الجامعات', en: 'NCAA', fr: 'NCAA', es: 'NCAA', pt: 'NCAA', de: 'NCAA', it: 'NCAA', tr: 'NCAA' } },
    ],
  },
  {
    id: 'tennis', path: 'tennis',
    name: { ar: 'التنس', en: 'Tennis', fr: 'Tennis', es: 'Tenis', pt: 'Tênis', de: 'Tennis', it: 'Tennis', tr: 'Tenis' },
    comps: [
      { slug: 'atp', name: { ar: 'رابطة المحترفين', en: 'ATP', fr: 'ATP', es: 'ATP', pt: 'ATP', de: 'ATP', it: 'ATP', tr: 'ATP' } },
      { slug: 'wta', name: { ar: 'رابطة المحترفات', en: 'WTA', fr: 'WTA', es: 'WTA', pt: 'WTA', de: 'WTA', it: 'WTA', tr: 'WTA' } },
    ],
  },
  {
    id: 'motorsport', path: 'racing',
    name: { ar: 'رياضة السيارات', en: 'Motorsport', fr: 'Sport auto', es: 'Automovilismo', pt: 'Automobilismo', de: 'Motorsport', it: 'Motori', tr: 'Motor sporları' },
    comps: [
      { slug: 'f1', name: { ar: 'الفورمولا 1', en: 'Formula 1', fr: 'Formule 1', es: 'Fórmula 1', pt: 'Fórmula 1', de: 'Formel 1', it: 'Formula 1', tr: 'Formula 1' } },
    ],
  },
  {
    id: 'combat', path: 'mma',
    name: { ar: 'الرياضات القتالية', en: 'Combat sports', fr: 'Sports de combat', es: 'Deportes de contacto', pt: 'Esportes de combate', de: 'Kampfsport', it: 'Sport da combattimento', tr: 'Dövüş sporları' },
    comps: [
      { slug: 'ufc', name: { ar: 'UFC', en: 'UFC', fr: 'UFC', es: 'UFC', pt: 'UFC', de: 'UFC', it: 'UFC', tr: 'UFC' } },
    ],
  },
  {
    id: 'handball', path: null,
    name: { ar: 'كرة اليد', en: 'Handball', fr: 'Handball', es: 'Balonmano', pt: 'Handebol', de: 'Handball', it: 'Pallamano', tr: 'Hentbol' },
    comps: [],
  },
  {
    id: 'volleyball', path: null,
    name: { ar: 'الكرة الطائرة', en: 'Volleyball', fr: 'Volley-ball', es: 'Voleibol', pt: 'Voleibol', de: 'Volleyball', it: 'Pallavolo', tr: 'Voleybol' },
    comps: [],
  },
  {
    id: 'athletics', path: null,
    name: { ar: 'ألعاب القوى', en: 'Athletics', fr: 'Athlétisme', es: 'Atletismo', pt: 'Atletismo', de: 'Leichtathletik', it: 'Atletica', tr: 'Atletizm' },
    comps: [],
  },
  {
    id: 'americanfootball', path: 'football',
    name: { ar: 'كرة القدم الأمريكية', en: 'American football', fr: 'Football américain', es: 'Fútbol americano', pt: 'Futebol americano', de: 'American Football', it: 'Football americano', tr: 'Amerikan futbolu' },
    comps: [
      { slug: 'nfl', name: { ar: 'الدوري الوطني', en: 'NFL', fr: 'NFL', es: 'NFL', pt: 'NFL', de: 'NFL', it: 'NFL', tr: 'NFL' } },
      { slug: 'college-football', name: { ar: 'دوري الجامعات', en: 'NCAA Football', fr: 'NCAA Football', es: 'NCAA Football', pt: 'NCAA Football', de: 'NCAA Football', it: 'NCAA Football', tr: 'NCAA Football' } },
    ],
  },
  {
    id: 'baseball', path: 'baseball',
    name: { ar: 'البيسبول', en: 'Baseball', fr: 'Baseball', es: 'Béisbol', pt: 'Beisebol', de: 'Baseball', it: 'Baseball', tr: 'Beyzbol' },
    comps: [
      { slug: 'mlb', name: { ar: 'دوري المحترفين', en: 'MLB', fr: 'MLB', es: 'MLB', pt: 'MLB', de: 'MLB', it: 'MLB', tr: 'MLB' } },
    ],
  },
  {
    id: 'hockey', path: 'hockey',
    name: { ar: 'هوكي الجليد', en: 'Ice hockey', fr: 'Hockey sur glace', es: 'Hockey sobre hielo', pt: 'Hóquei no gelo', de: 'Eishockey', it: 'Hockey su ghiaccio', tr: 'Buz hokeyi' },
    comps: [
      { slug: 'nhl', name: { ar: 'الدوري الوطني', en: 'NHL', fr: 'NHL', es: 'NHL', pt: 'NHL', de: 'NHL', it: 'NHL', tr: 'NHL' } },
    ],
  },
  {
    id: 'rugby', path: 'rugby',
    name: { ar: 'الرغبي', en: 'Rugby', fr: 'Rugby', es: 'Rugby', pt: 'Rugby', de: 'Rugby', it: 'Rugby', tr: 'Ragbi' },
    comps: [
      { slug: '270557', name: { ar: 'بطولة المتحدة', en: 'United Rugby Championship', fr: 'United Rugby Championship', es: 'United Rugby Championship', pt: 'United Rugby Championship', de: 'United Rugby Championship', it: 'United Rugby Championship', tr: 'United Rugby Championship' } },
      { slug: '180659', name: { ar: 'بطولة الأمم الست', en: 'Six Nations', fr: 'Tournoi des Six Nations', es: 'Seis Naciones', pt: 'Seis Nações', de: 'Six Nations', it: 'Sei Nazioni', tr: 'Six Nations' } },
      { slug: '244293', name: { ar: 'بطولة الرغبي', en: 'The Rugby Championship', fr: 'The Rugby Championship', es: 'The Rugby Championship', pt: 'The Rugby Championship', de: 'The Rugby Championship', it: 'The Rugby Championship', tr: 'The Rugby Championship' } },
      { slug: '267979', name: { ar: 'الدوري الإنجليزي', en: 'Premiership Rugby', fr: 'Premiership Rugby', es: 'Premiership Rugby', pt: 'Premiership Rugby', de: 'Premiership Rugby', it: 'Premiership Rugby', tr: 'Premiership Rugby' } },
    ],
  },
  {
    id: 'cricket', path: 'cricket',
    name: { ar: 'الكريكيت', en: 'Cricket', fr: 'Cricket', es: 'Críquet', pt: 'Críquete', de: 'Cricket', it: 'Cricket', tr: 'Kriket' },
    comps: [
      { slug: '8039', name: { ar: 'كأس العالم', en: 'World Cup', fr: 'Coupe du monde', es: 'Copa del Mundo', pt: 'Copa do Mundo', de: 'Weltmeisterschaft', it: 'Coppa del Mondo', tr: 'Dünya Kupası' } },
      { slug: '8048', name: { ar: 'الدوري الهندي', en: 'IPL', fr: 'IPL', es: 'IPL', pt: 'IPL', de: 'IPL', it: 'IPL', tr: 'IPL' } },
      { slug: '8044', name: { ar: 'دوري البيغ باش', en: 'Big Bash League', fr: 'Big Bash League', es: 'Big Bash League', pt: 'Big Bash League', de: 'Big Bash League', it: 'Big Bash League', tr: 'Big Bash League' } },
    ],
  },
];

export const sportName = (lang, id, fallback = '') => {
  const s = SPORTS.find((x) => x.id === id);
  return (s && s.name[lang]) || (s && s.name.en) || fallback || id;
};
export const compName = (lang, sportId, slug, fallback = '') => {
  const s = SPORTS.find((x) => x.id === sportId);
  const c = s && s.comps.find((x) => x.slug === slug);
  return (c && c.name[lang]) || (c && c.name.en) || fallback || slug;
};
export const SPORTS_WITH_DATA = SPORTS.filter((s) => s.path);
