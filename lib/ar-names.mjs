// Arabic naming for the Arabic edition: a curated dictionary for the clubs readers see most,
// plus a rule-based transliteration fallback for players and smaller clubs.

const CLUBS = {
  // England
  'Arsenal': 'أرسنال', 'Aston Villa': 'أستون فيلا', 'AFC Bournemouth': 'بورنموث', 'Bournemouth': 'بورنموث',
  'Brentford': 'برينتفورد', 'Brighton & Hove Albion': 'برايتون', 'Brighton': 'برايتون',
  'Burnley': 'بيرنلي', 'Chelsea': 'تشيلسي', 'Crystal Palace': 'كريستال بالاس', 'Everton': 'إيفرتون',
  'Fulham': 'فولهام', 'Leeds United': 'ليدز يونايتد', 'Liverpool': 'ليفربول',
  'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد',
  'Newcastle United': 'نيوكاسل يونايتد', 'Nottingham Forest': 'نوتنغهام فورست',
  'Sunderland': 'سندرلاند', 'Tottenham Hotspur': 'توتنهام', 'Tottenham': 'توتنهام',
  'West Ham United': 'وست هام يونايتد', 'Wolverhampton Wanderers': 'وولفرهامبتون', 'Wolves': 'وولفرهامبتون',
  'Coventry City': 'كوفنتري سيتي', 'Hull City': 'هال سيتي', 'Leicester City': 'ليستر سيتي',
  'Ipswich Town': 'إبسويتش تاون', 'Southampton': 'ساوثهامبتون', 'Norwich City': 'نوريتش سيتي',
  'Middlesbrough': 'ميدلسبره', 'Sheffield United': 'شيفيلد يونايتد', 'Sheffield Wednesday': 'شيفيلد وينزداي',
  'West Bromwich Albion': 'وست بروميتش', 'Stoke City': 'ستوك سيتي', 'Swansea City': 'سوانزي سيتي',
  'Cardiff City': 'كارديف سيتي', 'Watford': 'واتفورد', 'Derby County': 'ديربي كاونتي', 'Preston North End': 'بريستون',
  // Spain
  'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Atlético Madrid': 'أتلتيكو مدريد', 'Atletico Madrid': 'أتلتيكو مدريد',
  'Athletic Club': 'أتلتيك بيلباو', 'Athletic Bilbao': 'أتلتيك بيلباو', 'Real Sociedad': 'ريال سوسييداد',
  'Real Betis': 'ريال بيتيس', 'Sevilla': 'إشبيلية', 'Valencia': 'فالنسيا', 'Villarreal': 'فياريال',
  'Celta Vigo': 'سيلتا فيغو', 'Rayo Vallecano': 'رايو فاييكانو', 'Osasuna': 'أوساسونا', 'Getafe': 'خيتافي',
  'Espanyol': 'إسبانيول', 'Mallorca': 'مايوركا', 'Girona': 'جيرونا', 'Alavés': 'ألافيس', 'Alaves': 'ألافيس',
  'Racing Santander': 'راسينغ سانتاندير', 'Real Zaragoza': 'ريال سرقسطة', 'Levante': 'ليفانتي',
  'Elche': 'إلتشي', 'Real Oviedo': 'ريال أوفييدو', 'Las Palmas': 'لاس بالماس',
  // Italy
  'Juventus': 'يوفنتوس', 'Internazionale': 'إنتر ميلان', 'Inter': 'إنتر ميلان', 'AC Milan': 'ميلان', 'Milan': 'ميلان',
  'Napoli': 'نابولي', 'AS Roma': 'روما', 'Roma': 'روما', 'Lazio': 'لاتسيو', 'Atalanta': 'أتالانتا',
  'Fiorentina': 'فيورنتينا', 'Bologna': 'بولونيا', 'Torino': 'تورينو', 'Udinese': 'أودينيزي',
  'Genoa': 'جنوى', 'Cagliari': 'كالياري', 'Lecce': 'ليتشي', 'Como': 'كومو', 'Parma': 'بارما',
  'Sassuolo': 'ساسولو', 'Frosinone': 'فروزينوني', 'Hellas Verona': 'هيلاس فيرونا', 'Verona': 'هيلاس فيرونا',
  'Empoli': 'إمبولي', 'Pisa': 'بيزا', 'Cremonese': 'كريمونيزي',
  // Germany
  'Bayern Munich': 'بايرن ميونخ', 'Borussia Dortmund': 'بوروسيا دورتموند', 'RB Leipzig': 'لايبزيغ',
  'Bayer Leverkusen': 'باير ليفركوزن', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت', 'VfB Stuttgart': 'شتوتغارت',
  'Borussia Mönchengladbach': 'بوروسيا مونشنغلادباخ', 'Werder Bremen': 'فيردر بريمن', 'VfL Wolfsburg': 'فولفسبورغ',
  'Union Berlin': 'يونيون برلين', 'SC Freiburg': 'فرايبورغ', 'Mainz': 'ماينز', 'FC Cologne': 'كولن',
  'Hamburg SV': 'هامبورغ', 'SC Paderborn 07': 'بادربورن', 'FC Augsburg': 'أوغسبورغ',
  'SV Elversberg': 'إلفرسبيرغ', 'Hoffenheim': 'هوفنهايم', 'FC St. Pauli': 'سانت باولي',
  // France
  'Paris Saint-Germain': 'باريس سان جيرمان', 'PSG': 'باريس سان جيرمان', 'Marseille': 'مارسيليا',
  'Olympique Marseille': 'مارسيليا', 'Lyon': 'ليون', 'Olympique Lyonnais': 'ليون', 'AS Monaco': 'موناكو', 'Monaco': 'موناكو',
  'Lille': 'ليل', 'Nice': 'نيس', 'Rennes': 'رين', 'Lens': 'لانس', 'Nantes': 'نانت', 'Strasbourg': 'ستراسبورغ',
  'Toulouse': 'تولوز', 'Montpellier': 'مونبلييه', 'Reims': 'رانس', 'Brest': 'بريست', 'Auxerre': 'أوكسير',
  'Le Havre': 'لوهافر', 'Angers': 'أنجيه', 'Metz': 'ميتز', 'Lorient': 'لوريان',
  // Portugal / Netherlands / Turkey / Belgium / Greece / Scotland
  'Benfica': 'بنفيكا', 'Porto': 'بورتو', 'FC Porto': 'بورتو', 'Sporting CP': 'سبورتنغ لشبونة', 'Sporting Lisbon': 'سبورتنغ لشبونة',
  'Braga': 'براغا', 'Vitória Guimarães': 'فيتوريا غيماريش',
  'Ajax': 'أياكس', 'Ajax Amsterdam': 'أياكس', 'PSV': 'آيندهوفن', 'PSV Eindhoven': 'آيندهوفن',
  'Feyenoord': 'فينورد', 'AZ Alkmaar': 'ألكمار', 'Twente': 'توينتي', 'Utrecht': 'أوترخت',
  'Galatasaray': 'غلطة سراي', 'Fenerbahçe': 'فنربخشة', 'Fenerbahce': 'فنربخشة', 'Beşiktaş': 'بشكتاش', 'Besiktas': 'بشكتاش',
  'Trabzonspor': 'طرابزون سبور', 'Başakşehir': 'باشاك شهير',
  'Club Brugge': 'كلوب بروج', 'Anderlecht': 'أندرلخت', 'Genk': 'خينك', 'Gent': 'غنت',
  'Olympiacos': 'أولمبياكوس', 'Panathinaikos': 'باناثينايكوس', 'AEK Athens': 'أيك أثينا', 'PAOK': 'باوك',
  'Celtic': 'سلتيك', 'Rangers': 'رينجرز', 'Aberdeen': 'أبردين', 'Hearts': 'هارتس', 'Hibernian': 'هيبرنيان',
  // Saudi / Gulf / Africa / Americas
  'Al Hilal': 'الهلال', 'Al Nassr': 'النصر', 'Al Ittihad': 'الاتحاد', 'Al Ahli': 'الأهلي',
  'Al Ahli Saudi': 'الأهلي السعودي', 'Al Shabab': 'الشباب', 'Al Ettifaq': 'الاتفاق', 'Al Taawoun': 'التعاون',
  'Al Faisaly': 'الفيصلي', 'Al Fateh': 'الفتح', 'Al Khaleej': 'الخليج', 'Al Diriyah': 'الدرعية',
  'Al Kholood': 'الخلود', 'Al Riyadh': 'الرياض', 'Abha': 'أبها', 'Al Fayha': 'الفيحاء', 'Damac': 'ضمك',
  'Al Raed': 'الرائد', 'Al Wehda': 'الوحدة', 'Al Okhdood': 'الأخدود', 'Al Najma': 'النجمة',
  'Al Ahly': 'الأهلي المصري', 'Zamalek': 'الزمالك', 'Espérance de Tunis': 'الترجي التونسي',
  'Wydad Casablanca': 'الوداد البيضاوي', 'Raja Casablanca': 'الرجاء البيضاوي', 'AS FAR': 'الجيش الملكي',
  'Mamelodi Sundowns': 'صن داونز', 'Al Merrikh': 'المريخ', 'Al Hilal Omdurman': 'الهلال السوداني',
  'Inter Miami': 'إنتر ميامي', 'LA Galaxy': 'لوس أنجلوس غالاكسي', 'Seattle Sounders': 'سياتل ساوندرز',
  'Club América': 'أمريكا', 'Guadalajara': 'غوادالاخارا', 'Monterrey': 'مونتيري', 'Tigres': 'تيغريس',
  'Flamengo': 'فلامنغو', 'Palmeiras': 'بالميراس', 'Corinthians': 'كورينثيانز', 'São Paulo': 'ساو باولو',
  'Santos': 'سانتوس', 'Grêmio': 'غريميو', 'Internacional': 'إنترناسيونال', 'Botafogo': 'بوتافوغو',
  'River Plate': 'ريفر بليت', 'Boca Juniors': 'بوكا جونيورز', 'Racing Club': 'راسينغ كلوب',
  'Independiente': 'إندبندينتي', 'Riga FC': 'ريغا', 'Borac Banja Luka': 'بوراتس بانيا لوكا',
  'Mjällby AIF': 'ميالبي', 'Lincoln Red Imps': 'لينكولن ريد إمبس',
};

