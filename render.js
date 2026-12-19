const textures = new Map();
function pic(n, x, y, w, h = w, a = 0) {
  let im = art(n);

  if (!im.naturalWidth) return;
  if (["pearl", "jelly", "ice", "cat"].includes(n)) {
    let width = Math.ceil(w * scale * 1.1);
    if (width < im.naturalWidth) {
      let key = n + width;
      if (!textures.has(key)) {
        if (textures.size > 16) textures.clear();
        let surface = document.createElement("canvas");
        surface.width = surface.height = width;
        let ctx = surface.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(im, 0, 0, width, width);
        textures.set(key, surface);
      }
      im = textures.get(key);
    }
  }
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.drawImage(im, -w / 2, -h / 2, w, h);
  g.restore();
}
function grad(x, y, X, Y, ...colors) {
  let v = g.createLinearGradient(x, y, X, Y);
  colors.forEach((c, i) => v.addColorStop(i / (colors.length - 1), c));
  return v;
}
function oval(x, y, w, h, col, line = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, T);
  paint(col, line);
}
function path(d, col, line = 0) {
  let p = new Path2D(d);
  paint(col, line, p);
  return p;
}
function paint(col, l, p) {
  g.lineWidth = l || 1;
  g[l ? "strokeStyle" : "fillStyle"] = col;
  let m = l ? "stroke" : "fill";
  p ? g[m](p) : g[m]();
}
function rect(x, y, w, h, r, color) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  paint(color);
}
function step(dt) {
  let a = s.parts;
  for (let q of s.queue)
    if (q.t <= time) {
      let r = [15, 19, 20, 20][q.j];
      a.push({
        x:
          (q.j === 3 ? 195 + q.lane * 34 : q.j ? 195 : 109) + random() * 16 - 8,
        y: low.matches ? 490 : 198,
        r,
        j: q.j,
        name: q.name,
        u: q.j === 3 ? q.lane * 112 : random() * 180 - 55,
        v: 50,
        a: 0,
      });
      s.sleep = false;
      s.active = time;
    }
  if (s.queue.length) s.queue = s.queue.filter((q) => q.t > time);
  if (s.pours.length) {
    s.level = min(316, s.level + dt * 200 * s.pours.length);
    s.sleep = false;
    s.active = time;
  }
  if (s.sleep) return;
  for (let b of a) {
    let surface = 606 - s.level + tilt * (b.x - 195) * 0.42;
    let buoy = (b.j === 2 || b.j === 3) && b.y > surface + (b.j === 3 ? 38 : 0);
    if (b.j === 3 && b.y >= surface) b.u *= 0.968;
    b.v += dt * (buoy ? -1550 : 1550);
    if (buoy) b.v *= 0.89;
    b.x += b.u * dt;
    b.y += b.v * dt;
    b.a += ((b.u * dt) / b.r) * 0.4;
    b.u -= tilt * dt * 1050;
    b.u *= 0.992;
  }
  for (let rep = 0; rep < 4; rep++) {
    let bins = new Map();
    for (let b of a) {
      let cell = Math.floor(b.x / 42) + 16 * Math.floor(b.y / 42);
      for (let d of [-17, -16, -15, -1, 0, 1, 15, 16, 17]) {
        let list = bins.get(cell + d);
        if (!list) continue;
        for (let o of list) {
          let x = b.x - o.x,
            y = b.y - o.y,
            R = b.r + o.r,
            D = x * x + y * y;
          if (D >= R * R) continue;
          let dist = Math.sqrt(D) || 0.01;
          x /= dist;
          y /= dist;
          let push = (R - dist) * 0.5,
            imp = max(0, ((o.u - b.u) * x + (o.v - b.v) * y) * 0.59);
          b.x += x * push;
          b.y += y * push;
          o.x -= x * push;
          o.y -= y * push;
          b.u += x * imp;
          b.v += y * imp;
          o.u -= x * imp;
          o.v -= y * imp;
        }
      }
      if (!bins.has(cell)) bins.set(cell, []);
      bins.get(cell).push(b);
      let wall = wallAt(b.y) - b.r;
      if (s.phase && b.y < 255 + b.r) {
        b.y = 255 + b.r;
        b.v = Math.abs(b.v);
      }
      if (Math.abs(b.x - 195) > wall) {
        let sign = Math.sign(b.x - 195);
        b.x = 195 + sign * wall;
        b.u = -sign * Math.abs(b.u) * 0.32;
      }
      if (b.y > 606 - b.r) {
        b.y = 606 - b.r;
        b.v = -Math.abs(b.v) * 0.22;
        b.u *= 0.84;
      }
    }
  }
  if (time - s.active > 3200) s.sleep = true;
}

