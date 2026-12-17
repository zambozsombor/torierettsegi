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
    var tog = document.createElement('button'); tog.type = 'button'; tog.className = 'fb-ftog'; tog.setAttribute('aria-controls', 'fbFbox');
    tog.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z"/></svg><span class="fb-ft">Szűrés</span><span class="fb-fs"></span><svg class="fb-chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var kids = [], n = panel.firstElementChild;
    while (n && n !== head) { if (!n.classList.contains('ptoggle')) kids.push(n); n = n.nextElementSibling; }
    panel.insertBefore(tog, kids[0] || head);
    panel.insertBefore(box, head);
    kids.forEach(function (k) { box.appendChild(k); });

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

    /* összefoglaló a becsukott gombon: aktív szűrők */
    var alap = new WeakMap();
    function alapRogzit() { box.querySelectorAll('select').forEach(function (s) { if (!alap.has(s) && s.options.length) alap.set(s, s.value); }); }
    function osszegez() {
      alapRogzit();
      var parts = [];
      box.querySelectorAll('select').forEach(function (s) {
        if (s.closest('[hidden]') || s.selectedIndex < 0 || s.value === alap.get(s)) return;
        var t = (s.options[s.selectedIndex] || {}).text || '';
        if (t && !/^(mind|összes|minden|válassz)/i.test(t)) parts.push(t);
      });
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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