// Latin -> Arabic rules, longest patterns first.
const RULES = [
  ['sch', 'ش'], ['tch', 'تش'], ['ch', 'تش'], ['sh', 'ش'], ['th', 'ث'], ['kh', 'خ'], ['gh', 'غ'],
  ['ph', 'ف'], ['ck', 'ك'], ['qu', 'كو'], ['oo', 'و'], ['ee', 'ي'], ['ea', 'ي'], ['ou', 'و'],
  ['ai', 'اي'], ['ay', 'اي'], ['ei', 'اي'], ['oa', 'و'], ['ie', 'ي'], ['ue', 'و'], ['au', 'او'],
  ['x', 'كس'], ['j', 'ج'], ['y', 'ي'], ['w', 'و'], ['v', 'ف'], ['p', 'ب'], ['c', 'ك'],
  ['a', 'ا'], ['e', 'ي'], ['i', 'ي'], ['o', 'و'], ['u', 'و'], ['b', 'ب'], ['d', 'د'], ['f', 'ف'],
  ['g', 'غ'], ['h', 'ه'], ['k', 'ك'], ['l', 'ل'], ['m', 'م'], ['n', 'ن'], ['q', 'ق'], ['r', 'ر'],
  ['s', 'س'], ['t', 'ت'], ['z', 'ز'], ["'", ''], ['-', ' '], [' ', ' '],
];

