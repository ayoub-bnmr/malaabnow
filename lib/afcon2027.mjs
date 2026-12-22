// AFCON 2027 hub (Kenya, Tanzania, Uganda — "Pamoja"). Same rules as the 2030 hub:
// every fact from a named source, and what is not confirmed is said, not filled in.
// Sources checked 20 December 2026.

const _d = '2026-12-20';
if (!/^\d{4}-\d{2}-\d{2}$/.test(_d) || Number.isNaN(Date.parse(_d + 'T00:00:00Z'))) {
  throw new Error('hub date must be a fixed YYYY-MM-DD, got ' + _d);
}
export const AFCON_UPDATED = _d;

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
  caf1: {
    name: 'CAF — Road to East Africa: CAF announces kick-off, final and qualifiers dates for AFCON PAMOJA 2027',
    date: { ar: '2 ماي 2026', fr: '2 mai 2026', en: '2 May 2026' },
    url: 'https://www.cafonline.com/afcon/news/road-to-east-africa-caf-announces-kick-off-final-and-qualifiers-dates-for-the-totalenergies-caf-africa-cup-of-nations-pamoja-2027/',
  },
  caf2: {
    name: 'CAF — Kenya, Tanzania and Uganda to each host an opening ceremony',
    date: { ar: '11 دجنبر 2026', fr: '11 décembre 2026', en: '11 December 2026' },
    url: 'https://www.cafonline.com/afcon/news/kenya-tanzania-and-uganda-to-each-host-an-opening-ceremony-at-the-historic-totalenergies-caf-afcon-pamoja-2027/',
  },
  fkf: {
    name: 'Football Kenya Federation — AFCON 2027 host cities and stadiums',
    date: { ar: 'صفحة المدن والملاعب', fr: 'page des villes et stades', en: 'host cities page' },
    url: 'https://footballkenya.org/pamoja-afcon/host-cities',
  },
};

