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
    ["pour", "dispense", "drink", "toppings"].includes(stage)
  ) {
    let n = hold.n;
    hold.next = time + (n === "tea" ? 790 : stage === "drink" ? 850 : 455);
    if (stage === "toppings" && n === "shred") {
      action(n, hold.drag ? hold.p : null);
      hold.fired = true;
    } else if (stage !== "toppings" && (stage !== "drink" || n === "Taste"))
      action(n, hold.p);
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
    if (stage === "drink" && drinking && time - lastSip > 960 && !s.endAt)
      bite(false);
    acc += dt;
    while (acc >= 10) {
      step(0.01);
      acc -= 10;
    }
    s.pours = s.pours.filter((t) => time - t < 800);
  }
  if (s.steps === 4 && (stage === "oven" || stage === "freeze")) {
    s.progress = elapsed(s.cooking, 5450);
    if (time >= s.busy) {
      s.progress = 1;
      s.steps = 5;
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
  breath(dt);
  let age = time - idle;
  if (age > 4000 && !low.matches) {
    let b = app.querySelector(".dock button");
    if (age < 5000) b?.classList.add("hint");
    if (age > 7000 && age < 7400)
      app.querySelector(".surface")?.classList.add("hint");
    if (age > 10000 && !app.querySelector(".demo"))
      el("img", "demo").src = art("paw").src;
  }
  if (low.matches && now - loopTime < 50) return;
  loopTime = now;
  draw();
}
menu();
requestAnimationFrame(frame);