function transliterateOne(word) {
  const w = word.toLowerCase();
  let out = '';
  let i = 0;
  while (i < w.length) {
    let matched = false;
    for (const [pat, ar] of RULES) {
      if (w.startsWith(pat, i)) { out += ar; i += pat.length; matched = true; break; }
    }
    if (!matched) { i++; }
  }
  // tidy: no doubled alef at the start, collapse spaces
  out = out.replace(/^اا+/, 'ا').replace(/\s+/g, ' ').trim();
  return out;
}

export function arName(name = '') {
  if (!name) return name;
  const hit = CLUBS[name];
  if (hit) return hit;
  // "Club vs Club" style compound names: try each side of a dash
  if (CLUBS[name.replace(/\s+/g, ' ')]) return CLUBS[name.replace(/\s+/g, ' ')];
  // otherwise transliterate word by word, keeping short tokens readable
  const parts = name.split(/\s+/).map((w) => (/^[A-Z]{2,4}$/.test(w) ? w : transliterateOne(w)));
  const joined = parts.join(' ').replace(/\s+/g, ' ').trim();
  return joined || name;
}

// Team names get the dictionary first, then the same fallback.
export function arTeam(name = '') {
  const cleaned = name.replace(/\s+/g, ' ').trim();
  if (CLUBS[cleaned]) return CLUBS[cleaned];
  const noCity = cleaned.replace(/\s+(FC|SC|AFC|CF|SV|VfB|VfL|AIF|BK|IF)$/i, '').trim();
  if (CLUBS[noCity]) return CLUBS[noCity];
  return arName(cleaned);
}

