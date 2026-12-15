import * as T from "./vendor/three.js";
import { buildRecorder, glass } from "./recorder.js";
import { makeDisplay } from "./display.js";
import { loadTexture } from "./weathering.js";
import { makeDots } from "./dots.js";
import { createCellar } from "./cellar.js";

const mix = T.MathUtils.lerp;
const ramp = T.MathUtils.smoothstep;
const progress = (t, a, b) => T.MathUtils.clamp((t - a) / (b - a), 0, 1);
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);

async function loadSignal() {
  const signal = new Image();
  signal.src = new URL("../archive-room-lit.jpg", import.meta.url);
  await Promise.allSettled([
    signal.decode(),
    document.fonts.load('700 16px "Maru Buri"'),
    document.fonts.load('16px "IM Fell English"'),
    document.fonts.load('italic 16px "IM Fell English"')
  ]);
  return makeDisplay(signal);
}

export async function setUpEntrance(entrance, reduced, fallback) {
  const canvas = entrance.querySelector("canvas");
  const start = entrance.querySelector(".enter-room");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) throw new Error("WebGL 2 unavailable");
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const [display, patina, dust, residue, cellar] = await Promise.all([
    loadSignal(), loadTexture("patina.webp"), loadTexture("dust.webp"),
    loadTexture("residue.webp"), createCellar()
  ]);
  display.uniforms.film.value = dust;
  const signal = display.uniforms;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(23, 1, .05, 100);
  const recorder = buildRecorder(scene, display, patina, residue);
  const { body, play, reels, pilot, needle } = recorder;
  const dots = makeDots();
  const field = new T.Scene();
  field.add(dots.panel);
  const focus = new T.Vector3();
  const events = new AbortController();
  const listeners = { signal: events.signal };
  let w, h, scale, focal, left, down;
  let x = 0, y = 0, aimX = 0, aimY = 0, hover = 0;
  let entering = false, finish, travelStart, introStart, frame, last = 0, clock = 0;
  let intro = !reduced.matches && entrance.classList.contains("is-loading") ? 0 : 1;

  function resize() {
    if (!entrance.clientWidth) return;
    w = entrance.clientWidth;
    h = entrance.clientHeight;
    // The link's layout also defines the camera's resting frame.
    scale = start.offsetWidth / 8;
    left = start.offsetLeft - w / 2;
    down = start.offsetTop - h / 2;
    focal = h / (2 * Math.tan(camera.fov * Math.PI / 360));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 2600 / Math.max(w, h)));
    renderer.setSize(w, h, false);
    cellar.resize(w,h,start);
    if (!entering) render(0);
    schedule();
  }

  function frameCamera(travel) {
    const pull = ease(intro);
    const push = ease(progress(travel, .022, .572));
    const amount = pull * (1 - push);
    const zoom = Math.max(w / 3.92, h / 2.45);
    const startScale = Math.exp(mix(Math.log(zoom), Math.log(scale), pull));
    const pixelScale = startScale * (1 + 1.27*push);
    const spin = Math.sin(Math.PI * pull) * (1 - push);
    body.rotation.set(
      (-.143 + y * .115 + hover * .052) * amount + spin * .037,
      (.556 + x * .162 - hover * .158) * amount + spin * .15,
      (.225 + x * .033 - hover * .035) * amount - spin * .062, "ZXY"
    );
    camera.position.z = focal / pixelScale + glass.z + .126;
    camera.aspect = w / h;
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    focus.set(0, glass.y, glass.z).applyEuler(body.rotation).project(camera);
    camera.setViewOffset(w, h, mix(focus.x * w / 2, -left, amount), mix(-focus.y * h / 2, -down, amount), w, h);
    body.updateMatrixWorld();
    recorder.lead(w <= h);
  }

  function render(travel, phase = 0) {
    const inside = travel >= .55;
    entrance.classList.toggle("is-inside", inside);
    frameCamera(travel);
    if (!inside) {
      drawRecorder(travel);
      renderer.render(scene, camera);
    }
    if (travel > .165) {
      dots.update(travel, phase, camera, body, w, h);
      renderer.autoClear = inside;
      renderer.render(field, camera);
      renderer.autoClear = true;
    }
  }

  function drawRecorder(travel) {
    const swing = cellar.draw(clock,x,y,1-ease(intro)+ramp(travel,0,.5));
    recorder.key.position.x = -4.65 + swing*1.76;
    recorder.key.intensity = 1.52+swing*.316;
    recorder.fill.intensity = .283+.096*Math.sin(clock*4.335);
    signal.swing.value = swing;
    const pressed = ramp(travel, 0, .09) * (1 - ramp(travel, .17, .31));
    const power = ramp(travel, .05, .42);
    play.position.z = .27 + hover * .044 - pressed * .135;
    recorder.halo.material.opacity = .53 + .35 * hover + .12 * power;
    recorder.focusRim.visible = start.matches(":focus-visible");
    pilot.emissiveIntensity = .52 + hover * .32 + power * 1.4;
    needle.rotation.z = .48 - hover * .42 - power * .94 + Math.sin(clock * 3.2) * .12 + Math.sin(clock * 9) * .038;
    signal.tune.value = Math.sin(Math.PI * ramp(travel, .058, .231));
    signal.time.value = clock;
    signal.travel.value = travel;
    signal.strength.value = hover;
  }

  function schedule() {
    if (!frame && !entrance.hidden && !document.hidden) frame = requestAnimationFrame(update);
  }

  function update(now) {
    frame = 0;
    if (entrance.hidden || document.hidden || !w) return;
    const motion = !reduced.matches;
    const target = start.matches(":hover, :focus-visible") ? 1 : 0;
    const idle = intro === 1 && !entering && Math.abs(x - aimX) + Math.abs(y - aimY) + Math.abs(hover - target) < .003;
    if (motion && idle && now - last < 31) return schedule();
    const dt = T.MathUtils.clamp((now - last) / 1000, 0, .05);
    last = now;
    if (!entering) {
      const lerp = motion ? 1 - Math.exp(-dt * 9) : 1;
      x = mix(x, motion ? aimX : 0, lerp);
      y = mix(y, motion ? aimY : 0, lerp);
      hover = mix(hover, motion ? target : 0, lerp);
    }
    if (intro < 1 && !entering) {
      introStart ??= now;
      intro = motion ? Math.min(1, (now - introStart) / 1460) : 1;
      entrance.style.setProperty("--title-show", ramp(intro, .467, .906));
      if (intro === 1) entrance.classList.remove("is-revealing");
    }
    const elapsed = entering ? (motion ? now - travelStart : Infinity) : 0;
    const travel = progress(elapsed, 0, 1950);
    const phase = progress(elapsed, 0, 2530);
    if (motion) {
      clock += dt;
      const speed = .34 + hover * .96 + ramp(travel, .05, .44) * 8.4;
      reels[0].rotation.z -= dt * speed;
      reels[1].rotation.z -= dt * speed * 1.17;
    }
    if (entering) {
      entrance.style.setProperty("--title-show", ramp(intro, .467, .906) * (1 - ramp(travel, .005, .356)));
    }
    render(travel, phase);
    if (phase === 1) finish();
    else if (motion) schedule();
  }

  function reset() {
    entering = false;
    intro = 1;
    x = y = aimX = aimY = hover = 0;
    entrance.classList.remove("is-loading", "is-revealing");
    entrance.style.removeProperty("--title-show");
    // WebKit may present the last framebuffer for one paint after display:none.
    if (w && !events.signal.aborted) render(0);
    schedule();
  }

  function enter() {
    if (document.hidden || !w) return;
    entering = true;
    travelStart = performance.now();
    schedule();
    return new Promise(resolve => { finish = resolve; });
  }

  const observer = new ResizeObserver(resize);
  observer.observe(entrance);
  entrance.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || reduced.matches || entering) return;
    aimX = event.clientX / w * 2 - 1;
    aimY = event.clientY / h * 2 - 1;
  }, listeners);
  entrance.addEventListener("pointerleave", () => { aimX = aimY = 0; }, listeners);
  start.addEventListener("focus", () => {
    if (start.matches(":focus-visible") && intro < 1) reset();
    schedule();
  }, listeners);
  start.addEventListener("blur", schedule, listeners);
  reduced.addEventListener("change", () => {
    if (entering) finish();
    else reset();
  }, listeners);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && entering) finish();
    else schedule();
  }, listeners);
  canvas.addEventListener("webglcontextlost", () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    events.abort();
    if (entering) finish();
    entrance.classList.remove("is-inside");
    cellar.canvas.remove();
    fallback();
  }, { once: true });
  renderer.compile(field, camera);
  resize();
  entrance.append(cellar.canvas);
  entrance.classList.add("has-recorder");
  entrance.classList.remove("is-loading");
  if (!intro) entrance.classList.add("is-revealing");
  return { enter, reset };
}
