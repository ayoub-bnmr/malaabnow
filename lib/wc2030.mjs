// World Cup 2030 hub. Every fact here is taken from a named source, and the page
// says which facts are still unconfirmed rather than filling the gap.
// Sources checked 20 December 2026.

const _d = '2026-12-20';
if (!/^\d{4}-\d{2}-\d{2}$/.test(_d) || Number.isNaN(Date.parse(_d + 'T00:00:00Z'))) {
  throw new Error('hub date must be a fixed YYYY-MM-DD, got ' + _d);
}
export const WC_UPDATED = _d;

// The "sources last checked" line is a date, never a clock: formatted from UTC parts
// with fixed month names, so no visitor timezone can turn it into a timestamp.
const MONTHS = {
  ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
function fmtUpdated(iso, lang) {
  const d = new Date(iso + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) throw new Error('hub date is not a date: ' + iso);
  const m = (MONTHS[lang] || MONTHS.en)[d.getUTCMonth()];
  return `${d.getUTCDate()} ${m} ${d.getUTCFullYear()}`;
}

const SRC = {
  fifa: {
    name: 'FIFA — FIFA World Cup 2030: Everything you need to know',
    date: { ar: '15 دجنبر 2026', fr: '15 décembre 2026', en: '15 December 2026' },
    url: 'https://www.fifa.com/en/tournaments/mens/worldcup/2030/articles/world-cup-2030-hosts-qualified-bidding-spain-argentina-morocco-uruguay-portugal-paraguay',
  },
  sky: {
    name: 'Sky Sports — World Cup 2030 dates, schedule, hosts, stadiums and how qualification works',
    date: { ar: '20 يوليوز 2026', fr: '20 juillet 2026', en: '20 July 2026' },
    url: 'https://www.skysports.com/football/news/13565160/world-cup-2030-dates-schedule-hosts-stadiums-and-how-qualification-works',
  },
  oly: {
    name: 'Olympics.com — FIFA World Cup 2030 venues: full list of stadiums',
    date: { ar: 'قائمة الملاعب المقترحة', fr: 'liste des stades proposés', en: 'proposed venue list' },
    url: 'https://www.olympics.com/en/news/fifa-world-cup-2030-stadiums-spain-portugal-morocco-list',
  },
};

const T = {
  ar: {
    title: 'كأس العالم 2030: المغرب وإسبانيا والبرتغال',
    desc: 'كأس العالم 2030 في المغرب وإسبانيا والبرتغال: المضيفون، التواريخ المؤكدة، ملاعب المغرب الستة، وطريق التأهل من كل قارة، مع مصدر لكل معلومة وما لم يُؤكَّد بعد.',
    kicker: 'كأس العالم 2030',
    h1: 'كأس العالم 2030: المغرب وإسبانيا والبرتغال',
    lead: 'النسخة الرابعة والعشرون، ومئوية كأس العالم. تقام معظم المباريات في المغرب وإسبانيا والبرتغال، وثلاث مباريات احتفالية في أمريكا الجنوبية. هذه الصفحة تجمع ما أُكِّد رسميًا، وتقول بصراحة ما لم يُؤكَّد بعد.',
    updatedLabel: 'آخر تحقق من المصادر',
    updatedNote: 'كل رقم في هذه الصفحة مأخوذ من مصدر مذكور في آخرها. ما لم يُعلن رسميًا مكتوب هنا على أنه غير مؤكد، ولا نملأ الفراغ بتقدير.',
    hostsH: 'المضيفون',
    hostsP: 'المغرب وإسبانيا والبرتغال هم مضيفو البطولة، بقرار مؤتمر FIFA الاستثنائي في دجنبر 2024. وتقام ثلاث مباريات احتفالية بمئوية أول كأس عالم في الأوروغواي (مونتيفيديو) والأرجنتين والباراغواي، واحدة في كل بلد.',
    hostsExtra: 'عدد المباريات: 101 مباراة. المنتخبات الستة المضيفة تتأهل تلقائيًا.',
    datesH: 'التواريخ المعلنة',
    datesP: 'هذه هي التواريخ التي أعلنها FIFA في البرنامج المقترح. جدول المباريات الكامل وتوزيع الملاعب لم يُنشرا بعد.',
    dateRows: [
      ['8 و9 يونيو 2030', 'حفل المئوية، وأول مباريات الأوروغواي (مونتيفيديو) والأرجنتين والباراغواي على أرضها'],
      ['13 و14 يونيو 2030', 'حفل الافتتاح والمباراة أو المباريات الافتتاحية في المغرب وإسبانيا والبرتغال'],
      ['15 و16 يونيو 2030', 'أول مباريات بقية منتخبات مجموعات الأوروغواي والأرجنتين والباراغواي'],
      ['21 و22 يونيو 2030', 'المباريات الثانية لمنتخبات تلك المجموعات'],
      ['21 يوليوز 2030', 'النهائي'],
    ],
    dateCol: ['التاريخ', 'ما يقام فيه'],
    stadH: 'ملاعب المغرب الستة',
    stadP: 'ستة ملاعب مغربية في العرض الذي أُقرّ. السعات أرقام مخططة قبل البطولة، وملعب الدار البيضاء لم يُفتتح بعد، لذا فالسعة المتوقعة قابلة للتغيير.',
    stadCol: ['الملعب', 'المدينة', 'السعة المخططة', 'الحالة'],
    stadRows: [
      ['ملعب أدرار', 'أكادير', '46,000', 'قائم'],
      ['ملعب الحسن الثاني', 'الدار البيضاء', '115,000 (متوقعة)', 'قيد البناء'],
      ['ملعب فاس', 'فاس', '55,800', 'قائم'],
      ['ملعب مراكش', 'مراكش', '45,860', 'قائم'],
      ['ملعب الأمير مولاي عبد الله', 'الرباط', '69,500', 'قائم'],
      ['ملعب ابن بطوطة', 'طنجة', '75,500', 'قائم'],
    ],
    othersH: 'بقية الملاعب المقترحة',
    othersP: 'العرض يضم 23 ملعبًا: 11 في إسبانيا و3 في البرتغال و6 في المغرب، إضافة إلى ثلاثة ملاعب لمباريات المئوية.',
    spainLabel: 'إسبانيا (11)',
    portugalLabel: 'البرتغال (3)',
    centLabel: 'ملاعب المئوية',
    qualH: 'طريق التأهل',
    qualP: 'أقرّ مجلس FIFA نظام التصفيات في دجنبر 2026: 48 منتخبًا، منها 46 مقعدًا مباشرًا ومقعدان عبر الملحق. المنتخبات المضيفة الستة تتأهل تلقائيًا من حصة قارتها.',
    qualCol: ['القارة', 'مقاعد مباشرة', 'مقاعد الملحق'],
    qualRows: [
      ['آسيا (AFC)', '8', '1'],
      ['أفريقيا (CAF)', '9 (منها المغرب)', '2'],
      ['أمريكا الشمالية والوسطى (Concacaf)', '6', '1'],
      ['أمريكا الجنوبية (CONMEBOL)', '6 (منها الأرجنتين والباراغواي والأوروغواي)', '2'],
      ['أوقيانوسيا (OFC)', '1', '1'],
      ['أوروبا (UEFA)', '16 (منها البرتغال وإسبانيا)', '1'],
    ],
    qualFoot: 'الملحق: ثمانية منتخبات في نافذة مارس 2030، بنظام مركزي، أربعة أنصاف نهائيات ثم نهائيان، والفائزان يتأهلان. الترتيب حسب تصنيف FIFA للرجال، ولا يضم أي مسار منتخبين من القارة نفسها. كما أصبح التصنيف هو الفاصل النهائي بدل القرعة.',
    notH: 'ما لم يُؤكَّد بعد',
    notP: 'هذه الأمور لم تُعلن رسميًا، ولذلك لا نضع لها رقمًا أو تاريخًا هنا:',
    notList: [
      'الملعب الذي يستضيف النهائي، وأي ملعب يستضيف أي مباراة',
      'جدول المباريات الكامل وتوقيتات انطلاقها',
      'السعات النهائية للملاعب بعد أشغال التوسعة',
      'بيع التذاكر وأسعارها',
      'القائمة النهائية للملاعب، إن قررت FIFA تقليص العدد',
    ],
    srcH: 'المصادر',
    srcNote: 'تم التحقق من هذه الصفحة في',
    homeLink: 'الرئيسية',
    newsLink: 'أحدث الأخبار',
    navLabel: 'كأس العالم 2030',
  },
  fr: {
    title: 'Coupe du monde 2030 : Maroc, Espagne et Portugal',
    desc: 'Coupe du monde 2030 au Maroc, en Espagne et au Portugal : les hôtes, les dates confirmées, les six stades marocains et le chemin de qualification par confédération, chaque fait avec sa source et ce qui reste à confirmer.',
    kicker: 'Coupe du monde 2030',
    h1: 'Coupe du monde 2030 : Maroc, Espagne et Portugal',
    lead: "La 24e édition et le centenaire de la Coupe du monde. L'essentiel du tournoi se joue au Maroc, en Espagne et au Portugal, avec trois matchs de célébration en Amérique du Sud. Cette page rassemble ce qui est confirmé officiellement, et dit clairement ce qui ne l'est pas encore.",
    updatedLabel: 'Dernière vérification des sources',
    updatedNote: "Chaque chiffre de cette page vient d'une source citée à la fin. Ce qui n'a pas été annoncé officiellement est écrit ici comme non confirmé : nous ne comblons pas les vides par une estimation.",
    hostsH: 'Les hôtes',
    hostsP: "Le Maroc, l'Espagne et le Portugal sont les pays hôtes, désignés par le Congrès extraordinaire de la FIFA en décembre 2024. Trois matchs de célébration du centenaire se jouent en Uruguay (Montevideo), en Argentine et au Paraguay, un dans chaque pays.",
    hostsExtra: 'Nombre de matchs : 101. Les six nations hôtes sont qualifiées automatiquement.',
    datesH: 'Les dates annoncées',
    datesP: "Voici le calendrier annoncé par la FIFA. Le calendrier complet des matchs et la répartition par stade n'ont pas encore été publiés.",
    dateRows: [
      ['8 et 9 juin 2030', "Cérémonie du centenaire et premiers matchs de l'Uruguay (à Montevideo), de l'Argentine et du Paraguay à domicile"],
      ['13 et 14 juin 2030', "Cérémonie d'ouverture et match(s) d'ouverture au Maroc, en Espagne et au Portugal"],
      ['15 et 16 juin 2030', 'Premiers matchs des autres équipes des groupes de l’Uruguay, de l’Argentine et du Paraguay'],
      ['21 et 22 juin 2030', 'Deuxièmes matchs des équipes de ces groupes'],
      ['21 juillet 2030', 'La finale'],
    ],
    dateCol: ['Date', 'Au programme'],
    stadH: 'Les six stades marocains',
    stadP: "Six stades marocains figurent dans la candidature retenue. Les capacités sont des chiffres prévus avant le tournoi, et le stade de Casablanca n'est pas encore ouvert : la capacité annoncée peut donc évoluer.",
    stadCol: ['Stade', 'Ville', 'Capacité prévue', 'État'],
    stadRows: [
      ['Stade Adrar', 'Agadir', '46 000', 'Existant'],
      ['Stade Hassan II', 'Casablanca', '115 000 (prévue)', 'En construction'],
      ['Stade de Fès', 'Fès', '55 800', 'Existant'],
      ['Stade de Marrakech', 'Marrakech', '45 860', 'Existant'],
      ['Stade Prince Moulay Abdellah', 'Rabat', '69 500', 'Existant'],
      ['Stade Ibn Batouta', 'Tanger', '75 500', 'Existant'],
    ],
    othersH: 'Les autres stades proposés',
    othersP: 'La candidature comprend 23 stades : 11 en Espagne, 3 au Portugal et 6 au Maroc, plus trois stades pour les matchs du centenaire.',
    spainLabel: 'Espagne (11)',
    portugalLabel: 'Portugal (3)',
    centLabel: 'Stades du centenaire',
    qualH: 'Le chemin de qualification',
    qualP: "Le Conseil de la FIFA a approuvé le règlement des éliminatoires en décembre 2026 : 48 équipes, dont 46 places directes et deux via un tournoi de barrage. Les six hôtes sont qualifiés d'office sur le quota de leur confédération.",
    qualCol: ['Confédération', 'Places directes', 'Places de barrage'],
    qualRows: [
      ['AFC (Asie)', '8', '1'],
      ['CAF (Afrique)', '9 (dont le Maroc)', '2'],
      ['Concacaf (Amérique du Nord et centrale)', '6', '1'],
      ['CONMEBOL (Amérique du Sud)', "6 (dont l'Argentine, le Paraguay et l'Uruguay)", '2'],
      ['OFC (Océanie)', '1', '1'],
      ['UEFA (Europe)', "16 (dont le Portugal et l'Espagne)", '1'],
    ],
    qualFoot: "Le barrage : huit équipes en mars 2030, au format centralisé, quatre demi-finales puis deux finales, les deux vainqueurs se qualifient. Le classement FIFA masculin sert de critère, et aucun parcours ne réunit deux équipes de la même confédération. Le classement remplace aussi le tirage au sort comme dernier critère de départage.",
    notH: "Ce qui n'est pas encore confirmé",
    notP: "Ces points n'ont pas été annoncés officiellement, donc nous n'y mettons ni chiffre ni date :",
    notList: [
      'Le stade de la finale, et quel stade accueille quel match',
      "Le calendrier complet des matchs et les heures de coup d'envoi",
      'Les capacités définitives des stades après travaux',
      'La billetterie et les prix',
      'La liste définitive des stades, si la FIFA décide de la réduire',
    ],
    srcH: 'Sources',
    srcNote: 'Page vérifiée le',
    homeLink: 'Accueil',
    newsLink: 'Dernières nouvelles',
    navLabel: 'Coupe du monde 2030',
  },
  en: {
    title: 'World Cup 2030: Morocco, Spain and Portugal',
    desc: 'World Cup 2030 in Morocco, Spain and Portugal: the hosts, the confirmed dates, the six Moroccan stadiums and the qualification path for each confederation, with a source for every fact and what is still unconfirmed.',
    kicker: 'World Cup 2030',
    h1: 'World Cup 2030: Morocco, Spain and Portugal',
    lead: 'The 24th edition and the centenary of the World Cup. Most of the tournament is played in Morocco, Spain and Portugal, with three celebration matches in South America. This page collects what is officially confirmed and says plainly what is not.',
    updatedLabel: 'Sources last checked',
    updatedNote: 'Every figure on this page comes from a source listed at the end. Anything not officially announced is written here as unconfirmed: we do not fill a gap with an estimate.',
    hostsH: 'The hosts',
    hostsP: 'Morocco, Spain and Portugal host the tournament, appointed by the Extraordinary FIFA Congress in December 2024. Three centenary celebration matches are played in Uruguay (Montevideo), Argentina and Paraguay, one in each country.',
    hostsExtra: 'Matches: 101. All six host nations qualify automatically.',
    datesH: 'The announced dates',
    datesP: 'These are the dates FIFA announced in its intended schedule. The full match schedule and the venue-by-venue allocation have not been published yet.',
    dateRows: [
      ['8-9 June 2030', 'Centenary ceremony, and the first matches of Uruguay (in Montevideo), Argentina and Paraguay at home'],
      ['13-14 June 2030', 'Opening ceremony and the opening match(es) in Morocco, Spain and Portugal'],
      ['15-16 June 2030', 'First matches of the other teams in the groups of Uruguay, Argentina and Paraguay'],
      ['21-22 June 2030', 'Second matches of the teams in those groups'],
      ['21 July 2030', 'The final'],
    ],
    dateCol: ['Date', 'What happens'],
    stadH: 'The six Moroccan stadiums',
    stadP: 'Six Moroccan stadiums are in the accepted bid. The capacities are figures planned ahead of the tournament, and the Casablanca stadium has not opened yet, so its projected capacity can still change.',
    stadCol: ['Stadium', 'City', 'Planned capacity', 'Status'],
    stadRows: [
      ['Adrar Stadium', 'Agadir', '46,000', 'Built'],
      ['Hassan II Stadium', 'Casablanca', '115,000 (projected)', 'Under construction'],
      ['Fez Stadium', 'Fez', '55,800', 'Built'],
      ['Marrakesh Stadium', 'Marrakesh', '45,860', 'Built'],
      ['Prince Moulay Abdellah Stadium', 'Rabat', '69,500', 'Built'],
      ['Ibn Batouta Stadium', 'Tangier', '75,500', 'Built'],
    ],
    othersH: 'The other proposed venues',
    othersP: 'The bid contains 23 stadiums: 11 in Spain, 3 in Portugal and 6 in Morocco, plus three stadiums for the centenary matches.',
    spainLabel: 'Spain (11)',
    portugalLabel: 'Portugal (3)',
    centLabel: 'Centenary stadiums',
    qualH: 'The qualification path',
    qualP: 'The FIFA Council approved the preliminary competition regulations in December 2026: 48 teams, 46 direct places and two through a play-off tournament. The six hosts qualify automatically from their confederation quota.',
    qualCol: ['Confederation', 'Direct places', 'Play-off places'],
    qualRows: [
      ['AFC (Asia)', '8', '1'],
      ['CAF (Africa)', '9 (including Morocco)', '2'],
      ['Concacaf (North and Central America)', '6', '1'],
      ['CONMEBOL (South America)', '6 (including Argentina, Paraguay and Uruguay)', '2'],
      ['OFC (Oceania)', '1', '1'],
      ['UEFA (Europe)', '16 (including Portugal and Spain)', '1'],
    ],
    qualFoot: 'The play-off: eight teams in the March 2030 window, played in a centralised format, four semi-finals then two finals, and the two winners qualify. Teams are ranked by the FIFA/Coca-Cola Men’s World Ranking, no pathway holds two teams from the same confederation, and the ranking also replaced the drawing of lots as the final tiebreak in group stages.',
    notH: 'What is not confirmed yet',
    notP: 'These points have not been officially announced, so we put no figure or date on them:',
    notList: [
      'Which stadium hosts the final, and which stadium hosts which match',
      'The full match schedule and kick-off times',
      'Final stadium capacities after renovation work',
      'Tickets and prices',
      'The final venue list, if FIFA decides to reduce it',
    ],
    srcH: 'Sources',
    srcNote: 'Page checked on',
    homeLink: 'Home',
    newsLink: 'Latest news',
    navLabel: 'World Cup 2030',
  },
};

const SPAIN = ['Santiago Bernabéu (Madrid)', 'Metropolitano (Madrid)', 'Camp Nou (Barcelona)', 'RCDE Stadium (Barcelona)', 'San Mamés (Bilbao)', 'Anoeta (San Sebastián)', 'La Cartuja (Sevilla)', 'La Rosaleda (Málaga)', 'Nueva Romareda (Zaragoza)', 'Riazor (A Coruña)', 'Gran Canaria (Las Palmas)'];
const PORTUGAL = ['Estádio da Luz (Lisboa)', 'Estádio José Alvalade (Lisboa)', 'Estádio do Dragão (Porto)'];
const CENT = ['Estadio Centenario (Montevideo)', 'Estadio Monumental (Buenos Aires)', 'Estadio Nacional (Asunción)'];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function table(cols, rows) {
  return `<div class="block"><table class="stats">
<thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<td><b>${esc(c)}</b></td>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;
}

function srcLine(L, key) {
  const s = SRC[key];
  return `<p class="muted small">${esc(L.srcH)}: <a href="${s.url}" rel="nofollow noopener" target="_blank">${esc(s.name)}</a>, ${esc(s.date[L === T.ar ? 'ar' : L === T.fr ? 'fr' : 'en'])}</p>`;
}

export function worldCupBody(lang) {
  const L = T[lang] || T.en;
  const updated = fmtUpdated(WC_UPDATED, lang);
  return `<section class="hero">
  <p class="muted small">${esc(L.kicker)}</p>
  <h1>${esc(L.h1)}</h1>
  <p class="muted small">${esc(L.updatedLabel)}: <time datetime="${WC_UPDATED}" data-date-only>${esc(updated)}</time></p>
</section>
<section class="block prose">
  <p class="lead">${esc(L.lead)}</p>
  <p class="muted small">${esc(L.updatedNote)}</p>
</section>
<section class="block">
  <h2>${esc(L.hostsH)}</h2>
  <p>${esc(L.hostsP)}</p>
  <p>${esc(L.hostsExtra)}</p>
  ${srcLine(L, 'fifa')}
</section>
<section class="block">
  <h2>${esc(L.datesH)}</h2>
  <p>${esc(L.datesP)}</p>
  ${table(L.dateCol, L.dateRows)}
  ${srcLine(L, 'fifa')}
</section>
<section class="block">
  <h2>${esc(L.stadH)}</h2>
  <p>${esc(L.stadP)}</p>
  ${table(L.stadCol, L.stadRows)}
  ${srcLine(L, 'sky')}
</section>
<section class="block">
  <h2>${esc(L.othersH)}</h2>
  <p>${esc(L.othersP)}</p>
  <p><b>${esc(L.spainLabel)}</b>: ${esc(SPAIN.join(' · '))}</p>
  <p><b>${esc(L.portugalLabel)}</b>: ${esc(PORTUGAL.join(' · '))}</p>
  <p><b>${esc(L.centLabel)}</b>: ${esc(CENT.join(' · '))}</p>
  ${srcLine(L, 'oly')}
</section>
<section class="block">
  <h2>${esc(L.qualH)}</h2>
  <p>${esc(L.qualP)}</p>
  ${table(L.qualCol, L.qualRows)}
  <p>${esc(L.qualFoot)}</p>
  ${srcLine(L, 'fifa')}
</section>
<section class="block">
  <h2>${esc(L.notH)}</h2>
  <p>${esc(L.notP)}</p>
  <ul>${L.notList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
</section>
<section class="block prose">
  <h2>${esc(L.srcH)}</h2>
  <ul>
    <li><a href="${SRC.fifa.url}" rel="nofollow noopener" target="_blank">${esc(SRC.fifa.name)}</a> — ${esc(SRC.fifa.date[lang] || SRC.fifa.date.en)}</li>
    <li><a href="${SRC.sky.url}" rel="nofollow noopener" target="_blank">${esc(SRC.sky.name)}</a> — ${esc(SRC.sky.date[lang] || SRC.sky.date.en)}</li>
    <li><a href="${SRC.oly.url}" rel="nofollow noopener" target="_blank">${esc(SRC.oly.name)}</a> — ${esc(SRC.oly.date[lang] || SRC.oly.date.en)}</li>
  </ul>
</section>`;
}

export const WC_NAV = { ar: T.ar.navLabel, fr: T.fr.navLabel, en: T.en.navLabel };
