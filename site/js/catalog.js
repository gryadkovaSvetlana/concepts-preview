/* Каталог: live search + chip filters, «Все фильтры» panel, selection banner, empty state.
   Figma: D2 2537:1917, panel 2788:2802, states 2538:2012, phone 2765:2499 / 2898:2098.
   Header copy («52 продукта», «Все продукты 52») stays as designed; live counts use the
   13 products the prototype has renders for. */
(() => {
  const V = window.V, D = V.data, $ = V.$, $$ = V.$$, esc = V.esc;
  if (!$("[data-grid]")) return;

  /* ---------- Reference data ---------- */
  const GOALS = ["immunity", "nervous", "heart", "bones", "energy", "metabolism", "vision", "women", "throat"];
  const goalIcon = (g, dark) => `img/catalog/goals/g${GOALS.indexOf(g) + 1}${dark ? "-dark" : ""}.svg`;
  const GOAL_ROW = { throat: "Горло и дыхательные пути" };                 // band row (2537:1917)
  const GOAL_PANEL = { energy: "Энергия и тонус", throat: "Горло и дыхание" }; // panel (2788:2802)
  const goalName = (g, where) => (where === "panel" ? GOAL_PANEL[g] : GOAL_ROW[g]) || D.goals[g].name;
  const FORMS = ["tablets", "capsules", "chewable", "lozenge", "solution", "sticks"];
  const PACKS = ["jar", "box"];
  const PACK_ONE = { jar: "Банка", box: "Пачка" };
  const AUD = ["adults", "women", "men", "kids", "senior", "pregnant"];
  // Band row order and substance colours (bg / text) from the Figma chips
  const INGS = [
    ["vitamin-b", "Витамины группы B", "#dbf3fb", "#006282"], ["vitamin-c", "Витамин C", "#fee5e3", "#a42c26"],
    ["vitamin-d3", "Витамин D₃", "#dbf6f9", "#00646f"], ["vitamin-e", "Витамин E", "#f3dee8", "#a51356"],
    ["vitamin-k1", "Витамин K₁", "#dbf4f7", "#006573"], ["potassium", "Калий", "#fee5e8", "#9f2e3c"],
    ["magnesium", "Магний", "#dbedf5", "#005c8a"], ["calcium", "Кальций", "#dbf4f7", "#006573"],
    ["selenium", "Селен", "#eee5f7", "#723caa"], ["zinc", "Цинк", "#e8eaeb", "#4e5960"],
    ["valerian", "Валериана", "#fde9ed", "#963b4d"], ["motherwort", "Пустырник", "#dbf0e3", "#006627"],
    ["echinacea", "Эхинацея", "#f5def2", "#991286"], ["eleutherococcus", "Элеутерококк", "#ebe0ec", "#6d2077"],
    ["sage", "Шалфей", "#dbebe8", "#006353"], ["licorice", "Солодка", "#e9efdf", "#476313"],
    ["eucalyptus", "Эвкалипт", "#e8f1f4", "#3a616c"], ["l-carnitine", "L-карнитин", "#ffeae0", "#993e13"],
    ["lipoic", "Альфа-липоевая кислота", "#f4e5ed", "#8f3a67"], ["succinic", "Янтарная кислота", "#fcefdb", "#854e00"],
    ["rutin", "Рутин", "#fbe6e3", "#9d3728"], ["glycine", "Глицин", "#dbf2ef", "#00665a"],
    ["dihydroquercetin", "Дигидрокверцетин", "#f0e0e4", "#97233f"], ["coenzyme-q10", "Коэнзим Q₁₀", "#f3dee8", "#a51356"],
    ["lutein", "Лютеин", "#f9e1f0", "#a01e6f"],
  ];
  const ING = Object.fromEntries(INGS.map(([id, name, bg, fg]) => [id, { name, bg, fg }]));
  const PANEL_INGS = ["vitamin-b", "vitamin-c", "vitamin-d3", "magnesium", "calcium", "zinc", "selenium"];

  // Grid order of the D2 frame; three products get the wide «Акцент» card in the full list
  const ORDER = ["glycine-forte", "calcium-d3", "vitamin-c-500", "coenzyme", "zinc-forte", "ascorbic-rutin", "alpha-lipoic-forte",
    "echinacea", "l-carnitine", "kalium-magnesium-forte", "succinic-forte", "dihydroquercetin", "magnesium-b6-forte"];
  const ACCENT = {
    "glycine-forte": { label: "Два формата · Нервная система", dot: "#009a93", img: "spot-glycine",
      title: "Глицин Форте&nbsp;— дома и&nbsp;с&nbsp;собой",
      desc: "Один состав в&nbsp;двух удобных упаковках: банка на&nbsp;курс и&nbsp;компактная коробка в&nbsp;сумку.",
      pack: "Банка 60 табл. · Коробка 20 табл." },
    "kalium-magnesium-forte": { label: "Два формата · Сердце и&nbsp;сосуды", dot: "#e32944", img: "spot-kalium", neutral: true,
      title: "Калий Магний Форте&nbsp;— для&nbsp;ритма",
      desc: "Биодоступные аспарагинаты калия и&nbsp;магния с&nbsp;витамином&nbsp;E. Доступен в&nbsp;банке и&nbsp;коробке.",
      pack: "Банка 90 табл. · Коробка 50 табл." },
    "magnesium-b6-forte": { label: "Нервная система", dot: "#009a93", img: "spot-magnesium", tall: true, drop3: true,
      title: "Магний B6 Форте&nbsp;— для&nbsp;спокойствия",
      desc: "Цитрат магния с&nbsp;витаминами B2, B6 и&nbsp;B12: для нервной системы, сна и&nbsp;спокойного настроя в&nbsp;стресс.",
      pack: "Таблетки · 30 и&nbsp;90 шт." },
  };
  const PRODUCTS = ORDER.map((id) => V.byId[id]).filter(Boolean);
  const TOTAL = PRODUCTS.length;

  const plural = (n, one, few, many) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  };
  const prods = (n) => `${n} ${plural(n, "продукт", "продукта", "продуктов")}`;
  const norm = (s) => String(s).toLowerCase().replace(/ё/g, "е").replace(/[\u00a0\s]+/g, " ")
    .replace(/₃/g, "3").replace(/₁₀/g, "10").replace(/₁/g, "1").trim();
  const HAY = Object.fromEntries(PRODUCTS.map((p) => [p.id, norm([
    p.name, p.short, p.pack, D.goals[p.goal].name, GOAL_ROW[p.goal] || "", GOAL_PANEL[p.goal] || "",
    ...p.ingredients.map((i) => (ING[i] || {}).name || ""), ...p.forms.map((f) => D.forms[f]),
    ...p.packs.map((k) => PACK_ONE[k] + " " + D.packs[k]), "витамин витамины",
  ].join(" "))]));

  /* ---------- State ---------- */
  const GROUPS = ["aud", "goals", "forms", "packs", "ings"];
  const S = { q: "", aud: new Set(), goals: new Set(), forms: new Set(), packs: new Set(), ings: new Set() };
  let entry = null;          // the filter the page was opened with (selection banner)
  let ingMore = false;       // «+ ещё 18» expanded in the panel
  let ingQuery = "";

  const active = () => GROUPS.reduce((n, g) => n + S[g].size, 0);
  function match(p, skip) {
    if (skip !== "goals" && S.goals.size && !S.goals.has(p.goal)) return false;
    if (skip !== "forms" && S.forms.size && !p.forms.some((f) => S.forms.has(f))) return false;
    if (skip !== "packs" && S.packs.size && !p.packs.some((k) => S.packs.has(k))) return false;
    if (skip !== "ings" && S.ings.size && !p.ingredients.some((i) => S.ings.has(i))) return false;
    if (skip !== "aud" && S.aud.size && !(p.audience || []).some((a) => S.aud.has(a))) return false;
    if (S.q) {
      const words = norm(S.q).split(" ").filter(Boolean);
      if (!words.every((w) => HAY[p.id].includes(w))) return false;
    }
    return true;
  }
  const results = () => PRODUCTS.filter((p) => match(p));

  /* ---------- Static markup: band rows + panel ---------- */
  const fchip = (key, label, cls = "", style = "") =>
    `<button class="fchip${cls}" type="button" data-f="${key}" aria-pressed="false"${style ? ` style="${style}"` : ""}>${label}</button>`;
  $('[data-row="forms"]').innerHTML =
    FORMS.map((f) => fchip("forms:" + f, D.forms[f])).join("") + PACKS.map((k) => fchip("packs:" + k, D.packs[k])).join("");
  $('[data-row="goals"]').innerHTML =
    `<button class="fchip fchip--all" type="button" data-all aria-pressed="true">Все продукты <small>52</small></button>` +
    GOALS.map((g) => fchip("goals:" + g, `<img src="${goalIcon(g)}" width="22" height="16" alt="">${esc(goalName(g, "row"))}`,
      " fchip--goal", `--bg:${D.goals[g].color}`)).join("");
  $('[data-row="ings"]').innerHTML =
    INGS.map(([id, name, bg, fg]) => fchip("ings:" + id, name, " fchip--ing", `--bg:${bg};--fg:${fg}`)).join("");

  const panel = $("[data-panel]");
  const box = $(".cat-box");
  const pchip = (key, label, cls = "", style = "") =>
    `<button class="pchip${cls}" type="button" data-f="${key}" aria-pressed="false"${style ? ` style="${style}"` : ""}>${label}</button>`;
  panel.innerHTML = `
    <div class="fp__head">
      <p class="fp__title"><b>Фильтры</b><span><span class="only-desk">·&nbsp; </span>выбирай сразу несколько параметров</span></p>
      <button class="fp__close" type="button" data-panel-toggle aria-expanded="true" aria-controls="filters"><img src="img/catalog/icon-filter-white.svg" width="18" height="18" alt="">Все фильтры<i class="cat-badge" data-count hidden>0</i><img src="img/catalog/chev-up-14.svg" width="14" height="14" alt=""></button>
    </div>
    <div class="fp__cols">
      <div class="fp__col" role="group" aria-label="Для кого"><p class="fp__label">Для кого</p>
        <div class="fp__chips">${AUD.map((a) => pchip("aud:" + a, D.audience[a])).join("")}</div></div>
      <div class="fp__col" role="group" aria-label="Для чего"><p class="fp__label">Для чего</p>
        <div class="fp__checks">${GOALS.map((g) => `<button class="fcheck" type="button" data-f="goals:${g}" aria-pressed="false" style="--dot:${D.goals[g].color}">
          <span class="fcheck__box"><img src="img/catalog/check-12.svg" width="12" height="12" alt=""></span><span class="fcheck__dot"></span>
          <span class="fcheck__name">${esc(goalName(g, "panel"))}</span><span class="fcheck__n" data-n="goals:${g}">0</span></button>`).join("")}</div></div>
      <div class="fp__col fp__col--forms" role="group" aria-label="Формы и форматы выпуска"><p class="fp__label">Формы и форматы выпуска</p>
        <div class="fp__chips">${FORMS.map((f) => pchip("forms:" + f, D.forms[f])).join("")}${PACKS.map((k) => pchip("packs:" + k, D.packs[k])).join("")}</div></div>
      <div class="fp__col" role="group" aria-label="Компонент"><p class="fp__label">Компонент</p>
        <label class="fp__find"><img src="img/catalog/icon-search-16.svg" width="16" height="16" alt=""><input type="search" data-ing-find placeholder="Поиск по 25 компонентам" aria-label="Поиск по компонентам" autocomplete="off"></label>
        <div class="fp__chips" data-ing-chips></div></div>
    </div>
    <div class="fp__foot">
      <div class="fp__sel"><span class="fp__sel-label">Выбрано:</span><span class="fp__sel-list" data-sel-list></span><button class="fp__reset" type="button" data-reset>Сбросить всё</button></div>
      <div class="fp__btns">
        <button class="btn btn--secondary" type="button" data-panel-close>Свернуть</button>
        <button class="btn" type="button" data-panel-apply>Показать 0 продуктов</button>
      </div>
    </div>`;

  function renderIngChips() {
    const q = norm(ingQuery);
    const list = q ? INGS.filter(([, name]) => norm(name).includes(q)) : (ingMore ? INGS : PANEL_INGS.map((id) => INGS.find(([i]) => i === id)));
    const chips = list.map(([id, name, bg, fg]) => pchip("ings:" + id, name, " pchip--ing", `--bg:${bg};--fg:${fg}`)).join("");
    const more = q ? "" : ingMore
      ? `<button class="pchip pchip--more" type="button" data-ing-more>Свернуть список</button>`
      : `<button class="pchip pchip--more" type="button" data-ing-more>+ ещё ${INGS.length - PANEL_INGS.length}</button>`;
    $("[data-ing-chips]", panel).innerHTML = chips + more || `<span class="fp__nofind">Такого компонента пока нет</span>`;
    if (q && !list.length) $("[data-ing-chips]", panel).innerHTML = `<span class="fp__nofind">Такого компонента пока нет</span>`;
  }
  renderIngChips();

  /* ---------- Cards ---------- */
  function acard(p, a) {
    return `<article class="acard${a.neutral ? " acard--neutral" : ""}${a.drop3 ? " acard--drop3" : ""}" style="--dot:${a.dot}" data-product="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)} — открыть карточку">
      <div class="acard__text">
        <span class="acard__label"><i></i>${a.label}</span>
        <h3 class="acard__title">${a.title}</h3>
        <p class="acard__desc">${a.desc}</p>
        <p class="acard__pack">${a.pack}</p>
        <span class="btn acard__btn">Смотреть состав</span>
      </div>
      <div class="acard__stage"><img${a.tall ? ' class="is-tall"' : ""} src="img/catalog/${a.img}.webp" alt="" loading="lazy" decoding="async"></div>
    </article>`;
  }

  /* ---------- Sync UI with state ---------- */
  const grid = $("[data-grid]"), empty = $("[data-empty]"), more = $("[data-more]"), shown = $("[data-shown]"), sel = $("[data-selection]");
  let lastKey = "";

  function chipLabel(g, v, long) {
    if (g === "goals") return (long ? "Цель: " : "") + goalName(v, "panel");
    if (g === "forms") return (long ? "Форма: " : "") + D.forms[v];
    if (g === "packs") return (long ? "Формат: " + PACK_ONE[v] : D.packs[v]);
    if (g === "ings") return (long ? "Компонент: " : "") + ING[v].name;
    return (long ? "Для кого: " : "") + D.audience[v];
  }
  function xchip(g, v, long) {
    let style = "", cls = "";
    if (g === "goals") { cls = " xchip--tint"; style = ` style="--bg:color-mix(in srgb, ${D.goals[v].color} 14%, white);--fg:color-mix(in srgb, ${D.goals[v].color} 72%, black)"`; }
    if (g === "ings") { cls = " xchip--tint"; style = ` style="--bg:${ING[v].bg};--fg:${ING[v].fg}"`; }
    return `<button class="xchip${cls}" type="button" data-x="${g}:${v}"${style} aria-label="Убрать фильтр ${esc(chipLabel(g, v, true))}">${esc(chipLabel(g, v, long))}<i aria-hidden="true">×</i></button>`;
  }
  const allChips = (long) => GROUPS.flatMap((g) => [...S[g]].map((v) => xchip(g, v, long))).join("");

  function sync(opts = {}) {
    const res = results();
    const n = active();
    const filtered = n > 0 || !!S.q;

    // chip states
    $$("[data-f]").forEach((el) => {
      const [g, v] = el.dataset.f.split(":");
      const on = S[g].has(v);
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-pressed", on);
    });
    const all = $("[data-all]");
    all.classList.toggle("is-on", !filtered);
    all.setAttribute("aria-pressed", !filtered);
    $$("[data-count]").forEach((b) => { b.textContent = n; b.hidden = !n; });
    $("[data-search-clear]").hidden = !S.q;

    // panel: facet counts, selection, CTA
    $$("[data-n]", panel).forEach((el) => {
      const [, v] = el.dataset.n.split(":");
      const c = PRODUCTS.filter((p) => p.goal === v && match(p, "goals")).length;
      el.textContent = c;
      el.closest(".fcheck").classList.toggle("is-zero", !c && !S.goals.has(v));
    });
    const list = $("[data-sel-list]", panel);
    list.innerHTML = allChips(false) || `<span class="fp__sel-none">ничего — показаны все продукты</span>`;
    $("[data-reset]", panel).hidden = !n;
    const apply = $("[data-panel-apply]", panel);
    apply.textContent = res.length ? "Показать " + prods(res.length) : "Ничего не найдено";
    apply.disabled = !res.length;

    // selection banner (entered from Главная with a filter)
    const showSel = entry && filtered;
    sel.hidden = !showSel;
    if (showSel) {
      sel.innerHTML = `<div class="cat-sel__top">
          <p class="cat-sel__title">${entry.icon ? `<img src="${entry.icon}" width="32" height="22" alt="">` : ""}${esc(entry.title)}</p>
          <p class="cat-sel__n">Найдено ${prods(res.length)}</p></div>
        <div class="cat-sel__chips">${allChips(true)}${S.q ? `<button class="xchip" type="button" data-x="q:">Поиск: «${esc(S.q)}»<i aria-hidden="true">×</i></button>` : ""}<button class="fp__reset" type="button" data-reset>Сбросить всё</button></div>`;
    }
    shown.hidden = !filtered || showSel || !res.length;
    shown.textContent = `Показано ${res.length} из ${prods(TOTAL)}`;

    // grid (re-render only when the result set changes)
    const key = (filtered ? "f:" : "a:") + res.map((p) => p.id).join(",");
    if (key !== lastKey || opts.force) {
      lastKey = key;
      // 10 cards + 3 wide ones fill 4 or 2 columns exactly; at 3 columns the last wide card
      // swaps for a regular one (CSS picks which) so the grid has no holes
      grid.innerHTML = res.map((p) => {
        const card = V.card(p, { rv: false, compact: phone.matches });
        if (filtered || !ACCENT[p.id]) return card;
        return acard(p, ACCENT[p.id]) + (ACCENT[p.id].drop3 ? card.replace('class="pcard', 'class="pcard pcard--alt3') : "");
      }).join("");
      Array.from(grid.children).forEach((c, i) => c.style.setProperty("--i", Math.min(i, 12)));
    }
    grid.hidden = !res.length;
    more.hidden = filtered;
    empty.hidden = !!res.length;
    if (!res.length) {
      const what = S.q ? `По запросу «${esc(S.q)}» ничего не нашлось` : "По этим фильтрам ничего не нашлось";
      empty.innerHTML = `<h2>${what}</h2>
        <p>Попробуй сбросить один из&nbsp;фильтров или выбери популярную цель ниже.</p>
        <button class="btn" type="button" data-reset>Показать все 52 продукта</button>
        <div class="cat-empty__goals">${["immunity", "nervous", "heart", "energy"].map((g) =>
          `<button type="button" data-goal-only="${g}"><img src="${goalIcon(g, true)}" width="22" height="16" alt="">${esc(goalName(g, "panel"))}</button>`).join("")}</div>`;
    }
    if (!opts.noUrl) writeUrl();
    updateArrows();
  }

  /* ---------- URL in / out ---------- */
  const URL_KEYS = { goal: "goals", selection: "goals", form: "forms", pack: "packs", ingredient: "ings", for: "aud" };
  function readUrl() {
    const u = new URLSearchParams(location.search);
    let first = null;
    for (const [k, g] of Object.entries(URL_KEYS)) {
      u.getAll(k).flatMap((v) => v.split(",")).filter(Boolean).forEach((v) => {
        const ok = g === "goals" ? D.goals[v] : g === "forms" ? D.forms[v] : g === "packs" ? D.packs[v] : g === "ings" ? ING[v] : D.audience[v];
        if (!ok) return;
        S[g].add(v);
        if (!first) first = [g, v];
      });
    }
    S.q = u.get("q") || "";
    if (first) {
      const [g, v] = first;
      entry = {
        title: "Подборка: " + (g === "goals" ? (v === "immunity" ? "Иммунитет и сезон простуд" : goalName(v, "row"))
          : g === "packs" ? D.packs[v] : chipLabel(g, v, false)),
        icon: g === "goals" ? goalIcon(v, true) : "",
      };
    }
  }
  function writeUrl() {
    const u = new URLSearchParams();
    const back = { goals: "goal", forms: "form", packs: "pack", ings: "ingredient", aud: "for" };
    GROUPS.forEach((g) => S[g].size && u.set(back[g], [...S[g]].join(",")));
    if (S.q) u.set("q", S.q);
    const qs = u.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  /* ---------- Panel open / close ---------- */
  const phone = matchMedia("(max-width: 767px)");
  function setPanel(open, focus) {
    box.classList.toggle("is-panel", open);
    panel.hidden = !open;
    $$("[data-panel-toggle]").forEach((b) => b.setAttribute("aria-expanded", open));
    if (open && focus) $("button, input", panel).focus({ preventScroll: true });
  }
  function scrollToResults() {
    const top = $(".cat-results").getBoundingClientRect().top + scrollY - parseInt(getComputedStyle(document.documentElement).scrollPaddingTop || 0, 10);
    if (top < scrollY || top > scrollY + innerHeight * 0.6) scrollTo({ top, behavior: "smooth" });
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-f]");
    if (f) {
      const [g, v] = f.dataset.f.split(":");
      S[g].has(v) ? S[g].delete(v) : S[g].add(v);
      return sync();
    }
    const x = e.target.closest("[data-x]");
    if (x) {
      const [g, v] = x.dataset.x.split(":");
      if (g === "q") { S.q = ""; $("[data-search]").value = ""; } else S[g].delete(v);
      return sync();
    }
    if (e.target.closest("[data-all]")) { reset(); return; }
    if (e.target.closest("[data-reset]")) { reset(); if (e.target.closest("[data-empty]")) scrollToResults(); return; }
    const only = e.target.closest("[data-goal-only]");
    if (only) { reset(true); S.goals.add(only.dataset.goalOnly); sync(); scrollToResults(); return; }
    const t = e.target.closest("[data-panel-toggle]");
    if (t) { setPanel(!box.classList.contains("is-panel"), true); return; }
    if (e.target.closest("[data-panel-close]")) { setPanel(false); $(".cat-all").focus({ preventScroll: true }); return; }
    if (e.target.closest("[data-panel-apply]")) { setPanel(false); scrollToResults(); return; }
    if (e.target.closest("[data-ing-more]")) { ingMore = !ingMore; renderIngChips(); sync({ noUrl: true }); return; }
    if (e.target.closest("[data-search-clear]")) { S.q = ""; search.value = ""; sync(); search.focus(); }
  });
  function reset(silent) {
    GROUPS.forEach((g) => S[g].clear());
    S.q = ""; search.value = "";
    if (!silent) sync();
  }

  const search = $("[data-search]");
  const setPlaceholder = () => { search.placeholder = phone.matches ? "Найти витамин или цель" : "Найти витамин, цель или ингредиент"; };
  setPlaceholder();
  let wasPhone = phone.matches;
  phone.addEventListener("change", () => {
    if (phone.matches === wasPhone) return; // screenshot/zoom emulation can fire a no-op change
    wasPhone = phone.matches;
    setPlaceholder(); sync({ force: true, noUrl: true });
  });
  let qTimer;
  search.addEventListener("input", () => { clearTimeout(qTimer); qTimer = setTimeout(() => { S.q = search.value.trim(); sync(); }, 140); });
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(qTimer); S.q = search.value.trim(); sync(); if (phone.matches) search.blur(); scrollToResults(); }
    if (e.key === "Escape" && search.value) { search.value = ""; S.q = ""; sync(); }
  });
  $("[data-ing-find]", panel).addEventListener("input", (e) => { ingQuery = e.target.value; renderIngChips(); sync({ noUrl: true }); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && box.classList.contains("is-panel") && !document.querySelector(".modal.is-open")) setPanel(false);
  });

  /* ---------- Row scrolling: one pair of arrows moves all three rows ---------- */
  const rows = $$(".cat-row");
  const prev = $("[data-rows-prev]"), next = $("[data-rows-next]");
  function updateArrows() {
    if (!prev) return;
    prev.disabled = rows.every((r) => r.scrollLeft <= 2);
    next.disabled = rows.every((r) => r.scrollLeft + r.clientWidth >= r.scrollWidth - 2);
  }
  const step = (dir) => rows.forEach((r) => r.scrollBy({ left: dir * Math.max(240, r.clientWidth * 0.6), behavior: "smooth" }));
  prev && prev.addEventListener("click", () => step(-1));
  next && next.addEventListener("click", () => step(1));
  rows.forEach((r) => {
    r.addEventListener("scroll", () => requestAnimationFrame(updateArrows), { passive: true });
    // drag to scroll with a mouse; a drag never toggles a chip
    let x0 = null, s0 = 0, moved = false;
    r.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; x0 = e.clientX; s0 = r.scrollLeft; moved = false; });
    addEventListener("pointermove", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) > 5) { moved = true; r.style.scrollBehavior = "auto"; r.scrollLeft = s0 - dx; }
    });
    addEventListener("pointerup", () => { x0 = null; r.style.scrollBehavior = ""; });
    r.addEventListener("click", (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  });
  addEventListener("resize", updateArrows);

  /* ---------- Start ---------- */
  readUrl();
  search.value = S.q;
  sync({ noUrl: true });
  if (location.hash === "#filters") setPanel(true);
})();
