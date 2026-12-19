"use strict";
const app = document.querySelector("main"),
  A = {},
  names = ["Milk Tea", "Pizza", "Cake", "Ice Cream"],
  items = [
    "pearl",
    "jelly",
    "ice",
    "pepperoni",
    "mushroom",
    "basil",
    "berry",
    "sprinkles",
    "cream",
  ],
  saved = [],
  pi = Math.PI,
  T = 2 * pi,
  { sin, cos, min, max, random, hypot } = Math;
const low = {
    get matches() {
      return (
        prefs.reduce || matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    },
  },
  wide = matchMedia("(orientation: landscape)");
for (let n of [
  ...items,
  ..."cat bag sponge iced dough cheese plate tap drink pizza cake logo".split(
    " ",
  ),
]) {
  A[n] = new Image();
  A[n].src = "assets/" + n + ".webp";
}
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
let k = -1,
  s,
  c,
  g,
  time = 0,
  last = 0,
  idle = 0,
  hold,
  muted = false,
  audio,
  voices = 0,
  H = 800,
  scale = 1,
  acc = 0,
  slow = false;
try {
  muted = localStorage.quiet === "1";
} catch {}
// Keep one looping source across station changes. Quiet mode covers both channels.
let musicOn = true,
  theme,
  musicGain,
  loading;
try {
  musicOn = localStorage.music !== "0";
} catch {}
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let mixBus;
function audioReady() {
  if (!AudioEngine || document.hidden) return false;
  if (!audio || audio.state === "closed") {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {}
    try {
      audio = new AudioEngine();
      mixBus = audio.createGain();
      mixBus.connect(audio.destination);
      theme = musicGain = loading = null;
      voices = 0;
    } catch {
      return false;
    }
  }
  mixBus.gain.value = muted || mic ? 0 : 1;
  if (audio.state !== "running") audio.resume().catch(() => {});
  return true;
}
function syncTheme() {
  if (!audio || document.hidden) return;
  if (mixBus) mixBus.gain.value = muted || mic ? 0 : 1;
  if (!muted && audio.state === "suspended") audio.resume().catch(() => {});
  if (musicGain) {
    musicGain.gain.setTargetAtTime(
      musicOn && !muted && !mic ? prefs.music : 0,
      audio.currentTime,
      0.04,
    );
  }
  if (theme || loading || muted || !musicOn) return;
  let engine = audio;
  loading = fetch("assets/mimi.wav")
    .then((r) => {
      if (!r.ok) throw Error();
      return r.arrayBuffer();
    })
    .then((data) => engine.decodeAudioData(data))
    .then((buffer) => {
      if (engine !== audio) return;
      musicGain = audio.createGain();
      musicGain.gain.value = 0;
      musicGain.connect(mixBus);
      theme = audio.createBufferSource();
      theme.buffer = buffer;
      theme.loop = true;
      theme.connect(musicGain);
      theme.start();
      syncTheme();
    })
    .catch(() => {
      loading = null;
    });
}
function unlockMusic() {
  if (muted || !audioReady()) return;
  syncTheme();
}
// Resume inside an actual mobile activation, including pointer-only controls.
for (const event of ["touchend", "pointerup", "click"])
  document.addEventListener(event, unlockMusic, {
    capture: true,
    passive: true,
  });
for (const event of ["pageshow", "focus"])
  window.addEventListener(event, () => {
    if (audio && !muted && !document.hidden) unlockMusic();
  });
window.addEventListener("pagehide", () => {
  resetSensors();
  release();
  audio?.suspend().catch(() => {});
});

document.addEventListener("keydown", unlockMusic);
function sound(kind = 0) {
  if (muted || mic || !prefs.volume || voices >= 6 || !audioReady()) return;
  let a = audio,
    t = a.currentTime,
    d = [0.15, 0.72, 0.55, 0.21, 0.35][kind],
    o = a.createOscillator(),
    v = a.createGain();
  o.frequency.setValueAtTime([310, 135, 660, 210, 450][kind], t);
  o.frequency.exponentialRampToValueAtTime(
    [740, 250, 990, 65, 70][kind],
    t + d * 0.65,
  );
  if (kind === 1 || kind === 4) {
    let buffer = a.createBuffer(1, Math.floor(a.sampleRate * d), a.sampleRate),
      b = buffer.getChannelData(0),
      samp = 0;
    for (let i = 0; i < b.length; i++)
      b[i] = samp = 0.89 * samp + 0.18 * (random() - 0.5);
    let src = a.createBufferSource();
    src.buffer = buffer;
    src.connect(v);
    src.start();
    v.gain.value = 0.36 * prefs.volume;
    o.disconnect();
  } else {
    o.connect(v);
    v.gain.value = 0.08 * prefs.volume;
  }
  v.gain.setValueAtTime(v.gain.value, t);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  v.connect(mixBus);
  voices++;
  o.onended = () => {
    voices--;
    v.disconnect();
  };
  o.start();
  o.stop(t + d);
}
const paths = {
  Music:
    "M17 35V13L40 7V29 M17 19L40 13 M17 35a6 5 0 1 1 -12 0a6 5 0 1 1 12 0 M40 29a6 5 0 1 1 -12 0a6 5 0 1 1 12 0",
  Home: "M4 23L25 4 46 23H40V44H30V30H20V44H10V23Z",
  Sound: "M3 19H12L24 9V41L12 31H3Z M31 17Q39 25 31 33 M38 10Q53 25 38 40",
  Muted: "M3 19H12L24 9V41L12 31H3Z M32 18L45 32 M45 18L32 32",
  Finish: "M7 25L20 38 43 12",
  Replay: "M10 20A16 16 0 1 1 11 34 M10 6V20H24",
};
function icon(n) {
  let col = n === "Finish" ? "white" : "#843b0e";
  return (
    '<svg viewBox="0 0 50 50" aria-hidden="true"><path stroke-linejoin="round" stroke-linecap="round" stroke="' +
    col +
    '" stroke-width="' +
    (n === "Finish" ? 10 : 4) +
    '" fill="' +
    (["Finish", "Replay"].includes(n) ? "none" : col) +
    '" d="' +
    paths[n] +
    '"/></svg>'
  );
}

const list = (t) => t.split(" "),
  clamp = (x, a, b) => min(b, max(a, x));
const recipes = [
  list(
    "brown strawberry matcha taro chocolate mango cookies blueberry watermelon banana rainbow gift",
  ),
  list(
    "pep hamPie fungi veg heartPie kittyPie quattro meat baconPie shrimp chicken gift",
  ),
  list(
    "pinkCake cocoa rainbow blueCake unicorn kittyCake vanilla mangoCake velvet cookies crown gift",
  ),
  list("soft stack pop sundae"),
];
const labels = [
  "Brown sugar|Strawberry|Matcha|Taro|Chocolate|Mango|Cookies and cream|Blueberry|Watermelon|Banana|Rainbow|Create your own",
  "Pepperoni|Hawaiian|Mushroom|Veggie|Heart|Kitty|Cheese|Meat lovers|Bacon|Seafood|BBQ chicken|Create your own",
  "Strawberry|Chocolate|Rainbow|Blueberry|Unicorn|Kitty|Vanilla|Mango|Red velvet|Cookies and cream|Princess|Create your own",
  "Soft serve|Scoop|Popsicle|Sundae",
].map((t) => t.split("|"));
const flows = [
  "cups pour stir drink",
  "mix knead roll sauce toppings oven cool cut eat",
  "mix mold oven cool layers icing decorate candles blow cut eat",
  "flavor vessel dispense finish eat",
];
const colors = [
  "#e4a261",
  "#ff92ab",
  "#9ccc61",
  "#bc95ea",
  "#865039",
  "#ffb423",
  "#fff3db",
  "#9286ee",
  "#ff6377",
  "#ffe475",
  "#8bdfff",
  "#ffa4d1",
];
const colorMap = {
  brown: 0,
  strawberry: 1,
  matcha: 2,
  taro: 3,
  chocolate: 4,
  mango: 5,
  cookies: 6,
  blueberry: 7,
  watermelon: 8,
  banana: 9,
  rainbow: 10,
  vanilla: 6,
  berry: 1,
  bar: 4,
  blue: 7,
  gold: 5,
  melon: 8,
  coco: 6,
  cream: 6,
  swirl: 1,
  soft: 6,
  scoop: 1,
  leaf: 2,
  basil: 2,
  unicorn: 3,
  caramel: 0,
  mint: 2,
  grape: 3,
  sugar: 6,
};
const flavours = list(
  "vanilla bar berry gold taro cookie mint blue banana melon rainbow caramel matcha coco bear unicorn chocolate strawberry cookies blueberry watermelon mango",
);
const extras = list(
  "berry sprinkles cream cherry blue syrup bar cookie macaron bear marsh gold heart star swirl jam banana melon coco rainbow chocolate",
);
const pizzaItems = list(
  "pepperoni mushroom basil ham bacon sausage chicken shrimp tomato pepper olive onion pineapple corn shred egg red white",
);
const presets = [
  "pepperoni pepperoni basil",
  "pineapple ham",
  "mushroom basil",
  "pepper tomato olive onion",
  "pepperoni basil",
  "olive tomato mushroom",
  "shred white",
  "ham sausage pepperoni",
  "bacon shred",
  "shrimp basil",
  "chicken bbq",
  "",
];
const aliases = {
  light: "star",
  mint: "basil",
  caramel: "brown",
  leaf: "basil",
  grape: "taro",
  round: "dough",
  square: "pan",
  flower: "swirl",
  kitty: "cat",
  bunny: "bow",
  mini: "drink",
  starCup: "star",
  dome: "drink",
  twist: "soft",
  cone2: "cone",
  cone3: "cone",
  cone4: "cone",
  wood: "stick",
  candle: "cake",
  number: "party",
  striped: "drink",
  curly: "soft",
  clear: "ice",
  stripe: "candy",
  candy: "sprinkles",
  pink: "berry",
  vanilla: "vanilla",
  sauce: "red",
  yeast: "sugar",
  milk: "water",
  tea: "brown",
  honey: "brown",
  black: "pearl",
  pinkBoba: "pearl",
  goldBoba: "pearl",
  rainbowBoba: "pearl",
  sun: "star",
  waterTap: "water",
  lid: "drink",
  tip1: "cream",
  tip2: "star",
  tip3: "swirl",
  tip4: "bow",
  tip5: "basil",
  tip6: "whip",
  pinkCone: "soft",
  blueCone: "stack",
  chocCone: "bar",
  glass: "bowl",
  bbq: "bbq",
  caramelSauce: "syrup",
  scoopTool: "spoon",
  straw: "drink",
  heartJelly: "heart",
  soda: "water",
  shake: "blender",
  cutter4: "cutter",
  cutter6: "cutter",
  cutter8: "cutter",
  wafer: "cone",
  cheddar: "shred",
  parmesan: "shred",
  coffee: "brown",
};
const menus = {
  cups: list("drink mini kitty bunny heart starCup dome"),
  pour: list(
    "pearl jelly ice black goldBoba rainbowBoba heartJelly star marsh berry gold blue brown strawberry matcha taro chocolate mango cookies blueberry watermelon banana rainbow vanilla",
  ),
  stir: list(
    "jam cream straw syrup caramelSauce bar heart star kitty striped rainbow clear curly lid twist shake spoon bow",
  ),
  knead: ["paw"],
  roll: list("round heart kitty"),
  sauce: list("red white bbq shred pesto"),
  toppings: pizzaItems.concat(["cheddar", "parmesan", "pesto"]),
  mold: list("round square heart star flower kitty bunny"),
  layers: list("sponge cream berry"),
  icing: list(
    "berry vanilla bar mint blue gold rainbow caramel tip1 tip2 tip3 tip4 tip5 tip6 swirl",
  ),
  decorate: extras,
  candles: list("candle number star heart rainbow pink"),
  flavor: flavours.slice(0, 16).concat(["chocolate", "mango"]),
  vessel: list("cone blueCone chocCone pinkCone glass kitty bunny"),
  dispense: ["berry", "vanilla", "bar", ...flavours.slice(3)],
  finish: list(
    "cherry syrup sprinkles caramelSauce jam cookie bar marsh berry gold wafer cream chocolate heart star",
  ),
  wash: list("water spongePad paw"),
  closet: list("hat crown bow glasses apron berry pizza stack"),
  room: list(
    "fridge cabinet sink blender fan berry water sugar scoop balloons gift light",
  ),
  party: list("balloons hat gift party cake star"),
  album: list("heart star bow"),
};
// Recipes control both the picture tray and the food it produces.
const fruitCuts = {
  berry: "cutBerry",
  gold: "cutMango",
  blue: "cutBlue",
  banana: "cutBanana",
  melon: "cutMelon",
  pineapple: "cutPine",
  cutOrange: "cutOrange",
  cutKiwi: "cutKiwi",
  cherry: "cutCherry",
};
const teaMenus = [
  ["black jelly ice", "caramelSauce cream striped"],
  ["berry pearl ice", "jam cream heart"],
  ["jelly black ice", "cream marsh clear"],
  ["black jelly ice", "cream star curly"],
  ["bar black ice", "syrup cream cookie"],
  ["gold goldBoba ice", "cream star clear"],
  ["cookie black ice", "cream syrup bar"],
  ["blue pearl ice", "cream star clear"],
  ["melon jelly ice", "heart clear pearl"],
  ["banana goldBoba ice", "cream caramelSauce striped"],
  ["rainbowBoba heartJelly star", "rainbow cream heart"],
];
const pizzaMenus = [
  "pepperoni basil shred",
  "ham pineapple shred",
  "mushroom basil shred",
  "pepper tomato olive onion corn basil",
  "pepperoni basil shred",
  "olive tomato mushroom",
  "shred cheddar parmesan",
  "ham sausage pepperoni bacon",
  "bacon shred tomato",
  "shrimp basil tomato",
  "chicken onion shred",
];
const cakeMenus = [
  "berry cream sprinkles",
  "bar cookie syrup cream",
  "sprinkles cream star heart",
  "blue cream macaron",
  "star sprinkles cream heart",
  "heart cream bow",
  "cream swirl sprinkles",
  "gold cream cherry",
  "berry cream heart",
  "cookie cream bar",
  "crown cream star heart",
];
const iceMenus = [
  "sprinkles syrup cherry jam wafer cookie bar heart star",
  "cherry syrup sprinkles caramelSauce cookie marsh berry wafer",
  "cutKiwi gold berry cutOrange blue melon sprinkles",
  "cherry syrup sprinkles caramelSauce jam cookie bar marsh berry gold wafer cream chocolate heart star",
];
const customPour =
  "berry gold blue banana melon pineapple cherry cutKiwi cutOrange pearl jelly ice black goldBoba rainbowBoba heartJelly star marsh brown strawberry matcha taro chocolate mango cookies blueberry watermelon rainbow vanilla";
function matched() {
  if (k === 0) {
    if (stage === "pour") return s.r === 11 ? customPour : teaMenus[s.r][0];
    if (stage === "stir" && s.r !== 11) return teaMenus[s.r][1];
  }
  if (k === 1 && s.r !== 11) {
    if (stage === "roll") return s.shape;
    if (stage === "sauce")
      return s.r === 10 ? "bbq" : s.r === 6 ? "white shred" : "red shred";
    if (stage === "toppings") return pizzaMenus[s.r];
  }
  if (k === 2 && s.r !== 11) {
    let main = cakeMenus[s.r].split(" ")[0];
    if (stage === "mix") return "flour egg milk butter sugar mixer";
    if (stage === "layers") return "sponge cream " + main;
    if (stage === "mold") return s.shape;
    if (stage === "icing") return s.icing + " tip1 tip2 tip3 tip4 tip5 tip6";
    if (stage === "decorate") return cakeMenus[s.r];
  }
  if (k === 3) {
    if (stage === "vessel" && s.r === 3) return "glass kitty bunny";
    if (stage === "vessel" && s.r === 0)
      return "cone blueCone chocCone pinkCone";
    if (stage === "dispense" || stage === "flavor")
      return s.r === 2
        ? "berry gold blue melon banana cutOrange cutKiwi pineapple stick"
        : "berry vanilla bar gold taro cookie mint blue banana melon rainbow caramel matcha coco bear unicorn";
    if (stage === "finish") return iceMenus[s.r];
  }
}
Object.assign(colorMap, {
  cutKiwi: 2,
  cutOrange: 5,
  pineapple: 5,
  cookie: 6,
  bear: 1,
});
const prefs = {
  easy: true,
  music: 0.135,
  volume: 0.9,
  voice: false,
  lang: "en",
  mic: true,
  motion: true,
  buzz: true,
  reduce: false,
  quality: 3,
  age: 3,
  wear: "",
};
let album = [];
try {
  Object.assign(prefs, JSON.parse(localStorage.mimiSettings || "{}"));
  // Earlier builds stored false even when the user never configured either switch.
  if (prefs.deviceDefaults !== 2) {
    prefs.deviceDefaults = 2;
    prefs.mic = true;
    prefs.motion = true;
    save();
  }
  album = JSON.parse(localStorage.mimiShelf || "[]");
} catch {}
function save() {
  try {
    localStorage.mimiSettings = JSON.stringify(prefs);
  } catch {}
}
function art(n) {
  n = aliases[n] || n;
  if (!A[n]) {
    let im = (A[n] = new Image());
    im.src = "assets/" + n + ".webp";
  }
  return A[n];
}
function img(n) {
  return '<img alt="" draggable=false src="' + art(n).src + '">';
}
Object.assign(paths, {
  Next: "M15 6L39 25 15 44Z",
  Back: "M35 6L11 25 35 44Z",
  More: "M10 24a2 2 0 1 0 1 0 M25 24a2 2 0 1 0 1 0 M40 24a2 2 0 1 0 1 0",
  Tilt: "M5 11L26 4L37 39L16 46Z M35 5Q45 8 45 20L40 15",
  Settings:
    "M25 9A16 16 0 1 1 24.99 9 M25 19A6 6 0 1 0 25.01 19 M25 4V9 M25 41V46 M4 25H9 M41 25H46",
});
let screen = "menu",
  stage = "",
  page = 0,
  choice = 0,
  loopTime = 0,
  tilt = 0,
  target = 0,
  drinking = false,
  eye = 0,
  wind = 0,
  mic,
  analysisNode,
  meter,
  streamId = 0,
  lastSip = 0,
  lastShake = 0,
  partyMode = false,
  record = 0,
  noticeTimer;
const elapsed = (t, d) => (low.matches ? 1 : clamp((time - t) / d, 0, 1));
function wake() {
  idle = time;
  app.querySelector(".hint")?.classList.remove("hint");
  app.querySelector(".demo")?.remove();
}
function release() {
  hold = null;
}
function tip(msg) {
  app.querySelector(".tip")?.remove();
  let p = el("div", "tip");
  p.textContent = msg;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => p.remove(), 2400);
}
function el(tag, cls = "", parent = app) {
  let b = document.createElement(tag);
  b.className = cls;
  parent.append(b);
  return b;
}
function button(name, fn, picture = name, cls = "bubble", parent = app) {
  let b = el("button", cls, parent);
  b.setAttribute("aria-label", name);
  b.innerHTML = paths[picture] ? icon(picture) : img(picture);
  b.onclick = (e) => {
    wake();
    unlockMusic();
    fn(e);
  };
  return b;
}
function chirp(freq = 480, d = 0.16, ratio = 1.4, delay = 0, type = "sine") {
  if (!audio || mic || muted || !prefs.volume || voices > 7) return;
  let o = audio.createOscillator(),
    v = audio.createGain(),
    t = audio.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * ratio, t + d);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(0.055 * prefs.volume, t + 0.012);
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v);
  v.connect(mixBus);
  o.start(t);
  o.stop(t + d);
  voices++;
  o.onended = () => {
    voices--;
    v.disconnect();
  };
}
function say(n = 0) {
  if (muted || mic) return;
  chirp(570, 0.26, 1.6);
  chirp(850, 0.19, 0.86, 0.18);
  if (!prefs.voice || !window.speechSynthesis) return;
  let v = new SpeechSynthesisUtterance(
    (prefs.lang === "en"
      ? ["Yummy!", "Wow!", "Happy birthday!", "Thank you!", "Meow!"]
      : ["Lami!", "Wow!", "Happy birthday!", "Salamat!", "Meow!"])[n],
  );
  let voice = speechSynthesis
    .getVoices()
    .find((x) => x.localService && x.lang.startsWith("en"));
  if (!voice) return;
  v.voice = voice;
  v.pitch = 1.5;
  v.volume = 0.45 * prefs.volume;
  speechSynthesis.cancel();
  speechSynthesis.speak(v);
}
function vibe() {
  if (prefs.buzz && !muted) navigator.vibrate?.(12);
}
let requesting = false,
  sensorPending = false,
  motionGranted = false,
  sensorTimer,
  lastOrientation = -5000,
  lastSignal = -5000,
  neutral,
  lean = 0,
  tippingSince = null;