// Well-known players whose Arabic spelling is fixed and would look wrong if transliterated by rule.
const PLAYERS = {
  'Mohamed Salah': 'محمد صلاح', 'Achraf Hakimi': 'أشرف حكيمي', 'Yassine Bounou': 'ياسين بونو',
  'Hakim Ziyech': 'حكيم زياش', 'Riyad Mahrez': 'رياض محرز', 'Youssef En-Nesyri': 'يوسف النصيري',
  'Sofyan Amrabat': 'سفيان أمرابط', 'Nayef Aguerd': 'نايف أكرد', 'Azzedine Ounahi': 'عز الدين أوناحي',
  'Bilal El Khannouss': 'بلال الخنوس', 'Brahim Díaz': 'إبراهيم دياز', 'Amine Adli': 'أمين عدلي',
  'Abde Ezzalzouli': 'عبد الصمد الزلزولي', 'Ilias Akhomach': 'إلياس أخوماش', 'Noussair Mazraoui': 'نصير مزراوي',
  'Salem Al-Dawsari': 'سالم الدوسري', 'Salem Aldawsari': 'سالم الدوسري', 'Mohammed Kanno': 'محمد كنو',
  'Salem Al Dawsari': 'سالم الدوسري', 'Firas Al-Buraikan': 'فراس البريكان', 'Saud Abdulhamid': 'سعود عبد الحميد',
  'Cristiano Ronaldo': 'كريستيانو رونالدو', 'Lionel Messi': 'ليونيل ميسي', 'Kylian Mbappé': 'كيليان مبابي',
  'Kylian Mbappe': 'كيليان مبابي', 'Erling Haaland': 'إيرلينغ هالاند', 'Vinícius Júnior': 'فينيسيوس جونيور',
  'Vinicius Junior': 'فينيسيوس جونيور', 'Jude Bellingham': 'جود بيلينغهام', 'Rodri': 'رودري',
  'Kevin De Bruyne': 'كيفن دي بروين', 'Harry Kane': 'هاري كين', 'Bukayo Saka': 'بوكايو ساكا',
  'Declan Rice': 'ديكلان رايس', 'Martin Ødegaard': 'مارتن أوديغارد', 'Martin Odegaard': 'مارتن أوديغارد',
  'Virgil van Dijk': 'فيرجيل فان دايك', 'Alisson': 'أليسون', 'Alisson Becker': 'أليسون بيكر',
  'Trent Alexander-Arnold': 'ترينت ألكسندر أرنولد', 'Andrew Robertson': 'أندرو روبرتسون',
  'Luis Díaz': 'لويس دياز', 'Luis Diaz': 'لويس دياز', 'Darwin Núñez': 'داروين نونيز', 'Darwin Nunez': 'داروين نونيز',
  'Dominik Szoboszlai': 'دومينيك سوبوسلاي', 'Alexis Mac Allister': 'أليكسيس ماك أليستر',
  'Ryan Gravenberch': 'راين غرافينبيرخ', 'Ibrahima Konaté': 'إبراهيما كوناتي', 'Ibrahima Konate': 'إبراهيما كوناتي',
  'Cody Gakpo': 'كودي خاكبو', 'Federico Chiesa': 'فيديريكو كييزا', 'Joshua Kimmich': 'جوشوا كيميش',
  'Jamal Musiala': 'جمال موسيالا', 'Leroy Sané': 'ليروي ساني', 'Leroy Sane': 'ليروي ساني',
  'Serge Gnabry': 'سيرج غنابري', 'Manuel Neuer': 'مانويل نوير', 'Dayot Upamecano': 'دايو أوباميكانو',
  'Kim Min-jae': 'كيم مين جاي', 'Alphonso Davies': 'ألفونسو ديفيز', 'Joshua Kimmich ': 'جوشوا كيميش',
  'Serhou Guirassy': 'سيرهو غيراسي', 'Julian Brandt': 'يوليان برانت', 'Karim Adeyemi': 'كريم أديمي',
  'Nico Schlotterbeck': 'نيكو شلوتربيك', 'Gregor Kobel': 'غريغور كوبل', 'Emre Can': 'أمري جان',
  'Robert Lewandowski': 'روبرت ليفاندوفسكي', 'Pedri': 'بيدري', 'Gavi': 'غافي', 'Frenkie de Jong': 'فرينكي دي يونغ',
  'Lamine Yamal': 'لامين يامال', 'Raphinha': 'رافينيا', 'Jules Koundé': 'جول كوندي', 'Jules Kounde': 'جول كوندي',
  'Ronald Araújo': 'رونالد أراوخو', 'Ronald Araujo': 'رونالد أراوخو', 'Marc-André ter Stegen': 'مارك أندريه تير شتيغن',
  'İlkay Gündoğan': 'إلكاي غوندوغان', 'Ilkay Gundogan': 'إلكاي غوندوغان', 'Dani Olmo': 'داني أولمو',
  'Antoine Griezmann': 'أنطوان غريزمان', 'Julián Álvarez': 'خوليان ألفاريز', 'Julian Alvarez': 'خوليان ألفاريز',
  'Jan Oblak': 'يان أوبلاك', 'Koke': 'كوكي', 'Marcos Llorente': 'ماركوس يورينتي',
  'Lautaro Martínez': 'لاوتارو مارتينيز', 'Lautaro Martinez': 'لاوتارو مارتينيز', 'Nicolò Barella': 'نيكولو باريلا',
  'Nicolo Barella': 'نيكولو باريلا', 'Hakan Çalhanoğlu': 'هاكان تشالهان أوغلو', 'Hakan Calhanoglu': 'هاكان تشالهان أوغلو',
  'Alessandro Bastoni': 'أليساندرو باستوني', 'Yann Sommer': 'يان سومر', 'Marcus Thuram': 'ماركوس تورام',
  'Rafael Leão': 'رافاييل لياو', 'Rafael Leao': 'رافاييل لياو', 'Theo Hernández': 'تيو هيرنانديز', 'Theo Hernandez': 'تيو هيرنانديز',
  'Mike Maignan': 'مايك مينان', 'Christian Pulisic': 'كريستيان بوليسيتش', 'Luka Modrić': 'لوكا مودريتش',
  'Luka Modric': 'لوكا مودريتش', 'Dusan Vlahović': 'دوسان فلاهوفيتش', 'Dusan Vlahovic': 'دوسان فلاهوفيتش',
  'Kenan Yıldız': 'كنعان يلدز', 'Kenan Yildiz': 'كنعان يلدز', 'Manuel Locatelli': 'مانويل لوكاتيلي',
  'Ousmane Dembélé': 'عثمان ديمبيلي', 'Ousmane Dembele': 'عثمان ديمبيلي', 'Bradley Barcola': 'برادلي باركولا',
  'Vitinha': 'فيتينيا', 'Marquinhos': 'ماركينيوس', 'Gianluigi Donnarumma': 'جانلويجي دوناروما',
  'Warren Zaïre-Emery': 'وارن زائير إيمري', 'Willian Pacho': 'ويليان باتشو',
};


