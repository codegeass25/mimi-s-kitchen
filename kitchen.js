function frame(now) {
  requestAnimationFrame(frame);
  let dt = last ? min(60, now - last) : 0;
  last = now;
  if (document.hidden || screen !== "play") return;
  time += dt;
  slow = dt > 25;
  if (s.advance && time >= s.busy) {
    s.advance = false;
    next();
    return;
  }
  if (s.endAt && time > s.endAt) {
    s.endAt = 0;
    enter("done");
    say(3);
    return;
  }
  if (
    hold &&
    time >= hold.next &&
    ["pour", "dispense", "drink", "eat", "toppings"].includes(stage)
  ) {
    let n = hold.n;
    hold.next = time + (n === "tea" ? 790 : stage === "drink" ? 850 : 455);
    if (stage === "toppings" && n === "shred") {
      action(n, hold.drag ? hold.p : null);
      hold.fired = true;
    } else if (stage !== "toppings") {
      if (stage === "eat" || stage === "drink") {
        if (!s.lift && !s.endAt && s.busy <= time) {
          hold.fired = true;
          hold.next = time + (k === 1 ? 980 : 700);
          action(n, n === "surface" ? hold.p : null, hold.drag);
        }
      } else action(n, hold.p);
    }
  }
  if (!k && stage !== "done") {
    tilt = clamp(
      (Number(tilt) || 0) +
        ((Number(target) || 0) - (Number(tilt) || 0)) * min(1, dt / 135),
      -1,
      1,
    );
    if (Math.abs(target - tilt) > 0.01) {
      s.sleep = false;
      s.active = time;
    }
    if (stage === "drink") {
      if (tippingSince != null && time - tippingSince > 190) drinking = true;
      if (drinking && time - lastSip > 790 && !s.endAt && time >= s.busy)
        bite(false);
    }
    acc += dt;
    while (acc >= 10) {
      step(0.01);
      acc -= 10;
    }
    s.pours = s.pours.filter((t) => time - t < 800);
  }
  if (
    s.easy &&
    s.steps === 2 &&
    time >= s.cooking &&
    ["oven", "freeze"].includes(stage)
  )
    s.steps = 4;
  if (s.steps === 4 && (stage === "oven" || stage === "freeze")) {
    s.progress = elapsed(s.cooking, s.easy ? 2200 : 5450);
    if (time >= s.busy) {
      s.progress = 1;
      s.steps = 5;
      if (s.easy) {
        s.advance = true;
        s.busy = time + 540;
      }
      controls();
      sound(2);
      vibe();
    }
  }
  if (s.lift && elapsed(s.lift.t, 690) >= 1) {
    s.eaten.push(s.lift.n);
    let feed = s.lift.feed;
    s.lift = null;
    bite(feed);
  }
  if (s.pending && !s.lift && time >= s.busy && !s.endAt) {
    let { n, p, drag } = s.pending;
    s.pending = null;
    action(n, p, drag);
  }
  breath(dt);
  let age = time - idle;
  if (
    age > 3200 &&
    !hold &&
    !s.advance &&
    !s.endAt &&
    !app.querySelector(".hint")
  ) {
    // One hint on the actual control instead of a floating paw over the food.
    let target = app.querySelector(".primary");
    if (!s.touches && stage === "pour")
      target = app.querySelector('[aria-label="Pearls"]');
    else if (!s.touches && app.querySelector(".tray button"))
      target = app.querySelector(".tray button");
    if (stage === "pour" && s.parts.length && !s.level)
      target = app.querySelector('[aria-label="Tea"]');
    (target || app.querySelector(".dock button"))?.classList.add("hint");
  }
  if (low.matches && now - loopTime < 50) return;
  loopTime = now;
  draw();
}
menu();
requestAnimationFrame(frame);