function micStatus(status) {
  let b = app.querySelector('[aria-label="Blow"]');
  if (!b) return;
  b.dataset.state = status;
  b.setAttribute("aria-pressed", String(status === "live"));
  b.title =
    status === "live"
      ? "Listening • tap to stop"
      : status === "waiting"
        ? "Allow microphone"
        : "Tap to enable microphone";
}
function stopMic() {
  streamId++;
  requesting = false;
  const stream = mic;
  mic = null;
  analysisNode?.disconnect();
  analysisNode = meter = null;
  wind = 0;
  stream?.getTracks().forEach((t) => t.stop());
  micStatus("off");
  if (stream) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch {}
  }
  syncTheme();
}
function resetSensors() {
  target = tilt = lean = 0;
  drinking = false;
  tippingSince = null;
  neutral = null;
  stopMic();
}
window.onblur = () => {
  release();
  // Some browsers blur the window while showing the permission sheet.
  if (!requesting) resetSensors();
};
document.onvisibilitychange = () => {
  release();
  last = 0;
  if (document.hidden) {
    resetSensors();
    audio?.suspend().catch(() => {});
    window.speechSynthesis?.cancel();
  } else if (!muted && audio) unlockMusic();
};
function motionStatus(state) {
  let b = app.querySelector('[aria-label="Enable tilt"]');
  if (!b) return;
  b.dataset.state = state;
  b.setAttribute("aria-pressed", String(state === "live"));
}
function checkSensor() {
  clearTimeout(sensorTimer);
  sensorTimer = setTimeout(() => {
    if (
      screen === "play" &&
      k === 0 &&
      stage === "drink" &&
      prefs.motion &&
      performance.now() - lastSignal > 2300
    ) {
      motionStatus("off");
      tip("No tilt signal • Tap the phone or paw");
    }
  }, 2600);
}
async function motion(manual = true) {
  if (sensorPending || (!manual && !prefs.motion)) return;
  const sources = [
    window.DeviceOrientationEvent,
    window.DeviceMotionEvent,
  ].filter(Boolean);
  sensorPending = true;
  try {
    if (!window.isSecureContext || !sources.length) throw Error();
    // Request in the same tap, before any asynchronous work drops activation.
    if (!motionGranted) {
      const asks = sources.filter(
        (C) => typeof C.requestPermission === "function",
      );
      if (asks.length) {
        const results = await Promise.allSettled(
          asks.map((C) => C.requestPermission()),
        );
        if (
          !results.some(
            (x) => x.status === "fulfilled" && x.value === "granted",
          )
        )
          throw Error();
      }
      motionGranted = true;
    }
    prefs.motion = true;
    save();
    if (manual) {
      neutral = null;
      tip("Hold upright, then tilt to sip");
    }
    checkSensor();
  } catch {
    motionStatus("off");
    if (manual || stage === "drink")
      tip(
        window.isSecureContext
          ? "Allow motion or tap the paw"
          : "Tilt needs HTTPS",
      );
  } finally {
    sensorPending = false;
  }
}
function sense(x, y, z) {
  if (
    !prefs.motion ||
    document.hidden ||
    k !== 0 ||
    screen !== "play" ||
    stage === "done"
  )
    return;
  const len = hypot(x, y, z);
  if (!(len > 0.1)) return;
  x /= len;
  y /= len;
  z /= len;
  let angle = window.screen?.orientation?.angle ?? window.orientation ?? 0;
  let sideways = angle === 90 ? -y : angle === 270 || angle === -90 ? y : x;
  lastSignal = performance.now();
  const horizontal = angle === 90 || angle === 270 || angle === -90;
  const upright = Math.abs(horizontal ? x : y);
  if (
    !neutral ||
    (!drinking && upright > Math.abs(neutral[horizontal ? 0 : 1]) + 0.06)
  )
    neutral = [x, y, z];
  let dot = x * neutral[0] + y * neutral[1] + z * neutral[2];
  let degrees = (Math.acos(clamp(dot, -1, 1)) * 180) / pi;
  lean = clamp(degrees / 65, 0, 1);
  target = clamp(
    Math.abs(sideways) * 1.35 > lean * 0.78 ? sideways * 1.35 : lean * 0.78,
    -1,
    1,
  );
  if (stage !== "drink") return;
  motionStatus("live");
  if (degrees > 33 || Math.abs(sideways) > 0.7) {
    tippingSince ??= time;
  } else if (degrees < 22 && Math.abs(sideways) < 0.54) {
    tippingSince = null;
    drinking = false;
  }
}
window.addEventListener("deviceorientation", (e) => {
  if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
  let b = (e.beta * pi) / 180,
    a = (e.gamma * pi) / 180;
  if (k === 0 && screen === "play" && prefs.motion)
    lastOrientation = performance.now();
  sense(sin(a) * cos(b), sin(b), cos(a) * cos(b));
});
window.addEventListener("devicemotion", (e) => {
  if (!prefs.motion || screen !== "play" || k || document.hidden) return;
  let v = e.accelerationIncludingGravity;
  if (
    v &&
    performance.now() - lastOrientation > 600 &&
    [v.x, v.y, v.z].every(Number.isFinite)
  )
    sense(v.x, v.y, v.z);
  let a = e.acceleration;
  if (
    stage === "stir" &&
    time - lastShake > 650 &&
    a &&
    hypot(a.x, a.y, a.z) > 10
  ) {
    lastShake = time;
    stir();
  }
});
async function listen() {
  if (!prefs.mic || !["cool", "blow"].includes(stage) || screen !== "play")
    return;
  if (mic || requesting) {
    stopMic();
    return;
  }
  let id = ++streamId;
  try {
    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      !audioReady()
    )
      throw Error();
    requesting = true;
    micStatus("waiting");
    const str = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: false,
        autoGainControl: false,
      },
      video: false,
    });
    if (id !== streamId || document.hidden) {
      str.getTracks().forEach((t) => t.stop());
      return;
    }
    requesting = false;
    mic = str;
    str.getAudioTracks()[0].onended = () => {
      if (mic === str) stopMic();
    };
    audioReady();
    window.speechSynthesis?.cancel();
    analysisNode = audio.createAnalyser();
    analysisNode.fftSize = 1024;
    meter = new Uint8Array(1024);
    // Deliberately no destination connection for the microphone.
    audio.createMediaStreamSource(str).connect(analysisNode);
    syncTheme();
    s.listening = time;
    s.breath = 0;
    s.noise = 0.012;
    micStatus("live");
  } catch {
    if (id !== streamId) return;
    stopMic();
    tip(
      window.isSecureContext
        ? "Allow the mic or tap the paw"
        : "Microphone needs HTTPS",
    );
  }
}
function breath(dt) {
  if (!mic) return;
  analysisNode.getByteTimeDomainData(meter);
  let sum = 0;
  for (let b of meter) sum += ((b - 128) / 128) ** 2;
  const rms = Math.sqrt(sum / meter.length),
    age = time - s.listening;
  if (age < 280) {
    s.noise = Math.min(0.045, 0.8 * s.noise + 0.2 * rms);
    return;
  }
  let threshold = clamp(s.noise * 2.65, 0.031, 0.115);
  if (rms < threshold * 0.8) s.noise = 0.965 * s.noise + 0.035 * rms;
  wind = 0.58 * wind + 0.42 * clamp(rms / threshold, 0, 1);
  s.breath = clamp(s.breath + (rms > threshold ? dt : -dt * 0.92), 0, 355);
  const b = app.querySelector('[aria-label="Blow"]');
  if (b) b.style.setProperty("--wind", wind.toFixed(2));
  if (s.breath >= 350) {
    stopMic();
    action("paw");
  } else if (age > 18000) {
    stopMic();
  }
}
function reset(cls) {
  release();
  wake();
  screen = cls;
  app.className = cls;
  app.replaceChildren();
  if (cls !== "play") {
    resetSensors();
    stage = "";
  }
}
function topControls(home = menu) {
  button("Home", home, "Home", "corner bubble");
  let m = button(
    muted ? "Muted" : "Sound",
    () => {
      muted = !muted;
      try {
        localStorage.quiet = +muted;
      } catch {}
      if (muted) {
        syncTheme();
        if (!mic) audio?.suspend().catch(() => {});
        window.speechSynthesis?.cancel();
      } else {
        unlockMusic();
        sound();
      }
      if (["cool", "blow"].includes(stage)) controls();
      m.innerHTML = icon(muted ? "Muted" : "Sound");
      m.setAttribute("aria-label", muted ? "Muted" : "Sound");
    },
    muted ? "Muted" : "Sound",
    "corner right bubble",
  );
}
function menu() {
  if (s) s.paused = time;
  reset("menu");
  k = -1;
  s = null;
  partyMode = false;
  let logo = button(
    "Mimi’s playroom",
    () => {
      say(4);
      extrasMenu();
    },
    "logo",
    "logo",
  );
  names.forEach((n, i) => {
    let b = button(
      n,
      () => {
        sound();
        if (saved[i] && saved[i].stage !== "done") resume(i);
        else select(i);
      },
      ["drink", "pizza", "cake", "stack"][i],
      "card" + (i === 0 || i === 3 ? " long" : ""),
    );
    b.style =
      "--i:" +
      i +
      ";top:" +
      (38.5 + i * 15.2) +
      "%;--c:" +
      ["#bdf6b8", "#fff475", "#ffbdcb", "#a8efff"][i] +
      ";--b:" +
      ["#81da81", "#ffbc32", "#ff7795", "#64bcfb"][i];
    el("span", "", b).textContent = n;
  });
  button("Playroom", extrasMenu, "More", "corner bubble");
  let settings = button(
    "Hold for parent settings",
    () => {},
    "Settings",
    "corner right bubble",
  );
  longPress(settings, parents);
}
function longPress(b, fn) {
  let timer;
  function end() {
    clearTimeout(timer);
  }
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    timer = setTimeout(() => {
      if (b.isConnected && !document.hidden) fn();
    }, 1200);
  };
  b.onlostpointercapture = b.onpointercancel = b.onpointerup = end;
  b.onkeydown = (e) => {
    if (!e.repeat && e.key === "Enter") timer = setTimeout(fn, 1200);
  };
  b.onkeyup = end;
}
function grid(title, entries, p = 0, back = menu, face = "cat") {
  reset("choose");
  topControls(back);
  el("img", "peek").src = art(face).src;
  el("h1").textContent = title;
  let panel = el("div", "grid" + (entries.length === 4 ? " four" : "")),
    maxPage = Math.ceil(entries.length / 6);
  entries.slice(6 * p, 6 * p + 6).forEach(([n, label, go], i) => {
    let b = button(label, go, n, "tile", panel);
    if (n === "gift" || n === "album") b.title = label;
  });
  function turn(dir) {
    grid(title, entries, (p + dir + maxPage) % maxPage, back, face);
    sound();
  }
  if (maxPage > 1) {
    let nav = el("div", "nav");
    button("Previous", () => turn(-1), "Back", "bubble", nav);
    el("span", "dots", nav).innerHTML = Array.from(
      { length: maxPage },
      (_, i) => (i === p ? "<b>●</b>" : "●"),
    ).join("");
    button("Next", () => turn(1), "Next", "bubble", nav);
    swipe(panel, turn);
  }
}
function swipe(el, fn) {
  let x, y;
  el.style.touchAction = "pan-y";
  el.addEventListener(
    "pointerdown",
    (e) => {
      x = e.clientX;
      y = e.clientY;
    },
    true,
  );
  el.addEventListener(
    "pointerup",
    (e) => {
      if (Math.abs(e.clientX - x) > 36 && Math.abs(e.clientY - y) < 36) {
        e.preventDefault();
        fn(e.clientX < x ? 1 : -1);
      }
    },
    true,
  );
}
function select(i) {
  k = i;
  grid(
    names[i],
    recipes[i].map((n, r) => [n, labels[i][r], () => start(i, r)]),
    0,
    menu,
    ["clap", "wow", "cat", "cat"][i],
  );
}
function resume(i) {
  k = i;
  s = saved[i];
  stage = s.stage;
  if (i === 0 && prefs.motion) motion(false);
  page = 0;
  let delta = time - (s.paused ?? time);
  for (let key of [
    "busy",
    "endAt",
    "started",
    "cooking",
    "changed",
    "active",
    "spin",
    "bite",
    "out",
    "react",
    "cutAt",
  ])
    if (s[key]) s[key] += delta;
  if (s.lift) s.lift.t += delta;
  for (let b of [...s.parts, ...s.queue, ...s.scoops]) if (b.t) b.t += delta;
  s.pours = s.pours.map((t) => t + delta);
  partyMode = s.party;
  show();
  if (stage === "blow" && prefs.mic && !s.advance) listen();
}
function start(i, r = 0, special = "") {
  k = i;
  choice = r;
  let route = special || flows[i];
  if (i === 3 && r === 2) route = "flavor vessel dispense freeze finish eat";
  // The longer recipes remain available in parent settings.
  const easy = !special && prefs.easy;
  if (easy)
    route = [
      "pour stir drink",
      "roll toppings oven cut eat",
      "mix oven decorate blow cut eat",
      r === 2 ? "dispense freeze finish eat" : "dispense finish eat",
    ][i];
  s = {
    easy,
    route: list(route),
    index: 0,
    r,
    stage: route.split(" ")[0],
    parts: [],
    queue: [],
    pours: [],
    level: 0,
    eaten: [],
    phase: 0,
    seq: 0,
    flavor: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1][r],
    cup: "drink",
    cutAngle: 0,
    shape:
      i === 1 && r === 4
        ? "heart"
        : i === 1 && r === 5
          ? "kitty"
          : i === 2 && r === 5
            ? "kitty"
            : "round",
    count: 4,
    steps: 0,
    ingredients: [],
    scoops: [],
    layers: 1,
    tools: [],
    strokes: [],
    stickers: [],
    mix: 0,
    icing: [
      "berry",
      "bar",
      "rainbow",
      "blue",
      "taro",
      "cream",
      "vanilla",
      "gold",
      "berry",
      "cookie",
      "berry",
      "berry",
    ][r],
    vessel: r === 3 ? "glass" : "cone",
    candle: partyMode ? "number" : "candle",
    party: partyMode,
    selected: "",
    size: 0,
    started: time,
    react: time,
    room: {},
    bubbles: [],
    tint: 0,
  };
  if (i === 0 && prefs.motion) motion(false);
  if (i < 4) saved[i] = s;
  if (i === 3) s.flavor = 1;
  if (i === 3 && r === 2) s.vessel = "pop";
  if (i === 3 && r === 3) s.vessel = "glass";
  if (i === 1 && r === 10) s.sauce = "bbq";
  if (i === 1 && r === 6) s.sauce = "shred";
  enter(s.stage);
}
function next() {
  if (!s || s.index >= s.route.length - 1) return;
  enter(s.route[++s.index]);
}
function enter(n) {
  release();
  const baseline =
    k === 0 && n === "drink" && performance.now() - lastSignal < 2000
      ? neutral
      : null;
  resetSensors();
  neutral = baseline;
  page = 0;
  stage = s.stage = n;
  if (s.route.includes(n)) s.index = s.route.indexOf(n);
  s.started = time;
  s.steps = 0;
  s.selected = "";
  s.busy = 0;
  s.changed = time;
  s.react = time;
  s.tool = null;
  if (n === "pour") {
    const fruit = matched()?.split(" ")[0];
    if (fruitCuts[fruit]) art(fruitCuts[fruit]);
    art("knife");
  }
  if (n === "toppings") {
    let a = list(
      s.r === 10 ? "chicken onion" : s.r === 6 ? "shred" : presets[s.r],
    );
    if (a[0]) for (let j = 0; j < 6; j++) place(a[j % a.length]);
  }
  if (n === "oven" || n === "freeze") {
    s.progress = 0;
    if (s.easy) s.steps = 1;
  }
  if (s.easy && n === "decorate") s.layers = 2;
  if (s.easy && n === "stir") stir();
  if (n === "finish") s.offset = 0;
  s.touches = 0;
  s.pending = null;

  if (n === "decorate") {
    let a = [
      "berry",
      "bar",
      "sprinkles",
      "blue",
      "star",
      "heart",
      "swirl",
      "gold",
      "berry",
      "cookie",
      "crown",
      "",
    ][s.r];
    if (a) {
      place(a, [109, 352]);
      place(a, [280, 352]);
    }
  }
  if (n === "drink") {
    if (prefs.motion) checkSensor();

    s.phase = 1;
    s.queue = [];
    s.pours = [];
    for (let b of s.parts) b.y = max(b.y, 256 + b.r);
    s.level = max(210, s.level);
    s.original = s.level;
    s.raised = false;
    s.active = time;
    s.sleep = false;
    lastSip = time;
  }
  if (n === "cut") {
    s.cuts = 0;
    s.cutAngle = 0;
  }
  if (n === "eat" || n === "drink") {
    s.bites = 0;
    s.feed = false;
    s.eaten = [];
    say(1);
  }
  if (n === "blow" && s.party) birthday();
  if (n === "finish" && !s.scoops.length) addScoop();
  show();
  if (n === "blow" && prefs.mic) listen();
  if (["drink", "blow", "eat"].includes(n) && !s.stored) capture();
}
function birthday() {
  say(2);
  [523, 659, 784, 1046, 880, 784, 659, 784, 1046].forEach((v, i) =>
    setTimeout(() => {
      if (s?.party && !document.hidden) chirp(v, 0.27, 1);
    }, i * 245),
  );
}

