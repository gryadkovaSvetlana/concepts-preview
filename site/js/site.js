/* Shared behaviour for every page: header dropdown, phone menu, windows,
   product window, toast, scroll reveal. Pages add their own script after this.
   Exposes window.V for page scripts. */
(function () {
  "use strict";
  const doc = document.documentElement;
  doc.classList.remove("no-js");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const DATA = window.VITANIUM || { products: [], goals: {} };
  const byId = Object.fromEntries(DATA.products.map((p) => [p.id, p]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* Text for HTML with small lowered vitamin numbers: B6 → B<sub>6</sub> (the font itself only has ₁–₄) */
  const sub = (s) => esc(s).replace(/(^|[^A-Za-zА-Яа-яЁё0-9])([BDKQ])(\d{1,2})(?!\d)/g, "$1$2<sub>$3</sub>");

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-on"), 2600);
  }

  /* ---------- Header dropdown «О бренде» ---------- */
  $$("[data-dd]").forEach((dd) => {
    const trigger = $(".hdr__item", dd);
    let closeT;
    const open = () => { clearTimeout(closeT); dd.classList.add("is-open"); trigger.setAttribute("aria-expanded", "true"); };
    const close = () => { dd.classList.remove("is-open"); trigger.setAttribute("aria-expanded", "false"); };
    const canHover = matchMedia("(hover: hover)").matches;
    if (canHover) {
      dd.addEventListener("mouseenter", open);
      dd.addEventListener("mouseleave", () => { closeT = setTimeout(close, 140); });
    } else {
      trigger.addEventListener("click", (e) => {
        if (!dd.classList.contains("is-open")) { e.preventDefault(); open(); }
      });
      document.addEventListener("click", (e) => { if (!dd.contains(e.target)) close(); });
    }
    dd.addEventListener("focusin", open);
    dd.addEventListener("focusout", (e) => { if (!dd.contains(e.relatedTarget)) close(); });
    dd.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); trigger.focus(); } });
  });

  /* ---------- Phone menu ---------- */
  const burger = $("[data-burger]");
  function setMenu(on) {
    if (on) doc.style.setProperty("--menu-top", $(".hdr").getBoundingClientRect().bottom + "px"); // the phone strip can push the header down
    doc.classList.toggle("is-menu", on);
    if (burger) { burger.setAttribute("aria-expanded", String(on)); burger.setAttribute("aria-label", on ? "Закрыть меню" : "Меню"); }
  }
  if (burger) burger.addEventListener("click", () => setMenu(!doc.classList.contains("is-menu")));
  $$("[data-mgroup]").forEach((g) => {
    const b = $("button", g);
    b.addEventListener("click", () => { const on = !g.classList.contains("is-open"); g.classList.toggle("is-open", on); b.setAttribute("aria-expanded", String(on)); });
  });
  $$(".mmenu a").forEach((a) => a.addEventListener("click", () => { if (!a.dataset.todo) setMenu(false); }));
  addEventListener("resize", () => { if (innerWidth >= 1200 && doc.classList.contains("is-menu")) setMenu(false); });

  /* ---------- Windows (modal manager) ---------- */
  let current = null;
  let lastFocus = null;
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    if (current && current !== m) closeModal(true);
    lastFocus = document.activeElement;
    m.hidden = false;
    current = m;
    doc.classList.add("is-locked");
    requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add("is-open")));
    setTimeout(() => { const f = $(".modal__close", m); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeModal(instant) {
    const m = current;
    if (!m) return;
    current = null;
    m.classList.remove("is-open");
    doc.classList.remove("is-locked");
    const done = () => { if (!m.classList.contains("is-open")) m.hidden = true; };
    if (instant) done(); else setTimeout(done, 380);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => {
    const c = e.target.closest("[data-close]");
    if (c && current && current.contains(c)) { e.preventDefault(); closeModal(); }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (current) closeModal(); else if (doc.classList.contains("is-menu")) setMenu(false); }
    if (e.key === "Tab" && current) {
      const f = $$("a[href], button:not([disabled]), input, textarea, select", current).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Product window ---------- */
  function renderBlocks(blocks) {
    return blocks.map((b) => b.p ? `<p>${sub(b.p)}</p>` : `<ul>${b.ul.map((li) => `<li>${sub(li)}</li>`).join("")}</ul>`).join("");
  }
  function openProduct(id, opts = {}) {
    const p = byId[id];
    if (!p) { toast("Карточка этого продукта появится позже"); return; }
    const m = $("#pm");
    m.style.setProperty("--pc", p.color);
    const img = $(".pm__pack img", m);
    img.onload = () => img.classList.toggle("is-tall", img.naturalHeight > img.naturalWidth);
    img.src = p.img; img.alt = p.name;
    if (img.complete && img.naturalWidth) img.onload();
    $("#pm-title").innerHTML = sub(p.name);
    $(".pm__desc", m).innerHTML = renderBlocks(p.blocks);
    const dose = $(".pm__dose", m);
    if (p.dose && p.dose.length) {
      dose.hidden = false;
      dose.innerHTML = `<p class="pm__dose-head">${esc(p.doseHead || "Состав")}</p>` +
        p.dose.map(([n, v]) => `<div class="pm__dose-row"><span>${sub(n)}</span><b>${esc(v)}</b></div>`).join("");
    } else dose.hidden = true;
    $(".pm__form span:last-child", m).textContent = p.form || "";
    const back = $(".pm__back", m);
    back.hidden = !opts.back;
    if (opts.back) back.textContent = "← " + opts.back;
    $(".pm__scroll", m).scrollTop = 0;
    m.querySelector(".modal__panel").scrollTop = 0;
    openModal("pm");
  }
  $(".pm__back") && $(".pm__back").addEventListener("click", () => closeModal());

  /* «Где купить» inside the product window: go to the home block */
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-wtb]");
    if (!a) return;
    if (/index\.html$|\/$/.test(location.pathname) && document.getElementById("where-to-buy")) {
      e.preventDefault();
      closeModal(true);
      document.getElementById("where-to-buy").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  /* ---------- Question / review form ---------- */
  const fb = $("#fb");
  function setKind(kind) {
    if (!fb) return;
    const seg = $(".seg", fb);
    seg.dataset.kind = kind;
    $$(".seg button", fb).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.kind === kind)));
    const lab = $('label[for="fb-text"]', fb), ta = $("#fb-text");
    lab.textContent = kind === "review" ? lab.dataset.labelR : lab.dataset.labelQ;
    ta.placeholder = kind === "review" ? ta.dataset.phR : ta.dataset.phQ;
    $("[data-done-title]", fb).textContent = kind === "review" ? "Спасибо за отзыв!" : "Спасибо за вопрос!";
  }
  function openForm(kind) {
    if (!fb) return;
    $(".fb__form", fb).hidden = false;
    $(".fb__done", fb).hidden = true;
    $(".fb__form", fb).reset();
    $$(".field", fb).forEach((f) => f.classList.remove("is-error"));
    setKind(kind || "question");
    openModal("fb");
  }
  if (fb) {
    $$(".seg button", fb).forEach((b) => b.addEventListener("click", () => setKind(b.dataset.kind)));
    $(".fb__form", fb).addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      $$(".field[data-req]", fb).forEach((f) => {
        const inp = $("input, textarea", f);
        const v = inp.value.trim();
        const bad = !v || (f.hasAttribute("data-email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
        f.classList.toggle("is-error", bad);
        if (bad && ok) { inp.focus(); ok = false; }
      });
      if (!ok) return;
      $(".fb__form", fb).hidden = true;
      $(".fb__done", fb).hidden = false;
    });
    $$(".field input, .field textarea", fb).forEach((i) => i.addEventListener("input", () => i.closest(".field").classList.remove("is-error")));
  }

  /* ---------- Global click routing ---------- */
  document.addEventListener("click", (e) => {
    const todo = e.target.closest("[data-todo]");
    if (todo) { e.preventDefault(); toast(todo.dataset.msg || "В прототипе пока не подключено"); return; }
    const prod = e.target.closest("[data-product]");
    if (prod) { e.preventDefault(); openProduct(prod.dataset.product, { back: prod.dataset.back }); return; }
    const op = e.target.closest("[data-open]");
    if (op) {
      e.preventDefault();
      if (op.dataset.open === "fb") openForm(op.dataset.kind); else openModal(op.dataset.open);
    }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-product]:not(a):not(button)")) { e.preventDefault(); e.target.click(); }
  });

  /* ---------- Product card markup (Карточка товара 3075:2445) ---------- */
  function card(p, opts = {}) {
    if (typeof p === "string") p = byId[p];
    if (!p) return "";
    const goal = (DATA.goals[p.goal] || {}).name || "";
    const badge = p.twoFormats ? `<span class="pcard__badge">2 формата</span>` : "";
    return `<article class="pcard${opts.compact ? " pcard--compact" : ""}${opts.rv === false ? "" : " rv"}" style="--pc:${p.color}" data-product="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)} — открыть карточку">
      <div class="pcard__top"><span class="pcard__cat"><i></i>${esc(goal)}</span>${badge}</div>
      <div class="pcard__stage"><img src="${p.img}" alt="" loading="lazy" decoding="async">${badge}</div>
      <div class="pcard__body"><h3 class="pcard__name">${sub(p.name)}</h3><p class="pcard__short">${sub(p.short)}</p><p class="pcard__pack">${esc(p.pack).replace(/(\d|жевательных) (?=[а-я])/g, "$1\u00a0")}</p></div>
      <span class="pcard__more" aria-hidden="true">Подробнее</span>
    </article>`;
  }

  /* ---------- Scroll reveal ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }) : null;
  function reveal(root = document) {
    $$("[data-stagger]", root).forEach((g) => Array.from(g.children).forEach((c, i) => { c.classList.add("rv"); c.style.setProperty("--i", i); }));
    $$(".rv:not(.is-in)", root).forEach((el) => { if (io) io.observe(el); else el.classList.add("is-in"); });
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el, dur = 1400) {
    const raw = el.dataset.count || el.textContent;
    const m = raw.match(/^(\D*)([\d\s]+(?:[.,]\d+)?)(.*)$/);
    if (!m) return;
    const pre = m[1], post = m[3], numStr = m[2].replace(/\s/g, ""), dec = (numStr.split(/[.,]/)[1] || "").length;
    const target = parseFloat(numStr.replace(",", "."));
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = pre + (target * e).toFixed(dec).replace(".", ",") + post;
      if (k < 1) requestAnimationFrame(step); else el.textContent = raw;
    };
    requestAnimationFrame(step);
  }

  /* ---------- Prototype: two versions of the first screen, three options of slide 1 (not part of the site design) ----------
     <html data-v data-s> is set before first paint in partials/versions.html, only on Главная. home.js replays the slide. */
  const mark1 = (root, key, v) => $$("[data-" + key + "]", root).forEach((b) => { const on = b.dataset[key] === v; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
  const markVer = (root, v, s) => { mark1(root, "ver", v); mark1(root, "first", s); };
  // the address always reads ?v=…, plus &s=… for options Б and В
  const verParams = (u, v, s) => { u.searchParams.delete("v"); u.searchParams.delete("s"); u.searchParams.set("v", v); if (s !== "1") u.searchParams.set("s", s); return u; };
  function saveVer(v, s) { try { sessionStorage.setItem("vit-v", v); sessionStorage.setItem("vit-s", s); } catch (e) { /* private mode */ } }
  function applyVer(v, s, event) {
    saveVer(v, s);
    if (!doc.dataset.v) return;
    doc.dataset.v = v;
    doc.dataset.s = s;
    markVer(document, v, s);
    history.replaceState(null, "", verParams(new URL(location.href), v, s));
    document.dispatchEvent(new CustomEvent(event));
  }
  // a version opens with its own first slide (А); a letter keeps the version and shows slide 1
  function setVersion(v) { if (doc.dataset.v !== v) applyVer(v, "1", "vit:version"); }
  function setFirst(s, v) { applyVer(v || doc.dataset.v, s, "vit:first"); }
  if (doc.dataset.v) {
    saveVer(doc.dataset.v, doc.dataset.s);
    markVer(document, doc.dataset.v, doc.dataset.s);
    $$(".verbar__b").forEach((b) => b.addEventListener("click", () => (b.dataset.ver ? setVersion(b.dataset.ver) : setFirst(b.dataset.first))));
  }

  /* ---------- Prototype dock (not part of the site design): Вариант 1 | Вариант 2 and Первый слайд А | Б | В on Главная, Десктоп | Телефон everywhere ----------
     «Телефон» opens this page in a 390 px frame, so the real phone layout runs inside it. ?view=phone opens straight into it. */
  if (window.top === window.self) {
    const ICON_DESK = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="2" y="3" width="16" height="11" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M7 17h6M10 14v3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    const ICON_PHONE = '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="5.5" y="2" width="9" height="16" rx="2.2" stroke="currentColor" stroke-width="1.8"/><path d="M9 15h2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    const dock = document.createElement("div");
    dock.className = "proto";
    dock.innerHTML = '<div class="vsw vsw--v" role="group" aria-label="Варианты первого экрана">'
      + '<button class="vsw__b" type="button" data-ver="1">Вариант 1</button>'
      + '<button class="vsw__b" type="button" data-ver="2">Вариант 2</button></div>'
      + '<div class="vsw vsw--v vsw--s" role="group" aria-label="Варианты первого слайда"><span class="vsw__l">Первый слайд</span>'
      + '<button class="vsw__b" type="button" data-first="1">А</button>'
      + '<button class="vsw__b" type="button" data-first="2">Б</button>'
      + '<button class="vsw__b" type="button" data-first="3">В</button></div>'
      + '<div class="vsw" role="group" aria-label="Версия сайта">'
      + '<button class="vsw__b" type="button" data-view="desk">' + ICON_DESK + 'Десктоп</button>'
      + '<button class="vsw__b" type="button" data-view="phone">' + ICON_PHONE + 'Телефон</button></div>';
    document.body.appendChild(dock);

    const start = new URL(location.href);
    start.searchParams.delete("view");
    let pv = null;
    const frame = () => (pv ? $("iframe", pv).contentWindow : null);
    // the version buttons belong to the page on screen: this one, or the one inside the phone
    function syncVer() {
      let d = doc.dataset;
      if (pv) { try { const w = frame(); if (w.location.href !== "about:blank") d = w.document.documentElement.dataset; } catch (e) { d = {}; } }
      $$(".vsw--v", dock).forEach((g) => { g.hidden = !d.v; });
      if (d.v) markVer(dock, d.v, d.s);
    }
    const mark = (v) => $$("[data-view]", dock).forEach((b) => { const on = b.dataset.view === v; b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); });
    const fit = () => { if (pv) pv.style.setProperty("--ph", Math.round(Math.min(844, Math.max(560, innerHeight - 72))) + "px"); };
    function syncUrl() {
      try { const u = new URL(frame().location.href); u.searchParams.set("view", "phone"); history.replaceState(null, "", u); } catch (e) { /* closed, or not same origin */ }
    }
    // v: a version, or null for a letter of slide 1. With the phone open, its page answers and this one follows
    function pickVer(v, s) {
      const w = pv ? frame() : window;
      let on = doc.dataset;
      try { if (w.document.documentElement.dataset.v) on = w.document.documentElement.dataset; } catch (e) { /* still loading */ }
      if (!s && v === on.v) return;
      const v1 = v || on.v, s1 = s || "1";
      const go = (win) => { if (s) win.V.setFirst(s1, v1); else win.V.setVersion(v1); };
      if (doc.dataset.v) { go(window); verParams(start, v1, s1); }
      if (pv) { try { go(w); } catch (e) { saveVer(v1, s1); /* still loading: it reads the saved version */ } syncUrl(); }
      syncVer();
    }
    function openPhone() {
      if (pv) return;
      pv = document.createElement("div");
      pv.className = "pv";
      pv.innerHTML = '<div class="pv__phone"><iframe class="pv__screen" title="Мобильная версия сайта"></iframe></div>';
      const f = $("iframe", pv);
      f.src = start.pathname + start.search + start.hash;
      // keep the address bar on the page shown in the phone, so a reload or a shared link lands there
      f.addEventListener("load", () => {
        syncUrl();
        syncVer();
      });
      document.body.appendChild(pv);
      doc.classList.add("is-phone-view");
      fit();
      requestAnimationFrame(() => requestAnimationFrame(() => pv.classList.add("is-on")));
      const u = new URL(location.href); u.searchParams.set("view", "phone"); history.replaceState(null, "", u);
      mark("phone");
      lift();
    }
    function closePhone() {
      if (!pv) return;
      // went to another page (or changed its filters) inside the phone: open that one on desktop
      try {
        const u = new URL($("iframe", pv).contentWindow.location.href);
        u.searchParams.delete("view");
        if (u.pathname + u.search !== start.pathname + start.search) { location.href = u.href; return; }
      } catch (e) { /* stay */ }
      const el = pv;
      pv = null;
      el.classList.remove("is-on");
      setTimeout(() => el.remove(), 260);
      doc.classList.remove("is-phone-view");
      history.replaceState(null, "", start);
      mark("desk");
      syncVer();
      lift();
    }
    dock.addEventListener("click", (e) => {
      const b = e.target.closest(".vsw__b");
      if (!b) return;
      if (b.dataset.ver) pickVer(b.dataset.ver);
      else if (b.dataset.first) pickVer(null, b.dataset.first);
      else (b.dataset.view === "phone" ? openPhone : closePhone)();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && pv) closePhone(); });

    // never sit on the hero slider arrows: lift above the switcher row while it passes under the dock
    const row = $(".hero__switch");
    let raf = 0;
    function lift() {
      raf = 0;
      fit();
      if (!row || pv) { dock.style.setProperty("--lift", "0px"); return; }
      const r = row.getBoundingClientRect(), bottom = innerHeight - 24, top = bottom - dock.offsetHeight;
      dock.style.setProperty("--lift", r.top < bottom && r.bottom > top ? -(bottom - r.top + 12) + "px" : "0px");
    }
    const queue = () => { if (!raf) raf = requestAnimationFrame(lift); };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    mark("desk");
    syncVer();
    // page scripts (home.js) size the hero after this runs: measure again once they have
    requestAnimationFrame(lift);
    addEventListener("load", queue);
    if (new URLSearchParams(location.search).get("view") === "phone" && innerWidth >= 768) openPhone();
  }

  window.V = { $, $$, esc, sub, toast, openModal, closeModal, openProduct, openForm, setVersion, setFirst, card, reveal, countUp, data: DATA, byId };

  document.addEventListener("DOMContentLoaded", () => {
    reveal();
    if (location.hash) {
      const t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(() => t.scrollIntoView({ behavior: "auto", block: "start" }), 60);
    }
  });
})();