// Saudi Pro League and other Arabic-origin players seen in our own line-up pages.
Object.assign(PLAYERS, {
  'Abdulaziz Anwar Abdulrahman Al Suwailem': 'عبدالعزيز أنور عبدالرحمن السويلم',
  'Muntathir Al Shaqaq': 'منتظر الشقاق', 'Ali Alamine Ali': 'علي الأمين علي', 'Ali Al-Hassan': 'علي الحسن',
  'Abdulaziz Al Fawaz': 'عبدالعزيز الفواز', 'Faisal Darisi': 'فيصل دارسي',
  'Abdul Rahman Al Khaibari': 'عبدالرحمن الخيبري', 'Abdulelah Al Khaibari': 'عبدالإله الخيبري',
  'Mohammed Al-Sahihi': 'محمد الصهيحي', 'Faisal Al Abdulwahed': 'فيصل العبدالواحد',
  'Fahad Zubaidi': 'فهد الزبيدي', 'Zaydou Youssef': 'زيدو يوسف', 'Saad Al-Shurafa': 'سعد الشرفا',
  'Hamed Al-Shanqiti': 'حامد الشنقيطي', 'Sultan Al-Shehri': 'سلطان الشهري', 'Ramzi Solan': 'رمزي سولان',
  'Abdulrahman Al-Dossari': 'عبدالرحمن الدوسري', 'Abdulrahman Al Obaid': 'عبدالرحمن العبيد',
  'Mohammed Al Rashdi': 'محمد الرشدي', 'Samer Al-Marwani': 'سامر المرواني', 'Yazan Madani': 'يزن المدني',
  'Ziyad Al Sahafi': 'زياد الصحفي', 'Mohammed Al Baqawi': 'محمد البقاوي', 'Ali Al Hussain': 'علي الحسين',
  'Mohammed Al Dowaish': 'محمد الدويش', 'Abdulraouf Al Dakheel': 'عبدالرؤوف الدخيل',
  'Nawaf Al-Harthi': 'نواف الحارثي', 'Turki Al Jaadi': 'تركي الجعدي',
  'Mansor Faiez Al-Beshe': 'منصور فايز البشي', 'Sultan Al Jarbi': 'سلطان الجربي',
  'Danyal Al Habeeb': 'دانيال الحبيب', 'Malek Al Abdulmonam': 'مالك العبدالمنعم',
  'Nader Al Sharari': 'نادر الشراري', 'Salem Al Najdi': 'سالم النجدي', 'Rakan Al Ghamdi': 'راكان الغامدي',
  'Sami Al-Najei': 'سامي النجعي', 'Abdullah Al-Khaibari': 'عبدالله الخيبري',
  'Abdullah Al-Hamdan': 'عبدالله الحمدان', 'Aiman Yahya': 'أيمن يحيى', 'Raghid Al-Najjar': 'راغد النجار',
  'Saad Haqawi': 'سعد حقوي', 'Saad Al Nasser': 'سعد الناصر', 'Ali Al-Bulayhi': 'علي البليهي',
  'Mohammed Al Shwirekh': 'محمد الشويرخ', 'Dhari Al Anazi': 'ضاري العنزي',
  'Abdullah Al Hawsawi': 'عبدالله الهوساوي', 'Awad Al Nashri': 'عوض الناشري',
  'Mohammed Al Mahasna': 'محمد المحاسنة', 'Mohammed Al Thani': 'محمد الثاني',
  'Hammam Al-Hammami': 'همام الهمامي', 'Abdullah Saeed': 'عبدالله سعيد', 'Ali Makki': 'علي مكي',
  'Ali Al-Asmari': 'علي الأسمري', 'Abdulmalik Al Oyayari': 'عبدالملك العييري',
  'Faisal Al-Ghamdi': 'فيصل الغامدي', 'Muhannad Al-Saad': 'مهند السعد', 'Ahmed Al Anazi': 'أحمد العنزي',
  'Saleh Al-Shehri': 'صالح الشهري', 'Saleh Al Shehri': 'صالح الشهري', 'Abdullah Otayf': 'عبدالله عطيف',
  'Mohamed Al-Owais': 'محمد العويس', 'Mohammed Al Owais': 'محمد العويس',
  'Sultan Al-Ghannam': 'سلطان الغنام', 'Hassan Al-Tambakti': 'حسان التمبكتي',
  'Nasser Al-Dawsari': 'ناصر الدوسري', 'Ali Lajami': 'علي لاجامي', 'Khalid Al-Ghannam': 'خالد الغنام',
  'Abdulelah Al-Malki': 'عبدالإله المالكي', 'Mohammed Al-Burayk': 'محمد البريك',
  'Ziyad Al-Johani': 'زياد الجهني', 'Ali Majrashi': 'علي مجرشي', 'Abdulrahman Ghareeb': 'عبدالرحمن غريب',
  'Fahad Al-Muwallad': 'فهد المولد', 'Turki Al-Ammar': 'تركي العمار', 'Hattan Bahebri': 'هتان باهبري',
  'Nawaf Boushal': 'نواف بوشال', 'Haroune Camara': 'هارون كامارا',
  'Ayoub El Kaabi': 'أيوب الكعبي', 'Yahya Attiyat Allah': 'يحيى عطية الله', 'Jawad El Yamiq': 'جواد الياميق',
  'Romain Saïss': 'رومان سايس', 'Romain Saiss': 'رومان سايس', 'Amine Harit': 'أمين حارث',
  'Zakaria Aboukhlal': 'زكرياء أبو خلال', 'Munir El Kajoui': 'منير المحمدي', 'Adam Masina': 'آدم ماسينا',
  'Oussama Targhalline': 'أسامة ترغلين', 'Youssef Aït Bennasser': 'يوسف آيت بن ناصر',
  'Abdelhamid Sabiri': 'عبد الحميد صابيري', 'Walid Cheddira': 'وليد شديرة', 'Anass Zaroury': 'أنس الزروري',
});

export function arPlayer(name = '') {
  const cleaned = name.replace(/\s+/g, ' ').trim();
  return PLAYERS[cleaned] || cleaned;
}