function extrasMenu() {
  grid(
    "Playroom",
    [
      ["fridge", "Kitchen", () => start(4, 0, "room")],
      ["apron", "Dress up", () => start(4, 0, "closet")],
      ["sink", "Wash dishes", () => start(4, 0, "wash")],
      ["balloons", "Birthday", () => start(4, 0, "party")],
      ["album", "Album", () => shelf()],
      [
        "gift",
        "Surprise",
        () => {
          let i = Math.floor(random() * 4);
          start(i, Math.floor(random() * recipes[i].length));
        },
      ],
    ],
    0,
    menu,
    "clap",
  );
}
function parents() {
  reset("parents");
  topControls();
  let panel = el("div", "panel");
  const line = (name, f) => {
    let b = el("button", "", panel);
    b.textContent = name;
    b.onclick = f;
    return b;
  };
  const toggle = (label, key) => {
    let b = line(label, async () => {
      if (key === "motion" && !prefs.motion) await motion();
      else prefs[key] = !prefs[key];
      save();
      parents();
    });
    b.textContent += "  " + (prefs[key] ? "✓" : "○");
  };
  line("Music " + (musicOn ? "✓" : "○"), () => {
    musicOn = !musicOn;
    if (musicOn) {
      muted = false;
      if (!prefs.music) prefs.music = 0.135;
      save();
      try {
        localStorage.quiet = "0";
      } catch {}
    }
    try {
      localStorage.music = +musicOn;
    } catch {}
    unlockMusic();
    syncTheme();
    parents();
  });
  line("Test sound ♪", () => {
    muted = false;
    if (!prefs.volume) prefs.volume = 0.9;
    try {
      localStorage.quiet = "0";
    } catch {}
    save();
    unlockMusic();
    sound(2);
    parents();
  });
  for (let [n, key, m] of [
    ["Music volume", "music", 0.3],
    ["Effects volume", "volume", 1],
  ]) {
    el("label", "", panel).textContent = n;
    let v = el("input", "", panel);
    v.type = "range";
    v.setAttribute("aria-label", n);
    v.min = 0;
    v.max = m;
    v.step = 0.01;
    v.value = prefs[key];
    v.oninput = () => {
      prefs[key] = +v.value;
      save();
      syncTheme();
    };
    v.onchange = () => sound();
  }
  for (let [name, key] of [
    ["Easy play • ages 3+", "easy"],
    ["Local voice", "voice"],
    ["Microphone • blow only", "mic"],
    ["Tilt & shake", "motion"],
    ["Vibration", "buzz"],
    ["Reduced motion", "reduce"],
  ])
    toggle(name, key);
  line(
    "Voice language • " + (prefs.lang === "en" ? "English" : "Cebuano"),
    () => {
      prefs.lang = prefs.lang === "en" ? "ceb" : "en";
      save();
      parents();
    },
  );
  line("Graphics • " + prefs.quality + "×", () => {
    prefs.quality = prefs.quality === 3 ? 2 : 3;
    save();
    parents();
  });
  line("Birthday candle • " + prefs.age, () => {
    prefs.age = (prefs.age % 9) + 1;
    save();
    parents();
  });
  let clear = line("Hold to clear album", () => {});
  longPress(clear, () => {
    album = [];
    saveShelf();
    tip("Album cleared");
  });
  let about = el("small", "", panel);
  about.textContent =
    "Easy play shortens new recipes. Turn it off for all steps. Tilt and microphone start enabled. The mic listens locally at the candles for up to 18 seconds and stops when you leave. No recordings. Use gentle tilts or tap the paw. Voice requires an installed local voice.";
}
function saveShelf() {
  try {
    localStorage.mimiShelf = JSON.stringify(album);
  } catch {
    if (album.length > 1) {
      album.pop();
      saveShelf();
    } else tip("Storage full");
  }
}
function capture() {
  let state = s;
  // Wait for the ingredients to land before taking the album photo.
  const scene = stage;
  const captureReady = () => {
    if (s !== state || screen !== "play" || state.stored || stage !== scene)
      return;
    if (
      !low.matches &&
      time - s.started < 485 &&
      !s.bites &&
      !s.lift &&
      !s.advance
    ) {
      requestAnimationFrame(captureReady);
      return;
    }
    if (s !== state || screen !== "play" || state.stored) return;
    draw();
    let a = document.createElement("canvas");
    a.width = 435;
    a.height = 560;
    a.getContext("2d").drawImage(
      c,
      0,
      c.height * 0.165,
      c.width,
      c.height * 0.63,
      0,
      0,
      435,
      560,
    );
    let recipe = {};
    for (let key of [
      "flavor",
      "cup",
      "shape",
      "count",
      "parts",
      "tools",
      "layers",
      "icing",
      "sauce",
      "candle",
      "vessel",
      "scoops",
      "level",
      "stick",
      "mix",
    ])
      recipe[key] = s[key];
    album.unshift({
      i: k,
      r: s.r,
      recipe: JSON.parse(JSON.stringify(recipe)),
      img: a.toDataURL("image/webp", 0.88),
      stickers: [],
    });
    album.length = min(24, album.length);
    s.stored = true;
    saveShelf();
  };
  requestAnimationFrame(captureReady);
}
function shelf(p = 0) {
  reset("choose");
  topControls(extrasMenu);
  if (!album.length) {
    el("img", "peek").src = art("cat").src;
    el("h1").textContent = "Album";
    let b = button("Make a treat", menu, "gift", "tile");
    b.style = "position:absolute;inset:35% 15% 20%";
    return;
  }
  let panel = el("div", "grid");
  panel.style.top = "16%";
  album.slice(p * 6, p * 6 + 6).forEach((x, i) => {
    let b = button(
      labels[x.i][x.r],
      () => {
        record = i + p * 6;
        start(4, 0, "album");
      },
      "album",
      "tile",
      panel,
    );
    b.firstChild.src = x.img;
  });
  let nav = el("div", "nav");
  if (p) button("Back", () => shelf(p - 1), "Back", "bubble", nav);
  if ((p + 1) * 6 < album.length)
    button("Next", () => shelf(p + 1), "Next", "bubble", nav);
}
function menuItems() {
  const match = matched();
  if (match) return list(match);
  if (s.easy && s.r !== 11) {
    const trio = {
      pour: "pearl jelly ice",
      stir: "cream rainbow heart",
      roll: "round heart kitty",
      toppings: "pepperoni mushroom basil",
      mix: "flour egg milk",
      decorate: "berry sprinkles cream",
      dispense: s.r === 2 ? "berry gold blue" : "berry vanilla bar",
      finish: "cherry syrup sprinkles",
    };
    if (trio[stage]) return list(trio[stage]);
  }
  if (stage === "mix")
    return k === 1
      ? list("flour water yeast whisk")
      : list("flour egg milk butter sugar vanilla bar rainbow mixer");
  if (stage === "dispense" && s.r === 2)
    return list("berry gold blue water melon banana stick");
  if (stage === "vessel" && s.r === 2) return list("pop heart star");
  if (stage === "cut")
    return k === 1 ? list("cutter4 cutter6 cutter8") : ["knife"];
  return menus[stage] || [];
}
const stageNames = {
  cups: "Pick cup",
  pour: "Pour milk tea",
  stir: "Stir drink",
  mix: "Mix",
  roll: "Roll dough",
  knead: "Knead",
  sauce: "Spread sauce",
  toppings: "Top pizza",
  oven: "Oven",
  freeze: "Freezer",
  cool: "Cool",
  cut: "Slice",
  eat: "Eat food",
  drink: "Sip",
  blow: "Blow out",
  mold: "Fill mold",
  layers: "Stack",
  icing: "Pipe icing",
  decorate: "Decorate",
  candles: "Add candles",
  flavor: "Flavor",
  vessel: "Container",
  dispense: "Make ice cream",
  finish: "Toppings",
  done: "Celebrate",
  wash: "Wash",
  room: "Kitchen",
  closet: "Dress up",
  party: "Party",
  album: "Sticker",
};
function show() {
  reset("play");
  c = el("canvas");
  g = c.getContext("2d");
  let r = c.getBoundingClientRect();
  c.width = Math.round(r.width * min(devicePixelRatio, prefs.quality));
  c.height = Math.round(r.height * min(devicePixelRatio, prefs.quality));
  scale = c.width / 390;
  H = c.height / scale;
  let sy = c.height / 800;
  if (!k && ["pour", "cups"].includes(stage)) {
    c.style.top = "20%";
    c.style.height = "60%";
    c.height = Math.round(c.height * 0.6);
    g.setTransform(scale, 0, 0, sy, 0, -160 * sy);
  } else g.setTransform(scale, 0, 0, sy, 0, 0);
  g.imageSmoothingQuality = "high";
  let surface = button(stageNames[stage], () => {}, "paw", "surface");
  surface.innerHTML = "";
  bind(surface, "surface");
  topControls(k === 4 ? extrasMenu : menu);
  if (k < 4 && stage !== "done") {
    let swap = button(
      "Choose recipe",
      () => {
        s.paused = time;
        select(k);
      },
      recipes[k][s.r],
      "bubble recipe",
    );
    swap.title = labels[k][s.r];
  }
  if (stage === "pour") {
    for (let i of [0, 1]) {
      let b = button(i ? "Tea" : "Pearls", () => {}, "tap", "tap");
      b.style.left = (i ? 57 : 13) + "%";
      if (i) b.style.filter = "hue-rotate(50deg) saturate(.72) brightness(1.2)";
      bind(b, i ? "tea" : "pearl");
    }
  }
  controls();
  draw();
}
function controls() {
  app.querySelector(".dock")?.remove();
  app.querySelector(".pages")?.remove();
  let dock = el("div", "dock"),
    choices = menuItems();
  function ctrl(n, im, cls = "pink", fn = null, parent = dock) {
    let b = button(n, fn || (() => {}), im, "bubble " + cls, parent);
    if (!fn) bind(b, n);
    return b;
  }
  if (s.easy) dock.classList.add("easy");
  if (stage === "done") {
    ctrl("Replay", "Replay", "green", () => start(k, s.r));
    ctrl("Back home", "Home", "", menu);
    if (s.easy) return;
    ctrl("Recipes", "gift", "cream", () => select(k));
    ctrl("Wash", "sink", "blue", () => start(4, 0, "wash"));
    return;
  }
  if (stage === "drink" || stage === "eat") {
    if (!k && prefs.motion) {
      ctrl("Enable tilt", "Tilt", "blue", () => motion(true));
      motionStatus(performance.now() - lastSignal < 2200 ? "live" : "off");
    }
    ctrl("Taste", k === 1 ? "pizza" : k === 2 ? "fork" : "paw", "pink primary");
    ctrl("Feed Mimi", "cat", "cream");
    return;
  }
  if (["blow", "cool"].includes(stage)) {
    if (prefs.mic) {
      ctrl("Blow", "mic", "", listen);
      micStatus(mic ? "live" : requesting ? "waiting" : "off");
    }
    ctrl("paw", stage === "cool" ? "fan" : "paw", "green primary");
    return;
  }
  if (s.easy && stage === "cut") {
    ctrl("Slice now", k === 1 ? "cutter" : "knife", "green primary");
    return;
  }
  if (stage === "oven" || stage === "freeze") {
    if (s.easy) {
      if (s.steps === 1) ctrl("Operate", "paw", "green primary");
      return;
    }
    ctrl(
      "Operate",
      stage === "freeze"
        ? "fridge"
        : s.steps === 2
          ? "glove"
          : s.steps === 3
            ? "Next"
            : s.steps >= 4
              ? "glove"
              : "paw",
      "green",
    );
    return;
  }
  if (choices.length) {
    let tray = el("div", "tray", dock);
    choices.slice(page * 3, page * 3 + 3).forEach((n) => {
      let b = ctrl(n, n, "pink", null, tray);
      b.dataset.item = n;
      if (n === s.selected) b.setAttribute("aria-pressed", true);
      if (n.startsWith("cutter")) {
        let x = el("strong", "", b);
        x.textContent = n.slice(-1);
        x.style =
          "position:absolute;right:8%;bottom:4%;background:#fff8da;border-radius:1em;padding:1px 5px";
      }
      let filter = {
        black: "brightness(.25)",
        goldBoba: "hue-rotate(65deg)",
        rainbowBoba: "hue-rotate(200deg)",
        blueCone: "hue-rotate(165deg)",
        caramelSauce: "brightness(1.7)",
        mini: "scale(.7)",
      }[n];
      if (filter)
        b.firstChild.style[
          filter.startsWith("scale") ? "transform" : "filter"
        ] = filter;
    });
    if (choices.length > 3) {
      let nav = el("div", "pages");
      function cycle(d) {
        let q = Math.ceil(choices.length / 3);
        page = (page + d + q) % q;
        release();
        sound();
        controls();
      }
      if (s.easy) {
        nav.classList.add("more");
        ctrl("More ingredients", "More", "cream", () => cycle(1), nav);
      } else
        for (let d of [-1, 1])
          ctrl(
            d < 0 ? "Previous" : "Next",
            d < 0 ? "Back" : "Next",
            "",
            () => cycle(d),
            nav,
          );
      swipe(tray, cycle);
    }
  }
  ctrl("Finish", "Finish", "green primary", finish);
}
function pos(e) {
  let r = c.getBoundingClientRect(),
    v = app.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * 390) / r.width,
    ((e.clientY - v.top) * 800) / v.height,
  ];
}
function bind(b, n) {
  b.style.touchAction = "none";
  b.onclick = (e) => {
    if (!e.detail) {
      unlockMusic();
      wake();
      action(n);
    }
  };
  let original = n;
  b.onpointerdown = (e) => {
    n = original;
    if (hold || e.button !== 0) return;
    wake();
    unlockMusic();
    b.setPointerCapture(e.pointerId);
    let p = pos(e);
    if (stage === "dispense" && s.r === 0 && n === "surface" && p[1] < 311)
      n = ["berry", "vanilla", "bar"][clamp(Math.floor(p[0] / 130), 0, 2)];
    hold = { id: e.pointerId, n, start: p, p, next: time + 410 };
    if (stage === "toppings" && n === "surface")
      hold.part = [...s.parts]
        .reverse()
        .find((x) => hypot(x.x - p[0], x.y - p[1]) < 44);
    if (
      ["pour", "dispense"].includes(stage) ||
      (n === "Taste" && stage === "drink")
    ) {
      hold.fired = true;
      action(n, p);
    }
  };
  b.onpointermove = (e) => {
    if (hold?.id !== e.pointerId) return;
    let p = pos(e),
      h = hold;
    h.p = p;
    if (hypot(p[0] - h.start[0], p[1] - h.start[1]) < 8 && !h.drag) return;
    h.drag = true;
    wake();
    if (stage === "wash" && s.steps === 2) {
      s.bubbles = s.bubbles.filter((b) => hypot(b[0] - p[0], b[1] - p[1]) > 42);
    }
    if (h.part) {
      Object.assign(h.part, clipped(p, 1));
      return;
    }
    if (
      (((n === "cream" || (n === "surface" && s.selected === "cream")) &&
        stage === "decorate") ||
        stage === "icing" ||
        stage === "sauce") &&
      p[1] < 590
    ) {
      let a = h.prev || p,
        m = min(36, Math.ceil(hypot(p[0] - a[0], p[1] - a[1]) / 7) || 1);
      if (stage === "icing" && n !== "surface" && n !== "cream") chooseIcing(n);
      if (stage === "sauce" && n !== "surface") s.sauce = n;
      s.touches++;
      for (let j = 1; j <= m; j++) {
        let q = a.map((v, i) => v + ((p[i] - v) * j) / m);
        if (stage === "sauce") s.strokes.push(clipped(q, 1));
        else place("cream", q, true);
      }
      if (s.strokes.length > 200) s.strokes.splice(0, s.strokes.length - 200);
      h.prev = p;
      h.fired = true;
    }
    if (stage === "stir") {
      s.spin = time;
      s.mix = min(1, s.mix + 0.035);
    }
    if (stage === "knead" || stage === "roll") s.size = min(1, s.size + 0.04);
    if (stage === "dispense" && s.r === 0)
      s.offset = clamp(p[0] - 195, -60, 60);
  };
  b.onpointerup = (e) => {
    if (hold?.id !== e.pointerId) return;
    let h = hold,
      p = pos(e);
    release();
    if (h.part && h.drag) {
      if (p[1] > 625 || p[0] > 400) s.parts.splice(s.parts.indexOf(h.part), 1);
      return;
    }
    if (
      h.drag &&
      n !== "surface" &&
      p[1] > 650 &&
      Math.abs(h.start[0] - p[0]) > 36
    )
      return;
    if (!h.fired) action(n, n === "surface" || h.drag ? p : null, h.drag);
  };
  b.onpointercancel = b.onlostpointercapture = (e) => {
    if (hold?.id === e.pointerId) release();
  };
}
window.onresize = () => {
  if (screen === "play") {
    show();
    if (stage === "drink") checkSensor();
  }
};
function clipped(p, i = k) {
  let w = i === 1 ? 156 : i === 2 ? 153 : 98,
    h = i === 1 ? 101 : i === 2 ? 51 : 57,
    Y = i === 1 ? 440 : i === 2 ? 354 : 335;
  let x = (p[0] - 195) / w,
    y = (p[1] - Y) / h,
    f = max(1, hypot(x, y));
  let px = (x * w) / f,
    py = (y * h) / f;
  if (i !== 3 && s.shape !== "round") {
    px *= 0.72;
    py *= 0.75;
    if (s.shape === "heart" && Math.abs(px) < 38) py = max(-14, py);
  }
  return { x: 195 + px, y: Y + py };
}
function place(n, p, ribbon = false) {
  if (k === 1 && n === "pineapple") n = "cutPine";
  if (k === 3 && fruitCuts[n]) n = fruitCuts[n];
  let a = s.seq++ * 2.4,
    r = 0.45 + (0.5 * ((s.seq * 7) % 11)) / 11;
  let q = p || [
    195 + cos(a) * r * (k === 3 ? 90 : 156),
    (k === 1 ? 440 : k === 2 ? 354 : 335) + sin(a) * r * (k === 1 ? 104 : 55),
  ];
  for (let j = 0; j < (n === "sprinkles" ? 20 : 1); j++) {
    let delta = n === "sprinkles" ? 130 : 0;
    s.parts.push({
      ...clipped([
        q[0] + delta * (random() - 0.5),
        q[1] + delta * (random() - 0.5),
      ]),
      name: n,
      a: random() * T,
      ribbon,
      t: time + j * 7,
      tip: s.tip || 1,
      color: s.icing,
    });
  }
  if (s.parts.length > 320) s.parts.splice(0, s.parts.length - 320);
}
function stir() {
  s.spin = time;
  chirp(490, 0.32, 1.14, 0.13);
  s.mix = min(1, s.mix + 0.34);
  s.sleep = false;
  s.active = time;
  for (let b of s.parts) b.u += random() * 400 - 200;
  sound(1);
}
function addScoop() {
  if (s.scoops.length >= (s.r === 0 ? 9 : s.r === 1 ? 5 : 6)) s.scoops.pop();
  s.scoops.push({
    f: s.flavor,
    name:
      fruitCuts[s.selected] ||
      { 1: "cutBerry", 7: "cutBlue", 5: "cutMango" }[s.flavor],
    t: time,
    x: s.offset || 0,
  });
  s.react = time;
}
function chooseIcing(n) {
  if (n.startsWith("tip")) s.tip = +n[3];
  else s.icing = n;
}
function liquid(n) {
  if (
    n === "pearl" &&
    s.r !== 11 &&
    !teaMenus[s.r][0].split(" ").includes("pearl")
  ) {
    n =
      teaMenus[s.r][0]
        .split(" ")
        .find((x) =>
          ["black", "goldBoba", "rainbowBoba", "jelly"].includes(x),
        ) || "pearl";
  }
  if (fruitCuts[n]) {
    const name = fruitCuts[n];
    art(name);
    s.cutAt = time;
    s.cutting = n;
    let count = 3,
      limit = s.cup === "mini" ? 33 : 48;
    // Leave space for new fruit even after holding the pearl dispenser.
    while (s.parts.length + s.queue.length > limit - count) {
      if (s.parts.length) s.parts.shift();
      else s.queue.shift();
    }
    for (let j = 0; j < count; j++)
      s.queue.push({
        name,
        j: 3,
        lane: j - 1,
        t: time + (low.matches ? 0 : 325 + 110 * j),
      });
    chirp(670, 0.13, 0.43);
    chirp(500, 0.16, 1.4, 0.24);
    return;
  }
  if (
    n === "tea" ||
    n === "surface" ||
    (n in colorMap && !["berry", "gold", "blue"].includes(n))
  ) {
    if (n in colorMap) s.flavor = colorMap[n];
    if (s.level < 316 && s.pours.length < 3) {
      if (low.matches) s.level = min(316, s.level + 125);
      else s.pours.push(time);
      sound(1);
    }
    return;
  }
  let j =
    n === "ice"
      ? 2
      : ["jelly", "cookie", "bar", "marsh", "heartJelly", "star"].includes(n)
        ? 1
        : 0;
  let limit = s.cup === "mini" ? 42 : j ? 52 : 69;
  for (
    let i = 0;
    i < (j ? 2 : 5) && s.parts.length + s.queue.length < limit;
    i++
  )
    s.queue.push({ name: n, j, t: time + i * (low.matches ? 0 : 98) });
  if (j === 2) {
    chirp(1050, 0.3, 1.06);
    chirp(1480, 0.24, 0.98, 0.09);
  } else chirp(390, 0.16, 1.55);
}
function operate() {
  if (s.easy) {
    // The tray only goes in after the child taps or drags it.
    if (s.steps === 1) {
      s.steps = 2;
      s.changed = time;
      s.cooking = time + (low.matches ? 0 : 360);
      s.busy = s.cooking + (low.matches ? 300 : 2200);
      chirp(330, 0.31);
      release();
      controls();
    } else if (s.steps === 4 && time - s.cooking > 400) s.busy = time;
    return;
  }
  if (s.busy > time) {
    if (s.steps === 4 && time - s.cooking > 300) {
      s.progress = 1;
      s.busy = time;
      s.steps = 5;
      controls();
      sound(2);
    }
    return;
  }
  if (s.steps === 6) {
    next();
    return;
  }
  s.steps++;
  s.changed = time;
  if (s.steps === 4) {
    s.busy = time + (low.matches ? 300 : 5450);
    s.cooking = time;
    chirp(330, 0.35);
  } else {
    s.busy = time + (low.matches ? 0 : 235);
    chirp(280, 0.2, 0.52);
  }
  controls();
}
function finish() {
  if (s.advance || time - s.started < 220) return;
  wake();
  unlockMusic();
  sound(2);
  vibe();
  if (k === 4) {
    if (stage === "party") {
      partyMode = true;
      start(2, 0);
    } else if (stage === "album") {
      let x = album[record];
      start(x.i, x.r);
      if (x.recipe) {
        Object.assign(s, JSON.parse(JSON.stringify(x.recipe)));
        for (let a of s.parts) a.t = time - 500;
        let targetStage = ["stir", "toppings", "decorate", "finish"][k];
        s.index = s.route.indexOf(targetStage);
        enter(targetStage);
        if (k === 1 || k === 2) {
          s.parts = JSON.parse(JSON.stringify(x.recipe.parts));
          for (const part of s.parts) part.t = time - 500;
        }
      }
    } else if (stage === "wash") {
      if (s.steps < 4) action("surface");
      else extrasMenu();
    } else extrasMenu();
    return;
  }
  if (stage === "cut") {
    action("surface");
    return;
  }
  if (stage === "mix" && !s.mixed) {
    s.mixed = true;
    s.lastItem = k === 1 ? "whisk" : "mixer";
    s.changed = time;
    sound(1);
    s.advance = true;
    s.busy = time + 720;
    return;
  }
  if (stage === "stir") {
    s.mix = 1;
  }
  if (stage === "pour") {
    if (s.r !== 11) {
      const main = teaMenus[s.r][0].split(" ")[0];
      if (
        fruitCuts[main] &&
        ![...s.parts, ...s.queue].some((q) => q.name === fruitCuts[main])
      )
        liquid(main);
    }
    if (s.easy && !s.parts.length && !s.queue.length) liquid("pearl");
    s.level = max(s.easy ? 225 : 140, s.level);
    s.pours = [];
    if (s.queue.length) {
      for (let b of s.queue) b.t = time;
      step(0.01);
    }
    for (let b of s.parts) if (b.y < 267) b.y = 280 + random() * 50;
  }
  if (stage === "roll" || stage === "knead") s.size = 1;
  if (stage === "dispense") {
    const least = s.easy ? (s.r === 2 ? 4 : 3) : 1;
    for (let j = s.scoops.length; j < least; j++) addScoop();
  }
  if (stage === "dispense" && s.r === 2) s.stick = true;
  if (stage === "layers" && s.layers === 1) s.layers = 2;
  if (stage === "mold" && !s.filled) {
    s.filled = true;
    s.changed = time;
    s.advance = true;
    s.busy = time + 750;
    sound(1);
    return;
  }
  next();
}
function action(n, p, drag = false) {
  if (!s || screen !== "play") return;
  wake();
  s.react = time;
  if (stage === "done") {
    say(4);
    return;
  }
  if (["oven", "freeze"].includes(stage)) {
    operate();
    return;
  }
  if (s.endAt || s.advance) return;
  if (s.busy > time || s.lift) {
    if ((stage === "eat" || stage === "drink") && !s.pending)
      s.pending = { n, p, drag };
    return;
  }
  s.touches++;
  if (stage === "cut" && s.easy && k === 1) s.cuts = 1;
  if (n !== "surface") {
    s.selected = n;
    app
      .querySelectorAll("[data-item]")
      .forEach((b) => b.setAttribute("aria-pressed", b.dataset.item === n));
  }
  if (stage === "pour") {
    liquid(n);
    return;
  }
  if (stage === "drink" || stage === "eat") {
    let feed = n === "Feed Mimi" || (p && p[1] < 280 && (drag || p[0] < 140));
    if (k === 1) {
      let q = p ? sector(p[0], p[1]) : 0;
      if (s.eaten.length >= s.count) return;
      while (s.eaten.includes(q)) q = (q + 1) % s.count;
      s.lift = { n: q, t: time, feed };
      chirp();
      return;
    }
    bite(feed);
    return;
  }
  if (
    n === "surface" &&
    p &&
    p[1] < 270 &&
    p[0] < 127 &&
    !drag &&
    !["cut", "blow", "cool"].includes(stage)
  ) {
    say(4);
    s.pat = time;
    return;
  }
  if (stage !== "stir") sound();
  let tap = n === "surface";
  switch (stage) {
    case "cups":
      if (tap) next();
      else s.cup = n;
      break;
    case "stir":
      if (!tap) s.tools.push(n);
      if (n === "shake" && !prefs.motion) motion();
      if (s.tools.length > 14) s.tools.shift();
      stir();
      break;
    case "mix": {
      let a = menuItems();
      if (tap)
        n =
          a.find((x) => !s.ingredients.includes(x)) ||
          (s.easy ? "mixer" : a.at(-1));
      if (s.mixed && tap) {
        next();
        break;
      }
      if (n === "whisk" || n === "mixer") {
        s.mixed = true;
        sound(1);
        chirp(96, 0.67, 1.55, 0, "triangle");
      } else if (s.ingredients.length < 18) s.ingredients.push(n);
      if (n === "egg") chirp(750, 0.12, 0.3);
      s.lastItem = n;
      s.changed = time;
      if (n === "water" || n === "milk" || n === "flour") sound(1);
      break;
    }
    case "knead":
    case "roll":
      if (!tap && stage === "roll") s.shape = n;
      s.size = min(1, s.size + 0.36);
      s.indent = p || [195, 440];
      s.changed = time;
      chirp(150, 0.2, 0.6);
      break;
    case "sauce":
      if (!tap) s.sauce = n;
      s.spread = time;
      sound(1);
      break;
    case "toppings":
    case "decorate":
    case "finish":
      place(tap ? s.selected || menuItems()[0] : n, p);
      break;
    case "mold":
      if (!tap) s.shape = n;
      s.changed = time;
      s.filled = true;
      sound(1);
      break;
    case "cool":
    case "blow":
      stopMic();
      wind = 0;
      s.out = time;
      s.busy = time + (low.matches ? 30 : 770);
      s.advance = true;
      sound(4);
      break;
    case "layers":
      if (n === "sponge" || tap) s.layers = min(3, s.layers + 1);
      else s.tools.push(n);
      s.changed = time;
      break;
    case "icing":
      if (!tap) chooseIcing(n);
      else place("cream", p);
      s.changed = time;
      break;
    case "candles":
      if (!tap) s.candle = n;
      else next();
      break;
    case "cut":
      if (n.startsWith("cutter") && s.count !== +n.slice(-1)) {
        s.cuts = 0;
        s.count = +n.slice(-1);
      }
      if (!s.cuts && p) s.cutAngle = Math.atan2(p[1] - 440, p[0] - 195);
      s.cuts++;
      s.changed = time;
      vibe();
      chirp(230, 0.23, 0.4);
      if (s.cuts >= (k === 1 ? s.count / 2 : 1)) {
        s.advance = true;
        s.busy = time + (low.matches ? 40 : k === 2 ? 920 : 490);
      }
      break;
    case "flavor":
      if (!tap) {
        s.flavor = colorMap[n] ?? flavours.indexOf(n) % colors.length;
      } else next();
      break;
    case "vessel":
      if (!tap) s.vessel = n;
      else next();
      break;
    case "dispense":
      if (n === "stick") {
        s.stick = true;
        break;
      }
      if (!tap) s.flavor = colorMap[n] ?? (flavours.indexOf(n) + 12) % 12;
      addScoop();
      chirp(290, 0.28, 1.23);
      break;
    case "party":
    case "room":
    case "wash":
    case "closet":
    case "album":
      extraAction(n, p);
      break;
  }
}
function bite(feed) {
  s.feed = feed;
  s.bites++;
  s.bite = time;
  s.busy = time + 225;
  vibe();
  sound(3);
  chirp(144, 0.13, 0.5, 0.1, "triangle");
  if (!k) {
    s.level = s.original * (1 - s.bites / 3);
    s.parts.splice(0, Math.ceil(s.parts.length / (4 - s.bites)));
    s.active = time;
    s.sleep = false;
    lastSip = time;
    chirp(330, 0.35, 1.9);
  }
  if (feed) say(0);
  if (s.bites >= (k === 1 ? s.count : 3)) {
    s.pending = null;
    release();
    s.endAt = time + 540;
    s.busy = s.endAt;
  }
}
function extraAction(n, p) {
  s.changed = time;
  if (stage === "closet") {
    prefs.wear = prefs.wear === n || n === "surface" ? "" : n;
    save();
    return;
  }
  if (stage === "album") {
    let x = album[record];
    x.stickers.push({
      name: n === "surface" ? "heart" : n,
      x: p?.[0] || random() * 260 + 60,
      y: p?.[1] || random() * 290 + 230,
    });
    if (x.stickers.length > 22) x.stickers.shift();
    saveShelf();
    say();
    return;
  }
  if (stage === "wash") {
    if (s.steps === 2 && n === "surface" && p && s.bubbles.length) {
      let old = s.bubbles.length;
      s.bubbles = s.bubbles.filter((b) => hypot(b[0] - p[0], b[1] - p[1]) > 42);
      if (old !== s.bubbles.length) {
        chirp(900);
        return;
      }
    }
    s.steps = min(4, s.steps + 1);
    s.bubbles = Array.from({ length: s.steps === 4 ? 0 : 25 }, () => [
      60 + random() * 265,
      320 + random() * 207,
      9 + random() * 19,
    ]);
    sound(1);
    return;
  }
  if (n === "surface") {
    if (stage === "party") n = "balloons";
    else
      n = ["fridge", "cabinet", "sink", "blender", "fan", "berry"][
        clamp(
          Math.floor(p?.[0] / 130 || 0) + ((p?.[1] || 0) > 385 ? 3 : 0),
          0,
          5,
        )
      ];
  }
  if (n === "cake") {
    partyMode = true;
    start(2, 0);
    return;
  }
  s.room[n] = !s.room[n];
  if (n === "gift") say(1);
  if (n === "light") chirp(1540, 0.2, 0.97);
  if (n === "balloons" || n === "party") {
    s.pop = time;
    chirp(900, 0.15, 0.5);
  }
  if (n === "blender" || n === "sink") sound(1);
}
