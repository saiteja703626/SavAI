/* =====================================================
   chats.js — what happens when you click a "Recent chat"

   Every fake chat in the sidebar has a data-scene attribute:
     court      -> The Court of Bad Decisions
     graveyard  -> The Chat Graveyard
     department -> The Department of Deleted Conversations
     cursed     -> The Cursed Chat
     mimic      -> The Chat Mimic

   Skip button / Esc ends a scene early.
   prefers-reduced-motion gets a plain text card instead.
===================================================== */

(function () {
  "use strict";

  const stage = document.getElementById("fx-stage");
  const sceneEl = document.getElementById("fx-scene");
  const skipBtn = document.getElementById("fx-skip");
  if (!stage || !sceneEl || !skipBtn) return;

  /* ---------- helpers ---------- */
  const ABORT = {};
  let busy = false, aborted = false, release = null, lastFocus = null, cleanup = [];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const clean = (s) => s.replace(/\s+/g, " ").trim();
  const $ = (sel) => sceneEl.querySelector(sel);
  const add = (...c) => stage.classList.add(...c);
  const del = (...c) => stage.classList.remove(...c);

  const sleep = (ms) => new Promise((res, rej) => setTimeout(() => (aborted ? rej(ABORT) : res()), ms));

  function restart(c) { del(c); void stage.offsetWidth; add(c); }
  const shake = () => restart("shake");

  function typed(el, text, speed) {
    return new Promise((res) => {
      let i = 0;
      el.textContent = "";
      const t = setInterval(() => {
        if (aborted || i >= text.length) {
          clearInterval(t);
          if (!aborted) el.textContent = text;
          res();
          return;
        }
        el.textContent += text[i++];
      }, speed);
    });
  }

  async function say(text, speed) {
    const b = $(".fx-bubble");
    b.classList.add("on");
    await typed(b, text, speed || 26);
    if (aborted) throw ABORT;
  }

  function hush() {
    const b = $(".fx-bubble");
    if (b) b.classList.remove("on");
  }

  /* ---------- shared drawings ---------- */
  const SKULL = `
    <ellipse cx="110" cy="70" rx="32" ry="36" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.5"/>
    <path d="M88 98 Q110 122 132 98 L128 112 Q110 126 92 112 Z" fill="#f3f4f6" stroke="#9ca3af" stroke-width="1.5"/>
    <ellipse cx="98" cy="66" rx="9" ry="10" fill="#0a0a0a"/><ellipse cx="122" cy="66" rx="9" ry="10" fill="#0a0a0a"/>
    <circle cx="98" cy="67" r="2.6" fill="#f97316"/><circle cx="122" cy="67" r="2.6" fill="#f97316"/>
    <path d="M110 80 l-4 9 h8 z" fill="#0a0a0a"/>
    <path d="M94 102 H126 M100 98 V108 M106 98 V108 M114 98 V108 M120 98 V108" stroke="#6b7280" stroke-width="1.5"/>`;

  const RIBS =
    `<rect x="106" y="116" width="8" height="170" rx="4" fill="#e5e7eb"/>` +
    [0, 1, 2, 3, 4].map((i) =>
      `<path d="M110 ${132 + i * 22} Q70 ${134 + i * 22} ${68 + i * 3} ${156 + i * 22} M110 ${132 + i * 22} Q150 ${134 + i * 22} ${152 - i * 3} ${156 + i * 22}" stroke="#e5e7eb" stroke-width="6" fill="none" stroke-linecap="round"/>`
    ).join("");

  /* =====================================================
     SCENE: THE CHAT GRAVEYARD
  ===================================================== */
  const REAPER = `<svg class="gy-reaper-svg" viewBox="0 0 200 320" aria-hidden="true">
    <defs><linearGradient id="gy-cloak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d1d2a"/><stop offset="1" stop-color="#050507"/></linearGradient></defs>
    <path d="M100 28 Q46 40 38 132 L12 302 H188 L162 132 Q154 40 100 28 Z" fill="url(#gy-cloak)" stroke="#2b2b3a" stroke-width="2"/>
    <path d="M66 72 Q100 14 134 72 Q138 124 100 134 Q62 124 66 72 Z" fill="#050507"/>
    <ellipse cx="100" cy="84" rx="22" ry="25" fill="#e8e6df"/>
    <ellipse cx="91" cy="80" rx="6" ry="7.5" fill="#0a0a0a"/><ellipse cx="109" cy="80" rx="6" ry="7.5" fill="#0a0a0a"/>
    <circle class="gy-eye" cx="91" cy="81" r="2.6" fill="#f97316"/><circle class="gy-eye" cx="109" cy="81" r="2.6" fill="#f97316"/>
    <path d="M100 90 l-3 7 h6 z" fill="#0a0a0a"/>
    <rect x="88" y="101" width="24" height="9" rx="2" fill="#f1efe8"/>
    <path d="M92 101 V110 M96 101 V110 M100 101 V110 M104 101 V110 M108 101 V110" stroke="#555" stroke-width="1"/>
    <path d="M54 140 Q36 172 52 200" stroke="#0b0b10" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="52" cy="203" r="6" fill="#e8e6df"/>
    <g class="gy-shovel">
      <path d="M150 138 Q172 154 156 192" stroke="#0b0b10" stroke-width="16" fill="none" stroke-linecap="round"/>
      <rect x="147" y="116" width="6" height="184" rx="3" fill="#8b5a2b"/>
      <path d="M134 296 H166 L160 320 H140 Z" fill="#9ca3af" stroke="#4b5563" stroke-width="2"/>
      <circle cx="153" cy="194" r="6.5" fill="#e8e6df"/>
    </g></svg>`;

  const EPITAPHS = [
    [/rich/i, "Here lies the dream of getting rich overnight. Died broke, as predicted."],
    [/ex /i, "Here lies a hopeful question. Cause of death: the answer."],
    [/genius/i, "Here lies a plan to become a genius. Never studied. Never will."],
    [/single/i, "Here lies a sad question. The tombstone has more matches than you."],
    [/monday/i, "Here lies a plan to survive Monday. It did not."]
  ];
  const epitaphFor = (t) => (EPITAPHS.find(([re]) => re.test(t)) || [0, "Here lies a chat that never existed. Gone, but not forgotten. (Forgotten.)"])[1];

  /* =====================================================
     SCENE: DEPARTMENT OF DELETED CONVERSATIONS
  ===================================================== */
  const CLERK = `<svg viewBox="0 0 220 300" aria-hidden="true">
    ${RIBS}
    <path d="M58 120 Q110 108 162 120" stroke="#e5e7eb" stroke-width="9" fill="none" stroke-linecap="round"/>
    <path d="M58 120 Q44 160 48 214" stroke="#e5e7eb" stroke-width="8" fill="none" stroke-linecap="round"/>
    ${SKULL}
    <path d="M74 54 Q110 32 146 54 L152 64 Q110 52 68 64 Z" fill="#15803d" stroke="#14532d" stroke-width="1.5"/>
    <circle cx="98" cy="66" r="14" fill="none" stroke="#111" stroke-width="2"/><circle cx="122" cy="66" r="14" fill="none" stroke="#111" stroke-width="2"/>
    <path d="M112 66 H108" stroke="#111" stroke-width="2"/>
    <path d="M110 118 L92 108 V128 Z M110 118 L128 108 V128 Z" fill="#f97316"/><circle cx="110" cy="118" r="4" fill="#c2410c"/>
    <g class="dp-arm">
      <path d="M162 120 Q176 160 176 206" stroke="#e5e7eb" stroke-width="8" fill="none" stroke-linecap="round"/>
      <circle cx="176" cy="212" r="7" fill="#e5e7eb"/>
      <rect x="168" y="208" width="16" height="26" rx="4" fill="#7c2d12"/>
      <rect x="160" y="232" width="32" height="12" rx="3" fill="#1c1917"/>
    </g></svg>`;

  /* =====================================================
     SCENE: CURSED CHAT
  ===================================================== */
  function faceSvg() {
    let stitches = "";
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = (1 - t) * (1 - t) * 80 + 2 * (1 - t) * t * 150 + t * t * 220;
      const y = (1 - t) * (1 - t) * 262 + 2 * (1 - t) * t * 340 + t * t * 262;
      stitches += `<path d="M${x.toFixed(1)} ${(y - 9).toFixed(1)} V${(y + 9).toFixed(1)}" stroke="#e5e7eb" stroke-width="2.5"/>`;
    }
    return `<svg viewBox="0 0 300 380" aria-hidden="true">
      <path d="M90 40 Q60 120 70 250 M110 30 Q92 120 96 200 M190 30 Q208 120 204 200 M210 40 Q240 120 230 250" stroke="#0a0a0a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M150 20 Q60 30 62 150 Q64 270 110 320 Q150 360 190 320 Q236 270 238 150 Q240 30 150 20 Z" fill="#cfcabd" stroke="#7c786c" stroke-width="2"/>
      <path d="M110 60 L122 86 L108 104 M200 70 L188 92" stroke="#8a8578" stroke-width="2" fill="none"/>
      <ellipse cx="112" cy="140" rx="30" ry="38" fill="#050505"/><ellipse cx="188" cy="140" rx="30" ry="38" fill="#050505"/>
      <circle class="cu-pupil" data-cx="112" data-cy="140" cx="112" cy="140" r="6" fill="#ff2a2a"/>
      <circle class="cu-pupil" data-cx="188" data-cy="140" cx="188" cy="140" r="6" fill="#ff2a2a"/>
      <path d="M144 206 q4 10 0 16 M156 206 q-4 10 0 16" stroke="#3a372f" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M80 262 Q150 340 220 262" stroke="#050505" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${stitches}
    </svg>`;
  }

  function trackEyes() {
    const svg = $(".cu-face svg");
    const pupils = sceneEl.querySelectorAll(".cu-pupil");
    const onMove = (e) => {
      const r = svg.getBoundingClientRect();
      const k = r.width / 300;
      pupils.forEach((p) => {
        const cx = r.left + Number(p.dataset.cx) * k;
        const cy = r.top + Number(p.dataset.cy) * k;
        const dx = e.clientX - cx, dy = e.clientY - cy;
        const d = Math.hypot(dx, dy) || 1;
        const m = Math.min(14, d / 12);
        p.setAttribute("transform", `translate(${(dx / d) * m} ${(dy / d) * m})`);
      });
    };
    document.addEventListener("mousemove", onMove);
    cleanup.push(() => document.removeEventListener("mousemove", onMove));
  }

  /* =====================================================
     SCENE: COURT OF BAD DECISIONS
  ===================================================== */
  const JUDGE = `<svg viewBox="0 0 220 300" aria-hidden="true">
    <path d="M60 112 Q110 100 160 112 L196 298 H24 Z" fill="#111118" stroke="#2b2b3a" stroke-width="2"/>
    <path d="M96 108 L110 150 L124 108 Z" fill="#f8fafc"/>
    <g fill="#e5e7eb" stroke="#9ca3af" stroke-width="1.5">
      <ellipse cx="72" cy="66" rx="14" ry="20"/><ellipse cx="68" cy="90" rx="13" ry="14"/><ellipse cx="72" cy="108" rx="11" ry="10"/>
      <ellipse cx="148" cy="66" rx="14" ry="20"/><ellipse cx="152" cy="90" rx="13" ry="14"/><ellipse cx="148" cy="108" rx="11" ry="10"/>
    </g>
    ${SKULL}
    <g fill="#e5e7eb" stroke="#9ca3af" stroke-width="1.5">
      <ellipse cx="110" cy="40" rx="40" ry="20"/><ellipse cx="82" cy="46" rx="14" ry="12"/><ellipse cx="138" cy="46" rx="14" ry="12"/>
    </g>
    <path d="M58 118 Q40 170 50 220" stroke="#111118" stroke-width="22" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="226" r="8" fill="#e5e7eb"/>
    <g class="ct-arm">
      <path d="M162 118 Q182 160 176 206" stroke="#111118" stroke-width="22" fill="none" stroke-linecap="round"/>
      <circle cx="176" cy="212" r="8" fill="#e5e7eb"/>
      <rect x="173" y="212" width="6" height="40" rx="3" fill="#8b5a2b"/>
      <rect x="160" y="246" width="32" height="16" rx="3" fill="#7c2d12"/>
    </g></svg>`;

  const GRASS = Array.from({ length: 70 }, (_, i) =>
    `<i style="left:${(i / 70) * 100 + Math.random() * 1.2}%;height:${28 + Math.random() * 46}px;animation-delay:${(Math.random() * 1.6).toFixed(2)}s"></i>`
  ).join("");

  /* =====================================================
     SCENE: CHAT MIMIC
  ===================================================== */
  function teeth(up) {
    let d = up ? "M0 0 " : "M0 12 ";
    const n = 14, w = 100 / n;
    for (let i = 0; i < n; i++) {
      d += `L${(i * w + w / 2).toFixed(2)} ${up ? 12 : 0} L${((i + 1) * w).toFixed(2)} ${up ? 0 : 12} `;
    }
    d += up ? "Z" : "Z";
    return `<svg class="mm-teeth ${up ? "top" : "bottom"}" viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="#f8fafc" stroke="#111" stroke-width="0.6"/></svg>`;
  }

  /* ---------- the five scenes ---------- */
  const SCENES = {
    graveyard: {
      lines: ["Looking for your old chats? Cute. They died the moment you closed the tab."],
      html: ({ title, titles }) => `
        <div class="gy-moon"></div>
        <div class="gy-fog f1"></div><div class="gy-fog f2"></div>
        <div class="gy-ground">
          <div class="gy-stones">
            ${titles.map((t) => `
              <div class="gy-stone${t === title ? " sel" : ""}">
                <div class="gy-rip">R.I.P.</div>
                <div class="gy-name">${esc(t)}</div>
                <div class="gy-epi">${t === title ? esc(epitaphFor(t)) : ""}</div>
                <svg class="gy-fissure" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0 L44 30 L58 52 L40 84 L56 110 L46 160"/></svg>
              </div>`).join("")}
          </div>
        </div>
        <div class="gy-reaper">${REAPER}</div>
        <div class="fx-bubble gy-bubble" aria-live="polite"></div>`,
      async run() {
        add("gy-up"); await sleep(1700);
        add("gy-in"); await sleep(2000);
        add("gy-dig");
        await say("Looking for your old chats? Cute. They died the moment you closed the tab.");
        await sleep(1800);
        hush(); del("gy-dig");
        add("gy-crack"); await sleep(700); shake(); await sleep(900);
        add("gy-open"); await sleep(1500);
        await say("See? Dead. But hey, nice epitaph.");
        await sleep(2800);
      }
    },

    department: {
      lines: ["Your request has been forwarded to absolutely nobody. Estimated response time: eternity.", "Status: REJECTED"],
      html: ({ title }) => `
        <div class="dp-light"></div>
        <div class="dp-sign">DEPARTMENT OF<br>DELETED CONVERSATIONS</div>
        <div class="dp-clerk">${CLERK}</div>
        <div class="dp-counter"></div>
        <div class="dp-paper">
          <b>FORM 404-B</b>
          <span>REQUEST TO RETRIEVE DELETED CHAT</span>
          <u>Re: ${esc(title)}</u>
          <em>Status: pending…</em>
          <div class="dp-stamp">REJECTED</div>
        </div>
        <div class="fx-bubble dp-bubble" aria-live="polite"></div>`,
      async run() {
        add("dp-in"); await sleep(1800);
        add("dp-showpaper"); await sleep(1500);
        add("dp-raise"); await sleep(1000);
        add("dp-slam"); await sleep(150); shake(); await sleep(900);
        await say("Your request has been forwarded to absolutely nobody. Estimated response time: eternity.");
        await sleep(1600);
        hush(); add("dp-slide"); await sleep(3000);
      }
    },

    cursed: {
      lines: ["You really thought SavAI remembered your conversations? It barely remembers why it exists.", "ERROR 666: MEMORY NOT FOUND"],
      html: ({ title }) => `
        <div class="cu-flash"></div>
        <div class="cu-title" data-text="${esc(title)}">${esc(title)}</div>
        <div class="cu-face">${faceSvg()}</div>
        <div class="cu-err">ERROR 666: MEMORY NOT FOUND</div>
        <div class="fx-bubble cu-bubble" aria-live="polite"></div>
        <div class="cu-noise"></div>`,
      async run() {
        trackEyes();
        add("cu-glitch"); await sleep(1900);
        add("cu-showface"); await sleep(1300);
        await say("You really thought SavAI remembered your conversations? It barely remembers why it exists.", 34);
        await sleep(1000);
        add("cu-showerr"); await sleep(3200);
      }
    },

    court: {
      skip: "Appeal ✕",
      lines: ["The defendant attempted to retrieve a conversation that never existed. Guilty of excessive optimism.", "Sentence: 30 seconds of touching grass."],
      html: ({ title }) => `
        <div class="ct-cols"><i></i><i></i></div>
        <div class="ct-scales">⚖️</div>
        <div class="ct-judge">${JUDGE}</div>
        <div class="ct-bench"></div>
        <div class="ct-card">
          <small>EXHIBIT A</small>
          <b>${esc(title)}</b>
          <div class="ct-guilty">GUILTY</div>
        </div>
        <div class="ct-sentence">
          <small>SENTENCE</small>
          <b>30 seconds of touching grass 🌱</b>
          <div class="ct-count"><i>30</i><span>seconds remaining</span></div>
        </div>
        <div class="ct-grass">${GRASS}</div>
        <div class="fx-bubble ct-bubble" aria-live="polite"></div>`,
      async run() {
        const slam = () => { restart("ct-slam"); setTimeout(() => { if (!aborted) shake(); }, 240); };
        add("ct-in"); await sleep(1800);
        slam(); await sleep(700); slam(); await sleep(900);
        add("ct-showcard"); await sleep(1500);
        await say("The defendant attempted to retrieve a conversation that never existed. Guilty of excessive optimism.");
        await sleep(900);
        slam(); add("ct-stamped"); await sleep(1500);
        hush(); add("ct-sent"); await sleep(1500);

        const num = $(".ct-count i");
        for (let n = 30; n >= 0; n--) {
          num.textContent = n;
          if (n > 0) await sleep(1000);
        }
        $(".ct-count span").textContent = "sentence served";
        await say("Sentence served. Go forth and make slightly better decisions.");
        await sleep(2400);
      }
    },

    mimic: {
      lines: ["HAHA. You clicked a fake chat. I knew you'd fall for it.", "⚠ Error: Failed to load conversation."],
      html: ({ title }) => `
        <div class="mm-wrap">
          <div class="mm-eyes"><i></i><i></i></div>
          <div class="mm-window">
            <div class="mm-head">🔥 ${esc(title)}</div>
            <div class="mm-body">
              <div class="mm-msg"></div><div class="mm-msg short"></div>
              <p class="mm-loading">Loading conversation…</p>
              <div class="mm-bar"><i></i></div>
            </div>
            ${teeth(true)}${teeth(false)}
            <div class="mm-tongue"></div>
          </div>
          <div class="mm-spit">⚠ Error: Failed to load conversation.<br>(MIMIC_ATE_YOUR_DATA)</div>
        </div>
        <div class="fx-bubble mm-bubble" aria-live="polite"></div>`,
      async run() {
        add("mm-in"); await sleep(1000);
        add("mm-load"); await sleep(1600);
        add("mm-turn"); await sleep(1300);
        add("mm-lunge");
        await say("HAHA. You clicked a fake chat. I knew you'd fall for it.", 24);
        await sleep(1000);
        hush(); add("mm-spitting"); await sleep(1700);
        add("mm-gone"); await sleep(2800);
      }
    }
  };

  /* ---------- player ---------- */
  function cardHtml(def, title) {
    return `<div class="fx-card"><h2>${esc(title)}</h2>${def.lines.map((l) => `<p>${esc(l)}</p>`).join("")}</div>`;
  }

  async function finish() {
    add("out");
    await new Promise((r) => setTimeout(r, 450));
    cleanup.forEach((f) => f());
    cleanup = [];
    sceneEl.innerHTML = "";
    stage.className = "fx-stage";
    stage.removeAttribute("data-scene");
    stage.setAttribute("aria-hidden", "true");
    busy = false;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  async function play(btn) {
    if (busy) return;
    const portal = document.getElementById("portal-stage");
    if (portal && portal.classList.contains("show")) return;
    if (typeof sidebarAnimating !== "undefined" && sidebarAnimating) return;

    const def = SCENES[btn.dataset.scene];
    if (!def) return;

    busy = true; aborted = false; release = null; lastFocus = btn;

    const title = clean(btn.textContent);
    const titles = [...document.querySelectorAll(".fake-chat-item")].map((b) => clean(b.textContent));

    stage.className = "fx-stage show";
    stage.dataset.scene = btn.dataset.scene;
    stage.setAttribute("aria-hidden", "false");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sceneEl.innerHTML = cardHtml(def, title);
      skipBtn.textContent = "Close ✕";
      add("on");
      skipBtn.focus();
      await new Promise((r) => { release = r; });
    } else {
      sceneEl.innerHTML = def.html({ title, titles });
      skipBtn.textContent = def.skip || "Skip ✕";
      skipBtn.focus();
      try {
        await sleep(40);
        add("on");
        await def.run();
      } catch (e) {
        if (e !== ABORT) console.error(e);
      }
    }
    await finish();
  }

  function skip() {
    if (!busy) return;
    aborted = true;
    if (release) release();
  }

  document.querySelectorAll(".fake-chat-item").forEach((b) => b.addEventListener("click", () => play(b)));
  skipBtn.addEventListener("click", skip);

  document.addEventListener("keydown", (e) => {
    if (!busy) return;
    if (e.key === "Escape") skip();
    else if (e.key === "Tab") { e.preventDefault(); skipBtn.focus(); }
  });
})();