const grain = new Map();
function tint(n, f, x, y, w, h, a = 0) {
  let im = art(n);
  if (!im.naturalWidth) return;
  let id = n + f;
  if (!grain.has(id)) {
    let z = document.createElement("canvas");
    z.width = im.width;
    z.height = im.height;
    let ctx = z.getContext("2d");
    ctx.drawImage(im, 0, 0);
    let v = ctx.getImageData(0, 0, z.width, z.height),
      p = v.data,
      c = parseInt(colors[f % 12].slice(1), 16);
    for (let i = 0; i < p.length; i += 4) {
      if (
        !p[i + 3] ||
        (["iced", "slice"].includes(n) &&
          p[i + 2] < p[i + 1] * 0.86 &&
          p[i + 1] > p[i] * 0.56)
      )
        continue;
      let lum = (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) / 255;
      for (let j = 0; j < 3; j++) {
        let base = (c >> ((2 - j) * 8)) & 255;
        p[i + j] =
          base * (0.4 + 0.86 * lum) +
          max(0, lum - 0.77) * 770 -
          max(0, 0.62 - lum) * 150;
      }
    }
    ctx.putImageData(v, 0, 0);
    if (grain.size > 36) grain.delete(grain.keys().next().value);
    grain.set(id, z);
  }
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.drawImage(grain.get(id), -w / 2, -h / 2, w, h);
  g.restore();
}
function fit(n, x, y, w, h = w, a = 0) {
  let im = art(n);
  if (!im.naturalWidth) return;
  let f = min(w / im.width, h / im.height);
  pic(n, x, y, im.width * f, im.height * f, a);
}
function textAt(v, x, y, size = 32, col = "#802900") {
  g.font = size + "px Mimi";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(v, x, y);
}
function mimi(n = "cat", x = 83, y = 218, w = 148) {
  let t = low.matches ? 0 : time,
    h = sin(t / 510) * 3,
    pat = 1 - elapsed(s.pat || -2000, 650),
    a = pat * 0.12 + sin(t / 690) * 0.028;
  if (pat > 0) n = "clap";
  if (time - idle > 4000 && time - idle < 4800 && !low.matches) a += 0.16;
  if (n === "cat" && time - s.react < 620) n = "wow";
  if (n === "wow" && t % 3600 < 135) n = "cat";
  if (
    screen === "play" &&
    k !== 4 &&
    ["pour", "dispense", "mix", "toppings", "decorate"].includes(stage) &&
    t % 5100 < 890
  )
    n = "wow";
  if (hold?.drag) {
    a += clamp((hold.p[0] - x) / 1200, -0.14, 0.14);
    x += clamp((hold.p[0] - x) * 0.06, -8, 8);
  }
  g.save();
  g.translate(x, y + h - pat * 16);
  g.rotate(a);
  if (n === "cat" || n === "clap") {
    let tail = sin(t / 270) * 0.19;
    g.save();
    g.rotate(tail);
    g.lineCap = "round";
    path(
      "M" +
        -w * 0.21 +
        " " +
        w * 0.31 +
        "q" +
        -w * 0.36 +
        " 2 " +
        -w * 0.29 +
        " " +
        -w * 0.22,
      "#ffc790",
      w * 0.087,
    );
    g.restore();
  }
  fit(n, 0, 0, w, w * 1.09);
  if (n === "wow" && t % 5100 > 150)
    for (let side of [-1, 1])
      oval(
        side * w * 0.12 + w * 0.011 * sin(t / 171),
        w * 0.08,
        w * 0.015,
        w * 0.016,
        "#fff9",
      );
  if (prefs.wear) {
    let key = prefs.wear,
      mid = key === "glasses",
      bot = ["bow", "apron"].includes(key);
    fit(
      key,
      mid ? w * 0.06 : 0,
      mid ? w * 0.08 : bot ? w * 0.39 : -w * 0.39,
      mid ? w * 0.72 : w * 0.45,
      w * 0.34,
    );
  }
  g.restore();
}
function spark(x = 195, y = 300) {
  for (let i = 0; i < 18; i++) {
    let a = i * 2.4,
      d = 115 + (i % 5) * 16,
      t = low.matches ? 0 : time / 490;
    g.save();
    g.translate(x + cos(a) * d, y + sin(a) * d + sin(t + i) * 9);
    g.rotate(a + t);
    rect(-5, -2, 13, 6, 3, colors[i % 12]);
    g.restore();
  }
}
function wallAt(y) {
  let f = clamp((y - 255) / 350, 0, 1);
  return s.cup === "mini"
    ? 104 - 13 * f
    : s.cup === "dome"
      ? 115 + 30 * sin(f * pi) - 13 * f
      : 137 - 47 * f;
}
function cup() {
  if (s.cutting && !low.matches && time - s.cutAt < 530) {
    let f = elapsed(s.cutAt, 530);
    g.save();
    const x = 195;
    if (f < 0.57) fit(s.cutting, x, 194, 81);
    else
      for (let i of [-1, 1])
        fit(
          fruitCuts[s.cutting],
          x + i * 49 * (f - 0.5),
          194 + 61 * (f - 0.56),
          44,
          47,
          i * f,
        );
    fit("knife", x + 35, 110 + sin(f * pi) * 65, 94, 109, -0.35);
    g.restore();
  }
  let color = colors[s.flavor],
    sip = stage === "drink",
    d = tilt * 0.38;
  if (sip && !drinking && time - s.bite < 500)
    d += 0.18 * sin(((time - s.bite) / 500) * pi);
  oval(195, 619, 113, 18, "#a452344f");
  g.save();
  g.translate(195, 440);
  g.rotate(-d);
  g.translate(-195, -440);
  let l = wallAt(255),
    r = wallAt(605),
    shape = new Path2D();
  shape.moveTo(195 - l, 255);
  for (let y = 255; y <= 605; y += 5) shape.lineTo(195 - wallAt(y), y);
  shape.quadraticCurveTo(195, 640, 195 + r, 605);
  for (let y = 605; y >= 255; y -= 5) shape.lineTo(195 + wallAt(y), y);
  shape.closePath();
  paint(
    grad(
      49,
      0,
      340,
      0,
      "#fff9",
      "#ffedfa38",
      "#fff2",
      "#fff6",
      "#fff2",
      "#fffc",
    ),
    0,
    shape,
  );
  oval(195, 255, l, 19, "#fff7");
  let y = 606 - s.level;
  g.save();
  g.clip(shape);
  if (s.level) {
    g.save();
    g.translate(195, y);
    g.rotate(d + 0.022 * sin(time / 310));
    g.translate(-195, -y);
    rect(
      -60,
      y,
      510,
      550,
      0,
      grad(0, y, 0, 630, "#ffedd8", color, color, "#a64f4c"),
    );
    oval(195, y, wallAt(y) + 2, 15, color);
    oval(195, y, wallAt(y), 15, "#fff9", 2);
    for (let j = 0; j < (slow ? 9 : 29); j++)
      oval(
        195 + sin(23 * j) * wallAt(y) * 0.86,
        y + 7 * cos(j) + sin(j + time / 270) * 3,
        3 + (j % 5),
        2 + (j % 4),
        "#fffc",
        1.4,
      );
    g.restore();
  }
  if (stage !== "pour" && s.level) {
    for (let j = 0; j < 4; j++) {
      let Y = y + 42 + j * 53,
        sw = sin(time / 145 + j) * 15 * (1 - elapsed(s.spin || -2000, 900));
      path(
        "M54 " + Y + "q76 " + (55 + sw) + " 144 5t142 -12",
        s.tools.includes("bar") || s.tools.includes("syrup")
          ? "#713316ae"
          : s.tools.includes("caramelSauce")
            ? "#d17c35bf"
            : "#fff7",
        max(2, 15 - s.mix * 11),
      );
    }
  }
  g.restore();
  for (let b of s.parts) {
    let n = b.name,
      w = b.r * 2.15,
      h =
        w *
        (1 +
          (b.j === 1
            ? 0.11 * sin(b.x + time / 70) * min(1, Math.abs(b.v) / 110)
            : 0));
    if (b.j === 3) fit(n, b.x, b.y, w * 1.12, h * 1.12, b.a);
    else if (["black", "goldBoba", "rainbowBoba"].includes(n))
      tint(
        "pearl",
        n === "black"
          ? 4
          : n === "goldBoba"
            ? 5
            : (b.shade ??= Math.floor(Math.random() * 10)),
        b.x,
        b.y,
        w,
        h,
      );
    else pic(n, b.x, b.y, w, h, b.j === 0 ? 0 : b.a);
  }
  g.save();
  g.clip(shape);
  if (s.level) {
    g.save();
    g.translate(195, y);
    g.rotate(d);
    rect(-210, 0, 420, 500, 0, color + "42");
    g.restore();
  }
  paint(grad(57, 0, 332, 0, "#fff8", "#fff0", "#fff0", "#fff9"), 0, shape);
  g.restore();
  if (["drink", "kitty", "starCup", "heart", "bunny"].includes(s.cup)) {
    g.save();
    g.globalAlpha = 0.2;
    pic("glassCup", 195, 436, 300, 385);
    g.restore();
  }
  if (s.pours.length) {
    let q = 183 + min(1, (time - s.pours.at(-1)) / 230) * (y - 183);
    path(
      "M277 182Q260 240 245 " + q + "h28 Q275 240 307 182Z",
      grad(246, 0, 300, 0, color, "#fff1d2", color, "#fff6f5"),
    );
    oval(259, q, 17, 6, color);
  }
  paint("#fff9", 5, shape);
  let decoration = {
    kitty: "cat",
    bunny: "bow",
    heart: "heart",
    starCup: "star",
  }[s.cup];
  if (decoration) fit(decoration, 195, 432, 98);
  if (stage !== "cups" && stage !== "pour") {
    if (!sip) {
      g.save();
      g.translate(215, 160);
      g.rotate(-0.21);
      g.beginPath();
      g.ellipse(0, 0, 78, 26, 0, 0.4, pi * 1.96);
      paint("#fffdf6", 6);
      path("M66 -17L96 2 65 10Z", "#fff");
      g.restore();
    }
    if (s.tools.includes("spoon") && stage === "stir")
      fit("spoon", 136, 237, 105, 280);
    if (s.tools.includes("cream")) pic("cream", 195, 230, 192, 120);
    if (s.tools.includes("jam"))
      path("M130 219q30 13 53 -1t65 0", "#ee215e", 8);
    if (s.tools.includes("cookie")) fit("cookie", 144, 234, 72);
    if (s.tools.includes("marsh"))
      for (let j = 0; j < 3; j++) fit("marsh", 155 + j * 37, 235, 39);
    if (s.tools.includes("pearl"))
      for (let j = 0; j < 4; j++) fit("pearl", 125 + j * 36, 259, 31);
    if (sip || s.tools.includes("lid")) {
      path("M" + (195 - l) + " 252Q195 66 " + (195 + l) + " 252Z", "#fff4");
      path("M" + (195 - l) + " 252Q195 66 " + (195 + l) + " 252", "#fffe", 4);
    }
    let x = hold?.drag
      ? hold.p[0]
      : 242 + sin(time / 135) * 42 * (1 - elapsed(s.spin || -2000, 1000));
    g.save();
    g.translate(195, 346);
    g.rotate((x - 195) / 215);
    rect(
      -10,
      -244,
      20,
      330,
      6,
      s.tools.includes("clear") ? "#ffffffae" : "#ff4389",
    );
    for (let i = 0; i < 10; i++) {
      path(
        "M-8 " + (-223 + i * 22) + "l16 -9",
        s.tools.includes("rainbow") ? colors[i] : "white",
        6,
      );
    }
    if (s.tools.includes("curly") || s.tools.includes("twist"))
      oval(-15, -195, 25, 25, "#f44d84", 12);
    g.restore();
    s.tools
      .filter((x) => ["star", "kitty", "bow", "heart"].includes(x))
      .slice(-4)
      .forEach((x, i) => fit(x, 130 + i * 45, 493 + 16 * sin(i), 54));
  }
  for (let j of [0, 7]) {
    oval(195, 255 + j, l + 11, 22, "#b8648557", 8);
    oval(195, 255 + j, l + 11, 22, "#fffe", 2.8);
  }
  oval(195, 604, r, 17, "#fff9", 3);
  path(
    "M" +
      (210 - l) +
      " 285L" +
      (205 - r) +
      " 563 M" +
      (181 + l) +
      " 302L" +
      (181 + r) +
      " 520",
    "#ffffff94",
    4,
  );
  g.restore();
}
function decor(p) {
  let f = elapsed(p.t, 440),
    x = p.x,
    y = p.y,
    w = k === 1 ? 69 : k === 2 ? 68 : 56,
    n = p.name;
  if (n === "sprinkles") {
    g.save();
    g.translate(x, y - 128 * (1 - f * f));
    g.rotate(p.a);
    rect(
      -10,
      -3,
      19,
      7,
      4,
      ["#ff565d", "#fffadc", "#ffbf00", "#4ddedb", "#a0c649"][
        Math.floor(p.a * 7) % 5
      ],
    );
    rect(-6, -2, 12, 2, 1, "#fff9");
    g.restore();
    return;
  }
  if (p.ribbon) {
    let R = 10 + p.tip * 1.7;
    oval(
      x,
      y,
      R,
      R * 0.86,
      grad(
        x - R,
        y - R,
        x + R,
        y + R,
        "#fff",
        colors[colorMap[p.color] ?? 6],
        "#ca8b5a",
      ),
    );
    for (let j = 0; j < p.tip; j++)
      oval(x, y, R * 0.8 - j * 1.5, R * 0.64 - j * 1.3, "#fff9", 1.4);
    return;
  }
  if (n === "syrup" || n === "caramelSauce" || n === "jam") {
    let col = n === "jam" ? "#e93245" : n === "syrup" ? "#66200e" : "#de8024";
    let d = "M100 " + y + " q49 -49 73 0t55 0t63 0";
    path(d, col, 12);
    path(d, "#fff5", 2);
    if (f < 1) {
      path("M295 188Q" + (x + 44) + " 195 " + x + " " + y, col, 12);
      fit("syrup", 301, 131, 122, 156, pi + 0.5);
    }
    return;
  }
  oval(x, y + 5, w * 0.41, w * 0.13, "#78241145");
  let Y = y - (k === 1 ? 0 : w * 0.39) - (1 - f * f) * 159;
  if (n === "shred") fit("shred", x, Y, 72, 58);
  else if (n === "cream" && p.tip > 1)
    tint("cream", colorMap[p.color] ?? 6, x, Y, w, w);
  else
    pic(n, x, Y, w, w * (k === 1 ? 0.78 : 1), k === 1 ? (p.a - 3) * 0.21 : 0);
}
function shapeClip(name, x, y, w, h) {
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  g.beginPath();
  if (name === "heart") {
    g.moveTo(0, 1);
    g.bezierCurveTo(-2, -0.24, -0.62, -1.5, 0, -0.56);
    g.bezierCurveTo(0.62, -1.5, 2, -0.24, 0, 1);
  } else if (name === "kitty" || name === "bunny") {
    g.moveTo(-0.9, -0.3);
    g.lineTo(-0.75, -1);
    g.lineTo(-0.28, -0.72);
    g.lineTo(0.28, -0.72);
    g.lineTo(0.75, -1);
    g.lineTo(0.9, -0.3);
    g.bezierCurveTo(1.38, 1.32, -1.38, 1.32, -0.9, -0.3);
  } else if (name === "star" || name === "flower") {
    let n = name === "star" ? 10 : 18;
    for (let j = 0; j < n; j++) {
      let a = (T * j) / n - pi / 2,
        R = j % 2 ? 0.65 : 1;
      g.lineTo(cos(a) * R, sin(a) * R);
    }
  } else if (name === "square") g.roundRect(-0.8, -0.8, 1.6, 1.6, 0.17);
  else g.arc(0, 0, 1, 0, T);
  g.restore();
  g.clip();
}
function sector(x, y) {
  return (
    Math.floor(
      (((Math.atan2((y - 440) / 0.69, x - 195) - s.cutAngle + T * 2) % T) *
        s.count) /
        T,
    ) % s.count
  );
}
function pizza() {
  let f =
    stage === "oven"
      ? s.progress
      : stage === "cool" || stage === "eat" || stage === "cut"
        ? 1
        : 0;
  let R =
    stage === "knead"
      ? 116 + s.size * 48
      : stage === "roll"
        ? 150 + s.size * 46
        : 196;
  if (stage !== "oven") {
    oval(195, 467, 211, 156, "#954321");
    oval(
      195,
      449,
      221,
      156,
      grad(0, 300, 0, 600, "#ffc085", "#b3673e", "#db8c50"),
    );
    g.save();
    g.clip();
    for (let i = 0; i < 75; i++)
      path(
        "M-10 " + (300 + 4 * i) + "q120 " + sin(i) * 6 + " 240 0t200 0",
        "#ffcc9257",
        1.8,
      );
    g.restore();
  }
  function base() {
    g.save();
    if (s.shape !== "round") shapeClip(s.shape, 195, 440, R, R * 0.72);
    pic("dough", 195, 440, R * 2, R * 1.44);
    if (["roll", "knead"].includes(stage)) {
      g.restore();
      return;
    }
    let a = stage === "sauce" ? elapsed(s.spread || s.started, 780) : 1;
    let col =
      { white: "#fff3db", shred: "#ffcd55", bbq: "#86270c", pesto: "#719432" }[
        s.sauce
      ] || "#ea3916";
    if (a < 1) {
      g.beginPath();
      for (let u = 0; u < 32 * a; u += 0.13)
        g.lineTo(195 + 5 * u * cos(u), 440 + 3.25 * u * sin(u));
      g.lineCap = "round";
      paint(col, 36);
    } else if (!s.sauce || s.sauce === "red") pic("spread", 195, 440, 335, 235);
    else {
      oval(195, 440, 171, 116, col);
      g.globalAlpha = 0.22;
      pic("spread", 195, 440, 335, 235);
      g.globalAlpha = 1;
    }
    if (stage === "sauce") {
      for (let q of s.strokes) oval(q.x, q.y, 24, 16, col);
    } else {
      g.globalAlpha = 0.68 + 0.32 * f;
      pic("cheese", 195, 440, 391 + 9 * f, 274 + 12 * f);
      g.globalAlpha = 1;
      if (f < 1) {
        for (let j = 0; j < 52; j++) {
          let a = j * 2.4,
            R = 149 * Math.sqrt(j / 52);
          rect(195 + cos(a) * R, 440 + sin(a) * R * 0.68, 14, 4, 2, "#fff2c2");
        }
        if (f)
          for (let i = 0; i < 21; i++)
            oval(
              195 + cos(i * 17) * i * 7,
              440 + sin(i * 17) * i * 5,
              6 + 4 * sin(time / 80 + i),
              5,
              "#ffeda9bd",
            );
      }
    }
    g.restore();
  }
  if (!["eat", "cut"].includes(stage)) {
    base();
    s.parts.forEach(decor);
    if (stage === "knead" || stage === "roll") {
      if (time - s.changed < 520) {
        let v = elapsed(s.changed, 520);
        for (let j = 0; j < 29; j++)
          oval(195 + 175 * cos(j) * v, 423 + 120 * sin(j) * v, 3, 3, "#fff8");
      }
      let p = hold?.drag ? hold.p : [195, 363 + sin(time / 370) * 24];
      if (s.indent) oval(s.indent[0], s.indent[1], 25, 14, "#b871382b");
      if (stage === "roll")
        fit("roller", ...p, 330, 205, -0.2 + sin(p[1] / 20) * 0.08);
      else fit("paw", ...p, 108);
    }
    if (stage === "sauce")
      fit("spoon", ...(hold?.drag ? hold.p : [252, 362]), 148, 153, 0.4);
    return;
  }
  if (stage === "cut") {
    base();
    s.parts.forEach(decor);
    for (let i = 0; i < s.count / 2; i++) {
      let a = s.cutAngle + (i * T) / s.count;
      g.save();
      if (i >= s.cuts) g.setLineDash([8, 11]);
      path(
        "M" +
          (195 - cos(a) * 187) +
          " " +
          (440 - sin(a) * 134) +
          "L" +
          (195 + cos(a) * 187) +
          " " +
          (440 + sin(a) * 134),
        i < s.cuts ? "#924415" : "#fff9",
        i < s.cuts ? 5 : 3,
      );
      g.restore();
    }
    return;
  }
  let lift = s.lift;
  for (let n of Array.from({ length: s.count }, (_, j) => j).sort(
    (a, b) => (a === lift?.n) - (b === lift?.n),
  )) {
    if (s.eaten.includes(n)) continue;
    let a = (n * T) / s.count + s.cutAngle,
      b = a + T / s.count,
      mid = (a + b) / 2,
      x = cos(mid),
      y = sin(mid),
      f = n === lift?.n ? elapsed(lift.t, 690) : 0,
      h = sin((f * pi) / 2) * 155;
    let dx = x * (2 + 18 * f),
      dy = y * 2 - h;
    if (f > 0 && f < 0.91)
      for (let angle of [a, b])
        for (let j = 1; j < 8; j++) {
          let X = 195 + cos(angle) * j * 22,
            Y = 440 + sin(angle) * j * 15;
          if (f > 0.69 + j * 0.03) continue;
          g.beginPath();
          g.moveTo(X, Y);
          g.bezierCurveTo(
            X - 8,
            Y - 35,
            X + dx + 7,
            Y + dy + 50,
            X + dx,
            Y + dy,
          );
          g.lineCap = "round";
          paint("#f4b253", 14 * (1 - f));
          paint("#fff2c0", 10 * (1 - f));
        }
    g.save();
    g.translate(dx, dy);
    g.save();
    g.beginPath();
    g.moveTo(195, 440);
    g.ellipse(195, 440, 221, 169, 0, a, b);
    g.closePath();
    g.clip();
    base();
    g.restore();
    for (let p of s.parts) if (sector(p.x, p.y) === n) decor(p);
    g.restore();
  }
}
function baking() {
  let freeze = stage === "freeze",
    n = s.steps,
    f = s.progress,
    inside = n >= 2 && n <= 5;
  mimi(n >= 5 ? "clap" : "mitts", 195, 161, 155);
  let door = [0, 3, 4, 5].includes(n);
  g.save();
  if (door && !freeze) {
    g.beginPath();
    g.rect(0, 158, 390, 324);
    g.clip();
  }
  fit(freeze ? "fridge" : k === 1 ? "oven" : "bakery", 195, 378, 382, 374);
  g.restore();
  if (door && !freeze) {
    rect(
      27,
      306,
      336,
      185,
      29,
      grad(
        0,
        305,
        0,
        491,
        "#fffdf1",
        k === 1 ? "#9be8b0" : "#ff8eac",
        k === 1 ? "#54a978" : "#cb5b77",
      ),
    );
    rect(
      98,
      307,
      194,
      16,
      8,
      grad(0, 307, 0, 323, "#f7f7fc", "#9d8377", "#efdbcb"),
    );
  }
  if (freeze) {
    rect(
      80,
      296,
      230,
      196,
      27,
      grad(0, 296, 0, 492, "#b52753", "#ff98ae", "#ffdfec"),
    );
    rect(
      85,
      301,
      220,
      186,
      23,
      grad(0, 301, 0, 487, "#ecffff", "#72badf", "#fff"),
    );
    rect(
      93,
      309,
      204,
      170,
      18,
      grad(0, 309, 0, 479, "#24598b", "#5ebee1", "#e1fbff"),
    );
    rect(104, 329, 182, 126, 12, grad(0, 329, 0, 455, "#317db4", "#98e6fc"));
    rect(148, 316, 94, 7, 4, "#efffff");
    rect(94, 453, 202, 12, 6, grad(0, 453, 0, 465, "#fff", "#73c9ec"));
  }
  if (door && !freeze) {
    rect(
      40,
      323,
      310,
      155,
      22,
      grad(0, 320, 0, 470, "#5d3327", "#291e27", "#683326"),
    );
    rect(
      48,
      332,
      294,
      137,
      17,
      n === 4 ? (freeze ? "#95e1ff" : "#f87b21") : "#29141b",
    );
  }
  if (inside) {
    g.save();
    g.translate(195, 404);
    g.scale(0.6, 0.47);
    g.translate(-195, -440);
    if (k === 1) pizza();
    else if (freeze) {
      g.translate(195, 440);
      g.rotate(Math.PI / 2);
      g.scale(0.78, 0.78);
      g.translate(-195, -425);
      iceCream();
    } else {
      pic("pan", 195, 440, 344, 171);
      if (f > 0) pic("sponge", 195, 425 - 40 * f, 303, 90 + 45 * f);
    }
    g.restore();
  }
  if (door && freeze)
    rect(
      86,
      302,
      218,
      184,
      22,
      grad(
        86,
        302,
        304,
        486,
        "#efffffab",
        "#b5e9ff22",
        "#eaffff88",
        "#bde3ff22",
      ),
    );
  if (door && !freeze)
    rect(
      42,
      320,
      305,
      156,
      20,
      grad(30, 330, 300, 470, "#fff6", "#fff0", "#ffd7b040"),
    );
  if (!freeze && n === 3) {
    let a = -2 + f * 5;
    path("M195 297l" + cos(a) * 13 + " " + sin(a) * 13, "#fff3dc", 4);
  }
  if (!inside) {
    let Y = hold?.drag && n === 1 ? clamp(hold.p[1], 380, 569) : 558;
    if (k === 1) {
      oval(195, Y, 178, 93, "#d3d1cb");
      g.save();
      g.translate(195, Y - 9);
      g.scale(0.86, 0.65);
      g.translate(-195, -440);
      pizza();
      g.restore();
    } else if (freeze) {
      g.save();
      g.translate(195, Y);
      g.scale(0.44, 0.44);
      g.translate(-195, -425);
      iceCream();
      g.restore();
    } else fit(n === 6 ? "sponge" : "pan", 195, Y, 311, 166);
  }
  if (n === 1 || n === 5 || n === 6) {
    g.save();
    g.translate(195, 463 + sin(time / 200) * 8);
    g.rotate(n === 5 ? pi : 0);
    path("M-30 0L0 -45 30 0H11V61H-11V0Z", "#fffc");
    g.restore();
  }
  if (n === 4) {
    rect(60, 605, 270, 16, 10, "#fff7");
    rect(60, 605, 270 * f, 16, 10, "#a9de38");
  }
  if (n === 3) fit("paw", 232, 291, 67);
  if (n === 4 && freeze)
    for (let j = 0; j < 30; j++) {
      let x = 98 + ((51 * j) % 194),
        y = 338 + ((j * 27 + time / 44) % 121);
      oval(x, y, 3, 3, "#fff9");
    }
  if (n === 5 || n === 0) fit("paw", 285, 388, 64, 64, sin(time / 290) * 0.12);
  if (hold?.drag) fit("glove", ...hold.p, 97);
}