const T = {
  ar: {
    h1: 'كأس أفريقيا للأمم 2027: كينيا وتنزانيا وأوغندا',
    desc: 'كأس أفريقيا للأمم 2027 في كينيا وتنزانيا وأوغندا: التواريخ المؤكدة، المدن والملاعب السبعة، وطريق التأهل، مع مصدر لكل معلومة وما لم يُؤكَّد بعد.',
    kicker: 'كأس أفريقيا للأمم 2027',
    lead: 'أول نسخة تستضيفها ثلاث دول، وأول عودة للبطولة إلى شرق أفريقيا منذ 1976. هذه الصفحة تجمع ما أُكِّد رسميًا من CAF والاتحادات المضيفة، وتقول ما لم يُؤكَّد بعد.',
    updatedLabel: 'آخر تحقق من المصادر',
    updatedNote: 'كل معلومة هنا مأخوذة من مصدر مذكور في آخر الصفحة. ما لم يُعلن رسميًا مكتوب على أنه غير مؤكد، ولا نملأ الفراغ بتقدير.',
    hostsH: 'المضيفون',
    hostsP: 'كينيا وتنزانيا وأوغندا، في نسخة تحمل اسم «باموجا» أي «معًا». وهي أول كأس أفريقيا تستضيفها ثلاث دول، وأول نسخة في شرق أفريقيا منذ أن استضافتها إثيوبيا عام 1976.',
    datesH: 'التواريخ المؤكدة',
    datesRows: [
      ['19 يونيو 2027', 'المباراة الافتتاحية (السبت)'],
      ['17 يوليوز 2027', 'النهائي (السبت)'],
      ['من 19 يونيو إلى 17 يوليوز 2027', 'مدة البطولة كاملة'],
    ],
    datesCol: ['التاريخ', 'ما يقام فيه'],
    datesNote: 'أعلنت CAF هذين التاريخين في 2 ماي 2026 بعد إقرارهما من مجلس FIFA. والدولة التي تستضيف المباراة الافتتاحية والنهائي لم تُعلن بعد.',
    cerH: 'ثلاثة حفلات افتتاح',
    cerP: 'أعلنت CAF في 11 دجنبر 2026 أن كل دولة مضيفة ستقيم حفل افتتاح رسميًا، وهو الأول من نوعه في تاريخ البطولة.',
    venH: 'المدن والملاعب',
    venP: 'سبعة ملاعب في ست مدن، بأسماء أعلنتها الحكومات المضيفة. CAF لم تحدد بعد المباريات التي يستضيفها كل ملعب، ولهذا لا نضع هنا عدد مباريات ولا سعة.',
    venCol: ['الدولة', 'المدينة', 'الملعب'],
    venRows: [
      ['كينيا', 'نيروبي', 'ملعب رايلا أودينغا الدولي'],
      ['كينيا', 'نيروبي', 'مركز موي الدولي الرياضي، كاساراني'],
      ['تنزانيا', 'دار السلام', 'ملعب بنجامين مكابا'],
      ['تنزانيا', 'أروشا', 'ملعب سامية سولوهو حسن'],
      ['تنزانيا', 'زنجبار', 'مجمع أمان الجديد'],
      ['أوغندا', 'كمبالا', 'ملعب مانديلا الوطني، نامبولي'],
      ['أوغندا', 'هويما', 'ملعب مدينة هويما'],
    ],
    qualH: 'طريق التأهل',
    qualP: '48 منتخبًا في التصفيات، بينها الدول الثلاث المضيفة، وُزّعوا في 12 مجموعة من أربعة منتخبات بعد قرعة 19 ماي 2026. يتأهل الأول والثاني من كل مجموعة، أي 24 منتخبًا في النهائيات.',
    qualWindows: 'مواعيد التصفيات: الجولتان 1 و2 من 21 سبتمبر إلى 6 أكتوبر 2026، والجولتان 3 و4 من 9 إلى 17 نوفمبر 2026، والجولتان 5 و6 من 22 إلى 30 مارس 2027.',
    notH: 'ما لم يُؤكَّد بعد',
    notP: 'هذه الأمور لم تُعلن رسميًا، ولذلك لا نضع لها رقمًا ولا تاريخًا هنا:',
    notList: [
      'الدولة التي تستضيف المباراة الافتتاحية والنهائي',
      'توزيع المباريات على الملاعب السبعة',
      'سعة الملاعب بعد الأشغال والتوسعة',
      'موعد انطلاق المباريات وتوقيتها',
      'مكان وموعد قرعة النهائيات',
      'التذاكر وأسعارها',
    ],
    srcH: 'المصادر',
    prev: 'النسخة السابقة: كأس أفريقيا للأمم 2025 في المغرب.',
    navLabel: 'كأس أفريقيا 2027',
  },
  fr: {
    h1: 'CAN 2027 : Kenya, Tanzanie et Ouganda',
    desc: "Coupe d'Afrique des nations 2027 au Kenya, en Tanzanie et en Ouganda : les dates confirmées, les sept stades et six villes, et le chemin de qualification, chaque fait avec sa source et ce qui reste à confirmer.",
    kicker: 'CAN 2027',
    lead: "La première édition organisée par trois pays, et le retour de la compétition en Afrique de l'Est depuis 1976. Cette page rassemble ce qui est confirmé par la CAF et les fédérations hôtes, et dit ce qui ne l'est pas encore.",
    updatedLabel: 'Dernière vérification des sources',
    updatedNote: "Chaque information vient d'une source citée en fin de page. Ce qui n'a pas été annoncé officiellement est écrit comme non confirmé : nous ne comblons pas les vides par une estimation.",
    hostsH: 'Les hôtes',
    hostsP: "Le Kenya, la Tanzanie et l'Ouganda, pour une édition baptisée « Pamoja » (« ensemble »). C'est la première CAN organisée par trois pays, et la première en Afrique de l'Est depuis l'édition éthiopienne de 1976.",
    datesH: 'Les dates confirmées',
    datesRows: [
      ['19 juin 2027', "Match d'ouverture (samedi)"],
      ['17 juillet 2027', 'La finale (samedi)'],
      ['du 19 juin au 17 juillet 2027', 'Durée totale du tournoi'],
    ],
    datesCol: ['Date', 'Au programme'],
    datesNote: "La CAF a annoncé ces deux dates le 2 mai 2026, après approbation par le Conseil de la FIFA. Le pays qui accueille le match d'ouverture et la finale n'a pas encore été annoncé.",
    cerH: "Trois cérémonies d'ouverture",
    cerP: "La CAF a annoncé le 11 décembre 2026 que chacun des trois pays hôtes organisera sa propre cérémonie d'ouverture officielle, une première dans l'histoire de la compétition.",
    venH: 'Les villes et les stades',
    venP: "Sept stades dans six villes, selon les noms annoncés par les gouvernements hôtes. La CAF n'a pas encore réparti les matchs par stade, donc nous n'indiquons ici ni nombre de matchs ni capacité.",
    venCol: ['Pays', 'Ville', 'Stade'],
    venRows: [
      ['Kenya', 'Nairobi', 'Raila Odinga International Stadium'],
      ['Kenya', 'Nairobi', 'Moi International Sports Centre, Kasarani'],
      ['Tanzanie', 'Dar es Salaam', 'Benjamin Mkapa Stadium'],
      ['Tanzanie', 'Arusha', 'Samia Suluhu Hassan Stadium'],
      ['Tanzanie', 'Zanzibar', 'New Amaan Complex'],
      ['Ouganda', 'Kampala', 'Mandela National Stadium, Namboole'],
      ['Ouganda', 'Hoima', 'Hoima City Stadium'],
    ],
    qualH: 'Le chemin de qualification',
    qualP: "48 équipes aux éliminatoires, dont les trois hôtes, réparties en 12 groupes de quatre après le tirage du 19 mai 2026. Les deux premiers de chaque groupe se qualifient, soit 24 équipes en phase finale.",
    qualWindows: "Fenêtres des éliminatoires : journées 1 et 2 du 21 septembre au 6 octobre 2026, journées 3 et 4 du 9 au 17 novembre 2026, journées 5 et 6 du 22 au 30 mars 2027.",
    notH: "Ce qui n'est pas encore confirmé",
    notP: "Ces points n'ont pas été annoncés officiellement, donc nous n'y mettons ni chiffre ni date :",
    notList: [
      "Le pays qui accueille le match d'ouverture et la finale",
      'La répartition des matchs entre les sept stades',
      'Les capacités des stades après travaux',
      'Les horaires de coup d’envoi',
      'Le lieu et la date du tirage de la phase finale',
      'La billetterie et les prix',
    ],
    srcH: 'Sources',
    prev: "Édition précédente : la CAN 2025 au Maroc.",
    navLabel: 'CAN 2027',
  },
  en: {
    h1: 'AFCON 2027: Kenya, Tanzania and Uganda',
    desc: 'Africa Cup of Nations 2027 in Kenya, Tanzania and Uganda: the confirmed dates, the seven stadiums in six cities and the qualification path, with a source for every fact and what is still unconfirmed.',
    kicker: 'AFCON 2027',
    lead: 'The first Africa Cup of Nations hosted by three countries, and the competition’s return to East Africa since 1976. This page collects what CAF and the host federations have confirmed, and says what is not confirmed yet.',
    updatedLabel: 'Sources last checked',
    updatedNote: 'Every fact here comes from a source listed at the end. Anything not officially announced is written as unconfirmed: we do not fill a gap with an estimate.',
    hostsH: 'The hosts',
    hostsP: 'Kenya, Tanzania and Uganda, in an edition called "Pamoja" ("together"). It is the first AFCON hosted by three countries, and the first in East Africa since Ethiopia hosted it in 1976.',
    datesH: 'The confirmed dates',
    datesRows: [
      ['19 June 2027', 'Opening match (Saturday)'],
      ['17 July 2027', 'The final (Saturday)'],
      ['19 June to 17 July 2027', 'The full tournament'],
    ],
    datesCol: ['Date', 'What happens'],
    datesNote: 'CAF announced these two dates on 2 May 2026, after approval by the FIFA Council. The country hosting the opening match and the final has not been announced yet.',
    cerH: 'Three opening ceremonies',
    cerP: 'CAF announced on 11 December 2026 that each of the three host countries will stage its own official opening ceremony, a first in the competition’s history.',
    venH: 'The cities and stadiums',
    venP: 'Seven stadiums in six cities, under the names announced by the host governments. CAF has not yet allocated matches to stadiums, so we give no match counts and no capacities here.',
    venCol: ['Country', 'City', 'Stadium'],
    venRows: [
      ['Kenya', 'Nairobi', 'Raila Odinga International Stadium'],
      ['Kenya', 'Nairobi', 'Moi International Sports Centre, Kasarani'],
      ['Tanzania', 'Dar es Salaam', 'Benjamin Mkapa Stadium'],
      ['Tanzania', 'Arusha', 'Samia Suluhu Hassan Stadium'],
      ['Tanzania', 'Zanzibar', 'New Amaan Complex'],
      ['Uganda', 'Kampala', 'Mandela National Stadium, Namboole'],
      ['Uganda', 'Hoima', 'Hoima City Stadium'],
    ],
    qualH: 'The qualification path',
    qualP: '48 teams in the qualifiers, including the three hosts, drawn into 12 groups of four after the 19 May 2026 draw. The top two in each group qualify, which makes 24 teams in the finals.',
    qualWindows: 'Qualifying windows: matchdays 1 and 2 from 21 September to 6 October 2026, matchdays 3 and 4 from 9 to 17 November 2026, matchdays 5 and 6 from 22 to 30 March 2027.',
    notH: 'What is not confirmed yet',
    notP: 'These points have not been officially announced, so we put no figure or date on them:',
    notList: [
      'Which country hosts the opening match and the final',
      'How the matches are split across the seven stadiums',
      'Stadium capacities after construction and upgrading',
      'Kick-off times',
      'The venue and date of the finals draw',
      'Tickets and prices',
    ],
    srcH: 'Sources',
    prev: 'Previous edition: AFCON 2025 in Morocco.',
    navLabel: 'AFCON 2027',
  },
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtKey = (lang) => (lang === 'ar' ? 'ar' : lang === 'fr' ? 'fr' : 'en');

function table(cols, rows) {
  return `<div class="block"><table class="stats">
<thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c, i) => i === 0 ? `<td><b>${esc(c)}</b></td>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
</table></div>`;
}

function srcLine(L, key) {
  const s = SRC[key];
  return `<p class="muted small">${esc(L.srcH)}: <a href="${s.url}" rel="nofollow noopener" target="_blank">${esc(s.name)}</a>, ${esc(s.date[fmtKey(L === T.ar ? 'ar' : L === T.fr ? 'fr' : 'en')])}</p>`;
}

export function afconBody(lang) {
  const L = T[lang] || T.en;
  const k = fmtKey(lang);
  const updated = fmtUpdated(AFCON_UPDATED, lang);
  return `<section class="hero">
  <p class="muted small">${esc(L.kicker)}</p>
  <h1>${esc(L.h1)}</h1>
  <p class="muted small">${esc(L.updatedLabel)}: <time datetime="${AFCON_UPDATED}" data-date-only>${esc(updated)}</time></p>
</section>
<section class="block prose">
  <p class="lead">${esc(L.lead)}</p>
  <p class="muted small">${esc(L.updatedNote)}</p>
</section>
<section class="block">
  <h2>${esc(L.hostsH)}</h2>
  <p>${esc(L.hostsP)}</p>
  ${srcLine(L, 'caf1')}
</section>
<section class="block">
  <h2>${esc(L.datesH)}</h2>
  ${table(L.datesCol, L.datesRows)}
  <p>${esc(L.datesNote)}</p>
  ${srcLine(L, 'caf1')}
</section>
<section class="block">
  <h2>${esc(L.cerH)}</h2>
  <p>${esc(L.cerP)}</p>
  ${srcLine(L, 'caf2')}
</section>
<section class="block">
  <h2>${esc(L.venH)}</h2>
  <p>${esc(L.venP)}</p>
  ${table(L.venCol, L.venRows)}
  ${srcLine(L, 'fkf')}
</section>
<section class="block">
  <h2>${esc(L.qualH)}</h2>
  <p>${esc(L.qualP)}</p>
  <p>${esc(L.qualWindows)}</p>
  ${srcLine(L, 'caf1')}
</section>
<section class="block">
  <h2>${esc(L.notH)}</h2>
  <p>${esc(L.notP)}</p>
  <ul>${L.notList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
  <p class="muted small">${esc(L.prev)}</p>
</section>
<section class="block prose">
  <h2>${esc(L.srcH)}</h2>
  <ul>
    <li><a href="${SRC.caf1.url}" rel="nofollow noopener" target="_blank">${esc(SRC.caf1.name)}</a> — ${esc(SRC.caf1.date[k])}</li>
    <li><a href="${SRC.caf2.url}" rel="nofollow noopener" target="_blank">${esc(SRC.caf2.name)}</a> — ${esc(SRC.caf2.date[k])}</li>
    <li><a href="${SRC.fkf.url}" rel="nofollow noopener" target="_blank">${esc(SRC.fkf.name)}</a> — ${esc(SRC.fkf.date[k])}</li>
  </ul>
</section>`;
}

export const AFCON_NAV = { ar: T.ar.navLabel, fr: T.fr.navLabel, en: T.en.navLabel };
