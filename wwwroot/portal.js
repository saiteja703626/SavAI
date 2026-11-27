/* =====================================================
   portal.js — "About me" portals

   Click the button: a sorcerer walks in from the left, raises
   both hands and opens three portals one after another:
     1. big, top-left      -> About SavAI
     2. small, middle-right -> Features
     3. small, bottom-middle -> Technologies
   Close with the ✕ on the big portal, Esc, or the dark backdrop.
===================================================== */

(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const button = $("about-button");
  const stage = $("portal-stage");
  const backdrop = $("portal-backdrop");
  const closeBtn = $("portal-close");

  if (!button || !stage) return;

  // Scatter little sparks around every portal rim
  const NS = "http://www.w3.org/2000/svg";
  stage.querySelectorAll(".spark-layer").forEach((layer) => {
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2 + Math.random() * 0.1;
      const r = 95 + Math.random() * 12;
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "spark");
      c.setAttribute("cx", (Math.cos(a) * r).toFixed(1));
      c.setAttribute("cy", (Math.sin(a) * r).toFixed(1));
      c.setAttribute("r", (0.8 + Math.random() * 1.8).toFixed(1));
      c.style.animationDelay = (Math.random() * 1.5).toFixed(2) + "s";
      layer.appendChild(c);
    }
  });

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const add = (...c) => stage.classList.add(...c);
  const remove = (...c) => stage.classList.remove(...c);

  let state = "closed";          // closed | opening | open | closing
  let lastFocus = null;

  async function open() {
    if (state !== "closed") return;
    state = "opening";
    lastFocus = document.activeElement;

    button.setAttribute("aria-expanded", "true");
    stage.setAttribute("aria-hidden", "false");

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      add("show", "dim", "here", "casting", "o1", "o2", "o3", "instant");
      state = "open";
      closeBtn.focus();
      return;
    }

    add("show", "dim");

    // 1. the sorcerer walks in from the left
    await wait(50);
    add("walking", "here");
    await wait(2300);
    remove("walking");

    // 2. both hands go up and the spell circles ignite
    add("casting");
    await wait(1100);

    // 3. big portal (top-left)
    add("o1");
    await wait(1600);

    // 4. right hand swings out: Features portal (middle-right)
    add("o2");
    await wait(1700);

    // 5. right hand points lower: Technologies portal (bottom-middle)
    add("o3");
    await wait(1700);

    state = "open";
    closeBtn.focus();
  }

  async function close() {
    if (state !== "open") return;
    state = "closing";

    // 1. all three portals collapse
    remove("o1", "o2", "o3");
    add("closing");
    await wait(1300);
    remove("closing");

    // 2. he lowers his hands and walks off to the left
    remove("casting");
    await wait(850);
    remove("dim");
    add("leaving", "walking");
    remove("here");
    await wait(2050);

    // 3. reset everything
    remove("show", "walking", "leaving", "instant");
    stage.setAttribute("aria-hidden", "true");
    button.setAttribute("aria-expanded", "false");
    state = "closed";

    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  button.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", close);

  document.addEventListener("keydown", (e) => {
    if (state !== "open") return;
    if (e.key === "Escape") {
      close();
    } else if (e.key === "Tab") {
      e.preventDefault();      // keep focus inside the dialog
      closeBtn.focus();
    }
  });
})();
