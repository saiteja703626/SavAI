/* =====================================================
 crane.js — tow-truck crane operations for the sidebar
 window.runCraneTow(sidebar) -> closes the sidebar
 Truck stops, boom reaches right, hook seats, boom retracts and
 pulls, truck tows the sidebar off to the left.
 window.runCraneOpen(sidebar, opts) -> opens the sidebar
 Truck stops right of the sidebar's home position, boom luffs up
 and telescopes from the bottom of the page to the top-left corner,
 hook seats in the sidebar's lifting eye at the top, boom hauls it
 across into place, hook releases, boom stows, truck drives off.
 opts.onPullStart(ms) fires when the hauling begins.
 The truck body only moves while driving.
===================================================== */
(function () {
  "use strict";
  const stage = document.getElementById("crane-stage");
  if (!stage) return;
  const $ = (id) => document.getElementById(id);
  const el = {
    shadow: $("c-shadow"), truck: $("c-truck"),
    rigF: $("rig-f"), padF: $("pad-f"),
    rigR: $("rig-r"), padR: $("pad-r"),
    boom: $("c-boom"),
    s1: $("c-mid"), s2: $("c-inner"), s3: $("c-tip"),
    sheave: $("c-sheave"),
    cylBarrel: $("c-cyl-barrel"), cylRod: $("c-cyl-rod"),
    rope: $("c-rope"), hook: $("c-hook"), lug: $("c-lug"),
    beacon: $("c-beacon"),
    spins: [$("spin-1"), $("spin-2"), $("spin-3")]
  };
  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const easeOutQuad = (t) => 1 - (1 - t) * (1 - t);
  const easeInQuad = (t) => t * t;
  const smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  /* ---------- truck geometry (truck-local px, ground = y 0, up = -y) ---------- */
  const PIV = { x: 148, y: -66 }; // boom pivot on the pedestal
  const BOOM_MIN = 76; // fully retracted boom length
  const WHEEL_R = 16;
  const LUG_OFF = 12; // lifting eye sits this far right of the sidebar edge
  const HOOK_BOWL = { x: -5.5, y: 12.5 };
  const G_PX = 1200; // "gravity" (px/s²) for the hook pendulum
  const END_X = -320; // where the truck leaves the screen
  // Align the truck's wheel contact line with SavAI's lower border.
  // All crane/hook calculations share G, so they stay in sync.
  function chatGroundY() {
    const chat = document.querySelector(".chat-container");
    return chat ? chat.getBoundingClientRect().bottom + 10 : window.innerHeight + 10;
  }
  /* ---------- live state ---------- */
  const S = {
    dir: 1, // +1 boom points right, -1 boom points left
    truckX: 0, lift: 0, pitch: 0, rigs: 0,
    theta: 8, L: BOOM_MIN,
    c: 10, phi: 0, phiV: 0, hookK: 0,
    lugX: 0, lugY: 0,
    wheel: 0
  };
  let G = 0; // ground line (viewport y)
  let lugOpenX = 0; // lug x when the sidebar is in its home position
  let sidebarEl = null;
  let raf = 0;
  let onTowFrame = null;
  /* point in boom-local coordinates -> viewport coordinates */
  function pt(lx, ly) {
    const t = rad(S.theta);
    return {
      x: S.truckX + PIV.x + S.dir * (lx * Math.cos(t) + ly * Math.sin(t)),
      y: G - S.lift + PIV.y - lx * Math.sin(t) + ly * Math.cos(t)
    };
  }
  /* point the boom tip at a viewport position (inverse kinematics) */
  function aimBoom(tx, ty) {
    const px = S.truckX + PIV.x;
    const py = G - S.lift + PIV.y;
    S.L = Math.hypot(tx - px, py - ty);
    S.theta = deg(Math.atan2(py - ty, S.dir * (tx - px)));
  }
  /* where the hook sits when engaged with the lifting eye */
  function seatHook(sup) {
    const a = -Math.atan2(S.lugX - sup.x, S.lugY - sup.y);
    const ca = Math.cos(a), sa = Math.sin(a);
    return {
      x: S.lugX - (HOOK_BOWL.x * ca - HOOK_BOWL.y * sa),
      y: S.lugY - (HOOK_BOWL.x * sa + HOOK_BOWL.y * ca),
      rot: deg(a)
    };
  }
  /* ---------- pendulum physics for the hook ---------- */
  let prevSup = null, prevVx = 0, axSmooth = 0, prevTruckX = null;
  function physics(dt) {
    const sup = pt(S.L, -6);
    if (!prevSup) { prevSup = sup; prevTruckX = S.truckX; }
    // acceleration of the boom tip (this is what shakes the hook)
    const vx = (sup.x - prevSup.x) / dt;
    const ax = clamp((vx - prevVx) / dt, -2500, 2500);
    axSmooth += (ax - axSmooth) * 0.35;
    prevVx = vx;
    prevSup = sup;
    // wheels roll with the truck
    S.wheel += ((S.truckX - prevTruckX) / WHEEL_R) * (180 / Math.PI);
    prevTruckX = S.truckX;
    if (S.hookK >= 1) { S.phi = 0; S.phiV = 0; return; } // locked to the load
    // φ'' = -(g/c) sinφ - (a/c) cosφ - damping
    const c = Math.max(S.c, 8);
    const steps = 4, h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const acc = -(G_PX / c) * Math.sin(S.phi) - (axSmooth / c) * Math.cos(S.phi) - 0.9 * S.phiV;
      S.phiV += acc * h;
      S.phi = clamp(S.phi + S.phiV * h, -0.7, 0.7);
    }
  }
  /* ---------- drawing ---------- */
  function setLine(line, a, b) {
    line.setAttribute("x1", a.x); line.setAttribute("y1", a.y);
    line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
  }
  function render(now) {
    el.truck.setAttribute(
      "transform",
      `translate(${S.truckX} ${G - S.lift}) rotate(${S.pitch} 192 0)`
    );
    el.shadow.setAttribute("cx", S.truckX + 110);
    el.shadow.setAttribute("cy", G + 3);
    // outriggers
    const bottom = -18 + S.rigs * (18 + S.lift);
    const legH = bottom + 30;
    el.rigF.setAttribute("height", legH);
    el.rigR.setAttribute("height", legH);
    el.padF.setAttribute("y", bottom - 4);
    el.padR.setAttribute("y", bottom - 4);
    el.spins.forEach((s) => s.setAttribute("transform", `rotate(${S.wheel})`));
    el.beacon.setAttribute("opacity", Math.floor(now / 320) % 2 ? 1 : 0.25);
    // telescopic boom: three sections slide out of the base section
    const m = (S.L - BOOM_MIN) / 3;
    el.boom.setAttribute(
      "transform",
      `translate(${PIV.x} ${PIV.y}) ${S.dir < 0 ? "scale(-1 1) " : ""}rotate(${-S.theta})`
    );
    el.s1.setAttribute("width", 60 + m);
    el.s2.setAttribute("width", 46 + 2 * m);
    el.s3.setAttribute("width", 32 + 3 * m);
    el.sheave.setAttribute("cx", S.L);
    // luffing cylinder: deck -> underside of the boom
    const t = rad(S.theta);
    const attach = {
      x: PIV.x + S.dir * (50 * Math.cos(t) + 7 * Math.sin(t)),
      y: PIV.y - 50 * Math.sin(t) + 7 * Math.cos(t)
    };
    const base = { x: PIV.x + S.dir * 28, y: -46 };
    const mid = { x: lerp(base.x, attach.x, 0.55), y: lerp(base.y, attach.y, 0.55) };
    setLine(el.cylBarrel, base, mid);
    setLine(el.cylRod, mid, attach);
    // cable + hook (viewport coordinates)
    const sup = pt(S.L, -6);
    const heel = pt(4, -9);
    const free = {
      x: sup.x + S.c * Math.sin(S.phi),
      y: sup.y + S.c * Math.cos(S.phi)
    };
    let E = free;
    let rot = -deg(S.phi);
    if (S.hookK > 0) {
      const sd = seatHook(sup);
      E = { x: lerp(free.x, sd.x, S.hookK), y: lerp(free.y, sd.y, S.hookK) };
      rot = lerp(rot, sd.rot, S.hookK);
    }
    el.rope.setAttribute("points", `${heel.x},${heel.y} ${sup.x},${sup.y} ${E.x},${E.y}`);
    el.hook.setAttribute("transform", `translate(${E.x} ${E.y}) rotate(${rot})`);
    // lifting eye is bolted to the sidebar, so it moves with it
    el.lug.setAttribute("transform", `translate(${S.lugX} ${S.lugY})`);
    sidebarEl.style.transform = `translateX(${S.lugX - lugOpenX}px)`;
    if (onTowFrame) onTowFrame(S.lugX - lugOpenX, sidebarEl.offsetWidth);
  }
  /* ---------- shared timeline runner ---------- */
  function play(buildPhases) {
    return new Promise((resolve) => {
      cancelAnimationFrame(raf);
      const phases = buildPhases();
      let idx = 0, phaseStart = null, last = 0;
      prevSup = null; prevVx = 0; axSmooth = 0; prevTruckX = null;
      stage.classList.add("active");
      function frame(now) {
        if (!last) last = now;
        const dt = clamp((now - last) / 1000, 0.001, 0.034);
        last = now;
        const ph = phases[idx];
        if (phaseStart === null) {
          phaseStart = now;
          if (ph.start) ph.start();
        }
        const u = clamp((now - phaseStart) / ph.d, 0, 1);
        ph.run(u);
        physics(dt);
        render(now);
        if (u >= 1) {
          if (ph.end) ph.end();
          idx++;
          phaseStart = null;
          if (idx >= phases.length) {
            stage.classList.remove("active");
            resolve();
            return;
          }
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    });
  }
  function reset(sidebar, dir, stow, startX, lugX, lugY) {
    sidebarEl = sidebar;
    onTowFrame = null;
    G = chatGroundY();
    lugOpenX = sidebar.offsetWidth + LUG_OFF;
    Object.assign(S, {
      dir, truckX: startX, lift: 0, pitch: 0, rigs: 0,
      theta: stow, L: BOOM_MIN, c: 10,
      phi: 0, phiV: 0, hookK: 0,
      lugX, lugY, wheel: 0
    });
  }
  /* phases shared by both sequences */
  const driveIn = (startX, stopX) => ({
    d: 2400,
    run(u) {
      S.truckX = lerp(startX, stopX, easeOutQuad(u));
      S.pitch = -1.3 * smooth(0, 0.12, u);
    }
  });
  const settle = (stopX) => ({
    d: 1100,
    run(u) {
      const tau = u * 1.1;
      S.truckX = stopX;
      S.pitch = -1.3 * Math.exp(-4.5 * tau) * Math.cos(15 * tau);
      S.rigs = smooth(0.3, 1, u);
      S.lift = 3 * S.rigs;
    },
    end() { S.pitch = 0; S.rigs = 1; S.lift = 3; }
  });
  const rigsUp = () => ({
    d: 800,
    run(u) { S.rigs = 1 - easeInOut(u); S.lift = 3 * S.rigs; },
    end() { S.rigs = 0; S.lift = 0; }
  });
  const driveAway = (stopX, extra) => ({
    d: 2400,
    run(u) {
      S.truckX = lerp(stopX, END_X, easeInQuad(u));
      S.pitch = 1.2 * smooth(0, 0.25, u) * (1 - smooth(0.8, 1, u));
      if (extra) extra();
    }
  });
  /* =====================================================
  CLOSE: tow the sidebar away to the left
  ===================================================== */
  function runCraneTow(sidebar, opts) {
    opts = opts || {};
    const STOP_X = 4;
    const STOW = 8;
    const startX = window.innerWidth + 40;
    const lugStart = sidebar.offsetWidth + LUG_OFF;
    const lugClosed = LUG_OFF;
    // Use the SAME top lifting eye as the opening sequence.
    const lugY = 140;
    const tipY = lugY - 105;
    reset(sidebar, 1, STOW, startX, lugStart, lugY);
    onTowFrame = typeof opts.onSidebarMove === "function" ? opts.onSidebarMove : null;
    let thetaWork = 0, lWork = 0, cSeat = 0;
    let hOff = 0, L0 = 0, theta0 = 0;
    return play(() => [
      driveIn(startX, STOP_X),
      settle(STOP_X),
      // Extend the boom up to the top hook, not the lower sidebar edge.
      {
        d: 3200,
        start() {
          aimBoom(lugStart - 4, tipY);
          thetaWork = S.theta;
          lWork = S.L;
          S.theta = STOW;
          S.L = BOOM_MIN;
        },
        run(u) {
          S.theta = lerp(STOW, thetaWork, easeInOut(clamp(u / 0.55, 0, 1)));
          S.L = lerp(BOOM_MIN, lWork, easeInOut(clamp((u - 0.25) / 0.75, 0, 1)));
        },
        end() { S.theta = thetaWork; S.L = lWork; }
      },
      // Seat the hook before the sidebar or chat window starts moving.
      {
        d: 2300,
        start() {
          const sup = pt(S.L, -6);
          const sd = seatHook(sup);
          cSeat = Math.hypot(sd.x - sup.x, sd.y - sup.y);
        },
        run(u) {
          S.c = lerp(10, cSeat, easeInOut(u));
          S.hookK = smooth(0.82, 1, u);
        },
        end() { S.hookK = 1; S.c = cSeat; }
      },
      { d: 550, run() { } },
      // Pull the sidebar left; the chat's width is updated from its
      // ACTUAL displacement each animation frame by onSidebarMove.
      {
        d: 3700,
        run(u) {
          const e = easeInOut(u);
          S.lugX = lerp(lugStart, lugClosed, e);
          const lead = -28 * smooth(0, 0.3, u) * (1 - smooth(0.8, 1, u));
          aimBoom(S.lugX + lead - 4, tipY);
        },
        end() { S.lugX = lugClosed; }
      },
      // Stow the boom while the hook stays attached to the load.
      {
        d: 1700,
        start() { L0 = S.L; theta0 = S.theta; },
        run(u) {
          const e = easeInOut(u);
          S.L = lerp(L0, BOOM_MIN, e);
          S.theta = lerp(theta0, STOW, e);
        },
        end() { hOff = S.lugX - pt(S.L, 0).x; }
      },
      rigsUp(),
      // Truck carries the already-closed sidebar off-screen.
      driveAway(STOP_X, () => { S.lugX = pt(S.L, 0).x + hOff; })
    ]);
  }
  /* =====================================================
  OPEN: hoist the sidebar in from the top-left corner
  ===================================================== */
  function runCraneOpen(sidebar, opts) {
    opts = opts || {};
    const STOW = 26; // boom lies over the cab, pointing left
    const W = sidebar.offsetWidth;
    const STOP_X = W + 44; // truck parks just right of the sidebar's home
    const startX = window.innerWidth + 40;
    const PULL_MS = 4200;
    G = chatGroundY();
    const lugClosed = LUG_OFF; // eye peeks out at the left screen edge
    const lugY = 140; // near the top of the sidebar
    const tipY = lugY - 105; // boom tip hangs high above the eye
    reset(sidebar, -1, STOW, startX, lugClosed, lugY);
    let thetaWork = 0, lWork = 0, cSeat = 0, L0 = 0, th0 = 0;
    return play(() => [
      driveIn(startX, STOP_X),
      settle(STOP_X),
      // boom rises from the truck and reaches to the top-left of the page
      {
        d: 3800,
        start() {
          aimBoom(lugClosed - 4, tipY);
          lWork = S.L; thetaWork = S.theta;
          S.L = BOOM_MIN; S.theta = STOW;
        },
        run(u) {
          S.theta = lerp(STOW, thetaWork, easeInOut(clamp(u / 0.5, 0, 1)));
          S.L = lerp(BOOM_MIN, lWork, easeInOut(clamp((u - 0.2) / 0.8, 0, 1)));
        },
        end() { S.theta = thetaWork; S.L = lWork; }
      },
      // hook lowers onto the lifting eye
      {
        d: 2600,
        start() {
          const sup = pt(S.L, -6);
          const sd = seatHook(sup);
          cSeat = Math.hypot(sd.x - sup.x, sd.y - sup.y);
        },
        run(u) {
          S.c = lerp(10, cSeat, easeInOut(u));
          S.hookK = smooth(0.82, 1, u);
        },
        end() { S.hookK = 1; S.c = cSeat; }
      },
      { d: 700, run() { } },
      // boom hauls the sidebar across the page into its home position
      {
        d: PULL_MS,
        start() { if (opts.onPullStart) opts.onPullStart(PULL_MS); },
        run(u) {
          const e = easeInOut(u);
          S.lugX = lerp(lugClosed, lugOpenX, e);
          // tip leads the load; the cable trails behind it and goes plumb at the end
          const lead = 34 * smooth(0, 0.3, u) * (1 - smooth(0.8, 1, u));
          aimBoom(S.lugX + lead - 4, tipY);
        },
        end() { S.lugX = lugOpenX; }
      },
      // The sidebar overshoots and rebounds like a heavy panel being
      // hauled into place. The hook remains locked during the shake.
      {
        d: 1000,
        run(u) {
          const oscillation = 10 * Math.pow(1 - u, 2) * Math.sin(u * Math.PI * 6);
          S.lugX = lugOpenX + oscillation;
          aimBoom(S.lugX - 4, tipY);
        },
        end() { S.lugX = lugOpenX; aimBoom(lugOpenX - 4, tipY); }
      },
      // hook releases and the cable is reeled in
      {
        d: 2000,
        run(u) {
          S.hookK = 1 - smooth(0, 0.3, u);
          S.c = lerp(cSeat, 16, easeInOut(smooth(0.25, 1, u)));
        },
        end() { S.hookK = 0; S.c = 16; }
      },
      // boom retracts and lowers back onto the truck
      {
        d: 3200,
        start() { L0 = S.L; th0 = S.theta; },
        run(u) {
          S.L = lerp(L0, BOOM_MIN, easeInOut(clamp(u / 0.75, 0, 1)));
          S.theta = lerp(th0, STOW, easeInOut(clamp((u - 0.25) / 0.75, 0, 1)));
        },
        end() { S.L = BOOM_MIN; S.theta = STOW; }
      },
      rigsUp(),
      driveAway(STOP_X)
    ]);
  }
  window.runCraneTow = runCraneTow;
  window.runCraneOpen = runCraneOpen;
})();