function prep() {
  mimi("cat", 109, 214, 159);
  if (stage === "mix") {
    pic("mixbowl", 195, 474, 344, 242);
    oval(
      195,
      398,
      158,
      46,
      grad(0, 355, 0, 452, "#f8c17d", "#fff6c6", "#eeb573"),
    );
    let f = elapsed(s.changed || -2000, 700);
    s.ingredients.forEach((n, i) => {
      let X = 195 + sin(i * 4) * 113,
        Y = 399 + cos(i) * 24;
      if (!s.mixed) {
        if (n === "egg") {
          oval(X, Y, 48, 17, "#fff9");
          oval(X, Y, 19, 13, "#ffae04");
        } else
          oval(
            X,
            Y,
            42,
            17,
            n === "bar" ? "#843818" : n === "butter" ? "#ffdb52" : "#fff7e6",
          );
      }
    });
    if (s.mixed)
      for (let i = 0; i < 6; i++)
        oval(
          195 + sin(time / 95 + i) * 7,
          394 + i,
          22 + i * 20,
          8 + i * 5,
          "#fff4cda0",
          3,
        );
    if (s.lastItem && f < 1 && !s.mixed) {
      let x = 235 + 34 * f;
      fit(s.lastItem, x, 215, 119, 149, -f);
      if (s.lastItem === "egg") {
        oval(210, 246 + 155 * f, 20, 28, "#ffd23c");
        path("M224 182l17 18 -13 12 18 12 -9 15", "#d98741", 4);
      } else
        path(
          "M235 245Q201 281 179 398",
          s.lastItem === "bar" ? "#653118" : "#fff6dd",
          20,
        );
    } else
      fit(
        k === 1 ? "whisk" : "mixer",
        ...(hold?.drag ? hold.p : [255 + sin(time / 180) * 22, 295]),
        175,
        220,
        0.16,
      );
  } else {
    let f = s.filled ? elapsed(s.changed, 780) : 0;
    fit("mixbowl", 225, 225, 200, 150, -f * 0.89);
    g.save();
    shapeClip(s.shape, 195, 485, 183, 127);
    pic("pan", 195, 488, 379, 245);
    if (!s.filled) oval(195, 452, 151, 74, "#b6a3a0");
    g.restore();
    if (f < 1 && s.filled) path("M159 209Q145 294 195 449", "#ffda85", 22);
  }
}
function cake() {
  let f = elapsed(s.changed || -2000, 550),
    n = s.bites || 0,
    cut = (stage === "cut" && s.cuts) || stage === "eat" || n;
  pic("plate", 195, 562, 390, 175);
  if (n >= 3) return;
  g.save();
  if (cut) {
    g.beginPath();
    g.rect(-10, 40, 410, 640);
    let w = n ? 85 + n * 91 : 93;
    g.moveTo(190, 344);
    g.lineTo(190 + w, 610);
    g.lineTo(428, 598);
    g.lineTo(442, 266);
    g.closePath();
    if (n) {
      g.beginPath();
      g.rect(0, 0, 390 - n * 123, 620);
    }
    g.clip("evenodd");
  }
  if (s.shape !== "round") shapeClip(s.shape, 195, 442, 211, 182);
  if (stage === "layers" || stage === "cool") {
    let L = stage === "cool" ? 1 : s.layers;
    for (let i = 0; i < L; i++) {
      let y = 519 - i * 91 - (i === L - 1 && L > 1 ? 108 * (1 - f) : 0);
      pic("sponge", 195, y, 350, 123);
      if (s.tools.includes("cream") || i < L - 1)
        oval(195, y - 31, 166, 39, "#fff3ce");
      let filling = s.tools.find((x) => x !== "cream");
      if (filling)
        for (let j = 0; j < 7; j++) fit(filling, 70 + j * 42, y - 45, 50);
    }
  } else {
    if (s.layers === 3) pic("sponge", 195, 520, 347, 121);
    let dy = s.layers === 3 ? -34 : 0;
    if (s.icing === "berry") pic("iced", 195, 441 + dy, 370, 288);
    else tint("iced", colorMap[s.icing] ?? 1, 195, 441 + dy, 370, 288);
    if (s.r === 4 || s.r === 10)
      fit(s.r === 4 ? "unicorn" : "crown", 195, 302, 109);
    if (s.r === 5) {
      for (let x of [132, 258]) oval(x, 437, 9, 13, "#552312");
      path("M170 438q12 18 25 0q12 18 25 0", "#592113", 5);
    }
    if (s.icing === "rainbow")
      for (let i = 0; i < 6; i++)
        path("M25 " + (449 + i * 10) + "q163 66 343 0", colors[i], 9);
    g.save();
    g.translate(0, dy);
    s.parts.forEach(decor);
    g.restore();
  }
  g.restore();
  if ((cut && !n) || (stage === "eat" && !n)) {
    let u = stage === "eat" ? 1 : elapsed(s.changed, 780);
    if (s.icing === "berry")
      fit("slice", 232 + 43 * u, 435 + 70 * u, 192 + u * 12, 228, 0.1 * u);
    else
      tint(
        "slice",
        colorMap[s.icing] ?? 6,
        232 + 43 * u,
        435 + 70 * u,
        192 + u * 12,
        207,
        0.1 * u,
      );
  }
  if (stage === "icing" && time - s.changed < 850) {
    let t = elapsed(s.changed, 850);
    if (t < 1) {
      rect(181, 169, 27, 183, 11, colors[colorMap[s.icing] ?? 1]);
      oval(195, 351, 151 * t, 43 * t, colors[colorMap[s.icing] ?? 1]);
    }
  }
  if (
    stage === "icing" ||
    (stage === "decorate" && (hold?.n === "cream" || time - s.started < 1800))
  ) {
    let p = hold?.drag ? hold.p : [202, 309];
    fit("bag", p[0] + 82, p[1] - 97, 196, 219);
  }
  if (["candles", "blow"].includes(stage)) {
    let blown = s.advance;
    for (let j = -1; j <= 1; j++) {
      let x = 195 + j * 72,
        y = 236 + 14 * j * j;
      if (s.candle === "number" && !j) {
        textAt(prefs.age, x, y + 62, 109, "#ff456f");
      } else {
        rect(x - 9, y, 18, 117, 6, ["#f54a79", "#38bafb", "#ff8743"][j + 1]);
        for (let l = 0; l < 5; l++)
          path(
            "M" + (x - 7) + " " + (y + 12 + l * 19) + "l14 -7",
            s.candle === "rainbow" ? colors[l] : "white",
            6,
          );
      }
      if (["star", "heart"].includes(s.candle)) fit(s.candle, x, y + 46, 48);
      let lean = wind * 0.92 + 0.12 * sin(time / 141 + j);
      g.save();
      g.translate(x, y);
      g.rotate(lean);
      if (!blown) {
        oval(0, -17, 10, 19 + 2 * sin(time / 88), "orange");
        oval(0, -14, 6, 12, "#fff593");
      } else {
        let t = elapsed(s.out, 780);
        g.globalAlpha = 1 - t;
        path("M0 0q36 -34 17 -56t20 -68", "#fffc", 6);
      }
      g.restore();
    }
  }
}
function iceCream() {
  let machine = stage === "dispense" && s.r === 0,
    bite = s.bites || 0;
  if (stage === "flavor") {
    tint("scoop", s.flavor, 195, 414, 277, 255);
    pic("bowl", 195, 533, 324, 167);
    return;
  }
  if (machine) pic("machine", 195, 260, 360, 410);
  else if (stage !== "freeze") mimi("cat", 84, 189, 133);
  g.save();
  if (bite) {
    g.beginPath();
    const start =
      s.r === 2
        ? 240
        : s.r === 0
          ? 451 - 94 - min(7, s.scoops.length) * 22
          : 338 - (s.scoops.length - 1) * (s.vessel === "glass" ? 34 : 46);
    g.rect(0, start + ((636 - start) * bite) / 3, 390, 600);
    g.clip();
  }
  if (s.r === 2) {
    g.save();
    if (s.vessel === "heart" || s.vessel === "star")
      shapeClip(s.vessel, 195, 382, 169, 161);
    if (stage === "dispense") {
      rect(85, 207, 220, 357, 53, "#ffffff86");
      s.scoops.forEach((p, i) => {
        rect(93, 503 - i * 55, 204, 56, 17, colors[p.f]);
        fit(p.name || "cutBerry", 194 + 60 * sin(i), 518 - i * 56, 43);
      });
      if (s.stick) rect(180, 380, 30, 240, 12, "#e8ac69");
    } else if (stage === "vessel") fit("pop", 195, 415, 270, 411);
    else {
      let top = 240;
      rect(181, 479, 28, 132, 13, "#eeb775");
      g.save();
      rect(91, top, 208, 275, 58, "#ffb686");
      g.clip();
      let h = 275 / max(1, s.scoops.length);
      for (let [i, v] of s.scoops.entries()) {
        rect(91, 515 - h * (i + 1), 208, h + 1, 0, colors[v.f]);
        fit(
          v.name || "cutBerry",
          189 + sin(i * 3) * 44,
          515 - h * (i + 0.5),
          min(h, 88),
        );
      }
      rect(
        91,
        240,
        208,
        275,
        58,
        grad(91, 0, 299, 0, "#fff8", "#fff0", "#fff2", "#fff0", "#83371a40"),
      );
      rect(111, 265, 14, 194, 7, "#fff8");
      g.globalAlpha = 0.34;
      pic("fruitpop", 195, 417, 210, 353);
      g.globalAlpha = 1;
      g.restore();
    }
    g.restore();
    if (stage === "finish" || stage === "eat") s.parts.forEach(decor);
    g.restore();
    return;
  }
  let bowl = ["glass", "kitty", "bunny"].includes(s.vessel),
    x = 195 + (s.offset || 0);
  if (machine) {
    const lever = s.scoops.at(-1),
      push = lever ? sin(elapsed(lever.t, 495) * pi) : 0;
    if (push > 0.1)
      oval(
        [1, 6, 4].includes(lever.f)
          ? [104, 195, 283][[1, 6, 4].indexOf(lever.f)]
          : 195,
        218 + push * 24,
        23,
        31,
        colors[lever.f],
      );
  }
  if (bowl) {
    pic("bowl", x, 527, 320, 200);
    if (s.vessel !== "glass") fit(s.vessel, x, 518, 85);
  } else if (s.vessel === "cone") pic("cone", x, 530, 174, 209);
  else
    tint(
      "cone",
      s.vessel === "blueCone" ? 10 : s.vessel === "chocCone" ? 4 : 1,
      x,
      530,
      174,
      209,
    );
  if (s.r === 0) {
    let count = s.scoops.length;
    if (count) {
      let h = 94 + min(count, 7) * 22,
        y = 451 - h / 2;
      for (let i = 0; i < count; i++) {
        let p = s.scoops[i];
        g.save();
        g.beginPath();
        g.rect(x - 116, 451 - ((i + 1) * h) / count, 232, h / count + 1);
        g.clip();
        tint("whip", p.f, x, y, 206, h);
        g.restore();
      }
      if (machine) {
        let f = elapsed(s.scoops.at(-1).t, 580);
        if (f < 1)
          path("M195 244Q200 290 " + x + " " + (466 - h), colors[s.flavor], 27);
      }
    }
  } else {
    s.scoops.forEach((a, j) => {
      let f = elapsed(a.t, 450),
        y = 410 - j * (bowl ? 34 : 46),
        X =
          x +
          (bowl ? cos(j * 2.4) * 65 : 0) +
          sin(time / 176 + j) * (1 - f) * 24;
      tint("scoop", a.f, X, y - (1 - f * f) * 123, bowl ? 154 : 162, 138);
    });
    if (stage === "dispense") {
      fit("spoon", ...(hold?.drag ? hold.p : [283, 238]), 137);
      if (s.r === 1) {
        pic("mixbowl", 80, 547, 150, 106);
        tint("scoop", s.flavor, 78, 507, 118, 67);
      }
    }
  }
  s.parts.forEach(decor);
  if (stage === "eat") {
    if (bite) oval(212, 368 + bite * 71, 6, 19, "#fff0bf");
    if (!low.matches)
      oval(
        250,
        401 + (((time - s.started) / 28) % 49),
        5,
        13,
        colors[s.flavor],
      );
  }
  g.restore();
}
function extra() {
  if (stage === "closet") {
    mimi("wow", 195, 375, 329);
    return;
  }
  if (stage === "room") {
    if (s.room.light) rect(0, 0, 390, 800, 0, "#6636646e");
    list("fridge cabinet sink blender fan berry").forEach((n, i) => {
      let x = 68 + (i % 3) * 127,
        y = i < 3 ? 280 : 507;
      fit(n, x, y, 125, 201, s.room[n] ? sin(time / 80) * 0.08 : 0);
      if (s.room[n]) {
        if (i < 2) {
          rect(x - 52, y - 62, 99, 137, 11, "#fff0d6");
          fit(i ? "bowl" : "milk", x, y - 29, 56);
          fit(i ? "egg" : "berry", x, y + 38, 52);
        }
        if (i === 2 || i === 5)
          for (let l = 0; l < 7; l++)
            oval(
              x + sin(l * 3) * 16,
              y - 10 + ((time / 8 + l * 11) % 78),
              4,
              8,
              "#8fe9ff",
            );
        if (i === 3)
          oval(x, y - 22, 33, 16, colors[Math.floor(time / 530) % 10]);
        if (i === 4) fit("fan", x, y, 125, 169, time / 160);
      }
    });
    Object.keys(s.room)
      .filter(
        (n) =>
          s.room[n] &&
          ![
            "fridge",
            "cabinet",
            "sink",
            "blender",
            "fan",
            "berry",
            "light",
          ].includes(n),
      )
      .forEach((n, i) => fit(n, 60 + i * 52, 594, 72));
    return;
  }
  if (stage === "wash") {
    pic("sink", 195, 403, 366, 339);
    pic("plate", 195, 461, 262, 126);
    if (s.steps < 3)
      for (let i = 0; i < 7; i++)
        oval(195 + cos(i) * 86, 438 + sin(i) * 20, 12, 7, "#9d5532");
    if (s.steps === 1 || s.steps === 3)
      rect(180, 280, 23, 161, 10, "#b2effedf");
    for (let [x, y, r] of s.bubbles) oval(x, y, r, r, "#fff9", 4);
    if (s.steps >= 4) spark();
    fit("spongePad", ...(hold?.drag ? hold.p : [256, 499]), 118);
    return;
  }
  if (stage === "album") {
    let e = album[record];
    if (!e) return;
    if (!s.photo) {
      s.photo = new Image();
      s.photo.src = e.img;
    }
    rect(23, 142, 344, 449, 40, "#fff1d6");
    if (s.photo.naturalWidth) g.drawImage(s.photo, 30, 151, 330, 430);
    for (let b of e.stickers) fit(b.name, b.x, b.y, 55);
    mimi("clap", 100, 167, 112);
    return;
  }
  if (stage === "party") {
    mimi("clap", 195, 215, 186);
    if (s.room.hat) fit("hat", 195, 118, 110);
    if (!s.room.balloons) fit("balloons", 63, 270, 132, 246);
    if (s.room.star) fit("star", 305, 210, 98);
    if (!s.room.gift) fit("gift", 277, 362, 159);
    fit("cake", 195, 488, 282);
    if (s.room.party || s.room.balloons) spark();
  }
}
function draw() {
  if (screen !== "play") return;
  g.clearRect(0, 0, 390, 800);
  g.save();
  g.lineJoin = g.lineCap = "round";
  if (stage === "done") {
    mimi(["sip", "chew", "cakebite", "lick"][k], 195, 361, 354);
    for (let j = 0; j < 4; j++)
      fit("heart", 52 + j * 93, 157 + 34 * sin(time / 420 + j), 44);
    spark(195, 351);
  } else if (k === 4) extra();
  else if (stage === "mix" || stage === "mold") prep();
  else if (stage === "oven" || stage === "freeze") baking();
  else {
    if (k !== 3) {
      let sipping = k === 0 && ["pour", "cups"].includes(stage);
      let face =
        stage === "blow" || stage === "cool"
          ? "puff"
          : s.feed && time - s.bite < 840
            ? ["sip", "chew", "cakebite"][k]
            : stage === "cut"
              ? "clap"
              : "cat";
      mimi(face, sipping ? 46 : 79, sipping ? 436 : 202, sipping ? 128 : 145);
    }
    [cup, pizza, cake, iceCream][k]();
    if (stage === "cool") {
      for (let i = 0; i < 4; i++) {
        g.globalAlpha = 0.55;
        path("M" + (137 + i * 48) + " 325q42 -32 8 -61t14 -76", "#fff9", 6);
      }
      g.globalAlpha = 1;
    }
    if (stage === "cut" && !s.advance) {
      let p = hold?.drag
        ? hold.p
        : [279, 327 + 70 * (1 - elapsed(s.changed || -1000, 490))];
      g.setLineDash([8, 10]);
      path("M195 451L292 359", "white", 4);
      g.setLineDash([]);
      fit(
        k === 1 ? "cutter" : "knife",
        ...p,
        181,
        163,
        k === 1 ? sin(p[0] / 45) * 0.14 : 0,
      );
    }
    if (["eat", "drink"].includes(stage) && s.bite && time - s.bite < 540) {
      let t = elapsed(s.bite, 540);
      g.globalAlpha = 1 - t;
      for (let i = 0; i < 11; i++)
        oval(
          207 + sin(i) * 129 * t,
          420 + cos(i) * 71 * t + 130 * t * t,
          3 + (i % 3),
          4,
          k ? "#ffda88" : "#ffe6ec",
        );
      g.globalAlpha = 1;
    }
    if (stage === "eat" && k === 2)
      fit("fork", ...(hold?.drag ? hold.p : [308, 318]), 108, 169);
    if (s.feed && time - s.bite < 680) {
      let q = elapsed(s.bite, 680);
      fit(
        ["drink", "pizza", "cake", "stack"][k],
        195 - 103 * q,
        408 - 204 * q,
        102 * (1 - q * 0.66),
      );
    }
    if (hold?.drag && ["eat", "drink"].includes(stage))
      fit(["drink", "pizza", "cake", "stack"][k], ...hold.p, 111);
    if (stage === "toppings" && s.selected === "shred" && time - s.react < 500)
      for (let i = 0; i < 18; i++) {
        let t = elapsed(s.react, 500);
        rect(140 + i * 9, 211 + i * 5 + 160 * t, 13, 5, 2, "#ffdf81");
      }
    if (
      hold?.drag &&
      ["decorate", "toppings", "finish", "layers", "pour"].includes(stage) &&
      hold.n !== "surface" &&
      hold.n !== "cream"
    )
      fit(hold.n, ...hold.p, 78);
  }
  g.restore();
}
