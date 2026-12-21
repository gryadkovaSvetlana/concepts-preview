/* «Начни с себя» bubble tray.
   Motion ported from previews/nachni-3rows (14 Dec) and nachni-mobile V3 (17 Dec): inflate entrance by rows,
   idle float + breathing, hover grow + push + neighbours shrink + magnet + inner tilt + jelly, ripple on click,
   carousel by arrows / drag / sideways wheel, each row travelling its own distance.
   Data: desktop tray 2672:2627 (1680×724), phone tray 2879:2121 (390×492, scaled copies of the desktop bubbles). */
(function () {
  "use strict";
  const A = (h) => `img/bubbles/${h}.svg`;
  const W = "#fff";
  const FORM = "#5b5750";
  const part = (h, inset, inner) =>
    `<div class="part" style="inset:${inset}"><div class="part" style="inset:${inner}"><img class="full" src="${A(h)}" alt=""></div></div>`;
  const box = (l, t, w, h, inner, clip = true) =>
    `<div class="cx${clip ? " clip" : ""}" style="left:${l}px;top:${t}px;width:${w}px;height:${h}px">${inner}</div>`;
  const rot = (h, inset, w, hh, deg, inner) =>
    `<div class="rotc" style="inset:${inset}"><div style="flex:none;width:${w};height:${hh};transform:rotate(${deg}deg)"><div class="rel"><div class="part" style="inset:${inner}"><img class="full" src="${A(h)}" alt=""></div></div></div></div>`;
  const px = (h, l, t, w, hh) => `<img class="part-px" src="${A(h)}" alt="" style="left:${l}px;top:${t}px;width:${w}px;height:${hh}px">`;
  // plant icon: stem / left leaf / right leaf placed in px inside a clipped square
  const plant = (l, t, s, g, stem, left, right) => box(l, t, s, s, px(stem, ...g[0]) + px(left, ...g[1]) + px(right, ...g[2]));
  const G94 = [[29.5, 38.94, 23.6, 40.907], [16.13, 27.14, 32.941, 32.734], [48.68, 14.55, 29.591, 29.116]];
  const G86 = [[26.86, 35.45, 21.483, 37.237], [14.69, 24.71, 29.99, 29.802], [44.32, 13.25, 26.939, 26.507]];

  // [row, name, filter, x, y, size, bg, raster, decor, label]
  // decor: {i:[hash,l,t,s]} | {g:[text,l,t,fs,ls,color,lh]} | {h:html}
  // label: [l, t, fs, weight, color, width|null(nowrap), lh(px if >3 else ratio), html?]
  const GOAL = (n, f, x, y, s, bg, r, ic, lab) => ["goal", n, "goal=" + f, x, y, s, bg, r, { i: ic }, [lab[0], lab[1], lab[2], 700, W, lab[3], 1.2]];
  const SUB = (n, f, x, y, s, bg, r, decor, lab) => ["sub", n, "ingredient=" + f, x, y, s, bg, r, decor, [lab[0], lab[1], lab[2], 600, lab[3], lab[4], lab[5], lab[6]]];
  const DATA = [
    GOAL("Иммунитет", "immunity", 48, 223, 262, "#e04e39", "a97a615c0d7bb6aa", ["ae50c644d7f868b5", 94.32, 99.56, 209.6], [41.735, 52.168, 23.186, 162.301]),
    GOAL("Нервная система", "nervous", 332, 266, 240, "#8446c6", "72df8b0bff40e14d", ["46a026614db00651", 86.4, 91.2, 192], [38.23, 47.788, 21.239, 148.673]),
    GOAL("Сердце и сосуды", "heart", 592, 216, 256, "#97233f", "e8331c359b2ddca4", ["89584042800767fe", 92.16, 97.28, 204.8], [40.779, 50.973, 22.655, 158.584]),
    GOAL("Кости, зубы и мышцы", "bones", 870, 268, 236, "#009f8c", "19b2c9aca0dc2f13", ["fb9459297f897b4d", 84.96, 89.68, 188.8], [37.593, 46.991, 20.885, 146.195]),
    GOAL("Энергия и работоспособность", "energy", 1126, 217, 258, "#e57200", "cfa3b6a2b11c4c9d", ["d5f8afe6ab4d27fb", 92.88, 98.04, 206.4], [41.097, 51.372, 18.265, 183.796]),
    GOAL("Активный метаболизм", "metabolism", 1406, 265, 234, "#658d1b", "3bcc2a352123675a", ["53a8cef363bda3c2", 74.56, 107.82, 140.4], [37.274, 46.593, 20.708, 144.956]),
    GOAL("Зрение", "vision", 1720, 228, 244, "#d22792", "cc296b9e32267e4b", ["90fc2421e52ef732", 87.84, 92.72, 195.2], [38.867, 48.584, 21.593, 151.15]),
    GOAL("Женское здоровье", "women", 1986, 258, 252, "#ae477e", "d149e108a4b0cf22", ["30eefa60b6f0324f", 62.18, 100.36, 171.36], [40.142, 50.177, 22.301, 156.106]),
    GOAL("Горло и дыхательные пути", "throat", 2260, 232, 240, "#00705e", "d867c2c25ed6ac3f", ["94c5375d069bd118", 86.4, 91.2, 192], [38.23, 47.788, 21.239, 148.673]),

    ["form", "Таблетки", "form=tablets", 48, 43, 160, W, "a44f01ec0ef61134", { i: ["c16b68de15401904", 57.6, 60.8, 128] }, [27.294, 34.824, 16.941, 600, FORM, 98.824, 1.2]],
    ["form", "Капсулы", "form=capsules", 245, 105, 150, W, "ebca708fdf15b6be",
      { h: box(54, 57, 120, 120, rot("4e0550f8dfe73460", "12.43% 12.43% 12.43% 12.44%", "hypot(29.4123cqw,29.4123cqh)", "hypot(-70.5877cqw,70.5877cqh)", 45, "-2.92% -7%")) },
      [25.588, 32.647, 15.882, 600, FORM, 92.647, 1.2]],
    ["form", "Жевательные таблетки", "form=chewable", 444, 80, 174, W, "f85c963d82f269b5", { i: ["cb9cca7c862a4b8d", 62.64, 66.12, 139.2] }, [29.682, 37.871, 18.424, 600, FORM, 128.965, 1.2]],
    ["form", "Таблетки для рассасывания", "form=lozenge", 657, 28, 178, W, "f05a8f27752da107", { i: ["9a1daf2cccb829ac", 64.08, 67.64, 142.4] }, [30.365, 38.741, 16.811, 600, FORM, 128.556, 19.778]],
    ["form", "Раствор", "form=solution", 883, 94, 150, W, "466589b81885a3fe",
      { h: box(55, 54, 104, 102, part("b66776e9e89ce12d", "10.48% 23.65%", "-2.94% -4.33%")) },
      [25.83, 33.33, 15.833, 600, FORM, 101.667, 19.167]],
    ["form", "Стики", "form=sticks", 1072, 74, 152, W, "86ac7f05901442f0",
      { h: box(60.8, 64.18, 115.385, 80.203,
          box(17.59, 0, 80.203, 80.203, rot("2a553334f1e61321", "3.49% 22.97% 4.09% 4.24%", "hypot(40.0507cqw,18.2133cqh)", "hypot(-59.9493cqw,81.7867cqh)", 30, "-2.51% -6.5%")), false) },
      [26.18, 33.78, 16.044, 600, FORM, 103.022, 19.422]],
    ["form", "Банки", "pack=jar", 1273, 50, 164, W, "31f3be61b5b2d109",
      { h: box(65.6, 69.24, 124.494, 124.494,
          part("ba23a662990703a3", "28.33% 24.17% 14.17% 24.17%", "-3.62% -4.03%") +
          part("c2f80ac4d96e68d9", "14.17% 29.17% 71.67% 29.17%", "-14.71% -5%") +
          part("7ab4a2c984584708", "50.83% 24.17% 27.5% 24.17%", "-9.62% -4.03%")) },
      [28.24, 36.44, 17.311, 600, FORM, 111.156, 20.956]],
    ["form", "Пачки", "pack=box", 1478, 95, 154, W, "83bb946f4c0bb577",
      { h: box(61.6, 65.02, 116.903, 116.903, part("206a6a32b3e7734f", "5.12% 27.8% 9.34% 14.88%", "-2.44% -3.64% -2.44% -3.63%")) },
      [26.52, 34.22, 16.256, 600, FORM, 104.378, 19.678]],

    SUB("Витамины группы B", "vitamin-b", 48, 494, 138, "#dbf3fb", "f5e5bd4a81c44e2b", { g: ["B", 75, 69, 69, -1.38, "#b8ccd3", 1] }, [23, 30, 18, "#006282", 93.415, 1.2]),
    SUB("Витамин C", "vitamin-c", 204, 494, 124, "#fee5e3", "8eef57b5e9d96206", { g: ["C", 67.39, 62, 62, -1.24, "#d5c0bf", 1] }, [20.67, 26.96, 16.174, "#a42c26", null, 1.2, "Витамин&nbsp;C"]),
    SUB("Витамин D₃", "vitamin-d3", 346, 524, 134, "#dbf6f9", "575db75f71bc0281", { g: ["D₃", 43.7, 64.09, 62.145, -1.2429, "#b8cfd1", 1] }, [22.33, 29.13, 17.478, "#00646f", null, 1.2, "Витамин&nbsp;D₃"]),
    SUB("Витамин E", "vitamin-e", 497, 493, 122, "#f3dee8", "7d41f5455bf5b9e6", { g: ["E", 63.73, 61, 50.985, 0, "#ccbac3", 50.985] }, [19.12, 25.49, 15.478, "#a51356", null, 18.209]),
    SUB("Витамин K₁", "vitamin-k1", 637, 499, 132, "#dbf4f7", "28e6cca52b81d2a0", { g: ["K₁", 53.19, 66, 45.313, 0, "#b8cdcf", 47.284] }, [20.69, 27.58, 16.746, "#006573", null, 19.701, "Витамин&nbsp;K₁"]),
    SUB("Калий", "potassium", 787, 472, 120, "#fee5e8", "50fae955a93e1b1e", { g: ["K", 62.69, 60, 50.149, 0, "#d5c0c3", 50.149] }, [18.81, 25.07, 15.224, "#9f2e3c", null, 17.91]),
    SUB("Магний", "magnesium", 925, 522, 132, "#dbedf5", "855614bc976eae59", { g: ["Mg", 51.65, 69.83, 44.957, -0.8991, "#b8c7ce", 1] }, [22, 28.7, 17.217, "#005c8a", null, 1.2]),
    SUB("Кальций", "calcium", 1075, 474, 128, "#dbf4f7", "682ed675fba26f59", { g: ["Ca", 50.09, 66.78, 51.014, -1.0203, "#b8cdcf", 1] }, [21.33, 27.83, 16.696, "#006573", null, 1.2]),
    SUB("Селен", "selenium", 1220, 495, 122, "#eee5f7", "e13131499e0144a5", { g: ["Se", 47.74, 63.65, 49.507, -0.9901, "#c8c0cf", 1] }, [20.33, 26.52, 15.913, "#723caa", null, 1.2]),
    SUB("Цинк", "zinc", 1360, 488, 120, "#e8eaeb", "5ee4b5a76429cd41", { g: ["Zn", 46.96, 61.74, 49.565, -0.9913, "#c3c5c5", 1] }, [20, 26.09, 15.738, "#4e5960", null, 1.2]),
    SUB("Валериана", "valerian", 1498, 523, 134, "#fde9ed", "f7b098fc7efd5888", { h: plant(51, 54, 94.4, G94, "f6a9797f6974527d", "6217427ee74cbad7", "fc5010eddacbace5") }, [21, 28, 17, "#963b4d", null, 20]),
    SUB("Пустырник", "motherwort", 1706, 481, 130, "#dbf0e3", "c3557a037d4e7084",
      { h: plant(49.48, 52.39, 91.582, [[28.62, 37.77, 22.892, 39.679], [15.65, 26.33, 31.957, 31.756], [47.23, 14.12, 28.706, 28.245]], "ca1a371eb36d30a3", "17986946fc334fa4", "c2de9c7f32d00195") },
      [20.37, 27.16, 16.493, "#006627", null, 19.403]),
    SUB("Эхинацея", "echinacea", 1854, 475, 128, "#f5def2", "0a09c53e0ebbed85", { i: ["da5d874e7225919d", 46.08, 48.64, 102.4] }, [21.33, 27.83, 16.696, "#991286", null, 1.2]),
    SUB("Элеутерококк", "eleutherococcus", 1999, 533, 134, "#ebe0ec", "4f986d0b4779db6b", { h: plant(51, 54, 94.4, G94, "fb85b65d334ec87f", "6d13680ae54649e4", "ac2af4d3ef81b9d6") }, [21, 28, 17, "#6d2077", null, 20, "Элеутеро-<br>кокк"]),
    SUB("Шалфей", "sage", 2151, 506, 122, "#dbebe8", "17597deb1f2a6d1e", { h: plant(46.43, 49.16, 85.946, G86, "b3f582c77cd7d8b4", "475b2e3c365ba71e", "479e5eea0da0792c") }, [19.12, 25.49, 15.478, "#006353", null, 18.209]),
    SUB("Солодка", "licorice", 2291, 488, 122, "#e9efdf", "332adc9971ecc6f1", { h: plant(46.43, 49.16, 85.946, G86, "78564a69ea55dd8c", "892883f621fedc23", "d67b651689991362") }, [19.12, 25.49, 15.478, "#476313", null, 18.209]),
    SUB("Эвкалипт", "eucalyptus", 2431, 475, 126, "#e8f1f4", "dace85de7e004890",
      { h: plant(47.96, 50.78, 88.764, [[27.74, 36.61, 22.187, 38.458], [15.17, 25.52, 30.973, 30.779], [45.77, 13.68, 27.822, 27.376]], "6653293168797aea", "338bbaaa87c10308", "9e346b50b5a5bb0e") },
      [19.75, 26.33, 15.985, "#3a616c", null, 18.806]),
    SUB("L-карнитин", "l-carnitine", 2575, 469, 126, "#ffeae0", "7e738080d55431c8", { i: ["dfc233a4a25fb449", 45.36, 47.88, 100.8] }, [21, 27.39, 16.661, "#993e13", null, 1.2]),
    SUB("Альфа-липоевая кислота", "lipoic", 2718, 459, 138, "#f4e5ed", "ed0fd27c7dd2ce48", { i: ["f46a14a9a89f5167", 64.61, 64.67, 82.388] }, [21.63, 24.84, 14.418, "#8f3a67", 98.866, 17.507]),
    SUB("Янтарная кислота", "succinic", 2874, 471, 134, "#fcefdb", "8a88d8da36411941", { i: ["0c31aabb9a9c3eba", 53.6, 61.64, 85.76] }, [22.33, 29.13, 17.478, "#854e00", 85.449, 1.2]),
    SUB("Рутин", "rutin", 3026, 472, 120, "#fbe6e3", "a2e5b117c14370c4", { i: ["cfa81a1fc4c4cf46", 48.36, 50.15, 71.642] }, [18.81, 25.07, 15.224, "#9d3728", null, 17.91]),
    SUB("Глицин", "glycine", 3164, 466, 124, "#dbf2ef", "30b32843a58d7cca", { i: ["8d2e95a1fc8e7683", 44.64, 47.12, 99.2] }, [20.67, 26.96, 16.397, "#00665a", null, 1.2]),
    SUB("Дигидрокверцетин", "dihydroquercetin", 3306, 469, 138, "#f0e0e4", "4f995e64f18aa45b", { i: ["79c87653f8cd1cc8", 55.61, 57.67, 82.388] }, [21.63, 28.84, 14.418, "#97233f", null, 17.507, "Дигидро-<br>кверцетин"]),
    SUB("Коэнзим Q₁₀", "coenzyme-q10", 3461, 467, 130, "#f3dee8", "a3ac16a0cc2e14ca", { g: ["Q₁₀", 43.33, 65, 47.101, -0.942, "#ccbac3", 1] }, [14, 32, 16.957, "#a51356", 102, 1.2, "Коэнзим&nbsp;Q₁₀"]),
    SUB("Лютеин", "lutein", 3609, 466, 124, "#f9e1f0", "c10aff88ee9db278", { i: ["62d21b56927088da", 44.64, 47.12, 99.2] }, [20.67, 26.96, 16.397, "#a01e6f", null, 1.2]),
  ];
  // Коэнзим Q₁₀ label is centred in the 130 bubble (18 Dec fix)
  // Phone cloud 2879:2121: [x, y, size] per desktop bubble name; «Все 42 фильтра» added separately
  const MOBILE = {
    "Таблетки": [16, 21, 121.7], "Капсулы": [148.7, 33, 114.1], "Жевательные таблетки": [273.8, 21, 132.35], "Раствор": [417.16, 33, 114.1], "Стики": [542.26, 21, 115.62],
    "Иммунитет": [16, 162, 149.34], "Нервная система": [174.34, 176, 136.8], "Сердце и сосуды": [320.14, 162, 145.92], "Кости, зубы и мышцы": [475.06, 176, 134.52], "Энергия и работоспособность": [618.58, 162, 147.06],
    "Витамины группы B": [16, 331, 110.51], "Витамин C": [133.51, 343, 99.3], "Витамин D₃": [239.81, 331, 107.31], "Магний": [354.12, 343, 105.71], "Кальций": [466.82, 331, 102.5], "Цинк": [576.32, 343, 96.1], "Глицин": [679.42, 331, 99.3], "Коэнзим Q₁₀": [785.72, 343, 104.1],
  };
  // Figma parks the off-frame bubbles of a row just past the 1680 edge, leaving a hole wider than the row's gap
  // (Активный метаболизм→Зрение 80 vs ~21, Валериана→Пустырник 74 vs ~18). Page 0 keeps the Figma positions so
  // nothing peeks in at the edge; once the row scrolls, those bubbles close up by this much (21 Dec fix).
  const CLOSE = { goal: 58, sub: 56 };
  const ALL = ["goal", "Все 42 фильтра", "", 907.82, 170, 140, "#ffd230", null, {}, [0, 0, 16, 700, "#1e1b24", 140, 1.2, "Все 42<br>фильтра"]];

  const lh = (v) => (v > 3 ? v + "px" : v);
  const ROW_ORDER = ["form", "goal", "sub"];
  const spring = (k, zeta) => [k, 2 * Math.sqrt(k) * zeta];
  const [POS_K, POS_C] = spring(70, 0.8);
  const [SLIDE_K, SLIDE_C] = spring(30, 0.74);
  const [DRAG_K, DRAG_C] = spring(420, 1);
  const [SC_K, SC_C] = spring(260, 0.42);
  const [WB_K, WB_C] = spring(380, 0.12);
  const [IN_K, IN_C] = spring(140, 0.7);

  function init(root, mode) {
    const mobile = mode === "mobile";
    const CW = mobile ? 390 : 1680, CH = mobile ? 492 : 724, PAD = mobile ? 16 : 48;
    const cloud = root.querySelector(".cloud");
    const fit = root.querySelector(".cloud-fit");
    const sec = root.closest("section") || root;
    const prevBtn = mobile ? null : sec.querySelector("[data-prev]"), nextBtn = mobile ? null : sec.querySelector("[data-next]");
    const thumb = root.querySelector(".cloud__thumb");
    const list = mobile
      ? DATA.filter((d) => MOBILE[d[1]]).map((d) => { const m = MOBILE[d[1]]; const c = d.slice(); c[10] = d[5]; c[3] = m[0]; c[4] = m[1]; c[5] = m[2]; return c; }).concat([Object.assign(ALL.slice(), { 10: 140 })])
      : DATA;
    const closeOf = (d) => (!mobile && d[3] >= CW ? CLOSE[d[0]] || 0 : 0);

    const rows = {};
    for (const k of ROW_ORDER) {
      const end = Math.max(...list.filter((d) => d[0] === k).map((d) => d[3] + d[5] - closeOf(d)));
      rows[k] = { max: Math.max(0, end + PAD - CW) };
    }
    const longest = Math.max(...ROW_ORDER.map((k) => rows[k].max));
    const PAGES = mobile ? 1 : Math.max(1, Math.ceil(longest / 1200));
    const dragRow = (row) => (rows[row].max > 0 ? row : ROW_ORDER.reduce((a, k) => (rows[k].max > rows[a].max ? k : a), "goal"));

    function makeBubble(d, idx) {
      const [row, name, filter, x, y, size, bg, raster, decor, lab] = d;
      const D = d[10] || size; // design (desktop) size; phone bubbles are uniform scale-downs
      const el = document.createElement("a");
      el.href = filter ? "catalog.html?" + filter : "catalog.html#filters";
      el.className = "bubble row-" + row + (raster ? "" : " bubble--all");
      el.setAttribute("aria-label", name.replace(/<br>/g, " "));
      el.draggable = false;
      Object.assign(el.style, { width: D + "px", height: D + "px", background: bg, zIndex: idx + 1 });
      let deco = "";
      if (decor.i) { const [h, l, t, s] = decor.i; deco = `<img class="icon" src="${A(h)}" alt="" style="left:${l}px;top:${t}px;width:${s}px;height:${s}px">`; }
      else if (decor.g) { const [txt, l, t, fs, ls, c, lhv] = decor.g; deco = `<p class="glyph" aria-hidden="true" style="left:${l}px;top:${t}px;font-size:${fs}px;letter-spacing:${ls}px;line-height:${lh(lhv)};color:${c}">${txt}</p>`; }
      else if (decor.h) deco = decor.h;
      const [l, t, fs, fw, c, w, lhv, html] = lab;
      const centred = name === "Коэнзим Q₁₀" || !raster;
      const labStyle = !raster
        ? `left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-size:${fs}px;font-weight:${fw};color:${c};line-height:${lh(lhv)}`
        : `left:${centred ? 0 : l}px;${centred ? "right:0;text-align:center;" : ""}top:${t}px;font-size:${fs}px;font-weight:${fw};color:${c};line-height:${lh(lhv)};${w && !centred ? `width:${w}px` : "white-space:nowrap"}`;
      el.innerHTML = (raster ? `<img class="raster" src="${A(raster)}" alt="">` : "") + `<div class="deco">${deco}</div><p class="label" style="${labStyle}">${html || name}</p>`;
      cloud.appendChild(el);
      const r = size / 2;
      return {
        el, deco: el.querySelector(".deco"), name, row, i: idx, r, z: idx + 1, D, k: size / D, close: closeOf(d),
        color: c === W ? bg : c,
        hx: x + r, hy: y + r, ox: 0, nextOx: 0, oxAt: 0,
        x: x + r, y: y + r, vx: 0, vy: 0, s: 1, vs: 0, w: 0, vw: 0, ix: 0, iy: 0, vix: 0, viy: 0,
        travel: false, delay: 0,
        phase1: Math.random() * 6.28, phase2: Math.random() * 6.28, phase3: Math.random() * 6.28,
        freq1: 0.35 + Math.random() * 0.3, freq2: 0.3 + Math.random() * 0.3, freq3: 0.4 + Math.random() * 0.3,
        amp: (3 + (1 - Math.min(1, (D - 120) / 140)) * 4) * (mobile ? 0.6 : 1),
      };
    }
    const bubbles = list.map(makeBubble);
    const restGap = bubbles.map((a) => bubbles.map((b) => Math.hypot(a.hx - b.hx, a.hy - b.hy) - a.r - b.r));

    /* scale the design-size tray to its column */
    let zoom = 1;
    function doFit() {
      const avail = root.querySelector(".cloud-box").clientWidth;
      zoom = avail / CW;
      cloud.style.transform = `scale(${zoom})`;
      fit.style.height = CH * zoom + "px";
    }
    addEventListener("resize", doFit);
    doFit();

    /* carousel */
    let pos = 0;
    const STAGGER = 0.2, ROW_LAG = 0.06;
    function offsetFor(b, p) {
      const c = Math.min(PAGES, Math.max(0, p));
      return -rows[b.row].max * c / PAGES - (p - c) * 160 - b.close * Math.min(1, c);
    }
    function setPos(p, wave, dir = 0) {
      pos = p;
      const now = performance.now() / 1000;
      for (const b of bubbles) {
        const off = offsetFor(b, p);
        if (off === b.nextOx) continue;
        let delay = 0;
        if (wave) {
          const sx = (b.hx + b.ox) / CW;
          delay = (dir > 0 ? sx : 1 - sx) * STAGGER + ROW_ORDER.indexOf(b.row) * ROW_LAG;
          delay = Math.max(0, Math.min(STAGGER + 0.15, delay));
        }
        b.nextOx = off; b.oxAt = now + delay;
      }
      const cp = Math.min(PAGES, Math.max(0, p));
      if (prevBtn) prevBtn.setAttribute("aria-disabled", String(cp <= 0.001));
      if (nextBtn) nextBtn.setAttribute("aria-disabled", String(cp >= PAGES - 0.001));
      if (thumb) thumb.style.transform = `translateX(${(cp / PAGES) * 52}px)`;
    }
    function go(dir) {
      const target = Math.min(PAGES, Math.max(0, Math.round(pos) + dir));
      if (target === pos) { for (const b of bubbles) if (Math.abs(b.hx + b.ox - CW / 2) < CW) b.vx -= dir * 260 * (0.6 + Math.random() * 0.5); return; }
      setHovered(null); pressed = null;
      setPos(target, true, dir);
    }
    const nudge = (btn) => { btn.classList.remove("nudge"); void btn.offsetWidth; btn.classList.add("nudge"); };
    if (prevBtn) prevBtn.addEventListener("click", () => { nudge(prevBtn); go(-1); });
    if (nextBtn) nextBtn.addEventListener("click", () => { nudge(nextBtn); go(1); });
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    });

    /* pointer */
    let pointer = null, hovered = null, pressed = null, drag = null, sliding = false, touch = false;
    const toCloud = (e) => { const rc = cloud.getBoundingClientRect(); return { x: (e.clientX - rc.left) / zoom, y: (e.clientY - rc.top) / zoom }; };
    function hitTest(p) {
      if (sliding || (drag && drag.moved)) return null;
      if (p.x < 0 || p.y < 0 || p.x > CW || p.y > CH) return null;
      if (hovered && Math.hypot(p.x - hovered.x, p.y - hovered.y) < hovered.r * hovered.s) return hovered;
      let best = null, bestZ = -1;
      for (const b of bubbles) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * b.s && b.z > bestZ) { best = b; bestZ = b.z; }
      return best;
    }
    function setHovered(b) {
      if (b === hovered) return;
      if (b) b.vw += 1.6;
      hovered = b;
      cloud.classList.toggle("is-pointer", !!b);
    }
    cloud.addEventListener("pointermove", (e) => {
      touch = e.pointerType !== "mouse";
      pointer = toCloud(e);
      if (drag) {
        const dx = pointer.x - drag.x0;
        if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; setHovered(null); pressed = null; cloud.classList.add("is-drag"); cloud.setPointerCapture(e.pointerId); }
        if (drag.moved) {
          const now = performance.now();
          let p = drag.pos0 - dx * drag.perPx;
          if (p < 0) p *= 0.35; else if (p > PAGES) p = PAGES + (p - PAGES) * 0.35;
          drag.v = 0.8 * drag.v + 0.2 * ((p - pos) / Math.max(1, now - drag.lastT));
          drag.lastT = now;
          setPos(p, false);
          return;
        }
      }
      if (!touch) setHovered(hitTest(pointer));
    });
    cloud.addEventListener("pointerleave", () => { if (drag && drag.moved) return; pointer = null; pressed = null; setHovered(null); });
    cloud.addEventListener("pointerdown", (e) => {
      touch = e.pointerType !== "mouse";
      pointer = toCloud(e);
      const hit = hitTest(pointer);
      if (!touch) setHovered(hit);
      pressed = hit;
      const row = dragRow(hit ? hit.row : pointer.y < CH * 0.3 ? "form" : pointer.y < CH * 0.65 ? "goal" : "sub");
      drag = { x0: pointer.x, pos0: Math.min(PAGES, Math.max(0, pos)), perPx: PAGES / rows[row].max, lastT: performance.now(), v: 0, moved: false };
    });
    addEventListener("pointerup", () => {
      if (!drag) return;
      if (drag.moved) {
        const flick = drag.v * 220;
        let target = pos + Math.max(-0.6, Math.min(0.6, flick));
        target = mobile ? Math.min(PAGES, Math.max(0, target)) : Math.min(PAGES, Math.max(0, Math.round(target)));
        setPos(target, false);
        cloud.classList.remove("is-drag");
        sliding = true;
      } else if (pressed) activate(pressed);
      drag = null; pressed = null;
    });
    cloud.addEventListener("click", (e) => e.preventDefault());
    let wheelTimer = 0;
    cloud.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      setHovered(null);
      let p = Math.min(PAGES, Math.max(0, pos)) + e.deltaX / zoom * (PAGES / rows[dragRow("goal")].max);
      if (p < 0) p *= 0.35; else if (p > PAGES) p = PAGES + (p - PAGES) * 0.35;
      setPos(p, false);
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => { setPos(mobile ? Math.min(PAGES, Math.max(0, pos)) : Math.min(PAGES, Math.max(0, Math.round(pos))), false); sliding = true; }, 140);
    }, { passive: false });
    bubbles.forEach((b) => {
      b.el.addEventListener("focus", () => {
        const cx = b.hx + b.nextOx;
        if ((cx - b.r < PAD || cx + b.r > CW - PAD) && rows[b.row].max > 0) {
          const want = ((b.hx - b.close - CW / 2) / rows[b.row].max) * PAGES;
          setPos(Math.min(PAGES, Math.max(0, mobile ? want : Math.round(want))), true, Math.sign(want - pos));
        }
        setHovered(b);
      });
      b.el.addEventListener("blur", () => setHovered(null));
      b.el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); activate(b); } });
    });

    function activate(b) {
      b.vw -= 2.2; b.vs += 3;
      const ring = document.createElement("div");
      const d = b.r * 2 * b.s;
      ring.className = "ripple";
      Object.assign(ring.style, { width: d + "px", height: d + "px", left: b.x - d / 2 + "px", top: b.y - d / 2 + "px", color: b.color, zIndex: 200 });
      cloud.appendChild(ring);
      ring.addEventListener("animationend", () => ring.remove());
      const href = b.el.getAttribute("href");
      setTimeout(() => { location.href = href; }, 320);
    }

    /* entrance */
    let started = false, t0 = 0, running = false;
    function startEntrance() {
      t0 = performance.now() / 1000;
      started = true;
      for (const b of bubbles) {
        b.s = 0; b.vs = 0; b.y = b.hy + 36; b.x = b.hx + b.ox; b.vx = b.vy = 0;
        b.delay = ROW_ORDER.indexOf(b.row) * 0.16 + Math.max(0, (b.hx + b.ox) / CW) * 0.55 + Math.random() * 0.06;
      }
    }
    for (const b of bubbles) { b.s = 0; }

    let last = performance.now() / 1000;
    function frame(nowMs) {
      if (!running) return;
      const now = nowMs / 1000;
      const dt = Math.min(1 / 30, now - last);
      last = now;
      const t = now - t0;
      const dragging = drag && drag.moved;
      for (const b of bubbles) {
        if (now >= b.oxAt) b.ox = b.nextOx;
        let tx = b.hx + b.ox, ty = b.hy, ts = 1;
        tx += Math.sin(now * b.freq1 + b.phase1) * b.amp;
        ty += Math.cos(now * b.freq2 + b.phase2) * b.amp;
        ts += Math.sin(now * b.freq3 + b.phase3) * 0.012;
        let itx = 0, ity = 0;
        if (hovered) {
          if (b === hovered) {
            const d = b.r * 2;
            ts = Math.max(d * 1.18, d + (mobile ? 24 : 56)) / d;
            if (pressed === b) ts *= 0.93;
            if (pointer) {
              const ux = (pointer.x - b.x) / b.r, uy = (pointer.y - b.y) / b.r;
              tx += (pointer.x - b.hx - b.ox) * 0.12; ty += (pointer.y - b.hy) * 0.12;
              itx = ux * 10; ity = uy * 10;
            }
          } else {
            const dist = Math.hypot(b.x - hovered.x, b.y - hovered.y);
            ts = 1 - 0.16 * Math.exp(-dist / 420);
          }
        } else if (pressed === b && touch) ts = 0.93;
        if (!started || t < b.delay) ts = 0;
        b.tx = tx; b.ty = ty; b.ts = ts; b.itx = itx; b.ity = ity;
        b.travel = Math.abs(b.tx - b.x) > 30 || b.ox !== b.nextOx;
      }
      for (const b of bubbles) {
        const [k, c] = dragging ? [DRAG_K, DRAG_C] : b.travel ? [SLIDE_K, SLIDE_C] : [POS_K, POS_C];
        b.vx += (k * (b.tx - b.x) - c * b.vx) * dt;
        b.vy += (POS_K * (b.ty - b.y) - POS_C * b.vy) * dt;
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.vs += (SC_K * (b.ts - b.s) - SC_C * b.vs) * dt;
        b.s = Math.max(0, b.s + b.vs * dt);
        b.vw += (-WB_K * b.w - WB_C * b.vw) * dt;
        b.w += b.vw * dt;
        b.vix += (IN_K * (b.itx - b.ix) - IN_C * b.vix) * dt;
        b.viy += (IN_K * (b.ity - b.iy) - IN_C * b.viy) * dt;
        b.ix += b.vix * dt; b.iy += b.viy * dt;
      }
      const live = bubbles.filter((b) => b.s > 0.05 && b.x + b.r > -300 && b.x - b.r < CW + 300);
      const GAP = mobile ? 4 : 8, MARGIN = mobile ? 6 : 20;
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < live.length; i++) {
          const a = live[i];
          for (let j = i + 1; j < live.length; j++) {
            const b = live[j];
            const same = a.row === b.row;
            if (same && !hovered) continue;
            const want = a.r * a.s + b.r * b.s + (same ? Math.min(restGap[a.i][b.i], GAP) : GAP);
            let dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.01;
            const over = want - dist;
            if (over <= 0) continue;
            dx /= dist; dy /= dist;
            const ma = a === hovered ? 1e6 : a.r * a.r, mb = b === hovered ? 1e6 : b.r * b.r;
            const ka = mb / (ma + mb), kb = ma / (ma + mb);
            const soft = hovered === a || hovered === b ? 1 : 0.5;
            a.x -= dx * over * ka * soft; a.y -= dy * over * ka * soft;
            b.x += dx * over * kb * soft; b.y += dy * over * kb * soft;
          }
        }
        for (const b of live) { const rr = b.r * b.s; b.y = Math.min(CH + MARGIN - rr, Math.max(-MARGIN + rr, b.y)); }
      }
      if (hovered) {
        const b = hovered, rr = b.r * b.s, home = b.hx + b.ox;
        if (home - b.r >= 0 && home + b.r <= CW) b.x = Math.min(CW - rr - 10, Math.max(rr + 10, b.x));
        b.y = Math.min(CH - rr - 10, Math.max(rr + 10, b.y));
      }
      if (sliding && !bubbles.some((b) => b.travel || Math.abs(b.vx) > 60)) {
        sliding = false;
        if (pointer && !touch) setHovered(hitTest(pointer));
      }
      for (const b of bubbles) {
        const visible = b.x + b.r * 1.5 > -60 && b.x - b.r * 1.5 < CW + 60;
        if (!visible) { if (b.shown !== false) { b.el.style.visibility = "hidden"; b.shown = false; } continue; }
        if (b.shown !== true) { b.el.style.visibility = ""; b.shown = true; }
        const st = Math.min(0.05, Math.abs(b.vx) / 60000);
        const sx = b.s * b.k * (1 + b.w * 0.06 + st), sy = b.s * b.k * (1 - b.w * 0.06 - st * 0.6);
        b.el.style.transform = `translate(${(b.x - b.D / 2).toFixed(2)}px, ${(b.y - b.D / 2).toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        b.el.style.zIndex = b === hovered ? 100 : b.z;
        if (Math.abs(b.ix) > 0.05 || Math.abs(b.iy) > 0.05 || b.innerOn) {
          b.deco.style.transform = `translate(${b.ix.toFixed(2)}px, ${b.iy.toFixed(2)}px)`;
          b.innerOn = Math.abs(b.ix) > 0.05 || Math.abs(b.iy) > 0.05;
        }
      }
      requestAnimationFrame(frame);
    }
    setPos(0, false);
    // run the physics only while the tray is on screen; the entrance plays the first time it shows
    new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        if (!started && en.intersectionRatio >= 0.25) startEntrance();
        if (!running) { running = true; last = performance.now() / 1000; requestAnimationFrame(frame); }
      } else running = false;
    }, { threshold: [0, 0.25] }).observe(cloud);
  }

  document.querySelectorAll("[data-bubbles]").forEach((el) => init(el, el.dataset.bubbles));
})();
