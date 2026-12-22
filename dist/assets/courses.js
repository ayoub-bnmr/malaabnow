/* Prices by country, resolved in the browser: the page ships one default price
   and this rewrites it for the visitor's own country. Morocco time/currency is
   never assumed, and an unknown country keeps the default. */
(function () {
  var table = document.getElementById('price-table');
  if (!table) return;
  var data;
  try { data = JSON.parse(table.textContent); } catch (e) { return; }
  var sel = document.getElementById('price-country');

  function fromTz() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      var map = {
        'Africa/Casablanca': 'MA', 'Africa/Algiers': 'DZ', 'Africa/Tunis': 'TN', 'Africa/Cairo': 'EG',
        'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Asia/Qatar': 'QA', 'Asia/Kuwait': 'KW',
        'Asia/Amman': 'JO', 'Asia/Kolkata': 'IN', 'Asia/Karachi': 'PK', 'Africa/Lagos': 'NG',
        'Africa/Nairobi': 'KE', 'Asia/Jakarta': 'ID', 'Asia/Manila': 'PH', 'Europe/Istanbul': 'TR',
        'America/Sao_Paulo': 'BR', 'America/Mexico_City': 'MX', 'America/New_York': 'US',
        'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
        'America/Toronto': 'CA', 'Europe/London': 'GB', 'Europe/Paris': 'EU', 'Europe/Berlin': 'EU',
        'Europe/Madrid': 'EU', 'Europe/Rome': 'EU', 'Europe/Amsterdam': 'EU', 'Europe/Lisbon': 'EU'
      };
      return map[tz] || null;
    } catch (e) { return null; }
  }

  function fromLang() {
    var l = (navigator.language || '').toUpperCase();
    var m = l.split('-')[1];
    return m || null;
  }

  var saved = null;
  try { saved = localStorage.getItem('kn-cc'); } catch (e) {}
  /* where the visitor actually is wins over the browser's language, so an English
     browser in Morocco is charged the Moroccan price, not the US one */
  var cc = saved || fromTz() || fromLang() || data.fallbackCountry;

  function money(amount, currency, locale) {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: currency, maximumFractionDigits: 0 }).format(amount);
    } catch (e) { return amount + ' ' + currency; }
  }

  var buy = document.getElementById('buy-btn');

  function paypalUrl(amount, currency) {
    /* paypal.me takes the amount and currency in the path, so the buyer pays
       exactly the number they were quoted, in the currency they were quoted. */
    if (data.paypalMe) {
      return 'https://paypal.me/' + encodeURIComponent(data.paypalMe) + '/' + encodeURIComponent(String(amount) + currency);
    }
    if (!data.paypal) return null;
    var q = ['cmd=_xclick', 'business=' + encodeURIComponent(data.paypal),
      'item_name=' + encodeURIComponent((data.itemPrefix || '') + title),
      'amount=' + encodeURIComponent(String(amount)), 'currency_code=' + encodeURIComponent(currency),
      'no_shipping=1', 'no_note=1', 'charset=UTF-8',
      'return=' + encodeURIComponent(data.returnUrl || location.href)];
    return 'https://www.paypal.com/cgi-bin/webscr?' + q.join('&');
  }

  function render() {
    var tier = data.tierOf[cc] || data.defaultTier;
    var usd = (data.tiers && data.tiers[tier]) || 29;
    if (sel && sel.value !== cc) sel.value = cc;
    var locale = document.documentElement.lang || 'en';
    var nodes = document.querySelectorAll('[data-price]');
    for (var i2 = 0; i2 < nodes.length; i2++) {
      nodes[i2].textContent = money(usd, 'USD', locale);
      nodes[i2].setAttribute('data-tier', tier);
    }
    if (buy) {
      var title2 = buy.getAttribute('data-title') || document.title;
      var url2 = null;
      if (data.payhip && data.payhip[tier]) {
        /* one Payhip product per tier: the page price and the Payhip price are the same number */
        url2 = data.payhip[tier];
      } else {
        url2 = paypalUrl(usd, 'USD', title2);
      }
      if (url2) { buy.setAttribute('href', url2); buy.hidden = false; }
      else { buy.hidden = true; }
    }
    var note = document.getElementById('price-cc-name');
    if (note) note.textContent = (data.names && (data.names[cc] || data.names[data.fallbackCountry]) || cc);
  }

  if (sel) {
    sel.addEventListener('change', function () {
      cc = sel.value;
      try { localStorage.setItem('kn-cc', cc); } catch (e) {}
      render();
    });
  }
  render();
})();
