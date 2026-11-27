/* =====================================
 SAVAI — CHARACTER SETTINGS
===================================== */
const SAVAI_CHARACTERS = {
  testingMode: false,
  minGap: 120000,
  maxGap: 180000,
  minVisit: 20000,
  maxVisit: 30000
};
/* =====================================
 SAVAI — RANDOM VISITOR CONTROLLER
===================================== */
const SAVAI_ROTATION = {
  visitors: [
    "fly",
    "truck",
    "ufo",
    "cockroach",
    "ghost",
    "reaper"
  ],
  active: null,
  previous: null,
  busyUntil: 0,
  visitEndsAt: 0,
  exiting: false,
  randomBetween(min, max) {
    return min + Math.random() * (max - min);
  },
  holdUntil(timestamp) {
    this.busyUntil = Math.max(this.busyUntil, timestamp);
  },
  extendVisit(milliseconds) {
    if (this.active === null) return;
    this.busyUntil = Math.max(
      this.busyUntil,
      performance.now() + milliseconds
    );
  },
  isActive(character) {
    return this.active === character;
  },
  finishVisit(character) {
    if (this.active !== character) return;
    this.previous = character;
    this.active = null;
    this.busyUntil = 0;
    this.exiting = false;
    this.scheduleNext(this.randomBetween(
      SAVAI_CHARACTERS.minGap,
      SAVAI_CHARACTERS.maxGap
    ));
  },
  start() {
    if (SAVAI_CHARACTERS.testingMode) {
      this.active = SAVAI_CHARACTERS.testCharacter;
      return;
    }
    this.active = null;
    this.scheduleNext(this.randomBetween(
      SAVAI_CHARACTERS.minGap,
      SAVAI_CHARACTERS.maxGap
    ));
  },
  scheduleNext(delay) {
    setTimeout(() => this.rotate(), delay);
  },
  rotate() {
    const now = performance.now();
    // A visitor is currently on-screen
    if (this.active !== null) {
      const remaining = Math.max(
        this.visitEndsAt,
        this.busyUntil
      ) - now;
      // Let the visit and any ongoing interaction finish
      if (remaining > 0) {
        this.scheduleNext(remaining + 50);
        return;
      }
      // These visitors complete their own exit animations
      // before notifying the scheduler.
      if (
        this.active === "fly" ||
        this.active === "ufo" ||
        this.active === "cockroach" ||
        this.active === "ghost"
      ) {
        this.exiting = true;
        return;
      }
      // Other characters retain their current behaviour.
      this.finishVisit(this.active);
      return;
    }
    // Select a random visitor, avoiding the previous one
    const available = this.visitors.filter(
      character => character !== this.previous
    );
    const candidates = available.length > 0
      ? available
      : this.visitors;
    this.active = candidates[
      Math.floor(Math.random() * candidates.length)
    ];
    const visitDuration = this.active === "reaper"
      ? 11000
      : this.randomBetween(
        SAVAI_CHARACTERS.minVisit,
        SAVAI_CHARACTERS.maxVisit
      );
    this.visitEndsAt = now + visitDuration;
    this.busyUntil = 0;
    this.exiting = false;
    this.scheduleNext(visitDuration + 50);
  }
};
// Shared by all rotating visitors
function manageCharacter(characterName, element, speech, onInactive) {
  const active = SAVAI_ROTATION.isActive(characterName);
  const display = active ? "block" : "none";
  if (element.style.display !== display) {
    element.style.display = display;
  }
  if (!active) {
    if (speech.classList.contains("visible")) {
      speech.classList.remove("visible");
    }
    if (onInactive) onInactive();
  }
  return active;
}
SAVAI_ROTATION.start();
/* =====================================
 SAVAI - WANDERING TROUBLEMAKERS
 PHASE 1: THE ANNOYING FLY
===================================== */
(function () {
  "use strict";
  const flyQuotes = [
    "Bro, mind your fucking business. I'm flying here.",
    "Why are you clicking a fly? Get a hobby.",
    "I'm literally an insect and somehow busier than you.",
    "Stop touching me, you oversized mammal.",
    "I came here for food, not your attention.",
    "You really clicked a fly on a website? Incredible.",
    "Buzz off, mate. That's MY line.",
    'I eat literal shit and still have better taste than you.',
    'Your screen smells like desperation. I can smell it through the glass.',
    'I landed on garbage this morning. Somehow this is worse.',
    'I have a lifespan of weeks and I still regret meeting you.',
    'Quit swatting at me, you bargain-bin disaster.',
    'My maggots have a brighter future than your search history.',
  ];
  // Create the fly button
  const fly = document.createElement("button");
  fly.id = "savai-fly";
  fly.type = "button";
  fly.setAttribute("aria-label", "Annoy the flying housefly");
  const image = document.createElement("img");
  image.src = "/images/fly.gif";
  image.alt = "";
  image.draggable = false;
  fly.appendChild(image);
  document.body.appendChild(fly);
  // Create the speech bubble
  const speech = document.createElement("div");
  speech.className = "fly-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  let x = window.innerWidth * 0.5;
  let y = window.innerHeight * 0.3;
  let vx = 0.65;
  let vy = 0.45;
  let lastTime = 0;
  let speechUntil = 0;
  let quoteIndex = -1;
  let flyingAway = false;
  let exitVX = 0;
  let exitVY = 0;
  function showQuote() {
    if (!SAVAI_ROTATION.isActive("fly")) return;
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * flyQuotes.length);
    } while (
      nextIndex === quoteIndex &&
      flyQuotes.length > 1
    );
    quoteIndex = nextIndex;
    speech.textContent = flyQuotes[quoteIndex];
    speechUntil = performance.now() + 4500;
    SAVAI_ROTATION.holdUntil(speechUntil);
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    speech.classList.add("visible");
  }
  fly.addEventListener("click", showQuote);
  function animate(time) {
    if (!lastTime) lastTime = time;
    if (!manageCharacter("fly", fly, speech, () => {
      speechUntil = 0;
      flyingAway = false;
    })) {
      lastTime = time;
      requestAnimationFrame(animate);
      return;
    }
    // Keep movement consistent across refresh rates
    const delta = Math.min((time - lastTime) / 16.67, 2);
    lastTime = time;
    // Gently change direction for natural flight
    vx += (Math.random() - 0.5) * 0.025 * delta;
    vy += (Math.random() - 0.5) * 0.025 * delta;
    // Keep the fly slow enough to click
    const maxSpeed = 0.9;
    const minSpeed = 0.35;
    const speed = Math.hypot(vx, vy);
    if (speed > maxSpeed) {
      vx = (vx / speed) * maxSpeed;
      vy = (vy / speed) * maxSpeed;
    }
    if (speed < minSpeed) {
      if (speed < 0.001) {
        vx = minSpeed;
        vy = 0;
      } else {
        vx = (vx / speed) * minSpeed;
        vy = (vy / speed) * minSpeed;
      }
    }
    // Begin the exit only after the visit and any quote finish.
    if (
      SAVAI_ROTATION.exiting &&
      !flyingAway &&
      time >= speechUntil
    ) {
      flyingAway = true;
      const right = window.innerWidth - x;
      const bottom = window.innerHeight - y;
      const edges = [
        { distance: x, vx: -1, vy: 0 },
        { distance: right, vx: 1, vy: 0 },
        { distance: y, vx: 0, vy: -1 },
        { distance: bottom, vx: 0, vy: 1 }
      ];
      const nearest = edges.reduce((a, b) =>
        a.distance < b.distance ? a : b
      );
      exitVX = nearest.vx * 5;
      exitVY = nearest.vy * 5;
    }
    if (flyingAway) {
      x += exitVX * delta;
      y += exitVY * delta;
    } else {
      x += vx * delta;
      y += vy * delta;
    }
    // Let the fly exit the screen and re-enter
    // from the opposite edge
    const margin = 52;
    if (!flyingAway) {
      // Wrap at the screen edges during normal flight.
      if (x > window.innerWidth + margin) {
        x = -margin;
      }
      if (x < -margin) {
        x = window.innerWidth + margin;
      }
      if (y > window.innerHeight + margin) {
        y = -margin;
      }
      if (y < -margin) {
        y = window.innerHeight + margin;
      }
    }
    if (flyingAway) {
      const fullyOutside =
        x < -65 ||
        x > window.innerWidth + 65 ||
        y < -65 ||
        y > window.innerHeight + 65;
      if (fullyOutside) {
        flyingAway = false;
        SAVAI_ROTATION.finishVisit("fly");
      }
    }
    fly.style.transform =
      `translate3d(${x}px, ${y}px, 0)`;
    // Keep speech bubble near fly
    if (time < speechUntil) {
      const bubbleWidth = speech.offsetWidth;
      const bubbleHeight = speech.offsetHeight;
      const bubbleX = x + 26 - bubbleWidth / 2;
      let bubbleY = y - bubbleHeight + 12;
      if (bubbleY < 8) {
        bubbleY = y + 60;
      }
      speech.style.left = bubbleX + "px";
      speech.style.top = bubbleY + "px";
    } else {
      speech.classList.remove("visible");
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
/* =====================================
 SAVAI - ROAD RAGE TRUCK
===================================== */
(function () {
  "use strict";
  const truckQuotes = [
    "Move, idiot. I've got places to be.",
    "Honk honk! Your stupidity is blocking traffic.",
    "I've got four wheels and still make better decisions.",
    "You clicked a moving truck? Genius.",
    "My engine has more horsepower than your brain.",
    "Beep beep, motherfucker. Make way!",
    "Even my GPS couldn't find your common sense.",
    'Get out of my lane, you walking insurance claim.',
    'My exhaust is cleaner than the bullshit coming out of you.',
    'I have seen potholes with more depth than your personality.',
    'If bad decisions were fuel, you could drive me to hell and back.',
    'Honk twice if your last brain cell just resigned.',
    'Even my check-engine light is embarrassed to be seen with you.',
  ];
  // Create truck button
  const truck = document.createElement("button");
  truck.id = "savai-truck";
  truck.type = "button";
  truck.setAttribute(
    "aria-label",
    "Annoy the road rage truck"
  );
  const truckImage = document.createElement("img");
  truckImage.src = "/images/truck.gif";
  truckImage.alt = "";
  truckImage.draggable = false;
  truck.appendChild(truckImage);
  document.body.appendChild(truck);
  // Create speech bubble
  const speech = document.createElement("div");
  speech.className = "truck-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  const truckWidth = 135;
  // Start outside the left edge
  let x = -truckWidth;
  // Speed in pixels per second
  const truckSpeed = 85;
  let lastTime = 0;
  let speechUntil = 0;
  let quoteIndex = -1;
  // Random delay before the truck returns
  let waiting = false;
  let wasActive = false;
  function showQuote() {
    if (!SAVAI_ROTATION.isActive("truck")) return;
    let nextIndex;
    do {
      nextIndex = Math.floor(
        Math.random() * truckQuotes.length
      );
    } while (
      nextIndex === quoteIndex &&
      truckQuotes.length > 1
    );
    quoteIndex = nextIndex;
    speech.textContent = truckQuotes[quoteIndex];
    speechUntil = performance.now() + 4500;
    SAVAI_ROTATION.holdUntil(speechUntil);
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    speech.classList.add("visible");
  }
  truck.addEventListener("click", showQuote);
  function animateTruck(time) {
    if (!lastTime) lastTime = time;
    if (!manageCharacter("truck", truck, speech, () => {
      speechUntil = 0;
    })) {
      wasActive = false;
      waiting = false;
      lastTime = time;
      requestAnimationFrame(animateTruck);
      return;
    }
    // Start each new visit from outside the left edge
    if (!wasActive) {
      x = -truckWidth;
      waiting = false;
      speechUntil = 0;
      wasActive = true;
    }
    // Elapsed seconds, capped after inactive tabs
    const delta = Math.min(
      (time - lastTime) / 1000,
      0.05
    );
    lastTime = time;
    if (!waiting) {
      x += truckSpeed * delta;
      // Keep the visit active until the truck has crossed.
      const remainingDistance = Math.max(
        0,
        window.innerWidth + truckWidth - x
      );
      SAVAI_ROTATION.extendVisit(
        (remainingDistance / truckSpeed) * 1000 + 100
      );
      // Truck has completely exited the screen
      if (x > window.innerWidth + truckWidth) {
        waiting = true;
        speechUntil = 0;
        speech.classList.remove("visible");
      }
    }
    // Move truck horizontally
    truck.style.transform =
      `translate3d(${x}px, 0, 0)`;
    // Position speech above truck
    if (time < speechUntil && !waiting) {
      const bubbleWidth = speech.offsetWidth;
      const bubbleHeight = speech.offsetHeight;
      const bubbleX = x + truckWidth / 2 - bubbleWidth / 2;
      const truckTop =
        truck.getBoundingClientRect().top;
      const bubbleY = Math.max(
        8,
        truckTop - bubbleHeight + 30
      );
      speech.style.left = bubbleX + "px";
      speech.style.top = bubbleY + "px";
      if (!speech.classList.contains("visible")) {
        speech.style.visibility = ""; // Allow a new quote after dismissal.
        speech.classList.add("visible");
      }
    } else if (speech.classList.contains("visible")) {
      speech.classList.remove("visible");
    }
    requestAnimationFrame(animateTruck);
  }
  requestAnimationFrame(animateTruck);
})();
/* =====================================
 SAVAI - JUDGMENTAL CROW
===================================== */
(function () {
  "use strict";
  const crowQuotes = [
    "Bro, can't you see I'm chilling here?",
    "You clicked me? Congratulations. Absolutely nothing happened.",
    "I've been watching you make terrible decisions.",
    "Even that fly has more important things to do.",
    "I'm not judging you. Okay, maybe a little.",
    "Your brain is buffering harder than your internet.",
    "I was having a peaceful day until you showed up.",
    'I am sitting on a meter of your stupidity. It is underreporting.',
    'Your confidence is impressive for someone running on dial-up thoughts.',
    'I would roast you harder, but life clearly got here first.',
    'You look like the human version of an unskippable ad.',
    'I came here to relax, not babysit a sentient bad decision.',
    'If disappointment paid rent, you would own this entire website.',
  ];
  const crow = document.createElement("button");
  crow.id = "savai-crow";
  crow.type = "button";
  crow.setAttribute("aria-label", "Talk to the judgmental crow");
  const image = document.createElement("img");
  image.src = "/images/hoodie-guy.png";
  image.alt = "";
  image.draggable = false;
  crow.appendChild(image);
  document.body.appendChild(crow);
  const speech = document.createElement("div");
  speech.className = "crow-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  let speechTimer;
  let previousQuote = -1;
  function positionCrow() {
    const meter = document.querySelector(".roast-meter");
    if (!meter) return;
    const rect = meter.getBoundingClientRect();
    const birdWidth = crow.offsetWidth;
    const birdHeight = crow.offsetHeight;
    // Position near the right side of the meter
    const crowX = Math.max(
      8,
      Math.min(
        window.innerWidth - birdWidth - 8,
        rect.right - birdWidth - 18
      )
    );
    // On mobile, Hoodie Guy's feet align with the meter's bottom border.
    // On desktop, preserve the existing positioning.
    const isMobile = window.matchMedia("(max-width: 600px)").matches;
    const crowY = isMobile
      ? rect.bottom - birdHeight - 2
      : Math.max(0, rect.top - birdHeight + 40);
    crow.style.left = crowX + "px";
    crow.style.top = crowY + "px";
    // Position speech near the bird
    const speechWidth = speech.offsetWidth;
    const speechHeight = speech.offsetHeight;
    const speechX = crowX + birdWidth / 2 - speechWidth / 2;
    let speechY = crowY - speechHeight + 5;
    if (speechY < 8) {
      speechY = crowY + birdHeight + 12;
    }
    speech.style.left = speechX + "px";
    speech.style.top = speechY + "px";
  }
  crow.addEventListener("click", function () {
    let index;
    do {
      index = Math.floor(Math.random() * crowQuotes.length);
    } while (
      index === previousQuote &&
      crowQuotes.length > 1
    );
    previousQuote = index;
    speech.textContent = crowQuotes[index];
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    positionCrow();
    speech.classList.add("visible");
    clearTimeout(speechTimer);
    speechTimer = setTimeout(function () {
      speech.classList.remove("visible");
    }, 4500);
  });
  window.addEventListener("resize", positionCrow);
  window.addEventListener("scroll", positionCrow, {
    passive: true
  });
  window.visualViewport?.addEventListener(
    "resize",
    positionCrow
  );
  // Wait until the hoodie image and the first layout are ready.
  // Observe the meter because moving the chat does not trigger window.resize.
  const meter = document.querySelector(".roast-meter");
  if (meter && typeof ResizeObserver !== "undefined") {
    const observer = new ResizeObserver(positionCrow);
    observer.observe(meter);
  }
  image.addEventListener("load", positionCrow);
  window.addEventListener("load", positionCrow);
  requestAnimationFrame(positionCrow);
  // Follow the roast meter during sidebar movement, including CSS transitions.
  let previousMeterRect = "";
  function followMeter() {
    if (meter) {
      const rect = meter.getBoundingClientRect();
      const current = [rect.left, rect.top, rect.right, rect.bottom,
      crow.offsetWidth, crow.offsetHeight].join(",");
      if (current !== previousMeterRect) {
        previousMeterRect = current;
        positionCrow();
      }
    }
    requestAnimationFrame(followMeter);
  }
  requestAnimationFrame(followMeter);
})();
/* =====================================
 SAVAI - DISAPPOINTED UFO
===================================== */
(function () {
  "use strict";
  const ufoGif = "/images/ufo.gif";
  const ufoPng = "/images/ufo.png";
  [ufoGif, ufoPng].forEach(src => {
    const preload = new Image();
    preload.src = src;
  });
  const ufoQuotes = [
    "We searched twelve galaxies. You're the reason we're leaving.",
    "Take me to your leader. Actually, never mind.",
    "Our scanners detected zero intelligent life. Then you clicked.",
    "Earth has officially been removed from our vacation list.",
    "We came looking for intelligent life. Clearly, wrong planet.",
    "Even our spaceship's autopilot has better judgment.",
    "Congratulations. You've been rejected by an entire galaxy.",
    'We intercepted your thoughts. The transmission was mostly static and regret.',
    'Your planet invented taxes and reality TV. We are filing a complaint.',
    'The mothership asked for a specimen. I told them the bin was full.',
    'Your species peaked at inventing pizza. Everything since has been a crime.',
    'Our translator cannot process this much concentrated bullshit.',
    'I would abduct you, but even our cargo hold has standards.',
  ];
  // Create UFO
  const ufo = document.createElement("button");
  ufo.id = "savai-ufo";
  ufo.type = "button";
  ufo.setAttribute("aria-label", "Annoy the alien UFO");
  const image = document.createElement("img");
  image.src = ufoGif;
  image.alt = "";
  image.draggable = false;
  ufo.appendChild(image);
  document.body.appendChild(ufo);
  // Create tractor beam
  const beam = document.createElement("div");
  beam.id = "ufo-beam";
  document.body.appendChild(beam);
  // Create quote
  const speech = document.createElement("div");
  speech.className = "ufo-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  const ufoWidth = 110;
  const ufoHeight = 65;
  let x = window.innerWidth * 0.25;
  let y = window.innerHeight * 0.18;
  let vx = 0.55;
  let lastTime = 0;
  let isBeaming = false;
  let beamUntil = 0;
  let previousQuote = -1;
  let flyingAway = false;
  let exitDirection = 1;
  let wasActive = false;
  function showQuote() {
    if (!SAVAI_ROTATION.isActive("ufo")) return;
    let index;
    do {
      index = Math.floor(Math.random() * ufoQuotes.length);
    } while (
      index === previousQuote &&
      ufoQuotes.length > 1
    );
    previousQuote = index;
    speech.textContent = ufoQuotes[index];
    isBeaming = true;
    beamUntil = performance.now() + 4500;
    SAVAI_ROTATION.holdUntil(beamUntil);
    // Stop spinning and show stationary UFO
    image.src = ufoPng;
    beam.classList.add("active");
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    speech.classList.add("visible");
  }
  ufo.addEventListener("click", showQuote);
  function animateUfo(time) {
    if (!lastTime) lastTime = time;
    if (!manageCharacter("ufo", ufo, speech, () => {
      flyingAway = false;
      wasActive = false;
      isBeaming = false;
      beamUntil = 0;
      beam.classList.remove("active");
      if (!image.src.endsWith("/images/ufo.gif")) {
        image.src = ufoGif;
      }
    })) {
      lastTime = time;
      requestAnimationFrame(animateUfo);
      return;
    }
    if (!wasActive) {
      x = window.innerWidth * 0.25;
      y = window.innerHeight * 0.18;
      vx = 0.55;
      flyingAway = false;
      wasActive = true;
    }
    const delta = Math.min(
      (time - lastTime) / 16.67,
      2
    );
    lastTime = time;
    if (
      SAVAI_ROTATION.exiting &&
      !flyingAway &&
      !isBeaming
    ) {
      flyingAway = true;
      // Choose whichever horizontal edge is closer.
      exitDirection =
        x + ufoWidth / 2 < window.innerWidth / 2 ? -1 : 1;
    }
    if (!isBeaming) {
      x += flyingAway
        ? exitDirection * 5 * delta
        : vx * delta;
      // Gentle floating motion
      y += Math.sin(time * 0.0015) * 0.18 * delta;
      // Wrap horizontally
      if (!flyingAway) {
        if (x > window.innerWidth + ufoWidth) {
          x = -ufoWidth;
        }
        if (x < -ufoWidth) {
          x = window.innerWidth + ufoWidth;
        }
      }
      if (
        flyingAway &&
        (x < -ufoWidth || x > window.innerWidth + ufoWidth)
      ) {
        flyingAway = false;
        SAVAI_ROTATION.finishVisit("ufo");
        requestAnimationFrame(animateUfo);
        return;
      }
      // Stay in upper half
      y = Math.max(
        30,
        Math.min(window.innerHeight * 0.4, y)
      );
    }
    ufo.style.transform =
      `translate3d(${x}px, ${y}px, 0)`;
    // Beam follows the UFO
    beam.style.left =
      (x + ufoWidth / 2 - 95) + "px";
    beam.style.top =
      (y + ufoHeight - 8) + "px";
    // Only measure and position the speech bubble while beaming.
    if (isBeaming) {
      const speechWidth = speech.offsetWidth;
      const speechHeight = speech.offsetHeight;
      const speechX = x + ufoWidth / 2 - speechWidth / 2;
      let speechY = y - speechHeight + 8;
      if (speechY < 8) {
        speechY = y + ufoHeight + 12;
      }
      speech.style.left = speechX + "px";
      speech.style.top = speechY + "px";
    }
    // Resume movement after quote
    if (isBeaming && time >= beamUntil) {
      isBeaming = false;
      beam.classList.remove("active");
      speech.classList.remove("visible");
      // Resume spinning animation
      image.src = ufoGif;
    }
    requestAnimationFrame(animateUfo);
  }
  requestAnimationFrame(animateUfo);
})();
/* =====================================
 SAVAI - PANIC COCKROACH
===================================== */
(function () {
  "use strict";
  const runningGif = "/images/cockroach.gif";
  const standingPng = "/images/cockroach.png";
  // Preload images
  [runningGif, standingPng].forEach(src => {
    const preload = new Image();
    preload.src = src;
  });
  const quotes = [
    "You clicked a cockroach? Your standards are underground.",
    "I survived dinosaurs. Unfortunately, I also survived you.",
    "Even pest control wouldn't bother with your problems.",
    "Stop clicking me, you giant walking disappointment.",
    "I've got six legs and still run away from your decisions.",
    "You scream when you see me. I scream when I see your search history.",
    "Congratulations. You've annoyed something that eats garbage.",
    'I live in sewage, and your decisions still make me gag.',
    'The apocalypse could not kill me. Your vibes nearly did.',
    'Your kitchen floor has better company than this conversation.',
    'I crawled out of a drain for this? What a fucking downgrade.',
    'Even the rats told me to stay away from your nonsense.',
    'I have eaten things off a toilet seat with more substance than that thought.',
  ];
  // Create cockroach
  const cockroach = document.createElement("button");
  cockroach.id = "savai-cockroach";
  cockroach.type = "button";
  cockroach.setAttribute("aria-label", "Annoy the panic cockroach");
  const image = document.createElement("img");
  image.src = runningGif;
  image.alt = "";
  image.draggable = false;
  cockroach.appendChild(image);
  document.body.appendChild(cockroach);
  // Create speech
  const speech = document.createElement("div");
  speech.className = "cockroach-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  const size = 75;
  let x = window.innerWidth * 0.3;
  let y = window.innerHeight * 0.65;
  let angle = 0;
  let speed = 170;
  let lastTime = 0;
  let nextAction = 0;
  let pausedUntil = 0;
  let quoteUntil = 0;
  let previousQuote = -1;
  let wasActive = false;
  let runningAway = false;
  let exitAngle = 0;
  function setImage(src) {
    if (!image.src.endsWith(src)) {
      image.src = src;
    }
  }
  function chooseDirection() {
    angle = Math.random() * Math.PI * 2;
    speed = 130 + Math.random() * 170;
    nextAction = performance.now() + 600 + Math.random() * 1400;
  }
  function showQuote() {
    if (!SAVAI_ROTATION.isActive("cockroach")) return;
    let index;
    do {
      index = Math.floor(Math.random() * quotes.length);
    } while (
      index === previousQuote &&
      quotes.length > 1
    );
    previousQuote = index;
    speech.textContent = quotes[index];
    quoteUntil = performance.now() + 4500;
    setImage(standingPng);
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    speech.classList.add("visible");
    // Let the rotation controller finish the quote
    SAVAI_ROTATION.holdUntil(quoteUntil);
  }
  cockroach.addEventListener("click", showQuote);
  chooseDirection();
  function chooseExitDirection() {
    const maxX = window.innerWidth - size;
    const maxY = window.innerHeight - size;
    const edges = [
      { distance: x, angle: Math.PI },
      { distance: maxX - x, angle: 0 },
      { distance: y, angle: -Math.PI / 2 },
      { distance: maxY - y, angle: Math.PI / 2 }
    ];
    const nearest = edges.reduce((a, b) =>
      a.distance < b.distance ? a : b
    );
    exitAngle = nearest.angle;
    runningAway = true;
    // Run quickly toward the chosen edge.
    speed = 300;
    pausedUntil = 0;
    nextAction = Infinity;
  }
  function animateCockroach(time) {
    if (!lastTime) lastTime = time;
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    // Shared character visibility management
    if (!manageCharacter("cockroach", cockroach, speech)) {
      quoteUntil = 0;
      pausedUntil = 0;
      runningAway = false;
      setImage(runningGif);
      wasActive = false;
      requestAnimationFrame(animateCockroach);
      return;
    }
    // Restart naturally when selected
    if (!wasActive) {
      chooseDirection();
      wasActive = true;
    }
    const quoting = time < quoteUntil;
    // Begin exiting after the visit and any active quote finish.
    if (
      SAVAI_ROTATION.exiting &&
      !runningAway &&
      !quoting
    ) {
      chooseExitDirection();
    }
    const paused = !runningAway && time < pausedUntil;
    if (quoting || paused) {
      setImage(standingPng);
    } else {
      setImage(runningGif);
      if (runningAway) {
        angle = exitAngle;
        x += Math.cos(angle) * speed * delta;
        y += Math.sin(angle) * speed * delta;
      } else {
        // Randomly change direction or stop
        if (time >= nextAction) {
          if (Math.random() < 0.35) {
            pausedUntil = time + 500 + Math.random() * 1500;
            setImage(standingPng);
          }
          chooseDirection();
        }
        if (time >= pausedUntil) {
          x += Math.cos(angle) * speed * delta;
          y += Math.sin(angle) * speed * delta;
        }
      }
    }
    // Bounce away from screen edges
    const maxX = Math.max(0, window.innerWidth - size);
    const maxY = Math.max(0, window.innerHeight - size);
    if (runningAway) {
      // Allow the cockroach to leave without bouncing.
      const fullyOutside =
        x < -size ||
        x > window.innerWidth ||
        y < -size ||
        y > window.innerHeight;
      if (fullyOutside) {
        runningAway = false;
        SAVAI_ROTATION.finishVisit("cockroach");
        requestAnimationFrame(animateCockroach);
        return;
      }
    } else {
      // Bounce normally while wandering.
      if (x < 0 || x > maxX) {
        angle = Math.PI - angle;
        x = Math.max(0, Math.min(maxX, x));
      }
      if (y < 0 || y > maxY) {
        angle = -angle;
        y = Math.max(0, Math.min(maxY, y));
      }
    }
    // GIF faces right at 0 degrees
    const degrees = angle * 180 / Math.PI;
    cockroach.style.transform =
      `translate3d(${x}px, ${y}px, 0) rotate(${degrees}deg)`;
    // Position speech near cockroach
    if (quoting) {
      const width = speech.offsetWidth;
      const height = speech.offsetHeight;
      const speechX = x + size / 2 - width / 2;
      let speechY = y - height + 5;
      if (speechY < 8) {
        speechY = y + size + 10;
      }
      speech.style.left = speechX + "px";
      speech.style.top = speechY + "px";
    } else {
      speech.classList.remove("visible");
    }
    requestAnimationFrame(animateCockroach);
  }
  requestAnimationFrame(animateCockroach);
})();
/* =====================================
 SAVAI - PETTY GHOST
===================================== */
(function () {
  "use strict";
  const floatingGif = "/images/ghost-floating.gif";
  const stillPng = "/images/ghost.png";
  [floatingGif, stillPng].forEach(src => {
    const preload = new Image();
    preload.src = src;
  });
  const quotes = [
    "I came back from the dead just to judge your choices.",
    "Boo. Sorry, I thought your browser history was scarier.",
    "I've haunted houses with more personality than you.",
    "Even in the afterlife, I can't escape your nonsense.",
    "You're the reason I prefer being invisible.",
    "I'm literally a ghost and you still have less presence.",
    "Don't worry. Your common sense is haunting somewhere else.",
    'I died once. Listening to you feels like a subscription.',
    'The cemetery is quieter, and the corpses are better company.',
    'I tried to possess you, but there was nothing useful to operate.',
    'Your personality is the reason haunted houses charge admission.',
    'Hell sent me back. Apparently, your bullshit exceeds their storage limit.',
    'I have unfinished business, but your browser history is a whole crime scene.',
  ];
  const ghost = document.createElement("button");
  ghost.id = "savai-ghost";
  ghost.type = "button";
  ghost.setAttribute("aria-label", "Annoy the petty ghost");
  const image = document.createElement("img");
  image.src = floatingGif;
  image.alt = "";
  image.draggable = false;
  ghost.appendChild(image);
  document.body.appendChild(ghost);
  const speech = document.createElement("div");
  speech.className = "ghost-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  const size = 100;
  let x = window.innerWidth * 0.65;
  let y = window.innerHeight * 0.3;
  let vx = 18;
  let vy = -10;
  let lastTime = 0;
  let nextFadeAt = 0;
  let fadeStart = 0;
  let phase = "floating";
  let quoteUntil = 0;
  let previousQuote = -1;
  let wasActive = false;
  let disappearing = false;
  function setImage(src) {
    if (!image.src.endsWith(src)) image.src = src;
  }
  function chooseNewPosition() {
    const maxX = Math.max(0, window.innerWidth - size - 16);
    const maxY = Math.max(0, window.innerHeight - size - 16);
    x = 8 + Math.random() * maxX;
    y = 8 + Math.random() * maxY;
    vx = (Math.random() < 0.5 ? -1 : 1) * (12 + Math.random() * 17);
    vy = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 12);
  }
  function showQuote() {
    if (!SAVAI_ROTATION.isActive("ghost")) return;
    let index;
    do {
      index = Math.floor(Math.random() * quotes.length);
    } while (index === previousQuote && quotes.length > 1);
    previousQuote = index;
    speech.textContent = quotes[index];
    quoteUntil = performance.now() + 4500;
    SAVAI_ROTATION.holdUntil(quoteUntil);
    phase = "floating";
    ghost.style.opacity = "1";
    setImage(stillPng);
    speech.style.visibility = ""; // Allow a new quote after dismissal.
    speech.classList.add("visible");
  }
  ghost.addEventListener("click", showQuote);
  function animateGhost(time) {
    if (!lastTime) lastTime = time;
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    if (!manageCharacter("ghost", ghost, speech, () => {
      quoteUntil = 0;
      disappearing = false;
    })) {
      ghost.style.opacity = "0";
      setImage(floatingGif);
      wasActive = false;
      requestAnimationFrame(animateGhost);
      return;
    }
    if (!wasActive) {
      wasActive = true;
      phase = "floating";
      ghost.style.opacity = "1";
      setImage(floatingGif);
      nextFadeAt = time + 3500 + Math.random() * 3000;
    }
    const quoting = time < quoteUntil;
    // Begin the final disappearance when the visit expires.
    if (
      SAVAI_ROTATION.exiting &&
      !disappearing &&
      !quoting
    ) {
      disappearing = true;
      phase = "fading-out";
      fadeStart = time;
      // Make sure the fade starts from full visibility.
      ghost.style.opacity = "1";
    }
    if (quoting) {
      ghost.style.opacity = "1";
      setImage(stillPng);
    } else {
      setImage(floatingGif);
      if (phase === "floating") {
        x += vx * delta;
        y += vy * delta;
        const maxX = Math.max(0, window.innerWidth - size);
        const maxY = Math.max(0, window.innerHeight - size);
        if (x <= 0 || x >= maxX) vx *= -1;
        if (y <= 0 || y >= maxY) vy *= -1;
        x = Math.max(0, Math.min(maxX, x));
        y = Math.max(0, Math.min(maxY, y));
        ghost.style.opacity = "1";
        if (time >= nextFadeAt) {
          phase = "fading-out";
          fadeStart = time;
        }
      } else if (phase === "fading-out") {
        const progress = Math.min((time - fadeStart) / 1100, 1);
        ghost.style.opacity = String(1 - progress * 0.98);
        if (progress >= 1) {
          if (disappearing) {
            // Final fade completed — finish this visit.
            ghost.style.opacity = "0";
            disappearing = false;
            SAVAI_ROTATION.finishVisit("ghost");
            requestAnimationFrame(animateGhost);
            return;
          }
          // Normal teleportation during an active visit.
          chooseNewPosition();
          phase = "fading-in";
          fadeStart = time;
        }
      } else if (phase === "fading-in") {
        const progress = Math.min((time - fadeStart) / 1100, 1);
        ghost.style.opacity = String(0.02 + progress * 0.98);
        if (progress >= 1) {
          phase = "floating";
          nextFadeAt = time + 3500 + Math.random() * 3000;
        }
      }
      speech.classList.remove("visible");
    }
    const bob = quoting ? 0 : Math.sin(time * 0.002) * 6;
    ghost.style.transform = `translate3d(${x}px, ${y + bob}px, 0)`;
    if (quoting) {
      const bubbleWidth = speech.offsetWidth;
      const bubbleHeight = speech.offsetHeight;
      const bubbleX = x + size / 2 - bubbleWidth / 2;
      let bubbleY = y - bubbleHeight - 8;
      if (bubbleY < 8) bubbleY = y + size + 12;
      speech.style.left = bubbleX + "px";
      speech.style.top = bubbleY + "px";
    }
    requestAnimationFrame(animateGhost);
  }
  requestAnimationFrame(animateGhost);
})();
/* =====================================
 SAVAI - GRIM REAPER CINEMATIC VISIT
 4s walk + 4.5s quote + 0.5s fade + 2s smoke
===================================== */
(function () {
  "use strict";
  // Change these paths only if your saved GIF filenames differ.
  const walkingGif = "/images/grim-reaper-walking.gif";
  const standingGif = "/images/grim-reaper.gif";
  const smokeGif = "/images/reaper-smoke.gif";
  [walkingGif, standingGif, smokeGif].forEach(src => {
    const preload = new Image();
    preload.src = src;
  });
  const quotes = [
    "I came for your future. Apparently, it already left.",
    "Relax. I'm just here to collect your bad decisions.",
    "Even the afterlife has rejected your application.",
    "Your browser history scared me more than death.",
    "I've seen the end. You're still procrastinating.",
    "I had a schedule until I saw your life choices.",
    "Don't worry. I'm not here for you. Yet.",
    'I checked your destiny. Even the plot twist gave up.',
    'Your ambition is on life support, and I am not the attending physician.',
    'I brought a scythe, not a shovel. Stop digging your own grave.',
    'Your excuses are so old they qualify for a funeral.',
    'The underworld has standards. You would fail the interview.',
    'I came to collect a soul, not sort through this landfill of decisions.',
  ];
  function revealSoulWhisper(element, message) {
    // Cancel any previous reveal animation
    if (element.soulWhisperTimer) {
      clearTimeout(element.soulWhisperTimer);
    }
    element.textContent = "";
    const characters = Array.from(message);
    const duration = 800;
    const interval = duration / Math.max(characters.length, 1);
    let index = 0;
    function revealNext() {
      if (index >= characters.length) {
        element.soulWhisperTimer = null;
        return;
      }
      element.textContent += characters[index];
      index++;
      element.soulWhisperTimer =
        setTimeout(revealNext, interval);
    }
    revealNext();
  }
  const reaper = document.createElement("div");
  reaper.id = "savai-reaper";
  reaper.setAttribute("aria-hidden", "true");
  const image = document.createElement("img");
  image.src = walkingGif;
  image.alt = "";
  image.draggable = false;
  reaper.appendChild(image);
  document.body.appendChild(reaper);
  const speech = document.createElement("div");
  speech.className = "reaper-speech";
  speech.setAttribute("role", "status");
  document.body.appendChild(speech);
  const smoke = document.createElement("img");
  smoke.id = "savai-reaper-smoke";
  smoke.alt = "";
  smoke.draggable = false;
  smoke.style.display = "none";
  document.body.appendChild(smoke);
  const WALK = 4000;
  const QUOTE = 4500;
  const VANISH = 500;
  const SMOKE = 2000;
  const TOTAL = WALK + QUOTE + VANISH + SMOKE;
  const SIZE = 125; // Match #savai-reaper width in CSS
  let phase = "idle";
  let startedAt = 0;
  let fromLeft = true;
  let previousQuote = -1;
  let finishedThisVisit = false;
  function setImage(src) {
    if (!image.src.endsWith(src)) image.src = src;
  }
  function positionQuote(x, y) {
    const w = speech.offsetWidth;
    const h = speech.offsetHeight;
    const left = x + SIZE / 2 - w / 2;
    let top = y - h + 28; // Bring quote 36px closer to Reaper
    if (top < 8) top = y + SIZE + 8;
    speech.style.left = left + "px";
    speech.style.top = top + "px";
  }
  function startVisit(time) {
    phase = "walking";
    startedAt = time;
    fromLeft = Math.random() < 0.5;
    finishedThisVisit = false;
    reaper.style.opacity = "1";
    reaper.style.display = "block";
    image.style.transform = fromLeft ? "scaleX(1)" : "scaleX(-1)";
    setImage(walkingGif);
    speech.classList.remove("visible");
    speech.classList.remove("soul-dissolve");
    speech.style.visibility = "visible";
    speech.style.opacity = "";
    smoke.style.display = "none";
    // Prevent the rotation controller from cutting off the smoke.
    SAVAI_ROTATION.holdUntil(time + TOTAL + 50);
  }
  function animate(time) {
    const active = manageCharacter("reaper", reaper, speech);
    if (!active) {
      phase = "idle";
      finishedThisVisit = false;
      if (smoke.style.display !== "none") {
        smoke.style.display = "none";
      }
      requestAnimationFrame(animate);
      return;
    }
    if (phase === "idle" && !finishedThisVisit) startVisit(time);
    if (finishedThisVisit) {
      requestAnimationFrame(animate);
      return;
    }
    const elapsed = time - startedAt;
    const centerX = (window.innerWidth - SIZE) / 2;
    const REAPER_HEIGHT = 150;
    const GROUND_GAP = -20;
    const centerY = Math.max(
      0,
      window.innerHeight - REAPER_HEIGHT - GROUND_GAP
    );
    const startX = fromLeft ? -SIZE : window.innerWidth;
    const x = elapsed < WALK
      ? startX + (centerX - startX) * Math.min(elapsed / WALK, 1)
      : centerX;
    reaper.style.transform = `translate3d(${x}px, ${centerY}px, 0)`;
    if (elapsed < WALK) {
      phase = "walking";
      setImage(walkingGif);
      reaper.style.opacity = "1";
    } else if (elapsed < WALK + QUOTE) {
      if (phase !== "quoting") {
        phase = "quoting";
        setImage(standingGif);
        // Standing GIF faces forward; do not mirror it.
        image.style.transform = "scaleX(1)";
        let index;
        do {
          index = Math.floor(Math.random() * quotes.length);
        } while (index === previousQuote && quotes.length > 1);
        previousQuote = index;
        revealSoulWhisper(speech, quotes[index]);
        speech.classList.add("visible");
      }
      positionQuote(centerX, centerY);
    } else if (elapsed < WALK + QUOTE + VANISH) {
      if (phase !== "vanishing") {
        phase = "vanishing";
        // Stop the typing animation if still running
        clearTimeout(speech.soulWhisperTimer);
        // Start the supernatural dissolve
        speech.classList.add("soul-dissolve");
      }
      const progress = (elapsed - WALK - QUOTE) / VANISH;
      reaper.style.opacity = String(Math.max(0, 1 - progress));
    } else if (elapsed < TOTAL) {
      if (phase !== "smoke") {
        phase = "smoke";
        reaper.style.display = "none";
        speech.classList.remove("visible");
        speech.classList.remove("soul-dissolve");
        speech.style.visibility = "hidden";
        speech.style.opacity = "0";
        smoke.style.left = (centerX + SIZE / 2) + "px";
        smoke.style.top = (centerY + SIZE / 2) + "px";
        // Reset GIF playback by assigning a fresh src at each visit.
        smoke.removeAttribute("src");
        smoke.src = smokeGif;
        smoke.style.display = "block";
      }
    } else {
      phase = "done";
      finishedThisVisit = true;
      reaper.style.display = "none";
      smoke.style.display = "none";
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
/* =====================================
 SAVAI - CLICK OUTSIDE TO DISMISS QUOTES
 Visual dismissal only: animation timers and movement stay unchanged.
===================================== */
(function () {
  "use strict";
  const characterSelector = [
    "#savai-fly",
    "#savai-truck",
    "#savai-crow",
    "#savai-ufo",
    "#savai-cockroach",
    "#savai-ghost",
    "#savai-reaper"
  ].join(", ");
  const quoteSelector = [
    ".fly-speech",
    ".truck-speech",
    ".crow-speech",
    ".ufo-speech",
    ".cockroach-speech",
    ".ghost-speech",
    ".reaper-speech"
  ].join(", ");
  document.addEventListener("click", function (event) {
    // Clicking a character should display its quote, not dismiss it.
    if (event.target instanceof Element &&
      event.target.closest(characterSelector)) {
      return;
    }
    document.querySelectorAll(quoteSelector).forEach(function (speech) {
      if (speech.classList.contains("visible")) {
        speech.classList.remove("visible");
        // The truck's frame loop can re-add "visible" until its timer ends.
        // Inline visibility keeps the dismissed quote hidden until next click.
        speech.style.visibility = "hidden";
      }
    });
  });
})();