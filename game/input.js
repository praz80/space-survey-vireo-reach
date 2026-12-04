// input.js — one job: keyboard + mouse input, and the click-to-fly
// waypoint autopilot that turns the ship toward a chosen point.

export function createInput() {
  return {
    keys: new Set(), // currently held keys (level)
    pressed: new Set(), // keys pressed since the last frame (edge)
    mouse: { x: 0, y: 0, clicked: false, clickWorld: null },
    waypoint: null, // {x, y} in world coordinates, or null
  };
}

export function attachInput(input, canvas, toWorld) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    const key = e.key.toLowerCase();
    // Edge: record the press even if the key is released before the
    // next frame (a quick Enter tap must still launch the mission).
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => input.keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    input.mouse.clicked = true;
    input.mouse.clickWorld = toWorld(sx, sy);
    input.waypoint = { ...input.mouse.clickWorld };
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function keyDown(input, ...names) {
  return names.some((n) => input.keys.has(n));
}

// Read the current control state: thrust, turn, brake, scan.
// Autopilot: with a waypoint set, the ship turns toward it and thrusts
// until it arrives; any manual key clears the waypoint.
export function readControls(input, ship) {
  const manual = keyDown(input, 'w', 'arrowup', 'a', 'arrowleft', 'd', 'arrowright', 's', 'arrowdown');
  if (manual) input.waypoint = null;
  let thrust = keyDown(input, 'w', 'arrowup') ? 1 : 0;
  let turn = 0;
  if (keyDown(input, 'a', 'arrowleft')) turn -= 1;
  if (keyDown(input, 'd', 'arrowright')) turn += 1;
  let brake = keyDown(input, 's', 'arrowdown');
  if (input.waypoint && !manual) {
    const dx = input.waypoint.x - ship.x;
    const dy = input.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (dist < 60 && speed < 25) {
      // Arrived and settled: stop here instead of circling the point.
      input.waypoint = null;
    } else {
      // Steer the VELOCITY toward a desired velocity that points at
      // the waypoint and shrinks as the ship closes in, so the ship
      // brakes to a stop on the point instead of sailing past it.
      const gain = 0.9;
      let desVx = dx * gain;
      let desVy = dy * gain;
      const desSpeed = Math.hypot(desVx, desVy);
      if (desSpeed > 300) { desVx *= 300 / desSpeed; desVy *= 300 / desSpeed; }
      const errVx = desVx - ship.vx;
      const errVy = desVy - ship.vy;
      const err = Math.hypot(errVx, errVy);
      const want = Math.atan2(errVy, errVx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turn = err < 25 || Math.abs(diff) < 0.1 ? 0 : diff > 0 ? 1 : -1;
      thrust = err > 25 && Math.abs(diff) < 0.7 ? 1 : 0;
      const along = dist > 0 ? (ship.vx * dx + ship.vy * dy) / dist : 0;
      const desiredAlong = Math.min(300, dist * gain);
      brake = along > desiredAlong + 40 || (dist < 120 && speed > 90);
      return { thrust, turn, brake, scan: keyDown(input, 'e') || input.mouse.clicked };
    }
  }
  const scan = keyDown(input, 'e') || input.mouse.clicked;
  return { thrust, turn, brake, scan };
}

// One-shot keys the main loop consumes (pause, mute, restart, help).
// Reads the edge set, so a key tapped between frames is still seen.
export function consumeKey(input, name) {
  if (input.pressed.has(name)) {
    input.pressed.delete(name);
    input.keys.delete(name);
    return true;
  }
  return false;
}

// Drop unconsumed edge presses at the end of each frame, so a tap from
// an earlier phase never leaks into the next one.
export function clearPressed(input) {
  input.pressed.clear();
}
