/* MED&BEAUTY landing page: koszyk WooCommerce, szybki zakup, filtry, karta produktu.
   Bez zależności. Dane produktów: <script type="application/json" id="mb-data"> na każdej stronie. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var raw = $('#mb-data');
  var DATA = raw ? JSON.parse(raw.textContent) : { models: {} };
  var M = DATA.models;
  var SHOP = 'https://medandbeauty.com';
  var LIVE = /(^|\.)medandbeauty\.com$/.test(location.hostname); // poza sklepem działa tryb podglądu
  var X = '<svg viewBox="0 0 14 14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M1 1l12 12M13 1L1 13"/></svg>';

  function money(n) { return n.toFixed(2).replace('.', ',') + '\u00a0zł'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function push(o) { (window.dataLayer = window.dataLayer || []).push(o); }
  function img(u, w) { // miniatury generuje WordPress sklepu
    var s = u.s && u.s[w]; return s ? u.b + s : u.b + u.e;
  }
  function srcset(u) {
    var a = []; for (var w in u.s) a.push(u.b + u.s[w] + ' ' + w + 'w'); return a.join(', ');
  }
  function sizesOf(c) { var o = []; c.v.forEach(function (v) { if (o.indexOf(v[1]) < 0) o.push(v[1]); }); return o; }
  function heightsOf(c) { var o = []; c.v.forEach(function (v) { if (v[2] && o.indexOf(v[2]) < 0) o.push(v[2]); }); return o; }
  function find(c, size, h) { return c.v.filter(function (v) { return v[1] === size && (!v[2] || v[2] === h); })[0]; }
  function sizeOk(c, size, h) { return c.v.some(function (v) { return v[1] === size && v[3] && (!h || !v[2] || v[2] === h); }); }
  function heightOk(c, size, h) { return c.v.some(function (v) { return v[2] === h && v[3] && (!size || v[1] === size); }); }

  /* ---------- wybór: kolor, rozmiar, wzrost ---------- */
  function Line(key, ci) { this.key = key; this.ci = ci || 0; this.size = null; this.h = null; }
  Line.prototype = {
    model: function () { return M[this.key]; },
    color: function () { return this.model().colors[this.ci]; },
    setColor: function (ci) {
      this.ci = ci; var c = this.color();
      if (this.size && !sizeOk(c, this.size)) this.size = null;
      if (this.h && !heightOk(c, this.size, this.h)) this.h = null;
    },
    setColorName: function (n) { var i = this.model().colors.map(function (c) { return c.n; }).indexOf(n); if (i >= 0) this.setColor(i); return i >= 0; },
    needsHeight: function () { return heightsOf(this.color()).length > 0; },
    missing: function () { return !this.size ? 'rozmiar' : (this.needsHeight() && !this.h ? 'wzrost' : null); },
    variant: function () { return this.missing() ? null : find(this.color(), this.size, this.h); }
  };
  function pills(list, cur, ok, kind) {
    return list.map(function (s) {
      var on = ok(s);
      return '<button type="button" class="pill" data-' + kind + '="' + esc(s) + '" aria-pressed="' + (s === cur) + '"' + (on ? '' : ' disabled title="Chwilowo niedostępny"') + '>' + esc(s) + (on ? '' : '<span class="sr-only"> niedostępny</span>') + '</button>';
    }).join('');
  }
  function sizeHtml(l, label) {
    var c = l.color(), hs = heightsOf(c);
    var out = '<div class="opt" role="group" aria-label="' + (label || 'Rozmiar') + '"><div class="opt__l">' + (label || 'Rozmiar') +
      '<button type="button" class="textbtn" data-size-guide="' + l.key + '" data-event="size_guide_open" data-location="size_picker">Tabela rozmiarów</button></div><div class="pills">' +
      pills(sizesOf(c), l.size, function (s) { return sizeOk(c, s, l.h); }, 'size') + '</div></div>';
    if (hs.length) out += '<div class="opt" role="group" aria-label="Twój wzrost"><div class="opt__l">Twój wzrost <span>długość nogawki</span></div><div class="pills">' +
      pills(hs, l.h, function (h) { return heightOk(c, l.size, h); }, 'height') + '</div></div>';
    return out;
  }
  function bindSizes(root, l, redraw) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-size')) { l.size = b.getAttribute('data-size'); redraw('size', l.size); }
      if (b.hasAttribute('data-height')) { l.h = b.getAttribute('data-height'); redraw('height', l.h); }
    });
  }

  /* ---------- koszyk WooCommerce ---------- */
  function ecommerce(lines, where) {
    var v = 0, items = lines.map(function (l) {
      var m = l.model(), c = l.color(), x = l.variant(); v += m.p;
      return { item_id: String(x[0]), item_name: m.full, item_variant: [c.n, l.size, l.h].filter(Boolean).join(' / '), item_category: m.coll, price: m.p, quantity: 1 };
    });
    push({ ecommerce: null });
    push({ event: 'add_to_cart', location: where, landing: DATA.page, ecommerce: { currency: 'PLN', value: Math.round(v * 100) / 100, items: items } });
  }
  function ajaxUrl() {
    var p = window.wc_add_to_cart_params;
    return p && p.wc_ajax_url ? p.wc_ajax_url.replace('%%endpoint%%', 'add_to_cart') : '/?wc-ajax=add_to_cart';
  }
  function postOne(id) {
    var b = new URLSearchParams(); b.set('product_id', id); b.set('quantity', 1);
    return fetch(ajaxUrl(), { method: 'POST', credentials: 'same-origin', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: b })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { if (!j || j.error) throw new Error('woo'); return j; });
  }
  /* lines[] -> Promise({added:[], failed:[], preview:bool}); produkty idą po kolei, bo WooCommerce zapisuje sesję przy każdym */
  function addToCart(lines, where) {
    if (!LIVE) return Promise.resolve({ added: lines, failed: [], preview: true });
    var res = { added: [], failed: [], preview: false }, last;
    return lines.reduce(function (p, l) {
      return p.then(function () {
        return postOne(l.variant()[0]).then(function (j) { last = j; res.added.push(l); }, function () { res.failed.push(l); });
      });
    }, Promise.resolve()).then(function () {
      if (res.added.length) {
        ecommerce(res.added, where);
        if (window.jQuery && last) window.jQuery(document.body).trigger('added_to_cart', [last.fragments, last.cart_hash]);
      }
      return res;
    });
  }

  /* ---------- panel szybkiego zakupu ---------- */
  var sheet = document.createElement('dialog'); sheet.className = 'sheet'; sheet.setAttribute('aria-labelledby', 'sheet-h');
  document.body.appendChild(sheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('[data-close]')) sheet.close(); });
  function top(t) { return '<div class="sheet__top"><h2 id="sheet-h">' + t + '</h2><button type="button" class="close" data-close aria-label="Zamknij">' + X + '</button></div>'; }

  function openQuick(lines, where) {
    var isSet = lines.length > 1, tried = false;
    var common = lines[0].model().colors.filter(function (c) {
      return lines.every(function (l) { return l.model().colors.some(function (d) { return d.n === c.n; }); });
    });
    var box = document.createElement('div'); box.className = 'sheet__in';
    function total() { return lines.reduce(function (a, l) { return a + l.model().p; }, 0); }
    function draw(kind, val, li) {
      var cur = lines[0].color(), miss = lines.filter(function (l) { return l.missing(); })[0];
      box.innerHTML = top(isSet ? 'Wybierz rozmiary' : 'Wybierz rozmiar') +
        '<div class="opt" role="group" aria-label="Kolor" style="margin:0 0 12px"><div class="opt__l">Kolor <span>' + esc(cur.n) + '</span></div><div class="swatches">' +
        common.map(function (c) { return '<button type="button" class="sw" data-color="' + esc(c.n) + '" aria-pressed="' + (c.n === cur.n) + '" aria-label="' + esc(c.n) + '" title="' + esc(c.n) + '"><i style="background:' + c.h + '"></i></button>'; }).join('') + '</div></div>' +
        lines.map(function (l, i) {
          var m = l.model(), c = l.color();
          return '<div class="qline" data-i="' + i + '"><img src="' + img(c.i, 200) + '" width="72" height="108" alt=""><div><h3>' + esc(m.n) + '</h3><p>' + money(m.p) + ' · ' + esc(m.coll) + '</p>' + sizeHtml(l) + '</div></div>';
        }).join('') +
        '<p class="need" role="alert"' + (tried && miss ? '' : ' hidden') + '>' + (miss ? 'Wybierz ' + miss.missing() + ': ' + esc(miss.model().n) + '.' : '') + '</p>' +
        '<button type="button" class="btn btn--plain btn--block" data-add data-event="add_to_cart_click" data-location="' + where + '">Dodaj do koszyka · ' + money(total()) + '</button>' +
        '<p class="after center">Nieużywane rzeczy możesz zwrócić w ciągu 100 dni.</p>';
      if (kind) { // zachowaj fokus po przerysowaniu
        var scope = li == null ? box : $('[data-i="' + li + '"]', box), f = $('[data-' + kind + '="' + String(val).replace(/"/g, '\\"') + '"]', scope); if (f) f.focus();
      }
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.hasAttribute('data-color')) { var n = b.getAttribute('data-color'); lines.forEach(function (l) { l.setColorName(n); }); return draw('color', n); }
      var q = b.closest('.qline');
      if (q) {
        var i = +q.getAttribute('data-i'), l = lines[i];
        if (b.hasAttribute('data-size')) { l.size = b.getAttribute('data-size'); return draw('size', l.size, i); }
        if (b.hasAttribute('data-height')) { l.h = b.getAttribute('data-height'); return draw('height', l.h, i); }
      }
      if (b.hasAttribute('data-add')) {
        tried = true;
        if (lines.some(function (l) { return l.missing(); })) { draw(); var w = $('.need', box); w.scrollIntoView({ block: 'center' }); return; }
        b.disabled = true; b.textContent = 'Dodaję…';
        addToCart(lines, where).then(function (r) { showResult(r); });
      }
    });
    draw(); sheet.innerHTML = ''; sheet.appendChild(box); if (!sheet.open) sheet.showModal();
  }
  function lineText(l) { return esc(l.model().n) + ', ' + esc([l.color().n, l.size, l.h].filter(Boolean).join(', ')); }
  function showResult(r) {
    var h = '<div class="sheet__in">' + top(r.preview ? 'Podgląd koszyka' : r.failed.length ? (r.added.length ? 'Dodano część produktów' : 'Nie udało się dodać') : 'Dodano do koszyka') + '<div role="status">';
    r.added.forEach(function (l) {
      h += '<div class="qline"><img src="' + img(l.color().i, 200) + '" width="72" height="108" alt=""><div><h3>' + esc(l.model().n) + '</h3><p>' + esc([l.color().n, l.size, l.h].filter(Boolean).join(' · ')) + '</p><p>' + money(l.model().p) + '</p>' +
        (r.preview ? '<a class="link small" target="_blank" rel="noopener nofollow" href="' + SHOP + '/koszyk/?add-to-cart=' + l.variant()[0] + '&quantity=1">Sprawdź w sklepie</a>' : '') + '</div></div>';
    });
    r.failed.forEach(function (l) { h += '<p class="need">' + lineText(l) + ': ten wariant jest teraz niedostępny. <a href="' + l.color().u + '">Zobacz w sklepie</a></p>'; });
    h += '</div>';
    if (r.preview) h += '<p class="tip">To wersja podglądowa. Po wdrożeniu na medandbeauty.com ten przycisk od razu doda produkty do koszyka sklepu.</p>';
    else if (r.added.length) h += '<a class="btn btn--plain btn--block" href="/koszyk/" data-event="view_cart" data-location="cart_panel">Przejdź do koszyka</a>';
    h += '<p class="center"><button type="button" class="textbtn" data-close>Wróć do zakupów</button></p></div>';
    sheet.innerHTML = h; if (!sheet.open) sheet.showModal(); var c = $('.close', sheet); if (c) c.focus();
  }

  /* ---------- tabela rozmiarów ---------- */
  var guide = document.createElement('dialog'); guide.className = 'sheet'; guide.setAttribute('aria-labelledby', 'guide-h');
  document.body.appendChild(guide);
  guide.addEventListener('click', function (e) { if (e.target === guide || e.target.closest('[data-close]')) guide.close(); });
  function openGuide(key) {
    var m = M[key], t = DATA.sizes[m.st];
    if (!t) { window.open(m.colors[0].u, '_blank', 'noopener'); return; }
    guide.innerHTML = '<div class="sheet__in">' + top('Tabela rozmiarów').replace('sheet-h', 'guide-h') + '<p class="small muted">' + esc(m.n) + '. Wymiary w cm, mierzone na płasko, tolerancja +/- 2 cm.</p><div class="sizetable" tabindex="0"><table class="medtable"><thead><tr>' +
      t[0].map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.slice(1).map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th>' + r.slice(1).map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div><p class="tip"><strong>Najprościej:</strong> weź ubranie, w którym dobrze Ci się pracuje, połóż je na płasko, zmierz i porównaj z tabelą. Nadal nie masz pewności? Napisz na <a href="mailto:shop@medandbeauty.com">shop@medandbeauty.com</a> i podaj swoje wymiary, a dobierzemy rozmiar.</p></div>';
    guide.showModal();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-size-guide]'); if (b) openGuide(b.getAttribute('data-size-guide')); });

  /* ---------- karty produktów ---------- */
  $$('.pcard[data-key]').forEach(function (el) {
    var key = el.getAttribute('data-key'), m = M[key]; el._ci = 0;
    el._set = function (ci) {
      var c = m.colors[ci], im = $('.pcard__img img', el); el._ci = ci;
      im.srcset = srcset(c.i); im.src = img(c.i, 600); im.alt = m.n + ', kolor ' + c.n;
      $('.pcard__meta', el).textContent = c.n;
      $$('.plink', el).forEach(function (a) { if (!a.hasAttribute('data-fixed')) a.href = c.u; });
      $$('.dot', el).forEach(function (d) { d.setAttribute('aria-pressed', +d.getAttribute('data-ci') === ci); });
    };
    el.addEventListener('click', function (e) {
      var d = e.target.closest('.dot'); if (d) return el._set(+d.getAttribute('data-ci'));
      var b = e.target.closest('[data-quick]'); if (b) openQuick([new Line(key, el._ci)], b.getAttribute('data-location'));
    });
  });
  $$('[data-set]').forEach(function (b) {
    b.addEventListener('click', function () {
      var ks = b.getAttribute('data-set').split(','), n = b.getAttribute('data-color-name');
      openQuick(ks.map(function (k) { var l = new Line(k); l.setColorName(n); return l; }), b.getAttribute('data-location'));
    });
  });

  /* ---------- kolekcja: selektor ---------- */
  var sel = $('#selektor');
  if (sel) (function () {
    var cards = $$('#grid .pcard'), empty = $('#empty');
    function val(n) { var c = $('input[name=' + n + ']:checked', sel); return c ? c.value : ''; }
    function modele(n) { var d = n % 10, s = n % 100; return n === 1 ? '1 model' : (d >= 2 && d <= 4 && (s < 12 || s > 14)) ? n + ' modele' : n + ' modeli'; }
    function fits(el, r, t, c) {
      return (!r || (' ' + el.getAttribute('data-role') + ' ').indexOf(' ' + r + ' ') > -1) && (!t || el.getAttribute('data-type') === t) &&
        (!c || M[el.getAttribute('data-key')].colors.some(function (x) { return x.f === c; }));
    }
    function limit(r, t, c) { // wyłącz opcje, które z obecnym wyborem nie dałyby żadnego modelu
      $$('input[type=radio]', sel).forEach(function (i) {
        var a = { role: r, type: t, color: c }; a[i.name] = i.value;
        i.disabled = !i.checked && !cards.some(function (el) { return fits(el, a.role, a.type, a.color); });
      });
    }
    function run(user) {
      var r = val('role'), t = val('type'), c = val('color'), n = 0; limit(r, t, c);
      cards.forEach(function (el) {
        var m = M[el.getAttribute('data-key')], ci = -1;
        if (c) m.colors.some(function (x, i) { if (x.f === c) { ci = i; return true; } });
        var ok = fits(el, r, t, c);
        el.hidden = !ok; if (ok) { n++; if (c) el._set(ci); }
      });
      $('#count').textContent = (r || t || c) ? 'Pasuje ' + modele(n) : 'Wszystkie modele';
      $('#show-label').textContent = n ? 'Pokaż ' + modele(n) : 'Brak takiego połączenia';
      $('#reset').hidden = !(r || t || c); empty.hidden = n > 0;
      if (user) push({ event: 'selector_filter', landing: DATA.page, role: r, type: t, color: c, results: n });
    }
    sel.addEventListener('change', function () { run(true); });
    sel.addEventListener('submit', function (e) { e.preventDefault(); });
    $$('[data-reset]').forEach(function (b) { b.addEventListener('click', function () { sel.reset(); run(true); }); });
    /* wejście z reklamy z gotowym wyborem, np. ?rola=polozna&kolor=zielenie */
    var q = new URLSearchParams(location.search), map = { rola: 'role', typ: 'type', kolor: 'color' };
    for (var k in map) if (q.get(k)) { var i = $$('input[name=' + map[k] + ']', sel).filter(function (x) { return x.value === q.get(k); })[0]; if (i) i.checked = true; }
    run(false);
  })();

  /* ---------- karta produktu ---------- */
  var pdp = $('#produkt');
  if (pdp) (function () {
    var P = DATA.pdp, main = new Line(P.key, P.ci || 0), low = null, tried = false;
    var track = $('#track'), dots = $('#dots'), sizes = $('#main-size'), combo = $('#combo'), lowBox = $('#low-size');
    var ph = $('#slide-ph');
    function gallery() {
      var c = main.color(), list = [c.i].concat(c.g || []);
      $$('.slide:not(#slide-ph)', track).forEach(function (s) { s.remove(); });
      list.forEach(function (u, i) {
        var d = document.createElement('div'); d.className = 'slide';
        d.innerHTML = '<img src="' + img(u, 600) + '" srcset="' + srcset(u) + '" sizes="(min-width:1024px) 560px, 88vw" width="600" height="900" alt="' + esc(main.model().n + ', kolor ' + c.n + ', zdjęcie ' + (i + 1)) + '"' + (i ? ' loading="lazy"' : '') + '>';
        track.insertBefore(d, ph);
      });
      track.scrollLeft = 0; dots.innerHTML = '';
      $$('.slide', track).forEach(function (s, i) {
        var b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Zdjęcie ' + (i + 1)); b.setAttribute('aria-current', i === 0);
        b.onclick = function () { track.scrollTo({ left: s.offsetLeft - track.firstElementChild.offsetLeft, behavior: 'smooth' }); }; dots.appendChild(b);
      });
    }
    track.addEventListener('scroll', function () {
      requestAnimationFrame(function () {
        var s = $$('.slide', track), k = Math.min(s.length - 1, Math.round(track.scrollLeft / (s[0].offsetWidth + 8)));
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 4) k = s.length - 1;
        [].forEach.call(dots.children, function (b, i) { b.setAttribute('aria-current', i === k); });
      });
    }, { passive: true });
    function bottoms() { // spodnie dostępne w tym samym kolorze
      return P.bottoms.filter(function (k) { return M[k].colors.some(function (c) { return c.n === main.color().n; }); });
    }
    function lines() { return low ? [main, low] : [main]; }
    function draw(what) {
      var c = main.color();
      if (what === 'color') gallery();
      $('#color-name').textContent = c.n;
      $$('#swatches .sw').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-ci') === main.ci); });
      sizes.innerHTML = sizeHtml(main);
      var bs = bottoms();
      if (low && bs.indexOf(low.key) < 0) low = null; if (low) low.setColorName(c.n);
      $('#combo-pills').innerHTML = '<button type="button" class="pill" data-low="" aria-pressed="' + !low + '">Tylko góra</button>' + bs.map(function (k) {
        return '<button type="button" class="pill" data-low="' + k + '" aria-pressed="' + !!(low && low.key === k) + '">' + esc(M[k].short) + ' +' + money(M[k].p) + '</button>';
      }).join('');
      combo.hidden = !bs.length;
      lowBox.innerHTML = low ? sizeHtml(low, 'Rozmiar spodni') : '';
      var t = lines().reduce(function (a, l) { return a + l.model().p; }, 0);
      $('#total').textContent = money(t); $('#sum-label').textContent = low ? 'Komplet: góra i ' + low.model().short.toLowerCase() : 'Razem';
      $('#sticky-info').innerHTML = '<b>' + esc(low ? 'Komplet ' + c.n : main.model().n) + '</b>' + money(t) + (main.size ? ' · ' + main.size : '');
      var miss = lines().filter(function (l) { return l.missing(); })[0], n = $('#need');
      n.hidden = !(tried && miss); if (miss) n.textContent = 'Wybierz ' + miss.missing() + ': ' + miss.model().n + '.';
      $('#store-link').href = c.u;
    }
    function keep(root) { return function (kind, val) { draw(); var f = $('[data-' + kind + '="' + val + '"]', root); if (f) f.focus(); }; }
    bindSizes(sizes, main, keep(sizes));
    lowBox.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled || !low) return;
      if (b.hasAttribute('data-size')) { low.size = b.getAttribute('data-size'); keep(lowBox)('size', low.size); }
      if (b.hasAttribute('data-height')) { low.h = b.getAttribute('data-height'); keep(lowBox)('height', low.h); }
    });
    $('#swatches').addEventListener('click', function (e) { var b = e.target.closest('.sw'); if (b) { main.setColor(+b.getAttribute('data-ci')); draw('color'); } });
    $('#combo-pills').addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return; var k = b.getAttribute('data-low');
      if (!k) low = null; else { var old = low; low = new Line(k); low.setColorName(main.color().n); if (old && sizeOk(low.color(), old.size)) low.size = old.size; if (old && heightOk(low.color(), low.size, old.h)) low.h = old.h; }
      draw(); $('#combo-pills [data-low="' + k + '"]').focus();
    });
    function buy(where) {
      tried = true; var miss = lines().filter(function (l) { return l.missing(); })[0];
      if (miss) { draw(); (miss === main ? sizes : lowBox).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var bs = [$('#atc'), $('#sticky-atc')]; bs.forEach(function (b) { b.disabled = true; });
      addToCart(lines(), where).then(function (r) { bs.forEach(function (b) { b.disabled = false; }); showResult(r); });
    }
    $('#atc').onclick = function () { buy('pdp_buybox'); };
    $('#sticky-atc').onclick = function () { buy('pdp_sticky'); };
    draw('color');
  })();

  /* ---------- formularz CREW ---------- */
  var form = $('#crew-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault(); var msg = $('#form-msg'), url = form.getAttribute('data-endpoint');
    function say(t) { msg.innerHTML = t; msg.hidden = false; }
    var fail = 'Nie udało się wysłać zapytania. Napisz na <a href="mailto:shop@medandbeauty.com">shop@medandbeauty.com</a> albo zadzwoń: <a href="tel:+48616781249">+48 61 678 12 49</a>.';
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!url) { say(LIVE ? fail : 'To wersja podglądowa. Formularz zacznie wysyłać zapytania po podpięciu skrzynki i CRM.'); return; }
    var b = $('button[type=submit]', form); b.disabled = true;
    fetch(url, { method: 'POST', body: new FormData(form) }).then(function (r) { if (!r.ok) throw 0; push({ event: 'generate_lead', form: 'crew', landing: DATA.page, team_size: form.team_size.value }); form.reset(); say('Dziękujemy. Opiekun B2B odezwie się do Ciebie.'); })
      .catch(function () { say(fail); }).then(function () { b.disabled = false; });
  });

  /* ---------- pasek na dole ekranu ---------- */
  var st = $('#sticky');
  if (st && 'IntersectionObserver' in window) (function () {
    var past = false, hide = {}, from = $(st.getAttribute('data-from'));
    function u() { var on = past && !Object.keys(hide).some(function (k) { return hide[k]; }); st.classList.toggle('is-on', on); st.setAttribute('aria-hidden', !on); $$('a,button', st).forEach(function (a) { a.tabIndex = on ? 0 : -1; }); }
    new IntersectionObserver(function (e) { e = e[e.length - 1]; past = !e.isIntersecting && e.boundingClientRect.top < 0; u(); }).observe(from);
    (st.getAttribute('data-hide') || '').split(',').filter(Boolean).forEach(function (s) { var t = $(s); if (t) new IntersectionObserver(function (e) { hide[s] = e[e.length - 1].isIntersecting; u(); }).observe(t); });
  })();
})();
