document.querySelectorAll(".diagram").forEach((root) => {
  const svg = root.querySelector("svg"),
    next = root.querySelector(".next"),
    play = root.querySelector(".play"),
    trail = root.querySelector(".trail");
  const human = root.id === "gedachtenlus",
    agent = root.id === "agentlus";
  const words = [
    "Trein",
    "Fiets",
    "Regen",
    "Auto",
    "Omleiding",
    "Brug",
    "Omfietsen",
    "Eerder weg",
  ];
  const notes = [
    "Mijn trein gaat",
    "Ik pak de fiets.",
    "Gaat het regenen?",
    "Dan maar de auto?",
    "Laatst moest ik",
    "Is de brug open?",
    "Misschien moet",
    "Dan ga ik wat",
  ];
  const ends = [
    "om 08.10.",
    "",
    "",
    "",
    "omrijden.",
    "",
    "ik omfietsen.",
    "eerder weg.",
  ];
  const steps = agent
    ? [
        [
          "Opdracht",
          "Haal de trein",
          "van 08.10",
          "Voorstel",
          "Controleer",
          "de brug",
          "Brug dicht · 5 min extra",
        ],
        [
          "Context +",
          "Brug dicht",
          "+5 minuten",
          "Voorstel",
          "Zoek een",
          "omweg",
          "Omweg · 20 min fietsen",
        ],
        [
          "Context +",
          "20 min rit",
          "10 min marge",
          "Antwoord",
          "Vertrek om",
          "07.40",
          "Doel bereikt",
        ],
      ]
    : [
        "Vertrek",
        "Vertrek om",
        "Vertrek om 07",
        "Vertrek om 07.",
        "Vertrek om 07.45",
      ].map((t, k) => [
        "Vraag",
        "Wanneer",
        "vertrekken?",
        k === 4 ? "Antwoord" : "Uitvoer",
        k ? "Vertrek om" : t,
        t.slice(11),
        "",
      ]);
  const last = human ? words.length - 2 : steps.length - 1;
  let i = human || agent ? 0 : last,
    timer = null,
    stopped = false;
  function draw() {
    const w = Math.round(svg.getBoundingClientRect().width);
    if (!w) return;
    const small = w < 590,
      mid = w / 2,
      y = small ? 112 : 123,
      r = Math.min(100, w * 0.127),
      l = mid - r,
      h = mid + r,
      box = Math.min(182, w * 0.272),
      x = box / 2 + 2,
      z = w - x,
      base = y + 103;
    svg.setAttribute("height", base + (agent ? 55 : 28));
    const label = (x, y, t, c = "") =>
      '<text x="' + x + '" y="' + y + '" class="' + c + '">' + t + "</text>";
    const line = (d, col, width = 1.6, extra = "") =>
      '<path d="' +
      d +
      '" stroke="' +
      col +
      '" fill="none" stroke-width="' +
      width +
      '" stroke-linecap="round" ' +
      extra +
      "/>";
    const a = "var(--a)",
      b = "var(--b)";
    let s =
      "<defs>" +
      ["a", "b"]
        .map(
          (id) =>
            '<marker id="pijl-' +
            root.id +
            "-" +
            id +
            '" orient="auto" markerUnits="userSpaceOnUse" refX="8" refY="5" markerWidth="10" markerHeight="10"><path d="M1 1L8 5 1 9" stroke="var(--' +
            id +
            ')" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none"/></marker>',
        )
        .join("") +
      "</defs>";
    s += label(
      mid,
      25,
      agent ? "Taalmodel · aanroep " + (i + 1) : "Neuraal netwerk",
      "mini",
    );
    const layers = [3, 5, 7, 5, 3].map((n, j) =>
      Array.from({ length: n }, (_, k) => [
        l + (2 * r * j) / 4,
        y + (k - (n - 1) / 2) * (small ? 18 : 21),
      ]),
    );
    const rad = small ? 4 : 5.7;
    for (let j = 1; j < 5; j++)
      for (const p of layers[j - 1])
        for (const q of layers[j])
          s += line("M" + p + " L" + q, a, 0.9, 'opacity=".24"');
    const picks = [
      [1, 1, 2, 3, 1],
      [1, 3, 5, 2, 1],
      [1, 2, 1, 1, 1],
      [1, 0, 3, 4, 1],
    ][i % 4];
    for (let j = 1; j < 5; j++)
      s += line(
        "M" + layers[j - 1][picks[j - 1]] + " L" + layers[j][picks[j]],
        a,
        2.4,
      );
    layers.forEach((g, j) =>
      g.forEach(([cx, cy], k) => {
        const on = picks[j] === k;
        if (on && timer)
          s +=
            '<circle class="spark" cx="' +
            cx +
            '" cy="' +
            cy +
            '" r="' +
            (rad + 4) +
            '" fill="color-mix(in srgb,var(--a) 25%,transparent)" style="animation-delay:' +
            j * 0.2 +
            's"/>';
        s +=
          '<circle cx="' +
          cx +
          '" cy="' +
          cy +
          '" r="' +
          rad +
          '" fill="' +
          (on ? a : "var(--paper)") +
          '" stroke="' +
          a +
          '" stroke-width="1.5"/>';
      }),
    );
    const arrow = (d, id) =>
      line(
        d,
        "var(--" + id + ")",
        1.8,
        'marker-end="url(#pijl-' + root.id + "-" + id + ')"',
      );
    s +=
      arrow("M" + (box + 6) + " " + y + " H" + (l - rad - 5), "a") +
      arrow("M" + (h + rad + 5) + " " + y + " H" + (w - box - 6), "a");
    if (human) {
      for (const [cx, k] of [
        [x, i],
        [z, i + 1],
      ]) {
        const top = y - 38;
        s +=
          '<rect x="' +
          (cx - box / 2) +
          '" y="' +
          top +
          '" width="' +
          box +
          '" height="76" rx="14" fill="color-mix(in srgb,var(--a) 9%,var(--paper))"/>';
        s += label(cx, y - 13, "Gedachte " + (k + 1), "mini");
        if (small) s += label(cx, y + 13, words[k], "short");
        else
          s +=
            label(cx, y + (ends[k] ? 7 : 13), notes[k]) +
            label(cx, y + 25, ends[k]);
      }
    } else {
      const row = steps[i];
      for (const [cx, k] of [
        [x, 0],
        [z, 3],
      ]) {
        s +=
          '<rect x="' +
          (cx - box / 2) +
          '" y="' +
          (y - 40) +
          '" width="' +
          box +
          '" height="80" rx="14" fill="color-mix(in srgb,var(--a) 9%,var(--paper))"/>';
        s +=
          label(cx, y - 17, row[k], "mini") +
          label(cx, y + 5, row[k + 1], small ? "short" : "") +
          label(cx, y + 23, row[k + 2], small ? "short" : "");
      }
    }
    const path =
      "M" +
      z +
      " " +
      (y + 45) +
      " V" +
      (base - 22) +
      " q0 22 -22 22 H" +
      (x + 22) +
      " q-22 0 -22 -22 V" +
      (y + 45);
    if (human || (agent && i < last && !stopped)) {
      s += arrow(path, "b");
      if (human) {
        s += label(mid, base - 10, "Terug als invoer", "return");
      } else {
        const rw = Math.min(w - 104, 242);
        s +=
          '<rect x="' +
          (mid - rw / 2) +
          '" y="' +
          (base - 25) +
          '" width="' +
          rw +
          '" height="52" rx="12" fill="var(--paper)" stroke="var(--b)"/>';
        s +=
          label(mid, base - 5, "Harnas vraagt route op", "return") +
          label(mid, base + 15, steps[i][6], small ? "short" : "");
      }
      if (timer && !matchMedia("(prefers-reduced-motion: reduce)").matches)
        s +=
          '<circle r="4" fill="var(--b)"><animateMotion dur="2.8s" begin="indefinite" fill="freeze" path="' +
          path +
          '"/></circle>';
    } else {
      s += label(
        mid,
        base + 1,
        stopped
          ? "■ Agent gestopt"
          : i === last
            ? agent
              ? "■ Taak afgerond"
              : "■ Antwoord klaar · einde aanroep"
            : "↻ Volgend stukje van hetzelfde antwoord",
        "return",
      );
    }
    svg.innerHTML = s;
    svg.querySelector("animateMotion")?.beginElement();
    if (human) {
      trail.innerHTML = words
        .map(
          (word, j) =>
            '<span class="' +
            (j === i + 1 ? "here" : j > i + 1 ? "future" : "") +
            '">' +
            word +
            "</span>",
        )
        .join('<span aria-hidden="true">→</span>');
    } else {
      trail.textContent = agent
        ? stopped
          ? "Geen nieuwe modelaanroep"
          : i === last
            ? "08.10 − 20 min fietsen − 10 min speling = 07.40"
            : "Resultaat terug naar aanroep " + (i + 2)
        : "08.10 − 15 min fietsen − 10 min speling = 07.45";
    }
    next.textContent =
      i === last || stopped
        ? "Vanaf het begin"
        : human
          ? "Volgende gedachte →"
          : agent
            ? "Volgende aanroep →"
            : "Volgend stukje →";
    play.textContent = timer
      ? "Pauzeren"
      : agent || human
        ? "Afspelen"
        : "Bouw antwoord op";
    if (agent) root.querySelector(".stop").disabled = stopped || i === last;
  }
  function pause() {
    clearInterval(timer);
    timer = null;
  }
  function step() {
    i = stopped || i === last ? 0 : i + 1;
    stopped = false;
    if (i === last) pause();
    draw();
  }
  next.onclick = () => {
    pause();
    step();
  };
  play.onclick = () => {
    if (timer) pause();
    else {
      if (i === last || stopped) i = 0;
      stopped = false;
      timer = setInterval(step, agent || human ? 2900 : 850);
    }
    draw();
  };
  if (agent)
    root.querySelector(".stop").onclick = () => {
      pause();
      stopped = true;
      draw();
    };
  draw();
  let width = root.clientWidth;
  new ResizeObserver(() => {
    if (root.clientWidth !== width) {
      width = root.clientWidth;
      draw();
    }
  }).observe(root);
});
