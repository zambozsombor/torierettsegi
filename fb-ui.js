/* Feladatbankok (felvételi + érettségi) – könnyebb használat (2026-12-17)
   1) a szűrők egy lenyitható dobozba kerülnek; feladat kiválasztásakor maguktól becsukódnak,
      így a bal oldalon a szűrt feladatlista kapja a teljes magasságot
   2) a nézegető tetején mindig látszik egy fül: melyik feladatlap, melyik feladat, milyen téma */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function init() {
    var panel = $('.work > .panel'), head = panel && $('.resulthead', panel);
    if (!panel || !head || $('.fb-fbox', panel)) return;

    /* --- 1. lenyitható szűrő --- */
    var box = document.createElement('div'); box.className = 'fb-fbox'; box.id = 'fbFbox';
    var boxIn = document.createElement('div'); boxIn.className = 'fb-fin'; box.appendChild(boxIn);
    var tog = document.createElement('button'); tog.type = 'button'; tog.className = 'fb-ftog'; tog.setAttribute('aria-controls', 'fbFbox');
    tog.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg><span class="fb-ft">Szűrés</span><span class="fb-fs"></span><svg class="fb-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var kids = [], n = panel.firstElementChild;
    while (n && n !== head) { if (!n.classList.contains('ptoggle')) kids.push(n); n = n.nextElementSibling; }
    panel.insertBefore(tog, kids[0] || head);
    panel.insertBefore(box, head);
    kids.forEach(function (k) { boxIn.appendChild(k); });

    var KEY = 'pm_fb_szuro';
    function set(open, mentes) {
      panel.classList.toggle('fb-closed', !open);
      document.body.classList.toggle('fb-szuro-zart', !open);
      setTimeout(magassag, 380);
      tog.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (mentes) try { localStorage.setItem(KEY, open ? '1' : '0'); } catch (e) {}
    }
    tog.addEventListener('click', function () { set(panel.classList.contains('fb-closed'), true); });
    var mentett = null; try { mentett = localStorage.getItem(KEY); } catch (e) {}
    set(mentett === '1', false);
    document.documentElement.classList.add('fb-ui');
    requestAnimationFrame(function () { requestAnimationFrame(function () { document.documentElement.classList.add('fb-anim'); }); });

    /* összefoglaló a becsukott gombon: aktív szűrők */
    function osszegez() {
      var parts = [];
      box.querySelectorAll('#activeTema .chip').forEach(function (c) { if (!c.closest('[hidden]')) parts.push(c.textContent.trim()); });
      var tol = $('#fTol', box), ig = $('#fIg', box);
      box.querySelectorAll('select').forEach(function (s) {
        if (s === tol || s === ig || s.closest('[hidden]') || s.selectedIndex < 0) return;
        var t = (s.options[s.selectedIndex] || {}).text || '';
        if (t && !/^(mind|összes|minden|válassz|teljes feladatsor)/i.test(t)) parts.push(t);
      });
      if (tol && ig && !tol.closest('[hidden]') && (tol.selectedIndex > 0 || (ig.selectedIndex >= 0 && ig.selectedIndex < ig.options.length - 1))) parts.push(tol.value === ig.value ? tol.value : tol.value + '–' + ig.value);
      box.querySelectorAll('input[type=search],input[type=text]').forEach(function (i) { if (i.value.trim() && !i.closest('[hidden]')) parts.push('„' + i.value.trim() + '”'); });
      var cnt = $('#count'); var c = cnt ? cnt.textContent.trim() : '';
      $('.fb-fs', tog).textContent = (parts.length ? parts.slice(0, 3).join(' · ') : 'nincs szűrő') + (c ? ' – ' + c : '');
    }
    box.addEventListener('change', osszegez); box.addEventListener('input', osszegez);
    var cnt = $('#count'); if (cnt) new MutationObserver(osszegez).observe(cnt, { childList: true, characterData: true, subtree: true });
    setTimeout(osszegez, 800);

    /* feladat kiválasztásakor a szűrő becsukódik (a lista kap helyet) */
    var res = $('#results');
    if (res) res.addEventListener('click', function (e) {
      if (e.target.closest('button') && !e.target.closest('.pm-check,.pm-rate-chip,.fe-done')) set(false, false);
    });

    /* a lista és a nézegető a képernyő aljáig érjen */
    var work = $('.work');
    function magassag() { if (!work) return; var t = work.getBoundingClientRect().top + window.scrollY; document.documentElement.style.setProperty('--fbTop', Math.max(90, Math.min(t, 420)) + 'px'); }
    magassag(); window.addEventListener('resize', magassag); window.addEventListener('load', function () { setTimeout(magassag, 300); });
    setTimeout(magassag, 1500);

    /* tantárgyak: felsorolás helyett legördülő lista */
    var tabs = $('.top .subjtabs');
    if (tabs && !$('.fb-subj')) {
      var sel = document.createElement('select'); sel.className = 'fb-subj'; sel.setAttribute('aria-label', 'Tantárgy');
      tabs.querySelectorAll('a').forEach(function (a) {
        var o = document.createElement('option'); o.value = a.getAttribute('href'); o.textContent = a.textContent.trim();
        if (a.getAttribute('aria-current') === 'page') o.selected = true; sel.appendChild(o);
      });
      sel.addEventListener('change', function () { location.href = sel.value; });
      var h1 = $('.top .brand h1'); if (h1) h1.insertAdjacentElement('afterend', sel); else tabs.parentNode.insertBefore(sel, tabs);
    }

    /* --- 2. fül a feladatlap tetején --- */
    var pages = $('#pages'), cim = $('#vCim'), meta = $('#vMeta');
    if (!pages || !cim) return;
    var tab = document.createElement('div'); tab.className = 'fb-tab'; tab.setAttribute('aria-live', 'polite'); tab.hidden = true;
    pages.parentNode.insertBefore(tab, pages);
    function fül() {
      var c = (cim.textContent || '').trim();
      if (!c || /^Válassz/.test(c)) { tab.hidden = true; return; }
      var m = meta ? (meta.textContent || '').replace(/\s*·\s*/g, ' · ').trim() : '';
      tab.innerHTML = '<b>' + esc(c) + '</b>' + (m ? '<span>' + esc(m) + '</span>' : '');
      tab.hidden = false;
    }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
    new MutationObserver(fül).observe(cim, { childList: true, characterData: true, subtree: true });
    if (meta) new MutationObserver(fül).observe(meta, { childList: true, characterData: true, subtree: true });
    fül();
  }

  /* nézegető magassága: alul húzható fül, a beállítás a fiókhoz mentve (user_metadata), kijelentkezve a böngészőben */
  function meretezo() {
    var viewer = document.querySelector('.viewer'); if (!viewer || viewer.querySelector('.fb-resize')) return;
    var KEY = 'pm_fb_vh', META = 'fb_viewer_h', MIN = 420, MAX = 2600;
    var h = document.createElement('div'); h.className = 'fb-resize'; h.setAttribute('role', 'separator');
    h.setAttribute('aria-orientation', 'horizontal'); h.tabIndex = 0;
    h.title = 'Húzd lefelé vagy felfelé a feladatlap méretezéséhez (dupla kattintás: alapméret)';
    h.innerHTML = '<span aria-hidden="true"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 5.5 7 9.5 11 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
    viewer.appendChild(h);
    function alkalmaz(px) {
      if (px) { px = Math.max(MIN, Math.min(MAX, Math.round(px))); document.documentElement.style.setProperty('--fbVH', px + 'px'); document.body.classList.add('fb-vh'); }
      else { document.documentElement.style.removeProperty('--fbVH'); document.body.classList.remove('fb-vh'); }
    }
    function ment(px) {
      try { px ? localStorage.setItem(KEY, String(px)) : localStorage.removeItem(KEY); } catch (e) {}
      var PM = window.PM; if (!PM || !PM.sb) return;
      PM.sb.auth.getUser().then(function (r) {
        if (!r || !r.data || !r.data.user) return;
        var d = {}; d[META] = px || null; return PM.sb.auth.updateUser({ data: d });
      }).catch(function () {});
    }
    var helyi = null; try { helyi = parseInt(localStorage.getItem(KEY), 10) || null; } catch (e) {}
    alkalmaz(helyi);
    if (window.PM && window.PM.onChange) window.PM.onChange(function (u) {
      var v = u && u.user_metadata && u.user_metadata[META];
      if (v) { alkalmaz(+v); try { localStorage.setItem(KEY, String(v)); } catch (e) {} }
    });
    var y0 = 0, h0 = 0, megy = false;
    h.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return; e.preventDefault(); megy = true; y0 = e.clientY; h0 = viewer.getBoundingClientRect().height;
      h.setPointerCapture(e.pointerId); document.body.classList.add('fb-resizing');
    });
    h.addEventListener('pointermove', function (e) {
      if (!megy) return; alkalmaz(h0 + e.clientY - y0);
      var b = h.getBoundingClientRect().bottom; if (b > window.innerHeight - 8) window.scrollBy(0, b - window.innerHeight + 8);
    });
    function vege() { if (!megy) return; megy = false; document.body.classList.remove('fb-resizing'); ment(Math.round(viewer.getBoundingClientRect().height)); }
    h.addEventListener('pointerup', vege); h.addEventListener('pointercancel', vege);
    h.addEventListener('dblclick', function () { alkalmaz(null); ment(null); });
    h.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault();
      var px = viewer.getBoundingClientRect().height + (e.key === 'ArrowDown' ? 60 : -60); alkalmaz(px); ment(Math.round(viewer.getBoundingClientRect().height));
    });
  }
  /* „Csak a feladat”: a PDF kitölti a képernyőt; ahol a böngésző engedi, teljes képernyőn (Esc vagy Kilépés: vissza) */
  function teljesKepernyo() {
    var bar = document.querySelector('.viewer .vbar'), cim = document.querySelector('#vCim'); if (!bar || !cim || document.getElementById('vFull')) return;
    var b = document.createElement('button'), D = document, E = D.documentElement; b.type = 'button'; b.id = 'vFull';
    var ut = function (d) { return '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'; };
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><g class="be">' + ut('M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5') + '</g><g class="ki">' + ut('M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5') + '</g></svg><span class="ki">Kilépés</span>';
    bar.appendChild(b);
    function felirat(be) { b.title = be ? 'Vissza a feladatbankhoz (Esc)' : 'Csak a feladat látszódjon, teljes képernyőn'; b.setAttribute('aria-label', b.title); }
    function valt(be) {
      if (D.body.classList.contains('fb-full') === be) return;
      D.body.classList.toggle('fb-full', be); felirat(be);
      if (be) { if (E.requestFullscreen) try { var p = E.requestFullscreen(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
      else if (D.fullscreenElement && D.exitFullscreen) D.exitFullscreen().catch(function () {});
      window.dispatchEvent(new Event('resize')); // a nézegető az új szélességhez igazítja a lapot
    }
    function lathato() { b.hidden = !cim.textContent.trim() || /^Válassz/.test(cim.textContent.trim()); if (b.hidden) valt(false); }
    felirat(false); lathato(); new MutationObserver(lathato).observe(cim, { childList: true, characterData: true, subtree: true });
    b.addEventListener('click', function () { valt(!D.body.classList.contains('fb-full')); });
    D.addEventListener('fullscreenchange', function () { if (!D.fullscreenElement) valt(false); });
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape') valt(false); });
  }
  function minden() { init(); meretezo(); teljesKepernyo(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', minden); else minden();
})();
