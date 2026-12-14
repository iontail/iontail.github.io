const timeLabel = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

function setupVolume(group, video) {
  const button = group.querySelector("button");
  const slider = group.querySelector("input");
  const touch = matchMedia("(hover: none)").matches;

  function sync() {
    const level = video.muted ? 0 : Math.round(video.volume * 100);
    slider.value = level;
    slider.style.setProperty("--level", `${level}%`);
    slider.setAttribute("aria-valuetext", `${level}%`);
    button.classList.toggle("is-muted", level === 0);
    button.setAttribute("aria-label", touch ? "영상 음량 조절" : level ? "영상 음소거" : "영상 소리 켜기");
  }

  if (touch) {
    const show = open => {
      group.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
    };
    show(false);
    button.addEventListener("click", () => show(!group.classList.contains("is-open")));
    group.addEventListener("focusout", event => {
      if (!group.contains(event.relatedTarget)) show(false);
    });
  } else {
    group.addEventListener("pointerenter", () => group.classList.add("is-open"));
    group.addEventListener("pointerleave", () => group.classList.remove("is-open"));
    button.addEventListener("click", () => { video.muted = !video.muted; });
  }
  slider.addEventListener("input", () => {
    const level = slider.valueAsNumber;
    if (level) video.volume = level / 100;
    video.muted = level === 0;
    sync();
  });
  video.addEventListener("volumechange", sync);
  sync();
}

export function createIntroFilm({ src, poster }, title, origin) {
  const label = origin ? title + " 영상" : title + " 소개 영상";
  const slot = document.createElement("div");
  slot.className = "intro-film-slot";
  const mount = document.createElement("div");
  mount.className = "film-mount";
  slot.append(mount);
  mount.innerHTML = `
    <dialog ${origin ? "" : "open"} class="intro-film" aria-label="${label}">
      <video playsinline preload="metadata" poster="${poster}" aria-label="${label}"></video>
      <button type="button" class="film-start" aria-label="${label} 재생">
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4v16l14-8Z"/></svg>
      </button>
      <div class="film-bar">
        <button type="button" class="film-play" aria-label="재생">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path class="film-triangle" fill="currentColor" d="M6 4v16l14-8Z"/>
            <path class="film-pause" stroke-width="4" d="M8 5v14M16 5v14"/>
          </svg>
        </button>
        <span class="film-time"></span>
        <div class="film-volume">
          <button type="button" class="film-sound" aria-label="영상 음소거">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 9h4l5-4v14l-5-4H3Z"/>
              <path class="film-waves" d="M16 9q3 3 0 6m3-9q6 6 0 12"/>
              <path class="film-cross" d="m16 9 6 6m0-6-6 6"/>
            </svg>
          </button>
          <input type="range" min="0" max="100" value="100" aria-label="영상 음량">
        </div>
        <button type="button" class="film-expand" aria-label="영상 확대" aria-expanded="false">
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path class="film-enlarge" d="M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6"/>
            <path class="film-reduce" d="M20 10h-6V4m0 6 6-6M10 20v-6H4m6 0-6 6"/></svg>
        </button>
      </div>
      <input class="film-seek" type="range" min="0" step="0.1" value="0" aria-label="영상 재생 위치" disabled>
      <p class="film-error" role="alert" hidden>영상을 재생할 수 없어요. <a href="${src}">원본 열기</a></p>
    </dialog>`;

  const frame = mount.querySelector(".intro-film");
  const video = frame.querySelector("video");
  const start = frame.querySelector(".film-start");
  const play = frame.querySelector(".film-play");
  const volume = frame.querySelector(".film-volume");
  const expand = frame.querySelector(".film-expand");
  const seek = frame.querySelector(".film-seek");
  const clock = frame.querySelector(".film-time");
  const error = frame.querySelector(".film-error");

  function updateTime() {
    if (!Number.isFinite(video.duration) || !video.duration) return;
    seek.disabled = false;
    seek.max = video.duration;
    seek.value = video.currentTime;
    seek.style.setProperty("--played", `${100 * video.currentTime / video.duration}%`);
    clock.textContent = `${timeLabel(video.currentTime)} / ${timeLabel(video.duration)}`;
    seek.setAttribute("aria-valuetext", clock.textContent);
  }

  let hideControls;
  function revealControls() {
    clearTimeout(hideControls);
    frame.classList.add("show-controls");
    hideControls = setTimeout(() => frame.classList.remove("show-controls"), 1400);
  }

  frame.addEventListener("pointermove", revealControls);
  frame.addEventListener("pointerdown", revealControls);

  function updatePlayback() {
    frame.classList.toggle("is-playing", !video.paused);
    play.setAttribute("aria-label", video.paused ? "재생" : "일시정지");
    if (!video.paused) {
      if (document.activeElement === start) play.focus({ preventScroll: true });
      frame.classList.remove("show-controls");
    }
    start.hidden = !video.paused;
  }

  function resume() {
    error.hidden = true;
    video.play().catch(reason => {
      if (reason.name !== "AbortError") error.hidden = false;
    });
  }

  function toggle() {
    if (video.paused) resume();
    else video.pause();
  }
  for (const target of [video, start, play]) target.addEventListener("click", toggle);
  for (const event of ["play", "pause", "ended"]) video.addEventListener(event, updatePlayback);
  for (const event of ["durationchange", "timeupdate"]) video.addEventListener(event, updateTime);
  seek.addEventListener("input", () => {
    video.currentTime = seek.valueAsNumber;
    updateTime();
  });
  if (!origin) setupVolume(volume, video);

  let zoom;
  function setExpanded(expanded) {
    const before = frame.getBoundingClientRect();
    zoom?.cancel();
    if (expanded && !frame.matches(":modal")) {
      frame.close();
      frame.showModal();
    }
    frame.classList.toggle("is-shrinking", !expanded);
    expand.setAttribute("aria-expanded", String(expanded));
    expand.setAttribute("aria-label", expanded ? "원래 크기로" : "영상 확대");
    expand.focus({ preventScroll: true });
    revealControls();

    const large = frame.getBoundingClientRect();
    const small = mount.getBoundingClientRect();
    function transform(rect) {
      return `translate(${rect.left - large.left}px, ${rect.top - large.top}px) scale(${rect.width / large.width})`;
    }
    zoom = frame.animate([
      { transform: transform(before) },
      { transform: expanded ? "none" : transform(small) }
    ], {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : expanded ? 440 : 320,
      easing: "cubic-bezier(.2,.75,.2,1)"
    });
    zoom.onfinish = () => {
      zoom = null;
      if (!expanded && frame.isConnected) {
        frame.close();
        frame.show();
        frame.classList.remove("is-shrinking");
        expand.focus({ preventScroll: true });
      }
    };
  }

  let dismiss = () => setExpanded(false);
  expand.addEventListener("click", () => {
    if (origin) dismiss();
    else setExpanded(expand.getAttribute("aria-expanded") !== "true");
  });
  frame.addEventListener("cancel", event => {
    event.preventDefault();
    dismiss();
  });
  frame.addEventListener("click", event => {
    if (event.target === frame && frame.matches(":modal")) dismiss();
  });
  video.addEventListener("error", () => { error.hidden = false; });
  video.src = src;
  if (!origin) return slot;

  frame.classList.add("hint-film", "is-genie");
  expand.setAttribute("aria-label", "영상 닫기");
  expand.title = "영상 닫기";
  video.muted = true;
  volume.remove();
  const preview = new Image();
  preview.src = poster;
  const transition = genie(frame, origin);
  let closing = false;
  dismiss = () => {
    if (closing) return;
    closing = true;
    video.pause();
    frame.classList.add("is-shrinking");
    transition(false, video.readyState >= 2 ? video : preview, () => frame.close());
  };
  frame.addEventListener("close", () => clearTimeout(hideControls));
  frame.addEventListener("toggle", event => {
    if (event.newState === "open") expand.focus({ preventScroll: true });
  });
  requestAnimationFrame(() => {
    if (!frame.open || closing) return;
    transition(true, preview, () => {
      resume();
      revealControls();
    });
  });
  return frame;
}

