/* Главная: hero slider, popular cards, «Узнай больше» rail. Bubbles live in bubbles.js. */
(function () {
  "use strict";
  const { $, $$, card } = window.V;

  /* ---------- Hero slider (switcher 2855:1924) ---------- */
  const hero = $(".hero");
  if (hero) {
    const slides = $$(".hs", hero);
    const tabs = $$(".sw-tab", hero);
    const DUR = 6000;
    let cur = 0, t0 = performance.now(), paused = false, stopped = false, pausedAt = 0;
    let onShow = () => {}; // the options picker follows the current slide

    const fitK = () => {
      const w = hero.clientWidth;
      // 1024 and up: photo and text scale together, exactly as in the 1920 frame. Wider than 1920 the slide grows
      // while header 96 + slide + switcher 120 still fit the window, so packs and heads are not cropped.
      // Below 1024 the text would shrink past legibility: keep ≥0.6 and anchor it left
      const k = w < 1024 ? Math.max(0.6, w / 1920) : w <= 1920 ? w / 1920 : Math.max(1, Math.min(w / 1920, (innerHeight - 216) / 864));
      const over = w - 1920 * k;
      hero.style.setProperty("--k", k);
      hero.style.setProperty("--x", Math.max(0, over / 2) + "px");
      // slide 1 options keep their text in view when the stage is wider than the screen
      $$(".hv[data-anchor]", hero).forEach((v) => {
        const a = v.dataset.anchor;
        v.style.setProperty("--x", (over >= 0 ? over / 2 : a === "right" ? over : a === "center" ? over / 2 : 0) + "px");
      });
      hero.style.setProperty("--km", Math.min(1.3, w / 390));
    };
    addEventListener("resize", fitK);
    fitK();

    function show(i) {
      i = (i + slides.length) % slides.length;
      if (i === cur && slides[i].classList.contains("is-active")) return;
      slides.forEach((s, n) => { s.classList.toggle("is-active", n === i); s.setAttribute("aria-hidden", String(n !== i)); });
      tabs.forEach((t, n) => { t.classList.toggle("is-active", n === i); t.setAttribute("aria-selected", String(n === i)); t.style.setProperty("--p", 0); });
      cur = i;
      t0 = performance.now();
      onShow(i);
    }
    function stop() { stopped = true; tabs.forEach((t) => t.style.setProperty("--p", 1)); }
    tabs.forEach((t, n) => t.addEventListener("click", () => { show(n); stop(); }));
    $("[data-hero-prev]", hero).addEventListener("click", () => { show(cur - 1); stop(); });
    $("[data-hero-next]", hero).addEventListener("click", () => { show(cur + 1); stop(); });
    const area = $(".hero__slides", hero);
    hero.addEventListener("mouseenter", () => { paused = true; pausedAt = performance.now(); });
    hero.addEventListener("mouseleave", () => { if (paused) { t0 += performance.now() - pausedAt; paused = false; } });
    hero.addEventListener("focusin", () => { if (!paused) { paused = true; pausedAt = performance.now(); } });
    hero.addEventListener("focusout", (e) => { if (!hero.contains(e.relatedTarget) && paused) { t0 += performance.now() - pausedAt; paused = false; } });
    hero.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { show(cur + 1); stop(); }
      if (e.key === "ArrowLeft") { show(cur - 1); stop(); }
    });
    // swipe
    let sx = null, sy = null;
    area.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    area.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { show(cur + (dx < 0 ? 1 : -1)); stop(); }
      sx = null;
    });
    function tick(now) {
      if (!stopped && !paused && !document.hidden) {
        const p = Math.min(1, (now - t0) / DUR);
        tabs[cur].style.setProperty("--p", p);
        if (p >= 1) show(cur + 1);
      }
      requestAnimationFrame(tick);
    }

    /* ---------- Prototype: every slide has desktop options, option 1 is what the page opens with ----------
       Links: slide 1 ?hero=flatlay|sun|center · slides 2–4 ?s2=day|ski ?s3=dad ?s4=sofa · ?slide=2 opens on that slide */
    const url = new URLSearchParams(location.search);
    const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
    const param = (n) => (n ? "s" + (n + 1) : "hero"), saved = (n) => (n ? "vit-s" + (n + 1) : "vit-hero");
    const optsOf = (n) => $$(".ho", slides[n]);
    const chosen = (n) => (n ? optsOf(n).find((o) => o.classList.contains("is-on")).dataset.o : hero.dataset.hv || "base");
    function choose(n, key) {
      if (!n) { hero.dataset.hv = key; return; } // slide 1 is also set before first paint, by the inline script in the page
      if (optsOf(n).some((o) => o.dataset.o === key)) optsOf(n).forEach((o) => o.classList.toggle("is-on", o.dataset.o === key));
    }
    slides.forEach((s, n) => { const key = n && (url.get(param(n)) || store.get(saved(n))); if (key) choose(n, key); });

    const picker = $("[data-hvp]");
    if (picker) {
      const btn = $(".hvp__btn", picker), num = $(".hvp__num", picker), lists = $$(".hvp__list", picker), steps = $$(".hvp__s", picker);
      const press = (b, on) => { b.classList.toggle("is-active", on); b.setAttribute("aria-pressed", String(on)); };
      onShow = (n) => {
        const opts = $$(".hvp__opt", lists[n]), key = chosen(n);
        lists.forEach((l, i) => { l.hidden = i !== n; });
        steps.forEach((b, i) => press(b, i === n));
        opts.forEach((o) => press(o, o.dataset.o === key));
        num.textContent = opts.findIndex((o) => o.dataset.o === key) + 1 + "/" + opts.length;
      };
      const open = (on) => {
        picker.classList.toggle("is-open", on);
        btn.setAttribute("aria-expanded", String(on));
        if (!on) return;
        stop(); // the slide must not change under an open list
        $$(".hv img[loading='lazy'], .ho img[loading='lazy']", hero).forEach((i) => { i.loading = "eager"; });
      };
      btn.addEventListener("click", () => open(!picker.classList.contains("is-open")));
      document.addEventListener("click", (e) => { if (!picker.contains(e.target)) open(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape" && picker.classList.contains("is-open")) { open(false); btn.focus(); } });
      const toTop = () => { if (scrollY > 0) scrollTo({ top: 0, behavior: "smooth" }); };
      steps.forEach((b, n) => b.addEventListener("click", () => { show(n); stop(); toTop(); }));
      lists.forEach((l, n) => $$(".hvp__opt", l).forEach((o, i) => o.addEventListener("click", () => {
        const key = o.dataset.o;
        choose(n, key);
        store.set(saved(n), key);
        open(false);
        const u = new URL(location.href);
        if (i) u.searchParams.set(param(n), key); else u.searchParams.delete(param(n));
        if (n) u.searchParams.set("slide", n + 1); else u.searchParams.delete("slide");
        history.replaceState(null, "", u);
        fitK();
        // replay the slide's entrance with the new option and hold it there
        slides[n].classList.remove("is-active");
        void slides[n].offsetWidth;
        show(n);
        stop();
        toTop();
      })));
    }

    const first = Math.min(slides.length, Math.max(1, parseInt(url.get("slide"), 10) || 1)) - 1;
    show(first);
    onShow(first); // show() skips a slide that is already on in the HTML
    if (first) stop();
    requestAnimationFrame(tick);
  }

  /* ---------- Популярные продукты: product cards from data ---------- */
  const prow = $("[data-popular]");
  if (prow) {
    prow.innerHTML = prow.dataset.popular.split(",").map((id) => card(id)).join("");
    prow.querySelectorAll(".pcard").forEach((c, i) => c.style.setProperty("--i", i));
  }

  /* ---------- Rails: drag to scroll with the mouse ---------- */
  $$(".rail").forEach((rail) => {
    let x0 = 0, s0 = 0, down = false, moved = false;
    rail.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || rail.scrollWidth <= rail.clientWidth + 1) return; down = true; moved = false; x0 = e.clientX; s0 = rail.scrollLeft; });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = s0 - dx;
    });
    addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => rail.classList.remove("is-drag"), 0); });
    rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener("dragstart", (e) => e.preventDefault());
    // arrows in the section head: only when the row overflows; one tile per click
    const arrows = rail.closest(".wrap")?.querySelector(".more-arrows");
    if (!arrows) return;
    const prev = arrows.querySelector("[data-rail-prev]"), next = arrows.querySelector("[data-rail-next]");
    const sync = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      arrows.hidden = max <= 1;
      prev.setAttribute("aria-disabled", String(rail.scrollLeft <= 1));
      next.setAttribute("aria-disabled", String(rail.scrollLeft >= max - 1));
    };
    const step = () => rail.querySelector(".tile").getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 24);
    const nudge = (btn) => { btn.classList.remove("nudge"); void btn.offsetWidth; btn.classList.add("nudge"); };
    prev.addEventListener("click", () => { nudge(prev); rail.scrollBy({ left: -step(), behavior: "smooth" }); });
    next.addEventListener("click", () => { nudge(next); rail.scrollBy({ left: step(), behavior: "smooth" }); });
    rail.addEventListener("scroll", sync, { passive: true });
    addEventListener("resize", sync);
    addEventListener("load", sync);
    sync();
  });
})();
