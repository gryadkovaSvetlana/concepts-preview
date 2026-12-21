/* Узнать о продукте: product picker + 8 product questions, FAQ accordion.
   Answers are put together from the client copy in data/products.js; Глицин Форте's
   «Что входит в состав?» is the text from the Figma frame 3113:2809. */
(() => {
  const { $, $$, esc, data, byId, openProduct } = window.V;
  const products = data.products;
  const NB = (s) => s.replace(/(^|[\s(«])(в|во|и|а|с|со|к|ко|по|о|об|от|до|на|за|из|не|для|при|без|у|же)\s/gi, "$1$2\u00a0").replace(/\s—/g, "\u00a0—");
  const low = (s) => /^[А-ЯA-Z][а-яa-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
  const list = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " и\u00a0" + a[a.length - 1];
  const sentence = (s) => { const m = s.match(/^.+?[.!?](\s|$)/); return (m ? m[0] : s).trim(); };
  const ulItems = (p) => p.blocks.filter((b) => b.ul).flatMap((b) => b.ul);
  const QUESTIONS = {
    composition: "Что входит в\u00a0состав?", actives: "Какие активные вещества?", dose: "Сколько вещества в\u00a0порции?", how: "Как принимать?",
    who: "Кому подходит?", pack: "Какая упаковка?", variants: "Какие есть варианты?", leaflet: "Где найти инструкцию?",
  };
  const OVERRIDE = {
    "glycine-forte": { composition: "Глицин и витамины группы B — B1, B6 и B12. Глицин поддерживает нервную систему, память и сон, а витамины группы B дополняют и усиливают его действие." },
  };
  const FORM_HOW = [[/рассасыв/, "Таблетки рассасывают."], [/разжев/, "Таблетки разжёвывают."]];

  function answer(p, q) {
    const o = OVERRIDE[p.id] && OVERRIDE[p.id][q];
    const names = (p.dose || []).map(([n]) => n.replace(/\s*\(.+\)/, ""));
    const more = { label: "Открыть карточку продукта", act: "card" };
    switch (q) {
      case "composition":
        return { text: o || sentence(p.blocks[0].p), link: { label: "Точные дозировки — в\u00a0карточке продукта", act: "card" } };
      case "actives": {
        const first = ulItems(p)[0];
        const t = names.length ? `${list(names.map((n, i) => i ? low(n) : n))}.` : sentence(p.blocks[0].p);
        return { text: t + (first ? " " + first.replace(/;$/, ".") : ""), link: { label: "Точные дозировки — в\u00a0карточке продукта", act: "card" } };
      }
      case "dose": {
        const rows = (p.dose || []).map(([n, v]) => `${low(n)}\u00a0— ${v.replace(/ /g, "\u00a0")}`);
        const head = (p.doseHead || "В порции").replace(/^В /, "В\u00a0");
        return { text: `${head}: ${rows.join(", ")}.`, link: { label: "Точные дозировки — в\u00a0карточке продукта", act: "card" } };
      }
      case "how": {
        const m = (p.doseHead || "").match(/\(([\d–]+)\s+(таблет|капсул)/);
        const how = (FORM_HOW.find(([re]) => re.test(p.form)) || [null, ""])[1];
        let per = "Суточная порция указана на\u00a0упаковке.";
        if (m) {
          const one = m[1] === "1";
          const word = m[2] === "таблет" ? (one ? "таблетка" : "таблетки") : (one ? "капсула" : "капсулы");
          per = `В\u00a0день — ${m[1]}\u00a0${word}.`;
        }
        return { text: `${per}${how ? " " + how : ""} Подробный способ применения и\u00a0длительность приёма — на\u00a0упаковке и\u00a0в\u00a0инструкции.`, link: more };
      }
      case "who": {
        const items = ulItems(p).filter((s) => /^(Комплекс могут|Подходит|Можно принимать)/.test(s)).map((s) => s.replace(/[;.]$/, "."));
        const base = p.audience.includes("kids") ? "Взрослым и\u00a0детям." : "Взрослым — женщинам и\u00a0мужчинам.";
        return { text: `${base}${items.length ? " " + items.join(" ") : ""} Перед применением рекомендуется проконсультироваться со\u00a0специалистом.`, link: more };
      }
      case "pack": {
        const kinds = p.packs.map((k) => ({ jar: "банка", box: "коробка" })[k]);
        return { text: `${kinds.length > 1 ? "Две упаковки: банка и\u00a0коробка" : "Упаковка — " + kinds[0]}. В\u00a0продаже — ${p.form}.`, link: { label: "Где купить", act: "wtb" } };
      }
      case "variants": {
        const two = / и /.test(p.form);
        const same = products.filter((x) => x.goal === p.goal && x.id !== p.id);
        const goal = data.goals[p.goal] ? data.goals[p.goal].name : "";
        const t = `${two ? "Две фасовки" : "Одна фасовка"}: ${p.form}.` + (same.length ? ` Ещё по\u00a0цели «${goal}»: ` : "");
        return { text: t, also: same, link: same.length ? null : more };
      }
      case "leaflet":
        return { text: "Инструкция вложена в\u00a0каждую упаковку. Её\u00a0же можно открыть в\u00a0карточке продукта — кнопка «Инструкция (PDF)».", link: more };
    }
    return { text: "" };
  }

  /* ---------- State ---------- */
  const params = new URLSearchParams(location.search);
  const TOPIC = { composition: "composition", dose: "dose", pack: "pack", how: "how", who: "who" };
  let cur = byId[params.get("product")] ? params.get("product") : "glycine-forte";
  let q = TOPIC[params.get("topic")] || "composition";

  const box = $("[data-lq-answer]");
  const img = $("[data-lq-img]");
  const chips = $$("[data-lq-chips] .lchip");

  function renderAnswer() {
    const p = byId[cur];
    const a = answer(p, q);
    let html = `<h3 class="lq__q">${QUESTIONS[q]}</h3><p class="lq__a">${esc(NB(a.text))}`;
    if (a.also) html += a.also.map((x, i) => `<button class="lq__also" type="button" data-pick="${x.id}">${esc(x.name)}</button>${i < a.also.length - 1 ? ", " : "."}`).join("");
    html += `</p>`;
    if (a.link) html += a.link.act === "wtb"
      ? `<a class="t-link lq__more" href="index.html#where-to-buy" data-open="wtb">${a.link.label}</a>`
      : `<button class="t-link lq__more" type="button" data-lq-card>${a.link.label}</button>`;
    box.innerHTML = html;
  }
  function swap(fn) {
    box.classList.add("is-out");
    setTimeout(() => { fn(); box.classList.remove("is-out"); }, 180);
  }
  function setQ(next, focus) {
    if (next === q) return;
    q = next;
    chips.forEach((c) => { const on = c.dataset.q === q; c.classList.toggle("is-on", on); c.setAttribute("aria-selected", String(on)); c.tabIndex = on ? 0 : -1; if (on && focus) c.focus(); });
    swap(renderAnswer);
    writeUrl();
  }
  function setImg(p) {
    const fit = () => img.classList.toggle("is-tall", img.naturalHeight > img.naturalWidth);
    img.classList.add("is-out");
    setTimeout(() => {
      img.onload = () => { fit(); requestAnimationFrame(() => img.classList.remove("is-out")); };
      img.src = p.img; img.alt = p.name;
      if (img.complete && img.naturalWidth) img.onload();
    }, 220);
  }
  function setProduct(id) {
    if (!byId[id]) return;
    const p = byId[id];
    input.value = p.name;
    if (id === cur) return;
    cur = id;
    setImg(p);
    swap(renderAnswer);
    writeUrl();
  }
  function writeUrl() {
    const u = new URL(location.href);
    u.searchParams.set("product", cur);
    u.searchParams.set("topic", q);
    history.replaceState(null, "", u);
  }

  /* ---------- Combobox ---------- */
  const combo = $("[data-combo]");
  const input = $("input", combo);
  const lb = $(".combo__list", combo);
  let active = -1, shown = [];
  const norm = (s) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
  const hay = Object.fromEntries(products.map((p) => [p.id, norm([p.name, p.short, data.goals[p.goal] && data.goals[p.goal].name, (p.dose || []).map((d) => d[0]).join(" ")].join(" "))]));

  function fill(query) {
    const words = norm(query || "").split(" ").filter(Boolean);
    shown = products.filter((p) => words.every((w) => hay[p.id].includes(w)));
    active = shown.findIndex((p) => p.id === cur);
    if (active < 0) active = shown.length ? 0 : -1;
    lb.innerHTML = shown.length
      ? shown.map((p, i) => `<li class="combo__opt${i === active ? " is-active" : ""}" role="option" id="lq-o-${p.id}" data-id="${p.id}" aria-selected="${p.id === cur}" style="--c:${p.color}"><i aria-hidden="true"></i>${esc(p.name)}<small>${esc(data.goals[p.goal] ? data.goals[p.goal].name : "")}</small></li>`).join("")
      : `<li class="combo__none">Ничего не нашлось. В&nbsp;прототипе — 13&nbsp;продуктов</li>`;
    input.setAttribute("aria-activedescendant", active >= 0 ? "lq-o-" + shown[active].id : "");
  }
  function openList(query) {
    fill(query);
    lb.hidden = false;
    combo.classList.add("is-open");
    input.setAttribute("aria-expanded", "true");
    const a = $(".is-active", lb); if (a) a.scrollIntoView({ block: "nearest" });
  }
  function closeList(restore) {
    lb.hidden = true;
    combo.classList.remove("is-open");
    input.setAttribute("aria-expanded", "false");
    if (restore) input.value = byId[cur].name;
  }
  function move(d) {
    if (!shown.length) return;
    active = (active + d + shown.length) % shown.length;
    $$(".combo__opt", lb).forEach((o, i) => o.classList.toggle("is-active", i === active));
    const a = $$(".combo__opt", lb)[active]; a.scrollIntoView({ block: "nearest" });
    input.setAttribute("aria-activedescendant", a.id);
  }
  input.addEventListener("focus", () => { input.select(); openList(""); });
  input.addEventListener("input", () => openList(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); lb.hidden ? openList("") : move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); if (!lb.hidden && shown[active]) { setProduct(shown[active].id); closeList(); input.blur(); } }
    else if (e.key === "Escape") { if (!lb.hidden) { e.stopPropagation(); closeList(true); } }
    else if (e.key === "Tab") closeList(true);
  });
  lb.addEventListener("mousedown", (e) => e.preventDefault());
  lb.addEventListener("click", (e) => {
    const o = e.target.closest(".combo__opt");
    if (!o) return;
    setProduct(o.dataset.id); closeList(); input.blur();
  });
  $(".combo__chev", combo).addEventListener("mousedown", (e) => e.preventDefault());
  $(".combo__chev", combo).addEventListener("click", () => { if (lb.hidden) { input.focus(); } else { closeList(true); input.blur(); } });
  document.addEventListener("click", (e) => { if (!combo.contains(e.target) && !lb.hidden) closeList(true); });

  /* ---------- Chips, card, «also» links ---------- */
  chips.forEach((c) => {
    c.tabIndex = c.dataset.q === q ? 0 : -1;
    c.addEventListener("click", () => setQ(c.dataset.q));
    c.addEventListener("keydown", (e) => {
      const i = chips.indexOf(c);
      const n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (n) { e.preventDefault(); setQ(chips[(i + n + chips.length) % chips.length].dataset.q, true); }
    });
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-lq-card]")) openProduct(cur);
    const pick = e.target.closest("[data-pick]");
    if (pick) setProduct(pick.dataset.pick);
  });

  /* initial state from the URL (?product=…&topic=…) */
  if (q !== "composition") chips.forEach((c) => { const on = c.dataset.q === q; c.classList.toggle("is-on", on); c.setAttribute("aria-selected", String(on)); c.tabIndex = on ? 0 : -1; });
  input.value = byId[cur].name;
  if (cur !== "glycine-forte") { img.src = byId[cur].img; img.alt = byId[cur].name; img.onload = () => img.classList.toggle("is-tall", img.naturalHeight > img.naturalWidth); if (img.complete && img.naturalWidth) img.onload(); }
  if (cur !== "glycine-forte" || q !== "composition") renderAnswer();
  if (params.get("topic")) {
    const chip = chips.find((c) => c.dataset.q === q);
    if (innerWidth < 768 && chip) chip.scrollIntoView({ block: "nearest", inline: "center" });
  }

  /* ---------- FAQ accordion (several items may be open, as in the frame) ---------- */
  $$("[data-faq] .faq__btn").forEach((b) => b.addEventListener("click", () => {
    const item = b.closest(".faq__item");
    const on = !item.classList.contains("is-open");
    item.classList.toggle("is-open", on);
    b.setAttribute("aria-expanded", String(on));
  }));
})();