// Unequal travel times across the film bend its edges toward the play icon.
function genie(frame, origin) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  let animation;
  return (opening, source, done) => {
    cancelAnimationFrame(animation);
    const box = frame.getBoundingClientRect();
    const icon = origin.getBoundingClientRect();
    const x = icon.left + icon.width / 2 - box.left;
    const y = icon.top + icon.height / 2 - box.top;
    const { width, height } = box;
    const pad = Math.max(0, -y, y - height, -x, x - width) + 12;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = (width + 2 * pad) * ratio;
    canvas.height = (height + 2 * pad) * ratio;
    canvas.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${width + 2*pad}px;height:${height + 2*pad}px;pointer-events:none`;
    ctx.setTransform(ratio, 0, 0, ratio, pad*ratio, pad*ratio);
    frame.append(canvas);
    frame.classList.add("is-genie");
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : opening ? 590 : 450;
    const start = performance.now();
    const smooth = t => t*t*(3-2*t);
    const draw = now => {
      if (!frame.open) return;
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      if (t >= 1) {
        canvas.remove();
        frame.classList.remove("is-genie");
        done();
        return;
      }
      const progress = opening ? t : 1-t;
      const w = source.videoWidth || source.naturalWidth;
      const h = source.videoHeight || source.naturalHeight;
      ctx.clearRect(-pad, -pad, width + 2*pad, height + 2*pad);
      const rows = 160;
      let top = y*(1-smooth(progress));
      for (let i = 0; i < rows; i++) {
        const f = i / rows;
        const lag = y > height/2 ? f : 1-f;
        const k = smooth(Math.min(1, Math.max(0, (progress-.36*lag)/.64)));
        const span = icon.width + (width-icon.width)*k;
        const left = x + (width/2-x)*k - span/2;
        const bottom = y + (height*(i+1)/rows-y)*smooth(progress);
        const band = bottom - top + .8;
        if (w && h) ctx.drawImage(source, 0, h*f, w, h/rows, left, top, span, band);
        else {
          ctx.fillStyle = "#543321";
          ctx.fillRect(left,top,span,band);
        }
        ctx.fillStyle = "#d2ac72";
        ctx.fillRect(left-2,top,2,band);
        ctx.fillRect(left+span,top,2,band);
        top = bottom;
      }
      animation = requestAnimationFrame(draw);
    };
    draw(start);
  };
}
