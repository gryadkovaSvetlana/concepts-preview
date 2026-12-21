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

    const fitK = () => {
      const w = hero.clientWidth;
      // below 1200 the 1920 stage would shrink its text past legibility: keep ≥0.6 and anchor it left
      const k = w < 1200 ? Math.max(0.6, w / 1920) : Math.min(1, w / 1920);
      hero.style.setProperty("--k", k);
      hero.style.setProperty("--x", Math.max(0, (w - 1920 * k) / 2) + "px");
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
    show(0);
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
    rail.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; s0 = rail.scrollLeft; });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add("is-drag"); }
      if (moved) rail.scrollLeft = s0 - dx;
    });
    addEventListener("pointerup", () => { if (!down) return; down = false; setTimeout(() => rail.classList.remove("is-drag"), 0); });
    rail.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener("dragstart", (e) => e.preventDefault());
  });
})();
