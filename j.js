/*! Seznam Ježíškovi – Motoshop Kabourek (kbrk.cz) */
(function () {
  'use strict';
  if (window.kbrkJezisek) return;

  // ===== Konfigurace =====
  var END_DATE = '2026-12-14T23:59:59+01:00';
  var TEST_ONLY_ADMIN = false;         // true = vidí jen přihlášený admin (body.admin-logged)
  var WEBHOOK_URL = '';                // URL …/exec z Apps Scriptu; když je prázdná, vezme se z data-webhook na stránce seznamu
  var LIST_PAGE_URL = '/seznam-jeziskovi/';
  var PRIVACY_URL = '/podminky-ochrany-osobnich-udaju/';
  var STORAGE_KEY = 'kbrkJeziskuvSeznam';
  var MAX_ITEMS = 50;
  var WHATSAPP = '+420 733 377 377';

  var NS = window.kbrkJezisek = { version: '3' };

  // ===== Pomocné =====
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function isOver() { return Date.now() > Date.parse(END_DATE); }
  function allowed() { return !TEST_ONLY_ADMIN || document.body.classList.contains('admin-logged'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function money(n) {
    n = Math.round(Number(n) || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč';
  }
  function parsePrice(t) {
    var n = parseFloat(String(t || '').replace(/[^\d,.-]/g, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'));
    return isNaN(n) ? 0 : n;
  }
  function load() {
    try {
      var a = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(a) ? a : [];
    } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); return true; } catch (e) { return false; }
  }
  function track(ev, extra) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, extra || {})); } catch (e) {}
  }

  var ICON_GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20 7h-2.18A3 3 0 0 0 12 3.76 3 3 0 0 0 6.18 7H4a2 2 0 0 0-2 2v2a1 1 0 0 0 1 1h1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7h1a1 1 0 0 0 1-1V9a2 2 0 0 0-2-2Zm-5-2a1 1 0 1 1 0 2h-2V6a1 1 0 0 1 2-1ZM8 6a1 1 0 0 1 2 0v1H9a1 1 0 0 1-1-1ZM4 9h7v2H4Zm2 10v-6h5v6Zm12 0h-5v-6h5Zm2-8h-7V9h7Z"/></svg>';
  var ICON_TREE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2 6.5 9H9l-4 5h3l-4 5h7v3h2v-3h7l-4-5h3l-4-5h2.5Z"/></svg>';

  // ===== CSS =====
  var CSS = [
    '.link-icons .link-icon.jezisek{position:relative}',
    '.link-icons .link-icon.jezisek::before{content:none!important}',
    '.link-icon.jezisek svg{position:absolute;left:0;top:-1px;width:20px;height:20px}',
    '.link-icon.jezisek:hover,.link-icon.jezisek.is-on{color:#D52B1E}',
    '.kj-badge{position:fixed;right:18px;bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:9991;width:56px;height:56px;border-radius:50%;background:#D52B1E;color:#fff!important;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.25);text-decoration:none!important;font-family:inherit;transition:transform .15s}',
    '.kj-badge:hover{transform:scale(1.07)}',
    '.kj-badge svg{width:28px;height:28px}',
    '.kj-badge b{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;padding:0 5px;border-radius:11px;background:#fff;color:#D52B1E;font-size:12px;font-weight:700;line-height:22px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,.25)}',
    '@media (max-width:767px){.kj-badge{right:17px;bottom:calc(76px + env(safe-area-inset-bottom,0px));width:46px;height:46px}.kj-badge svg{width:23px;height:23px}body.type-detail .kj-badge{bottom:calc(146px + env(safe-area-inset-bottom,0px))}}',
    '@media print{.kj-badge,.kj-toast{display:none!important}}',
    '.kj-toast{position:fixed;left:50%;bottom:24px;z-index:9995;transform:translate(-50%,20px);opacity:0;max-width:calc(100vw - 32px);background:#40444E;color:#fff;font-family:inherit;font-size:15px;line-height:1.4;padding:12px 18px;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.3);transition:opacity .2s,transform .2s;pointer-events:none}',
    '.kj-toast.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}',
    '.kj-toast.warn{background:#D52B1E}',
    '.kj-toast a{color:#fff!important;font-weight:700;text-decoration:underline!important;white-space:nowrap}',
    '#jeziskuv-seznam{font-family:inherit;color:#40444E;margin:24px 0}',
    '#jeziskuv-seznam *{box-sizing:border-box}',
    '.kj-table{width:100%;border-collapse:collapse;margin:0 0 8px}',
    '.kj-table th{text-align:left;font-size:13px;font-weight:600;color:#767676;padding:8px;border-bottom:2px solid #40444E}',
    '.kj-table td{padding:10px 8px;border-bottom:1px solid #e3e3e3;vertical-align:middle}',
    '.kj-table img{width:72px;height:54px;object-fit:contain;display:block;background:#fff}',
    '.kj-table .kj-name a{color:#40444E;font-weight:600;text-decoration:none}',
    '.kj-table .kj-name a:hover{color:#D52B1E}',
    '.kj-table .kj-var{display:block;font-size:13px;color:#767676}',
    '.kj-table .kj-code{font-family:monospace;font-size:13px;white-space:nowrap}',
    '.kj-table .kj-price{text-align:right;white-space:nowrap;font-weight:600}',
    '.kj-table .kj-price small{display:block;font-weight:400;font-size:12px;color:#767676}',
    '.kj-rm{border:0;background:none;color:#767676;cursor:pointer;font:inherit;font-size:13px;padding:6px;text-decoration:underline}',
    '.kj-rm:hover{color:#D52B1E}',
    '.kj-sum{display:flex;justify-content:flex-end;gap:12px;font-size:18px;padding:8px;margin-bottom:28px}',
    '.kj-sum strong{color:#D52B1E}',
    '.kj-empty,.kj-msg{padding:20px;border-radius:8px;background:#f5f5f5;font-size:16px;line-height:1.5}',
    '.kj-empty a{color:#D52B1E;font-weight:600}',
    '.kj-msg.ok{background:#eaf6ec;border-left:4px solid #2e9b47}',
    '.kj-msg.err{background:#fdecea;border-left:4px solid #D52B1E;margin-top:16px}',
    '.kj-form{max-width:640px;background:#f7f7f8;border-radius:8px;padding:20px}',
    '.kj-form h2{margin:0 0 14px;font-size:20px;color:#40444E}',
    '.kj-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.kj-f{margin-bottom:12px}',
    '.kj-f label{display:block;font-size:14px;font-weight:600;margin-bottom:4px}',
    '.kj-f input[type=text],.kj-f input[type=email]{width:100%;height:44px;padding:0 12px;border:1px solid #c8c8cc;border-radius:6px;font:inherit;font-size:16px;background:#fff;color:#40444E}',
    '.kj-f textarea{width:100%;min-height:96px;padding:10px 12px;border:1px solid #c8c8cc;border-radius:6px;font:inherit;font-size:16px;line-height:1.4;background:#fff;color:#40444E;resize:vertical}',
    '.kj-f textarea:focus{outline:2px solid #D52B1E;outline-offset:0;border-color:#D52B1E}',
    '.kj-opt{font-weight:400;color:#767676}',
    '.kj-f input:focus{outline:2px solid #D52B1E;outline-offset:0;border-color:#D52B1E}',
    '.kj-f.bad input{border-color:#D52B1E}',
    '.kj-err{display:none;color:#D52B1E;font-size:13px;margin-top:4px}',
    '.kj-f.bad .kj-err{display:block}',
    '.kj-ck{display:flex!important;gap:10px;align-items:flex-start;font-weight:400!important;font-size:14px;line-height:1.45;cursor:pointer}',
    '.kj-form .kj-ck input[type=checkbox]{position:static!important;clip:auto!important;width:20px!important;height:20px!important;margin:1px 0 0!important;flex:0 0 20px;display:block!important;opacity:1!important;-webkit-appearance:checkbox!important;appearance:auto!important;accent-color:#D52B1E;cursor:pointer}',
    '.kj-ck a{color:#D52B1E}',
    '.kj-hp{position:absolute!important;left:-10000px!important;width:1px;height:1px;overflow:hidden}',
    '.kj-send{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:48px;padding:0 28px;border:0;border-radius:6px;background:#D52B1E;color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer;margin-top:6px}',
    '.kj-send:hover{background:#b8241a}',
    '.kj-send[disabled]{opacity:.7;cursor:wait}',
    '.kj-spin{width:18px;height:18px;border:3px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:kjspin .8s linear infinite;display:none}',
    '.kj-send[disabled] .kj-spin{display:inline-block}',
    '@keyframes kjspin{to{transform:rotate(360deg)}}',
    '.kj-req{color:#D52B1E}',
    '@media (max-width:767px){',
    '.kj-row{grid-template-columns:1fr;gap:0}',
    '.kj-form{padding:16px}',
    '.kj-table thead{display:none}',
    '.kj-table,.kj-table tbody{display:block}',
    '.kj-table tr{display:grid;grid-template-columns:72px 1fr auto;grid-template-areas:"img name name" "img code price" "img rm rm";column-gap:12px;row-gap:2px;padding:12px 0;border-bottom:1px solid #e3e3e3}',
    '.kj-table td{display:block;padding:0;border:0}',
    '.kj-table td.kj-img{grid-area:img}',
    '.kj-table td.kj-name{grid-area:name}',
    '.kj-table td.kj-code{grid-area:code;align-self:center}',
    '.kj-table td.kj-price{grid-area:price}',
    '.kj-table td.kj-act{grid-area:rm;text-align:right}',
    '.kj-send{width:100%}',
    '.kj-toast{left:12px;right:12px;bottom:auto;top:12px;max-width:none;transform:translateY(-20px);text-align:center}',
    '.kj-toast.on{transform:none}',
    '}'
  ].join('\n');

  function injectCss() {
    if (document.getElementById('kj-style')) return;
    var st = document.createElement('style');
    st.id = 'kj-style';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  // ===== Toast =====
  var toastEl, toastTimer;
  function toast(html, warn) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'kj-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = html;
    toastEl.classList.toggle('warn', !!warn);
    // reflow, aby animace proběhla i při opakování
    void toastEl.offsetWidth;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 4500);
  }

  // ===== Plovoucí odznak =====
  function updateBadge() {
    var n = load().length;
    var b = document.querySelector('.kj-badge');
    var onListPage = !!document.getElementById('jeziskuv-seznam');
    if (!n || onListPage) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('a');
      b.className = 'kj-badge';
      b.href = LIST_PAGE_URL;
      document.body.appendChild(b);
    }
    b.title = 'Seznam Ježíškovi';
    b.setAttribute('aria-label', 'Seznam Ježíškovi – položek: ' + n);
    b.innerHTML = ICON_TREE + '<b>' + n + '</b>';
  }

  // ===== Detail produktu =====
  function shoptetData() {
    var dl = window.dataLayer || [];
    for (var i = 0; i < dl.length; i++) if (dl[i] && dl[i].shoptet) return dl[i].shoptet;
    return null;
  }

  // Vrátí {ok:true, item} nebo {ok:false, reason:'variant'}
  function currentItem() {
    var sh = shoptetData() || {};
    var p = sh.product || {};
    var form = document.getElementById('product-detail-form') || document;
    var h1 = document.querySelector('.p-detail-inner-header h1, h1');
    var name = clean(p.name || (h1 && h1.textContent));
    var metaImg = document.querySelector('meta[property="og:image"]') || document.querySelector('meta[itemprop="image"]');
    var item = {
      guid: p.guid || '',
      code: '',
      name: name,
      variant: '',
      price: 0,
      url: location.origin + location.pathname,
      image: metaImg ? metaImg.getAttribute('content') : '',
      added: new Date().toISOString()
    };

    var hasVariants = p.hasVariants;
    var params = form.querySelectorAll('select[name^="parameterValueId"], input[name^="parameterValueId"]');
    var simpleSel = form.querySelector('select[name="priceId"], #simple-variants-select');
    if (hasVariants === undefined) hasVariants = params.length > 0 || !!simpleSel;

    if (!hasVariants) {
      var codeEl = document.querySelector('.p-code span:not(.p-code-label)');
      item.code = clean(codeEl && codeEl.textContent) || (p.codes && p.codes[0] && p.codes[0].code) || '';
      item.price = Number(p.priceWithVat) || parsePrice((document.querySelector('.price-final') || {}).textContent);
      return { ok: true, item: item };
    }

    // Split parametry (select / radio)
    if (params.length) {
      var pairs = [], labels = [], seen = {};
      for (var i = 0; i < params.length; i++) {
        var el = params[i];
        var pid = (el.name.match(/\[(\d+)\]/) || [])[1];
        if (!pid || seen[pid]) continue;
        var val = '', label = '';
        if (el.tagName === 'SELECT') {
          val = el.value;
          if (val) label = clean(el.options[el.selectedIndex].text);
        } else {
          var chk = form.querySelector('input[name="' + el.name + '"]:checked');
          if (chk) {
            val = chk.value;
            var lab = chk.id && form.querySelector('label[for="' + chk.id + '"]');
            label = clean((lab && lab.textContent) || chk.getAttribute('data-preselected') || chk.value);
          } else if (el.type === 'hidden') { continue; }
        }
        seen[pid] = 1;
        if (!val) return { ok: false, reason: 'variant' };
        pairs.push(pid + '-' + val);
        labels.push(label);
      }
      if (!pairs.length) return { ok: false, reason: 'variant' };
      item.variant = labels.join(' / ');

      var vd = window.shoptet && shoptet.variantsSplit && shoptet.variantsSplit.necessaryVariantData;
      var v = null;
      if (vd) {
        if (vd[pairs.join('-')]) v = vd[pairs.join('-')];
        else {
          for (var key in vd) {
            if (!vd.hasOwnProperty(key)) continue;
            var parts = key.match(/\d+-\d+/g) || [];
            if (parts.length === pairs.length && pairs.every(function (x) { return parts.indexOf(x) > -1; })) { v = vd[key]; break; }
          }
        }
        if (!v) return { ok: false, reason: 'unavailable' };
      }
      if (v) {
        item.code = v.code || '';
        item.price = Number(v.priceUnformatted) || parsePrice(v.price);
        if (v.variantImage) item.image = v.variantImage.cart || v.variantImage.detail_small || v.variantImage.detail || item.image;
      }
    } else if (simpleSel) {
      // Varianty v jednom výběru
      if (!simpleSel.value) return { ok: false, reason: 'variant' };
      var opt = simpleSel.options[simpleSel.selectedIndex];
      item.variant = clean(opt.text).replace(name, '').replace(/^[\s\-–]+/, '');
    }

    // Doplnění z DOMu (Shoptet přepíná viditelný kód/cenu)
    if (!item.code) {
      var vis = Array.prototype.filter.call(document.querySelectorAll('.p-code .parameter-dependent'), function (s) {
        return !s.classList.contains('no-display') && !s.classList.contains('default-variant');
      });
      item.code = clean(vis[0] && vis[0].textContent);
    }
    if (!item.price) item.price = parsePrice((document.querySelector('.p-detail-inner .price-final, .price-final') || {}).textContent);
    if (!item.code) item.code = (item.guid || name) + (item.variant ? ' / ' + item.variant : '');
    return { ok: true, item: item };
  }

  function itemKey(it) { return String(it.code || '').toUpperCase(); }

  function setButtonState(btn) {
    var r = currentItem();
    var on = false;
    if (r.ok) {
      var k = itemKey(r.item);
      on = load().some(function (x) { return itemKey(x) === k; });
    }
    btn.classList.toggle('is-on', on);
    btn.querySelector('span').textContent = on ? 'Na seznamu Ježíškovi ✓' : 'Přidat na seznam Ježíškovi';
  }

  function onAdd(e, btn) {
    e.preventDefault();
    var r = currentItem();
    if (!r.ok) {
      toast(r.reason === 'unavailable'
        ? 'Tato kombinace není k dispozici. Zvolte prosím jinou variantu.'
        : 'Nejdřív prosím vyberte variantu (barvu nebo velikost).', true);
      var firstSel = document.querySelector('#product-detail-form select[name^="parameterValueId"], #product-detail-form .detail-parameters');
      if (firstSel && firstSel.scrollIntoView) firstSel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    var list = load();
    var k = itemKey(r.item);
    if (list.some(function (x) { return itemKey(x) === k; })) {
      toast('Už je na vašem seznamu · <a href="' + LIST_PAGE_URL + '">Zobrazit seznam</a>');
      setButtonState(btn);
      return;
    }
    if (list.length >= MAX_ITEMS) {
      toast('Na seznam se vejde nejvýš ' + MAX_ITEMS + ' položek.', true);
      return;
    }
    list.push(r.item);
    if (!save(list)) {
      toast('Seznam se nepodařilo uložit. Zkontrolujte prosím, zda prohlížeč nemá zakázané ukládání dat.', true);
      return;
    }
    track('jezisek_pridat', { jezisek_kod: r.item.code, jezisek_cena: r.item.price });
    toast('Přidáno na seznam Ježíškovi 🎄 · <a href="' + LIST_PAGE_URL + '">Zobrazit seznam</a>');
    setButtonState(btn);
    updateBadge();
  }

  // Ikona převezme pozici a velikost ikonky sousedního odkazu (šablona ji kreslí přes ::before)
  function matchIcon(btn, ref) {
    var svg = btn.querySelector('svg');
    if (!ref || !svg) return;
    var b = getComputedStyle(ref, '::before');
    if (!b || b.content === 'none' || b.display === 'none') return;
    var size = parseFloat(b.fontSize) || 20;
    var st = svg.style;
    st.width = st.height = size + 'px';
    st.position = b.position;
    ['top', 'left', 'right', 'bottom', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'transform'].forEach(function (k) { st[k] = b[k]; });
    if (b.position !== 'absolute' && b.position !== 'fixed') {
      st.display = b.display === 'inline' ? 'inline-block' : b.display;
      if (b.display === 'block') { st.marginLeft = 'auto'; st.marginRight = 'auto'; }
    }
    // jednou po načtení písem/layoutu znovu (responzivní šablona)
    if (!btn._kjMatched) {
      btn._kjMatched = 1;
      window.addEventListener('resize', function () { clearTimeout(btn._kjT); btn._kjT = setTimeout(function () { matchIcon(btn, ref); }, 150); });
    }
  }

  function initDetail() {
    if (!document.body.classList.contains('type-detail')) return;
    var icons = document.querySelector('.social-buttons-wrapper .link-icons') || document.querySelector('.link-icons');
    if (!icons || icons.querySelector('.link-icon.jezisek')) return;
    var btn = document.createElement('a');
    btn.href = '#';
    btn.className = 'link-icon jezisek';
    btn.title = 'Přidat na seznam Ježíškovi';
    btn.setAttribute('role', 'button');
    btn.innerHTML = ICON_GIFT + '<span>Přidat na seznam Ježíškovi</span>';
    var share = icons.querySelector('.link-icon.share');
    if (share && share.nextSibling) icons.insertBefore(btn, share.nextSibling);
    else icons.appendChild(btn);
    matchIcon(btn, share || icons.querySelector('.link-icon'));
    btn.addEventListener('click', function (e) { onAdd(e, btn); });
    setButtonState(btn);
    var refresh = function () { setTimeout(function () { setButtonState(btn); }, 0); };
    ['ShoptetVariantAvailable', 'ShoptetVariantUnavailable', 'ShoptetSplitVariantParameterChange'].forEach(function (ev) {
      document.addEventListener(ev, refresh);
    });
    var form = document.getElementById('product-detail-form');
    if (form) form.addEventListener('change', refresh);
  }

  // ===== Stránka seznamu =====
  function emptyHtml() {
    return '<div class="kj-empty">Váš seznam je zatím prázdný. Projděte si <a href="/motorky/">motorky</a>, ' +
      '<a href="/obleceni/">oblečení</a>, <a href="/helmy/">helmy</a> nebo <a href="/prislusenstvi/">příslušenství</a>.</div>';
  }

  function renderList(root) {
    var list = load();
    if (!list.length) { root.innerHTML = emptyHtml(); return; }
    var sum = 0;
    var rows = list.map(function (it, i) {
      sum += Number(it.price) || 0;
      return '<tr>' +
        '<td class="kj-img">' + (it.image ? '<a href="' + esc(it.url) + '"><img src="' + esc(it.image) + '" alt="" loading="lazy"></a>' : '') + '</td>' +
        '<td class="kj-name"><a href="' + esc(it.url) + '">' + esc(it.name) + '</a>' + (it.variant ? '<span class="kj-var">' + esc(it.variant) + '</span>' : '') + '</td>' +
        '<td class="kj-code">' + esc(it.code) + '</td>' +
        '<td class="kj-price">' + money(it.price) + '<small>vč. DPH</small></td>' +
        '<td class="kj-act"><button type="button" class="kj-rm" data-i="' + i + '">Odebrat</button></td>' +
        '</tr>';
    }).join('');

    var prev = root.querySelector('.kj-form');
    var keep = {};
    if (prev) ['fn', 'ln', 'em', 'vz'].forEach(function (n) { keep[n] = prev.elements[n].value; });

    root.innerHTML =
      '<table class="kj-table"><thead><tr><th></th><th>Produkt</th><th>Objednací číslo</th><th style="text-align:right">Ceníková cena</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="kj-sum"><span>Součet:</span><strong>' + money(sum) + ' vč. DPH</strong></div>' +
      '<form class="kj-form" novalidate>' +
        '<h2>Komu má Ježíšek odpovědět?</h2>' +
        '<div class="kj-row">' +
          field('fn', 'Jméno', 'text', 'given-name', 'Vyplňte prosím jméno.') +
          field('ln', 'Příjmení', 'text', 'family-name', 'Vyplňte prosím příjmení.') +
        '</div>' +
        field('em', 'E-mail', 'email', 'email', 'Zadejte prosím platný e-mail.') +
        '<div class="kj-f"><label for="kj-vz">Vzkaz Ježíškovi <span class="kj-opt">(nepovinné)</span></label>' +
        '<textarea id="kj-vz" name="vz" rows="4" maxlength="1000" placeholder="Třeba komu je dárek určený, jakou velikost nosí nebo co by se ještě hodilo."></textarea></div>' +
        '<div class="kj-f kj-hp" aria-hidden="true"><label>Nevyplňujte<input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>' +
        '<div class="kj-f" data-f="ok"><label class="kj-ck"><input type="checkbox" name="ok" required><span>Souhlasím se <a href="' + PRIVACY_URL + '" target="_blank" rel="noopener">zpracováním osobních údajů</a> za účelem vyřízení mého přání <span class="kj-req">*</span></span></label><div class="kj-err">Bez souhlasu vám nemůžeme odpovědět.</div></div>' +
        '<div class="kj-f"><label class="kj-ck"><input type="checkbox" name="mk"><span>Chci od Motoshopu Kabourek dostávat novinky a nabídky e-mailem</span></label></div>' +
        '<button type="submit" class="kj-send"><span class="kj-spin" aria-hidden="true"></span><span class="kj-send-t">Odeslat Ježíškovi</span></button>' +
        '<div class="kj-out" aria-live="polite"></div>' +
      '</form>';

    var form = root.querySelector('.kj-form');
    Object.keys(keep).forEach(function (n) { form.elements[n].value = keep[n]; });

    Array.prototype.forEach.call(root.querySelectorAll('.kj-rm'), function (b) {
      b.addEventListener('click', function () {
        var l = load();
        l.splice(Number(b.getAttribute('data-i')), 1);
        save(l);
        renderList(root);
        updateBadge();
      });
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(root, form); });
    Array.prototype.forEach.call(form.querySelectorAll('input'), function (inp) {
      inp.addEventListener('input', function () { var f = inp.closest('.kj-f'); if (f) f.classList.remove('bad'); });
      inp.addEventListener('change', function () { var f = inp.closest('.kj-f'); if (f) f.classList.remove('bad'); });
    });
  }

  function field(n, label, type, ac, err) {
    return '<div class="kj-f" data-f="' + n + '"><label for="kj-' + n + '">' + label + ' <span class="kj-req">*</span></label>' +
      '<input id="kj-' + n + '" type="' + type + '" name="' + n + '" autocomplete="' + ac + '" maxlength="100" required>' +
      '<div class="kj-err">' + err + '</div></div>';
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function submit(root, form) {
    var btn = form.querySelector('.kj-send');
    if (btn.disabled) return;
    var out = form.querySelector('.kj-out');
    out.innerHTML = '';
    var el = form.elements;
    var data = {
      firstName: clean(el.fn.value),
      lastName: clean(el.ln.value),
      email: clean(el.em.value).toLowerCase(),
      message: String(el.vz.value || '').trim().slice(0, 1000),
      consent: el.ok.checked,
      marketing: el.mk.checked,
      web: el.web.value
    };
    var bad = [];
    if (!data.firstName) bad.push('fn');
    if (!data.lastName) bad.push('ln');
    if (!EMAIL_RE.test(data.email)) bad.push('em');
    if (!data.consent) bad.push('ok');
    Array.prototype.forEach.call(form.querySelectorAll('.kj-f[data-f]'), function (f) {
      f.classList.toggle('bad', bad.indexOf(f.getAttribute('data-f')) > -1);
    });
    if (bad.length) {
      var first = form.querySelector('[name="' + bad[0] + '"]');
      if (first) first.focus();
      return;
    }
    var items = load();
    if (!items.length) { renderList(root); return; }
    if (isOver()) { root.innerHTML = '<div class="kj-msg">' + OVER_TEXT + '</div>'; return; }
    if (data.web) { done(root); return; } // honeypot – tváříme se, že je hotovo

    var url = WEBHOOK_URL || root.getAttribute('data-webhook') || '';
    data.items = items.map(function (it) {
      return { guid: it.guid, code: it.code, name: it.name, variant: it.variant, price: Number(it.price) || 0, url: it.url };
    });
    data.page = location.href;

    btn.disabled = true;
    btn.querySelector('.kj-send-t').textContent = 'Odesílám…';
    var fail = function () {
      btn.disabled = false;
      btn.querySelector('.kj-send-t').textContent = 'Odeslat Ježíškovi';
      out.innerHTML = '<div class="kj-msg err">Odeslání se nepovedlo. Zkuste to prosím znovu, nebo nám napište na WhatsApp ' +
        '<a href="https://wa.me/420733377377">' + WHATSAPP + '</a>.</div>';
    };
    if (!/^https?:\/\//.test(url)) { fail(); return; }

    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); }).then(function (res) {
      clearTimeout(timer);
      if (res && res.ok) {
        track('jezisek_odeslat', { jezisek_polozek: items.length });
        save([]);
        updateBadge();
        done(root);
      } else fail();
    }).catch(function () { clearTimeout(timer); fail(); });
  }

  function done(root) {
    root.innerHTML = '<div class="kj-msg ok">Děkujeme! Váš seznam je na cestě k Ježíškovi. Ozveme se vám e-mailem se speciální nabídkou.</div>';
    if (root.scrollIntoView) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  var OVER_TEXT = 'Ježíšek už letos seznamy nesbírá. Děkujeme a těšíme se na vás v nové sezóně!';

  function initListPage() {
    var root = document.getElementById('jeziskuv-seznam');
    if (!root) return;
    if (isOver()) { root.innerHTML = '<div class="kj-msg">' + OVER_TEXT + '</div>'; return; }
    renderList(root);
  }

  // ===== Start =====
  function init() {
    if (!document.body) return;
    if (!allowed()) return;
    var listRoot = document.getElementById('jeziskuv-seznam');
    if (isOver() && !listRoot) return;
    injectCss();
    initListPage();
    if (isOver()) return;
    initDetail();
    updateBadge();
    // Jiné skripty šablony občas link-icons překreslí – zkusit znovu po načtení
    window.addEventListener('load', function () { initDetail(); });
    // Změna seznamu v jiné záložce
    window.addEventListener('storage', function (e) {
      if (e.key !== STORAGE_KEY) return;
      updateBadge();
      var b = document.querySelector('.link-icon.jezisek');
      if (b) setButtonState(b);
      var r = document.getElementById('jeziskuv-seznam');
      if (r && r.querySelector('.kj-table, .kj-empty')) renderList(r);
    });
  }

  NS.list = load;
  NS.clear = function () { save([]); updateBadge(); };
  ready(init);
})();
