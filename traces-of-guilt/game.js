import { createIntroFilm } from "./intro-film.js?v=engraved";
import { createShelfPreview } from "./library/ratings.js?v=half-stars";
import { caseFile } from "./case-data.js?v=solution-time";
import { alpineLodge } from "./alpine-lodge/case-data.js?v=alpine-answer-video";
import { gyeongseong } from "./gyeongseong/case-data.js?v=gs-film-ytlOBUin4HQ";
import { case04 } from "./case-04/case-data.js?v=case04-draft";

const entrance = document.querySelector(".entrance");
const enterButton = entrance.querySelector(".enter-room");
const library = document.querySelector(".library");
const shelfTitle = library.querySelector("h2");
const records = [...library.querySelectorAll("[data-record]")];
const exitButton = document.querySelector(".exit-room");
const caseClock = document.querySelector(".case-clock");
const caseClockValue = caseClock.querySelector("span");
const desk = document.querySelector(".desk");
const deskTitle = desk.querySelector("h2");
const returnButton = document.querySelector(".return");
const closedBook = document.querySelector(".closed-book");
const openButton = document.querySelector(".open-book");
const deskVolume = desk.querySelector(".desk-volume");
const jackets = [
  deskVolume.querySelector(".cover"),
  document.querySelector("#preview-cover").content.firstElementChild,
  document.querySelector("#gyeongseong-cover").content.firstElementChild,
  document.querySelector("#case04-cover").content.firstElementChild
];
const closeButton = document.querySelector(".close-book");
const reader = document.querySelector(".reader");
const book = document.querySelector(".book");
const spread = document.querySelector(".spread");
const clueTabs = document.querySelector(".clue-tabs");
const spreadTemplate = document.querySelector("#spread-template");
const pageCount = document.querySelector("#page-count");
const recordLock = document.querySelector(".record-lock");
const recordLockForm = recordLock.querySelector("form");
const recordPasscode = recordLockForm.querySelector("input");
const recordLockError = recordLockForm.querySelector(".record-lock-error");
const viewer = document.querySelector(".viewer");
const viewerDownload = viewer.querySelector("[data-download]");
const viewerArt = viewer.querySelector(".viewer-art");
const viewerScale = viewer.querySelector("[data-art-scale]");
const hintConfirm = document.querySelector(".hint-confirm");
const hintQuestion = document.querySelector("#hint-question");
const answerConfirm = document.querySelector(".answer-confirm");
const suspectPicker = document.querySelector(".suspect-picker");
const suspectForm = suspectPicker.querySelector("form");
const suspectLineup = suspectForm.querySelector(".suspect-lineup");
const suspectSubmit = suspectForm.querySelector('button[type="submit"]');
const suspectStatus = suspectForm.querySelector(".suspect-status");
const submissionConfirm = document.querySelector(".submission-confirm");
const soundSettings = document.querySelector(".audio-options");
const volumeControl = soundSettings.querySelector("#bgm-volume");
const volumeOutput = soundSettings.querySelector("output");
const trackControl = soundSettings.querySelector("#bgm-track");
const trackCredit = soundSettings.querySelector(".track-credit");
const trackEditNote = soundSettings.querySelector(".track-edit-note");
const audioStatus = soundSettings.querySelector(".audio-status");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const stackedPages = matchMedia("(max-width: 760px)");

function investigationFor(file) {
  let clueCount = 0;
  const locations = file.scene.locations ?? [];
  const sheets = [...locations, ...file.clues].map((clue, index) => ({
    ...clue,
    sheetIndex: index + 1,
    clueNumber: clue.map ? null : ++clueCount
  }));
  const sceneLinks = sheets.filter(clue => clue.action);
  return {
    file,
    sheets,
    sceneLinks,
    scenePage: locations.length ? 1 : 0,
    clueLinks: sceneLinks.filter(clue => clue.clueNumber),
    evidencePages: Math.ceil(sheets.length / 2)
  };
}

const investigations = [caseFile, alpineLodge, gyeongseong, case04].map(investigationFor);
let investigation = investigations[0];
const hintsPage = () => investigation.evidencePages + 1;
const hasHints = () => Boolean(investigation.file.hints?.length);
const answerPage = () => hintsPage() + Number(hasHints());
const lastPage = () => investigation.file.suspects.length ? answerPage() : investigation.evidencePages;
const overviewPage = -1;
const isLockedRecord = index => records[index]?.hasAttribute("data-locked");
let pendingRecord;
const recordPin = "0416";
const recordState = index => index === 0 ? "closed" : "open";
const viewedHints = new Set();
const redLightSheets = new Set();
let activePage = overviewPage;
let activeClue;
const recordFromHash = () => records.findIndex(record => record.hash === location.hash);
const initialRecord = recordFromHash();
let desiredRecord = Math.max(0, initialRecord);
let deskRecord = 0;
let bookState = isLockedRecord(initialRecord) || location.hash === "#investigation" ? "shelf"
  : initialRecord >= 0 ? "closed" : "entrance";
let desiredState = bookState;
let moving = false;
let readerZoom;
let attemptStartedAt;
let completedSeconds = null;
let submittedSuspect;
let clockInterval;
let audioContext, musicGain, pendingMusic, activeMusic;

const number = value => String(value).padStart(2, "0");
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#icon-${name}"/></svg>`;
const elapsedSeconds = () => Math.floor((performance.now() - attemptStartedAt) / 1000);
const durationParts = seconds => [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
const suspectLabel = suspect => `${investigation.file.suspects.indexOf(suspect) + 1}번 용의자`;
const clueSpread = clue => Math.ceil(clue / 2);
const backgroundVolume = () => spread.querySelector(".solution-youtube") ||
  spread.querySelector("video")?.paused === false ? 0 : volumeControl.valueAsNumber / 100;

function updateClock() {
  const seconds = completedSeconds ?? elapsedSeconds();
  caseClockValue.textContent = durationParts(seconds).map(number).join(":");
}

function setAttemptClock(active) {
  clearInterval(clockInterval);
  completedSeconds = null;
  submittedSuspect = undefined;
  suspectForm.reset();
  updateSuspectSelection();
  caseClock.hidden = !active;
  caseClock.removeAttribute("data-complete");
  caseClock.setAttribute("aria-label", "조사 시간");
  if (active) {
    attemptStartedAt = performance.now();
    updateClock();
    clockInterval = setInterval(updateClock, 1000);
  }
}

function updateVolume() {
  volumeOutput.value = `${volumeControl.value}%`;
  musicGain?.gain.setTargetAtTime(backgroundVolume(), audioContext.currentTime, .035);
}

async function startMusic() {
  const track = trackControl.selectedOptions[0];
  if (volumeControl.valueAsNumber === 0) return;
  if (activeMusic?.track === track && audioContext.state === "running") return;
  let request;
  try {
    audioContext ??= new AudioContext();
    if (!musicGain) {
      musicGain = audioContext.createGain();
      musicGain.gain.value = backgroundVolume();
      musicGain.connect(audioContext.destination);
    }
    const ready = audioContext.resume();
    if (activeMusic?.track === track) {
      await ready;
      return;
    }
    if (pendingMusic?.track !== track) {
      const buffer = fetch(track.dataset.track)
        .then(response => {
          if (!response.ok) throw new Error("BGM unavailable");
          return response.arrayBuffer();
        })
        .then(data => audioContext.decodeAudioData(data));
      pendingMusic = { track, buffer };
    }
    request = pendingMusic;
    const [, buffer] = await Promise.all([ready, request.buffer]);
    if (trackControl.selectedOptions[0] !== track || pendingMusic !== request || activeMusic?.track === track || volumeControl.valueAsNumber === 0) return;

    const now = audioContext.currentTime;
    const source = audioContext.createBufferSource();
    const gain = audioContext.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    gain.connect(musicGain);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + .18);
    source.onended = () => gain.disconnect();
    source.start();
    if (activeMusic) {
      const previous = activeMusic.gain.gain;
      const level = previous.value;
      previous.cancelScheduledValues(now);
      previous.setValueAtTime(level, now);
      previous.linearRampToValueAtTime(0, now + .18);
      activeMusic.source.stop(now + .18);
    }
    activeMusic = { track, source, gain };
    audioStatus.hidden = true;
  } catch {
    if (pendingMusic === request) pendingMusic = undefined;
    if (trackControl.selectedOptions[0] !== track) return;
    audioStatus.hidden = false;
  }
}

function updateTrackCredit() {
  const track = trackControl.selectedOptions[0];
  trackCredit.textContent = `${track.textContent} · Kevin MacLeod`;
  trackCredit.href = `https://incompetech.com/music/royalty-free/index.html?isrc=${track.dataset.isrc}`;
  trackEditNote.hidden = !track.hasAttribute("data-edited");
  audioStatus.hidden = true;
}

const volumeKey = "traces-of-guilt.volume";
const trackKey = "traces-of-guilt.track";
try {
  const savedVolume = localStorage.getItem(volumeKey);
  if (savedVolume !== null) volumeControl.value = savedVolume;
  const savedTrack = localStorage.getItem(trackKey);
  if ([...trackControl.options].some(option => option.value === savedTrack)) trackControl.value = savedTrack;
} catch {}
updateVolume();
updateTrackCredit();

for (const button of document.querySelectorAll("[data-options]")) {
  button.addEventListener("click", () => soundSettings.showModal());
}
document.addEventListener("click", event => {
  if (event.target.closest("main button, main a, .masthead button")) void startMusic();
});
volumeControl.addEventListener("input", () => {
  updateVolume();
  try {
    localStorage.setItem(volumeKey, volumeControl.value);
  } catch {}
  void startMusic();
});
trackControl.addEventListener("change", () => {
  updateTrackCredit();
  try {
    localStorage.setItem(trackKey, trackControl.value);
  } catch {}
  void startMusic();
});

function illustration(title, image) {
  return `<img class="illustration" src="${image}" alt="${title}" width="1600" height="1280" decoding="async">`;
}

function sheetHeading(title, image, { clueNumber, map } = {}) {
  const extension = image.split("?")[0].split(".").at(-1);
  const filename = `Traces-of-Guilt_${title.replaceAll(" ", "-")}.${extension}`;
  return `<header class="sheet-heading">
    ${clueNumber ? `<span class="sheet-number" aria-hidden="true">${number(clueNumber)}</span>` : ""}
    <h3 tabindex="-1">${title}</h3>
    ${map ? '<span class="sheet-location">조사 장소</span>' : ""}
    <div class="art-controls sheet-actions">
      <button type="button" data-zoom aria-haspopup="dialog" aria-label="전체 화면" title="전체 화면">${icon("zoom")} <span>확대</span></button>
      <a href="${image}" download="${filename}" data-download aria-label="이미지 저장" title="이미지 저장">${icon("download")} <span>저장</span></a>
    </div></header>`;
}

function sceneArt(title, image, location) {
  const markers = investigation.sceneLinks.filter(clue => clue.location === location && clue.position);
  return `<div class="art-window"><figure class="art-board scene-map">
      <div class="scene-plane">
        ${illustration(title, image)}
        ${markers.map(clue => `<button class="marker${clue.map ? " marker-location" : ""}" type="button" data-clue="${clue.sheetIndex}" data-align="${clue.align ?? "start"}"
          style="--x:${clue.position[0]}%;--y:${clue.position[1]}%;
            ${clue.compactPosition ? `--compact-x:${clue.compactPosition[0]}%;--compact-y:${clue.compactPosition[1]}%` : ""}"
          aria-label="${clue.clueNumber ? `${clue.clueNumber}. ` : ""}${clue.action}">
          ${clue.clueNumber ? `<span class="marker-number">${clue.clueNumber}</span>` : ""}
          <span class="marker-label">${clue.action}</span><span class="marker-short">${clue.mapLabel ?? clue.action}</span>
        </button>`).join("")}
      </div>
    </figure></div>`;
}

function overview(left, right) {
  const { file: { title, scene }, clueLinks } = investigation;
  left.classList.add("case-intro");
  left.innerHTML = `<div class="case-intro-content">
    <p class="paper-kicker">${scene.period}</p>
    <h3 tabindex="-1">${title}</h3>
    ${scene.description.map(paragraph => `<p class="paper-description">${paragraph}</p>`).join("")}
    ${scene.objective ? `<p class="case-objective">${scene.objective}</p>` : ""}
    ${clueLinks.length ? `<details class="overview-index"><summary>${icon("chevron")}단서 목록</summary>
      <ol class="clue-index">${clueLinks.map(({ sheetIndex, clueNumber, action }) => `<li><button type="button" data-clue="${sheetIndex}">
        <span>${number(clueNumber)}</span><span>${action}</span></button></li>`).join("")}</ol>
    </details>` : ""}</div>`;
  if (scene.video) {
    left.classList.add("film-intro");
    right.classList.add("film-page");
    right.append(createIntroFilm(scene.video, title));
  } else if (scene.image) {
    right.classList.add("art-page");
    right.innerHTML = `${sheetHeading(scene.title, scene.image)}
      ${sceneArt(`${scene.title} 사건 현장`, scene.image)}`;
  } else {
    right.classList.add("draft-page");
    right.innerHTML = '<p>사건 기록을 준비 중이에요.</p>';
  }
}

function photoCabinet(left, right, clue) {
  const cabinet = left.querySelector(".art-board");
  cabinet.classList.add("photo-cabinet");
  let selected;
  function select(index) {
    selected = (index + clue.prints.length) % clue.prints.length;
    const id = number(selected + 1);
    if (!right.firstElementChild) {
      right.classList.add("art-page", "print-page");
      right.innerHTML = `${sheetHeading("인화 사진", clue.image)}
        <div class="art-window"><figure class="art-board">
          <img class="illustration" alt="">
        </figure></div>`;
      right.querySelector("h3").setAttribute("aria-live", "polite");
      const actions = right.querySelector(".sheet-actions");
      actions.insertAdjacentHTML("afterbegin", `
        <button type="button" aria-label="이전 사진">${icon("back")}</button>
        <button type="button" aria-label="다음 사진">${icon("next")}</button>`);
      actions.children[0].onclick = () => select(selected - 1);
      actions.children[1].onclick = () => select(selected + 1);
    }
    const photo = right.querySelector("img");
    const download = right.querySelector("[data-download]");
    right.querySelector("h3").textContent = photo.alt = `인화 사진 ${id}`;
    download.href = photo.src = `${clue.printFolder}/${id}.png`;
    download.download = `Traces-of-Guilt_인화-사진-${id}.png`;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", i === selected));
  }
  const buttons = clue.prints.map(([x, y, w, h, angle], index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `인화 사진 ${index + 1} 보기`);
    button.setAttribute("aria-pressed", "false");
    Object.assign(button.style, {
      left: `${x / 16}%`, top: `${y / 12.8}%`, width: `${w / 16}%`, height: `${h / 12.8}%`, rotate: `${angle}deg`
    });
    button.onclick = () => {
      select(index);
      if (stackedPages.matches) right.scrollIntoView({ block: "nearest" });
    };
    cabinet.append(button);
    return button;
  });
}

function evidence(paper, index) {
  const clue = investigation.sheets[index - 1];
  if (!clue) return;
  paper.classList.add("art-page");
  paper.dataset.clue = index;
  const art = clue.map
    ? sceneArt(clue.title, clue.image, clue.map)
    : `<div class="art-window"><figure class="art-board">${illustration(clue.title, clue.image)}</figure></div>`;
  paper.innerHTML = `${sheetHeading(clue.title, clue.image, clue)}${art}`;
  if (clue.redLightImage) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.light = "";
    paper.querySelector(".sheet-actions").prepend(button);
    applyLight(paper, clue);
    const preload = new Image();
    preload.src = redLightSheets.has(clue) ? clue.image : clue.redLightImage;
  }
}

function applyLight(container, clue) {
  const white = !redLightSheets.has(clue);
  const src = white ? clue.image : clue.redLightImage;
  const light = white ? "일반등" : "적색등";
  const action = white ? "적색등 켜기" : "일반등 켜기";
  const button = container.querySelector("[data-light]");
  button.innerHTML = `${icon("lamp")} ${action}`;
  const art = container.querySelector(".illustration");
  art.src = src;
  art.alt = `${clue.title} · ${light}`;
  const link = container.querySelector("[data-download]");
  link.href = src;
  link.download = `Traces-of-Guilt_${clue.title}_${light}.png`;
  if (container === viewer) viewer.querySelector("h2").textContent = art.alt;
}

function toggleLight(paper) {
  const clue = investigation.sheets[Number(paper.dataset.clue) - 1];
  if (redLightSheets.has(clue)) redLightSheets.delete(clue);
  else redLightSheets.add(clue);
  applyLight(paper, clue);
  if (viewer.open) applyLight(viewer, clue);
}

function missingHints(index) {
  return investigation.file.hints.slice(0, index).flatMap((_, i) => viewedHints.has(i) ? [] : [i + 1]);
}

function videoHintAction(index) {
  const missing = missingHints(index);
  if (missing.length) return `<p>힌트 ${missing.join(", ")}번을 먼저 열어 주세요.</p>`;
  const preview = new Image();
  preview.src = investigation.file.hints[index].poster;
  return `<button class="hint-watch" type="button" data-hint="${index}" aria-haspopup="dialog">
    ${icon("play")}
    <span>${viewedHints.has(index) ? "영상 다시 보기" : "영상 보기"}</span>
  </button>`;
}

function playHint(hint, button) {
  const origin = button.querySelector("svg");
  const film = createIntroFilm({ src: hint.video, poster: hint.poster }, "핵심힌트", origin);
  spread.append(film);
  film.addEventListener("close", () => {
    film.querySelector("video").pause();
    film.remove();
    updateVolume();
    button.focus({ preventScroll: true });
  });
  film.showModal();
}

function hints(left, right) {
  const cards = investigation.file.hints.map((hint, index) => {
    if (hint.video) {
      return `<div class="hint-card key-hint">
        <div class="key-heading">${icon("key")} 힌트 ${index + 1} <strong>핵심힌트</strong></div>
        <div id="hint-${index}" data-video-index="${index}" aria-live="polite">${videoHintAction(index)}</div>
      </div>`;
    }
    const shown = viewedHints.has(index);
    return `<div class="hint-card">
      <button class="hint-trigger" type="button" data-hint="${index}" aria-expanded="${shown}" aria-controls="hint-${index}">${icon(shown ? "letter-open" : "letter")} 힌트 ${index + 1}</button>
      <p id="hint-${index}" aria-hidden="${!shown}">${hint.trim() || "준비 중"}</p>
    </div>`;
  });
  left.classList.add("hint-page");
  right.classList.add("hint-page");
  left.innerHTML = `<h3 tabindex="-1">힌트</h3><div class="hint-grid">${cards.slice(0, 2).join("")}</div>`;
  right.innerHTML = `<div class="hint-grid">${cards.slice(2).join("")}</div>`;
}

function cipherTable(rows, title, filled) {
  const directions = [["north", "위"], ["east", "오른쪽"], ["south", "아래"], ["west", "왼쪽"]];
  const shapeNames = { square: "사각형", triangle: "삼각형", diamond: "마름모", circle: "원" };
  const baseLetters = new Map(rows.filter(([, dots]) => dots === 1).map(([shape, , letters]) => [shape, letters]));
  return `<table class="cipher-table">
    <caption>${title}</caption>
    <thead><tr><th scope="col">도형 · 점</th>${directions.map(([, label]) => `<th scope="col">${label}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(([shape, dots, letters]) => `<tr data-dots="${dots}">
      <th scope="row">${shapeNames[shape]} <span>점 ${dots}개</span></th>
      ${[...letters].map((letter, index) => letter === "-" ? '<td aria-label="미배정">–</td>' : `<td>
        <span class="cipher-match">
          <span class="cipher-glyph" data-shape="${shape}" data-direction="${directions[index][0]}" data-filled="${filled}" aria-hidden="true">
            <span class="cipher-shape"></span><span class="cipher-dots"><i></i>${dots === 2 ? "<i></i>" : ""}</span>
          </span>
          <span class="cipher-letter">${dots === 2 ? `<span class="cipher-base">${baseLetters.get(shape)[index]} → </span>` : ""}${letter}</span>
        </span>
      </td>`).join("")}
    </tr>`).join("")}</tbody>
  </table>`;
}

function cipherGuide(cipher) {
  return `<p>빈 도형은 자음, 검게 채운 도형은 모음이에요. 점의 위치와 개수로 자모를 구별해요. 짧은 세로선은 음절을 나누고, 넓은 여백은 어절을 나눠요.</p>
    <p>자음에서 <strong>점 두 개</strong>는 ㄱ에서 ㄲ으로 바뀌는 것처럼 쌍자음을 뜻해요. 모음에서는 ㅏ에 ㅣ가 붙어 ㅐ가 되는 것처럼, 기본 모음에 세로획 ㅣ가 붙으면 같은 도형의 같은 방향에 점을 하나 더 찍어요.</p>
    <div class="cipher-tables">
      ${cipherTable(cipher.consonants, "자음 · 빈 도형", false)}
      ${cipherTable(cipher.vowels, "모음 · 검은 도형", true)}
    </div>`;
}

function solutionCast(suspects, culpritId) {
  return `<section class="solution-cast" aria-labelledby="solution-cast">
        <h4 id="solution-cast">용의자 인물표</h4>
        <ol class="solution-cast-list">${suspects.map((suspect, index) => `<li>
          <div class="solution-portrait">
            <div class="solution-portrait-label">
              <span class="solution-cast-number" aria-hidden="true">${index + 1}</span>
              ${suspect.id === culpritId ? '<span class="solution-culprit">살인자</span>' : ""}
            </div>
            <img src="${suspect.portrait}" alt="" loading="lazy" decoding="async">
          </div>
          <h5>${suspect.name}</h5>
          <p>${suspect.role}</p>
          ${suspect.relationship ? `<p class="solution-cast-relationship">${suspect.relationship}</p>` : ""}
        </li>`).join("")}</ol>
      </section>`;
}

function solutionImage({ image, alt = "", label, frame, imageRatio = 1.25, underlines = [], circles = [] }, title) {
  const [left, top, width, height] = frame ?? [0, 0, 100, 100];
  const cropRatio = imageRatio * width / height;
  const crop = frame
    ? ` style="--panel-width:${Math.min(100, 100 * cropRatio / 1.5)}%;--panel-height:${Math.min(100, 150 / cropRatio)}%;--image-width:${10000 / width}%;--image-height:${10000 / height}%;--image-left:${-100 * left / width}%;--image-top:${-100 * top / height}%"`
    : "";
  const marks = underlines.length || circles.length ? `<svg class="solution-image-marks" viewBox="${left} ${top} ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
      ${underlines.map(([x1, y1, x2, y2]) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join("")}
      ${circles.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join("")}
    </svg>` : "";
  const art = `<img class="illustration" src="${image}" alt="${alt}" loading="lazy" decoding="async">${marks}`;
  return `<button class="solution-step-image${frame ? " solution-framed-image" : ""}" type="button" data-zoom aria-haspopup="dialog" aria-label="${frame ? `${alt} 원본 보기` : `${title} 단서 이미지 확대`}"${crop}>
    ${frame ? `<span class="solution-image-panel">${art}</span>` : art}
    ${label ? `<span class="solution-step-label" aria-hidden="true">${label}</span>` : ""}
    <span class="solution-step-zoom">${icon("zoom")}</span>
  </button>`;
}

function solution(layout) {
  const { suspects, answer } = investigation.file;
  layout.classList.add("solution-layout");
  if (!answer) {
    layout.innerHTML = `<section class="paper answer-page cast-preview" aria-labelledby="solution-title">
      <div class="solution-content">
        <header class="solution-heading"><h3 id="solution-title" tabindex="-1">${investigation.file.title}</h3></header>
        ${solutionCast(suspects)}
      </div>
    </section>`;
    return;
  }
  const { practice, suspectId, video, cipher, stepsTitle = "장면별 해설", steps = [], story = [], storyImage } = answer;
  const youtubeId = /^[\w-]{11}$/.test(video?.youtubeId ?? "") ? video.youtubeId : null;
  const hasVideo = youtubeId || video?.src || video?.poster;
  const videoTitle = video?.title ?? "사건 재구성 영상";
  const castOnly = !hasVideo && !cipher && !steps.length && !story.length;
  const successful = submittedSuspect.id === suspectId;
  const verdict = `${practice ? "시연 지목" : "범인 검거"} ${successful ? "성공" : "실패"}`;
  const [hours, minutes, seconds] = durationParts(completedSeconds);
  layout.innerHTML = `<section class="paper answer-page${castOnly ? " cast-preview" : ""}" aria-labelledby="solution-title">
    <div class="solution-content">
      <header class="solution-heading">
        <div class="solution-title-line">
          <h3 id="solution-title" tabindex="-1" aria-describedby="solution-verdict solution-time">사건 해결</h3>
          <div class="solution-outcome">
            <p id="solution-verdict" class="answer-verdict" data-outcome="${successful ? "success" : "failure"}">${verdict}</p>
            <p id="solution-time" class="solution-time">풀이 시간 <time datetime="PT${completedSeconds}S">${hours ? `${hours}시간 ` : ""}${minutes}분 ${seconds}초</time></p>
          </div>
        </div>
        <div class="solution-links">
          ${hasVideo ? `<button class="solution-jump" type="button" data-solution-jump="solution-film-title">${video.title ?? "재구성 영상"} 보기</button>` : ""}
          ${cipher ? '<button class="solution-jump" type="button" data-solution-jump="solution-cipher-title">비밀암호 대응표 보기</button>' : ""}
          ${steps.length ? '<button class="solution-jump" type="button" data-solution-jump="solution-steps">장면별 해설 보기</button>' : ""}
          ${story.length ? '<button class="solution-jump" type="button" data-solution-jump="solution-story">사건의 전말 읽기</button>' : ""}
        </div>
      </header>
      ${solutionCast(suspects, practice ? null : suspectId)}
      ${hasVideo ? `<section class="solution-reconstruction" aria-labelledby="solution-film-title">
        <h4 id="solution-film-title" tabindex="-1">${videoTitle}</h4>
        <div class="solution-film">
          ${youtubeId ? `<iframe class="solution-youtube" title="${videoTitle}"
            src="https://www.youtube-nocookie.com/embed/${youtubeId}?playsinline=1&amp;rel=0"
            loading="lazy" referrerpolicy="strict-origin-when-cross-origin"
            allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>` : `
          ${video.src ? `<video class="solution-video" src="${video.src}"${video.poster ? ` poster="${video.poster}"` : ""}
            controls playsinline preload="metadata" aria-labelledby="solution-film-title">
            ${video.captions ? `<track kind="captions" src="${video.captions}" srclang="ko" label="한국어">` : ""}
          </video>` : ""}
          <div class="solution-film-still"${video.src ? " hidden" : ""}>
            ${video.poster ? `<img src="${video.poster}" alt="" decoding="async">` : ""}
            <p>${video.src ? "재구성 영상을 불러올 수 없어요." : "재구성 영상 준비 중"}</p>
          </div>`}
        </div>
      </section>` : ""}
      ${cipher ? `<section class="solution-cipher" aria-labelledby="solution-cipher-title">
        <h4 id="solution-cipher-title" tabindex="-1">비밀암호 대응표</h4>
        ${cipherGuide(cipher)}
      </section>` : ""}
      ${steps.length ? `<section class="solution-sequence" aria-labelledby="solution-steps">
        <h4 id="solution-steps" tabindex="-1">${stepsTitle}</h4>
        <ol class="solution-steps">${steps.map((step, index) => `<li>
          ${solutionImage(step, step.title)}
          <div class="solution-step-text">
            <span class="solution-step-number" aria-hidden="true">${number(index + 1)}</span>
            <div><h5>${step.title}</h5>${[step.text].flat().map(paragraph => `<p>${paragraph}</p>`).join("")}</div>
          </div>
        </li>`).join("")}</ol>
      </section>` : ""}
      ${story.length ? `<section class="solution-story" aria-labelledby="solution-story">
        <h4 id="solution-story" tabindex="-1">사건의 전말</h4>
        ${story.map((paragraph, index) => `<p>${paragraph}</p>
          ${index === 0 && storyImage ? `<img class="solution-story-image" src="${storyImage.src}" alt="${storyImage.alt}"
            width="${storyImage.width}" height="${storyImage.height}" loading="lazy" decoding="async">` : ""}`).join("")}
      </section>` : ""}
    </div>
  </section>`;
  const player = layout.querySelector(".solution-video");
  player?.addEventListener("error", () => {
    player.hidden = true;
    layout.querySelector(".solution-film-still").hidden = false;
    updateVolume();
  });
}

function renderPage(page) {
  const layout = spreadTemplate.content.firstElementChild.cloneNode(true);
  const [left, right] = layout.children;
  if (page >= investigation.scenePage && page <= investigation.evidencePages && investigation.clueLinks.length) {
    left.classList.add("indexed-paper");
    right.classList.add("indexed-paper");
  }
  if (page === 0) overview(left, right);
  else if (hasHints() && page === hintsPage()) hints(left, right);
  else if (page === answerPage()) solution(layout);
  else {
    if (page === investigation.scenePage) layout.classList.add("location-layout");
    evidence(left, page * 2 - 1);
    const leftClue = investigation.sheets[page * 2 - 2];
    if (leftClue.prints) photoCabinet(left, right, leftClue);
    else evidence(right, page * 2);
  }
  return layout;
}

function removeTurns() {
  for (const overlay of book.querySelectorAll(".turn-overlay")) {
    for (const animation of overlay.getAnimations({ subtree: true })) animation.cancel();
    overlay.remove();
  }
}

function castShadow(leaf, direction, options) {
  const cast = document.createElement("div");
  cast.className = direction < 0 ? "turn-cast" : "turn-cast right";
  leaf.before(cast);
  return cast.animate([
    { transform: "scaleX(.07)", opacity: 0 },
    { transform: "scaleX(.3)", opacity: .54, offset: .29 },
    { transform: "scaleX(.91)", opacity: .66, offset: .57 },
    { transform: "scaleX(.36)", opacity: .45, offset: .84 },
    { transform: "scaleX(.14)", opacity: 0 }
  ], options);
}

function curlPage(leaf, front, back, direction) {
  const count = 11;
  const width = leaf.offsetWidth;
  const step = width / count;
  const liftHeight = Math.min(19, leaf.offsetHeight * .036);
  const keyframes = Array.from({ length: count }, () => []);

  // Integrate the bend from the gutter so adjacent strips keep a shared edge.
  for (let frame = 0; frame <= 34; frame++) {
    const offset = frame / 34;
    const progress = offset * offset * (3 - 2 * offset);
    const lift = Math.sin(Math.PI * offset) ** 1.2;
    let x = 0;
    let z = 0;
    for (let i = 0; i < count; i++) {
      const across = (i + .5) / count;
      const angle = Math.max(0, Math.min(Math.PI, Math.PI * progress + (across - .4) * 1.52 * lift));
      const y = -liftHeight * lift * (i / count) ** 2;
      const slope = direction * liftHeight * lift * (2 * i + 1) / (count * count * step);
      keyframes[i].push({
        offset,
        transform: `translate3d(${x}px,${y}px,${z}px) rotateY(${direction * angle}rad) skewY(${Math.atan(slope)}rad)`,
        "--curl-shadow": .66 * lift * Math.sin(angle) * (1 - .35 * across)
      });
      x -= direction * step * Math.cos(angle);
      z += step * Math.sin(angle);
    }
  }

  const face = (page, index, reverse = false) => {
    const pane = document.createElement("div");
    pane.className = reverse ? "curl-face curl-back" : "curl-face";
    const art = page.cloneNode(true);
    art.querySelector("video")?.removeAttribute("src");
    for (const element of art.querySelectorAll("[id]")) element.removeAttribute("id");
    art.style.width = `${width}px`;
    art.style.left = `${-index * step}px`;
    pane.append(art);
    return pane;
  };
  const options = { duration: 655, fill: "both" };
  leaf.classList.add(direction < 0 ? "curl-from-right" : "curl-from-left");
  const movements = keyframes.map((frames, i) => {
    const panel = document.createElement("div");
    panel.className = "curl-strip";
    panel.style.width = `${step + (direction < 0 ? (i < count - 1 ? .55 : 0) : (i > 0 ? .55 : 0))}px`;
    const frontIndex = direction < 0 ? i : count - 1 - i;
    panel.append(face(front, frontIndex), face(back, count - 1 - frontIndex, true));
    leaf.append(panel);
    return panel.animate(frames, options);
  });
  const shadow = castShadow(leaf, direction, options);
  movements[0].onfinish = () => {
    shadow.cancel();
    leaf.parentElement?.remove();
  };
}

function turnPage(outgoing, incoming, forward, nextClue) {
  if (motionPreference.matches || outgoing.matches(".solution-layout") || incoming.matches(".solution-layout")) return;
  const stacked = stackedPages.matches;
  const side = stacked ? Number(activeClue % 2 === 0) : Number(forward);
  const landingSide = stacked ? Number(nextClue % 2 === 0) : 1 - side;
  const overlay = document.createElement("div");
  const leaf = document.createElement("div");
  overlay.className = "turn-overlay";
  overlay.inert = true;
  overlay.setAttribute("aria-hidden", "true");
  leaf.className = `turn-leaf paper-turn ${forward ? "turn-right" : "turn-left"}`;
  if (stacked) {
    overlay.style.height = `${incoming.children[landingSide].offsetHeight}px`;
  } else {
    const stationary = outgoing.children[1 - side].cloneNode(true);
    stationary.classList.add("turn-still", forward ? "turn-left" : "turn-right");
    overlay.append(stationary);
  }
  overlay.append(leaf);
  for (const element of overlay.querySelectorAll("[id]")) element.removeAttribute("id");
  book.append(overlay);
  curlPage(leaf, outgoing.children[side], incoming.children[landingSide], forward ? -1 : 1);
}

function updateNavigation() {
  const currentPage = Math.max(0, activePage);
  pageCount.textContent = activePage === overviewPage ? "사건 개요" : `${activePage + 1} / ${lastPage() + 1} 펼침면`;
  for (const button of reader.querySelectorAll("[data-step]")) {
    const destination = activePage + Number(button.dataset.step);
    button.disabled = destination < overviewPage || destination > lastPage();
  }
  clueTabs.hidden = !investigation.clueLinks.length || currentPage < investigation.scenePage || currentPage > investigation.evidencePages;
  for (const button of reader.querySelectorAll(".bookmarks [data-page]")) {
    if (Number(button.dataset.page) === currentPage) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  for (const button of clueTabs.children) {
    if (Number(button.dataset.clue) === activeClue) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  const activeTab = clueTabs.querySelector('[aria-current="page"]');
  if (activeTab) {
    const top = activeTab.offsetTop;
    const bottom = top + activeTab.offsetHeight;
    clueTabs.scrollTop = Math.min(top, Math.max(clueTabs.scrollTop, bottom - clueTabs.clientHeight));
  } else if (!clueTabs.hidden) clueTabs.scrollTop = 0;
}

function setReadingLayout(reading) {
  const before = book.getBoundingClientRect();
  readerZoom?.cancel();
  desk.classList.toggle("is-reading", reading);
  window.scrollTo(0, 0);
  if (motionPreference.matches) return;

  const after = book.getBoundingClientRect();
  const x = before.left + before.width / 2 - (after.left + after.width / 2);
  const y = Math.max(0, before.top) - after.top;
  const scaleX = before.width / after.width;
  const scaleY = stackedPages.matches ? scaleX : before.height / after.height;
  const zoom = book.animate([
    { transform: `translate(${x}px,${y}px) scale(${scaleX},${scaleY})`, transformOrigin: "center top" },
    { transform: "none", transformOrigin: "center top" }
  ], { duration: reading ? 655 : 520, easing: "cubic-bezier(.25,.68,.23,1)" });
  readerZoom = zoom;
  zoom.onfinish = () => { if (readerZoom === zoom) readerZoom = undefined; };
  return zoom;
}

function focusSheet(layout) {
  const sheet = layout.querySelector(`.paper[data-clue="${activeClue}"]`);
  (sheet ?? layout).querySelector("h3").focus({ preventScroll: true });
  if (sheet && stackedPages.matches) layout.scrollTop = sheet.offsetTop;
}

function stepSpread(step) {
  showPage(activePage + step);
}

function confirmHint(index, reveal) {
  if (hintConfirm.open) return;
  hintQuestion.textContent = `힌트 ${index + 1}번을 확인하시겠습니까?`;
  hintConfirm.onsubmit = event => {
    if (event.submitter?.value !== "yes") return;
    event.preventDefault();
    hintConfirm.close("yes");
    reveal();
  };
  hintConfirm.showModal();
}

function showPage(page, animate = true, clue) {
  if (page < overviewPage || page > lastPage()) return;
  if (page === activePage && spread.hasChildNodes()) {
    if (clue) {
      activeClue = clue;
      updateNavigation();
      focusSheet(spread.firstElementChild);
    }
    return;
  }
  const nextClue = clue ?? (page > 0 && page <= investigation.evidencePages ? page * 2 - 1 : undefined);
  if (page === answerPage() && investigation.file.answer && completedSeconds === null) {
    if (!answerConfirm.open) answerConfirm.showModal();
    return;
  }
  removeTurns();
  const outgoing = spread.firstElementChild;
  const reading = page !== overviewPage;
  if (animate && outgoing && reading !== desk.classList.contains("is-reading")) setReadingLayout(reading);
  const contentPage = Math.max(0, page);
  const pageChanged = !outgoing || contentPage !== Math.max(0, activePage);
  let incoming = outgoing;
  if (pageChanged) {
    outgoing?.querySelector("video")?.pause();
    incoming = renderPage(contentPage);
    spread.replaceChildren(incoming);
    updateVolume();
    if (animate && outgoing) turnPage(outgoing, incoming, page > activePage, nextClue);
  }
  activePage = page;
  activeClue = nextClue;
  updateNavigation();
  focusSheet(incoming);
}

function showStage(stage) {
  shelfPreview.hide();
  if (stage !== "closed" && hintConfirm.open) hintConfirm.close("no");
  if (stage === "shelf") {
    viewedHints.clear();
    redLightSheets.clear();
  }
  entrance.hidden = stage !== "entrance";
  if (stage === "entrance") prepareEntrance();
  library.hidden = stage !== "shelf";
  desk.hidden = stage !== "closed";
  exitButton.hidden = stage !== "shelf";
  returnButton.hidden = stage !== "closed";
  setAttemptClock(stage === "closed" && Boolean(investigation.file.answer));
  window.scrollTo(0, 0);
}

function copyScene(view, className) {
  const echo = view.cloneNode(true);
  echo.append(exitButton.closest(".masthead").cloneNode(true));
  echo.classList.add(className);
  echo.setAttribute("aria-hidden", "true");
  echo.inert = true;
  echo.removeAttribute("id");
  for (const element of echo.querySelectorAll("[id]")) element.removeAttribute("id");
  echo.style.top = `${view.getBoundingClientRect().top}px`;
  document.body.append(echo);
  if (view === library) {
    const dust = library.querySelector(".lamp-dust");
    echo.querySelector(".lamp-dust").getContext("2d")?.drawImage(dust, 0, 0);
    const lamp = library.querySelector(".reading-lamp").getAnimations()[0];
    if (lamp) echo.getAnimations({ subtree: true })
      .filter(animation => animation.animationName === "library-lamp")
      .forEach(animation => { animation.currentTime = lamp.currentTime; });
  }
  return echo;
}

let recorder, preparingEntrance;

function showEntrancePoster() {
  entrance.classList.remove("is-loading", "is-revealing", "has-recorder");
  entrance.style.removeProperty("--title-show");
  const picture = document.createElement("picture");
  picture.innerHTML = `<source media="(max-aspect-ratio: 1/1)" srcset="entrance/receiver-portrait.webp">
    <img class="receiver-still" src="entrance/receiver.webp" alt="">`;
  const image = picture.querySelector("img");
  image.onload = () => entrance.classList.add("has-poster");
  image.onerror = () => entrance.classList.remove("has-poster");
  entrance.querySelector(".wrap > canvas").replaceWith(picture);
  import("./entrance/cellar.js")
    .then(({ showPosterRoom }) => showPosterRoom(entrance, motionPreference))
    .catch(() => {});
}

// Direct case links never need the renderer.
function prepareEntrance() {
  preparingEntrance ??= import("./entrance/entrance.js")
    .then(({ setUpEntrance }) => setUpEntrance(entrance, motionPreference, showEntrancePoster))
    .then(controller => { recorder = controller; })
    .catch(showEntrancePoster);
}

async function enterArchive() {
  if (!recorder || motionPreference.matches || !entrance.classList.contains("has-recorder")) {
    entrance.classList.remove("is-loading", "is-revealing");
    showStage("shelf");
    return;
  }

  // Keep the same WebGL canvas alive as the shelf comes into view.
  const parent = entrance.parentNode;
  entrance.classList.add("entrance-echo");
  entrance.inert = library.inert = true;
  document.body.append(entrance);
  showStage("shelf");
  entrance.hidden = false;
  try {
    await recorder.enter();
  } finally {
    entrance.hidden = true;
    parent.prepend(entrance);
    entrance.classList.remove("entrance-echo");
    entrance.inert = library.inert = false;
    recorder.reset();
  }
}

function setDeskRecord(index) {
  deskRecord = index;
  investigation = investigations[index];
  // Start loading the first page during the trip from the shelf.
  document.fonts.load('1em "Maru Buri"', "사건").catch(() => {});
  const { video, image } = investigation.file.scene;
  const firstImage = video ? video.poster : image;
  if (firstImage) {
    const preload = new Image();
    preload.src = firstImage;
  }
  deskTitle.textContent = records[index].querySelector(".spine-title").textContent;
  deskVolume.querySelector(".cover").replaceWith(jackets[index].cloneNode(true));
  deskVolume.querySelector(".book-spine").replaceChildren(records[index].querySelector(".shelf-spine").cloneNode(true));
  reader.querySelector(".bookmarks").hidden = !investigation.file.suspects.length;
  renderSuspects();
  reader.querySelector('[data-bookmark="intro"]').hidden = !investigation.scenePage;
  reader.querySelector('[data-bookmark="scene"]').dataset.page = investigation.scenePage;
  const hintBookmark = reader.querySelector('[data-bookmark="hints"]');
  hintBookmark.hidden = !hasHints();
  hintBookmark.dataset.page = hintsPage();
  reader.querySelector('[data-bookmark="answer"]').dataset.page = answerPage();
  clueTabs.innerHTML = investigation.clueLinks.map(({ sheetIndex, clueNumber, action }) =>
    `<button class="plate" type="button" data-clue="${sheetIndex}" aria-label="${clueNumber}. ${action}" title="${action}">${clueNumber}</button>`
  ).join("");
}

// Sample a shared path for the covers, spine and camera to keep their joints aligned.
function progress(t, start = 0, end = 1) {
  const u = Math.min(1, Math.max(0, (t - start) / (end - start)));
  return u * u * (3 - 2 * u);
}

function motionFrames(frame) {
  return Array.from({ length: 41 }, (_, i) => frame(i / 40));
}

function deskGeometry() {
  const style = getComputedStyle(deskVolume);
  const { left, top, width } = openButton.getBoundingClientRect();
  const height = parseFloat(style.height);
  const depth = height * parseFloat(style.getPropertyValue("--binding-ratio"));
  const degrees = axis => parseFloat(style.getPropertyValue(`--desk-${axis}`));
  return {
    left, top, width, height, depth,
    perspective: parseFloat(style.getPropertyValue("--cover-perspective")),
    roll: degrees("roll"), tilt: degrees("tilt"), yaw: degrees("yaw")
  };
}

function rotation(roll, tilt, yaw) {
  return `rotateZ(${roll}deg) rotateX(${tilt}deg) rotateY(${yaw}deg)`;
}

// Project each face in the same space, even on engines that flatten nested 3D elements.
function projectBoards(volume, frames, options, folding = false) {
  for (const board of volume.children) {
    if (folding && board.matches(".cover, .inside-board")) continue;
    const mount = getComputedStyle(board).getPropertyValue("--mount") || "translateZ(0)";
    board.animate(frames.map(({ pose, t }) => ({
      transform: `${pose} ${mount}`, opacity: folding ? 1 - progress(t, .11, .3) : 1
    })), options);
  }
}

async function travel(toDesk, showLabels) {
  const destination = toDesk ? "closed" : "shelf";
  if (motionPreference.matches) {
    showStage(destination);
    return;
  }

  const spine = records[deskRecord].querySelector(".shelf-spine");
  const readShelf = () => {
    const style = getComputedStyle(spine);
    const matrix = new DOMMatrix(style.transform);
    const rect = spine.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2, y: rect.top + rect.height / 2,
      width: parseFloat(style.width), height: parseFloat(style.height),
      scale: Math.hypot(matrix.a, matrix.b), angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI,
      filter: style.filter
    };
  };
  const origin = toDesk ? readShelf() : deskGeometry();
  const echo = copyScene(toDesk ? library : desk, "stage-echo");
  echo.querySelector(toDesk ? `[data-record="${deskRecord}"]` : ".desk-volume").style.visibility = "hidden";
  desk.classList.add("is-carrying");
  showStage(destination);
  const from = toDesk ? origin : readShelf();
  const { left, top, width, height, depth, perspective, roll, tilt, yaw } = toDesk ? deskGeometry() : origin;
  const arriving = toDesk ? deskVolume : spine;

  const carrier = document.createElement("div");
  carrier.className = "flying-volume";
  carrier.setAttribute("aria-hidden", "true");
  Object.assign(carrier.style, {
    left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`
  });
  const replica = deskVolume.cloneNode(true);
  arriving.style.visibility = "hidden";
  const spineFace = replica.querySelector(".shelf-spine");
  Object.assign(spineFace.style, {
    width: `${from.width}px`, height: `${from.height}px`,
    transform: `scale(${depth / from.width},${height / from.height})`
  });
  carrier.append(replica);
  document.body.append(carrier);

  const narrow = innerWidth < width * 2;
  const lift = Math.min(from.height * .115, innerHeight * .065);
  const path = motionFrames(t => {
    const turn = progress(t, .09, .97);
    const reach = progress(t, 0, narrow ? .76 : .96);
    const rise = 16 * t * t * (1 - t) * (1 - t);
    const pitch = progress(t, .17);
    const z = from.angle * (1 - turn) + roll * turn - rise * 3;
    const y = 90 - (90 - yaw) * turn;
    const size = 1 + (from.height * from.scale / height - 1) * (1 - reach) + (narrow ? 0 : .065) * rise;
    const thickness = 1 + (from.width * from.scale / depth - 1) * (1 - reach);
    const camera = perspective / Math.max(.00025, pitch);
    const pose = `perspective(${camera}px) ${rotation(z, tilt * pitch, y)} scale3d(${size},${size},${thickness})`;
    const dx = (from.x - left - width / 2) * (1 - reach);
    const dy = (from.y - top - height / 2) * (1 - reach);
    const joint = depth * thickness * (1 - turn) / 2;
    const x = dx - joint * Math.cos(z * Math.PI / 180);
    const h = dy - joint * Math.sin(z * Math.PI / 180) - lift * rise;
    return { pose, x, h, t };
  });

  const options = { duration: 960, fill: "both", direction: toDesk ? "normal" : "reverse" };
  const move = carrier.animate(path.map(({ x, h }) => ({
    transform: `translate(${x}px,${h}px)`
  })), options);
  projectBoards(replica, path, options);
  spineFace.animate([{ filter: from.filter }, { filter: "brightness(.85)" }, { filter: "brightness(1)" }], options);

  const fade = { ...options, direction: "normal", easing: "ease-in-out" };
  echo.querySelector(".masthead").animate([
    { opacity: 1 }, { opacity: 1, offset: .15 }, { opacity: 0, offset: .43 }, { opacity: 0 }
  ], fade);
  const header = exitButton.closest(".masthead").animate([
    { opacity: 0 }, { opacity: 0, offset: .49 }, { opacity: 1, offset: .85 }, { opacity: 1 }
  ], fade);
  const labels = toDesk ? desk : echo;
  const plates = animateDeskLabels(labels, showLabels, options);
  echo.animate([
    { opacity: 1 }, { opacity: 1, offset: .28 }, { opacity: 0, offset: .7 }, { opacity: 0 }
  ], fade);
  try {
    await move.finished;
  } finally {
    header.cancel();
    for (const animation of plates) animation.cancel();
    echo.remove();
    carrier.remove();
    arriving.style.visibility = "";
    desk.classList.remove("is-carrying");
  }
}

function animateDeskLabels(scene, show, options) {
  const frames = [{ opacity: 0 }, { opacity: 0, offset: .74 }, { opacity: Number(show) }];
  return [...scene.querySelectorAll(".desk-heading, .open-label")].map(node => node.animate(frames, options));
}

// Pivot the actual jacket design at the joint. Its reverse carries the first printed page.
async function swingCover(opening, showLabels) {
  const stacked = stackedPages.matches;
  const { left, top, width, height, depth, perspective, roll, tilt, yaw } = deskGeometry();
  const page = spread.getBoundingClientRect();
  const outer = book.getBoundingClientRect();
  const leafWidth = stacked ? Math.min(page.width, page.height * width / height) : page.width / 2;
  const leafHeight = stacked ? leafWidth * height / width : page.height;
  const wide = stacked && leafWidth < page.width;
  const concealed = wide ? 1 - leafWidth / page.width : 1 - leafHeight / page.height;
  const cx = wide ? page.left + leafWidth / 2 : page.right - leafWidth / 2;
  const cy = page.top + leafHeight / 2;
  const dx = cx - left - width / 2;
  const dy = cy - top - height / 2;

  const model = document.createElement("div");
  model.className = "opening-model";
  model.setAttribute("aria-hidden", "true");
  Object.assign(model.style, {
    left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`
  });
  const volume = deskVolume.cloneNode(true);
  const cover = volume.querySelector(".cover");
  const inside = stacked ? document.createElement("div") : spread.querySelector(".paper-left").cloneNode(true);
  inside.classList.add("paper", "inside-board");
  for (const element of inside.querySelectorAll("[id]")) element.removeAttribute("id");
  Object.assign(inside.style, { width: `${leafWidth}px`, height: `${leafHeight}px` });
  volume.append(inside);
  model.append(volume);
  reader.append(model);
  reader.inert = true;
  reader.classList.add("is-folding");
  reader.classList.toggle("is-wide-leaf", wide);
  book.style.transformOrigin = `${cx - outer.left}px ${cy - outer.top}px`;

  const frames = motionFrames(t => {
    const open = progress(t, .055, .97);
    const flat = progress(t, 0, .68);
    const slide = progress(t, .09, .89);
    const turn = open * 180;
    const shade = Math.sin(open * Math.PI);
    const x = dx * slide;
    const y = dy * slide - 8 * shade;
    const camera = perspective + 1300 * flat;
    const rx = 1 + (leafWidth / width - 1) * flat;
    const ry = 1 + (leafHeight / height - 1) * (stacked ? flat : progress(t, .26, .83));
    const angle = rotation(roll * (1 - flat), tilt * (1 - flat), yaw * (1 - flat));
    const pose = `perspective(${camera}px) ${angle} translateZ(${-depth * flat}px) scale(${rx},${ry})`;
    const align = `translate(${x - dx}px,${y - dy}px) ${pose}`;
    const cut = stacked
      ? concealed * 100 * (1 - progress(t, .29, .92)) - 15 * progress(t, .79, .99)
      : 50 * (1 - progress(t, .89, .96));
    const facing = turn < 90 - Math.atan(width / (2 * camera)) * 180 / Math.PI;
    return { x, y, turn, shade, pose, align, cut, facing, t };
  });
  const options = { duration: 880, fill: "both", direction: opening ? "normal" : "reverse" };
  const camera = model.animate(frames.map(({ x, y }) => ({
    transform: `translate(${x}px,${y}px)`
  })), options);
  projectBoards(volume, frames, options, true);
  const joint = `translateZ(${depth}px) translateX(${-width / 2}px)`;
  const lip = document.createElement("span");
  lip.className = "board-lip";
  volume.append(lip);
  lip.animate(frames.map(({ pose, turn, shade }) => ({
    transform: `${pose} ${joint} rotateY(${-turn}deg) translateX(100%) rotateY(90deg) translateX(50%)`,
    opacity: shade
  })), options);
  cover.animate(frames.map(({ pose, turn, shade, facing }) => ({
    transform: `${pose} ${joint} rotateY(${-turn}deg) translateX(50%)`,
    "--leaf-shade": shade, opacity: Number(facing)
  })), options);
  const backScale = `scale(${width / leafWidth},${height / leafHeight})`;
  inside.animate(frames.map(({ pose, turn, shade, facing, t }) => ({
    transform: `translateX(${width / 2}px) ${pose} ${joint} rotateY(${180 - turn}deg) ${backScale} translateX(-100%)`,
    "--leaf-shade": shade, opacity: facing ? 0 : 1 - progress(t, stacked ? .66 : .94, .99)
  })), options);

  const paperScale = `translateZ(${depth}px) ${backScale}`;
  const pose = book.animate(frames.map(({ align, cut, shade, t }) => ({
    transform: `${align} ${paperScale}`, "--binding-cut": `${cut}%`,
    "--leaf-shade": shade, opacity: progress(t, .08, .2)
  })), options);
  const plates = animateDeskLabels(desk, showLabels, {
    ...options, direction: opening ? "reverse" : "normal"
  });
  const tools = [...reader.querySelectorAll(".reader-toolbar, .clue-tabs, .page-nav")].map(bar =>
    bar.animate([{ opacity: 0 }, { opacity: 0, offset: .73 }, { opacity: 1 }], options));
  try {
    await camera.finished;
  } finally {
    pose.cancel();
    for (const animation of [...tools, ...plates]) animation.cancel();
    model.remove();
    book.style.transformOrigin = "";
    reader.classList.remove("is-folding", "is-wide-leaf");
    reader.inert = false;
  }
}

async function foldBook(opening, showLabels) {
  const reduced = motionPreference.matches;
  if (!opening) {
    spread.querySelector("video")?.pause();
    spread.querySelector(".intro-film:modal")?.close();
    for (const dialog of [submissionConfirm, suspectPicker, answerConfirm, hintConfirm]) {
      if (dialog.open) dialog.close();
    }
    if (activePage === answerPage()) showPage(overviewPage, false);
  }
  window.scrollTo(0, 0);
  removeTurns();

  if (!opening && desk.classList.contains("is-reading")) {
    reader.inert = true;
    await setReadingLayout(false)?.finished;
    reader.inert = false;
  }

  if (opening) {
    closedBook.classList.add("under-reader");
    desk.classList.add("is-open");
    reader.hidden = false;
    showPage(overviewPage, false);
  }

  if (!reduced) await swingCover(opening, showLabels);

  if (opening) {
    spread.querySelector("h3").focus({ preventScroll: true });
  } else {
    reader.hidden = true;
    desk.classList.remove("is-open");
    closedBook.classList.remove("under-reader");
    spread.replaceChildren();
    if (desiredState === "closed") openButton.focus({ preventScroll: true });
  }
}

async function goTo(state) {
  desiredState = state;
  if (moving) return;
  const fromDesk = bookState === "closed";
  moving = true;
  try {
    while (bookState !== desiredState ||
      ((bookState === "closed" || bookState === "open") && deskRecord !== desiredRecord)) {
      if (bookState === "entrance" || (bookState === "shelf" && desiredState === "entrance")) {
        const toShelf = bookState === "entrance";
        if (toShelf) await enterArchive();
        else showStage("entrance");
        bookState = toShelf ? "shelf" : "entrance";
        if (desiredState === bookState) {
          (toShelf ? shelfTitle : enterButton).focus({ preventScroll: true });
        }
      } else if (bookState === "shelf") {
        selectRecord(desiredRecord);
        setDeskRecord(desiredRecord);
        await travel(true, desiredState === "closed");
        bookState = "closed";
        if (desiredState === "closed" && deskRecord === desiredRecord) {
          openButton.focus({ preventScroll: true });
        }
      } else if (bookState === "open") {
        await foldBook(false, desiredState === "closed");
        bookState = "closed";
      } else if (desiredState === "open" && deskRecord === desiredRecord) {
        await foldBook(true, fromDesk);
        bookState = "open";
      } else {
        await travel(false, fromDesk);
        bookState = "shelf";
        if (desiredState === "shelf") {
          records[deskRecord].focus({ preventScroll: true });
        }
      }
    }
  } finally {
    moving = false;
  }
}

const shelfSteps = library.querySelectorAll("[data-shelf-step]");
const shelfBooks = library.querySelector(".shelf-books");
const shelfCaption = library.querySelector(".shelf-caption");
const shelfPreview = createShelfPreview(shelfBooks, records);
let selectedRecord;
let pointerStart;
let suppressClickUntil = 0;

function selectRecord(index) {
  if (!records[index] || index === selectedRecord) return;
  selectedRecord = index;
  const current = records[index];
  const locked = isLockedRecord(index);
  shelfCaption.querySelector("span").textContent = current.querySelector(".spine-title").textContent;
  shelfCaption.querySelector("use").setAttribute("href", locked ? "#icon-padlock" : "#icon-book");
  shelfCaption.setAttribute("aria-label", current.getAttribute("aria-label"));
  shelfCaption.setAttribute("aria-description", current.getAttribute("aria-description"));
  if (locked) shelfCaption.setAttribute("aria-haspopup", "dialog");
  else shelfCaption.removeAttribute("aria-haspopup");
  for (const [i, record] of records.entries()) {
    if (i === index) record.setAttribute("aria-current", "true");
    else record.removeAttribute("aria-current");
    record.closest(".shelf-slot").classList.toggle("is-active", i === index);
  }
  shelfSteps[0].disabled = index === 0;
  shelfSteps[1].disabled = index === records.length - 1;
}

function previewRecord(index) {
  if (moving || !records[index]) return;
  selectRecord(index);
  shelfPreview.show(records[index]);
}

for (const [index, record] of records.entries()) {
  if (isLockedRecord(index)) {
    record.querySelector(".shelf-spine").insertAdjacentHTML("beforeend", icon("padlock"));
  }
  record.addEventListener("focus", () => {
    selectRecord(index);
    if (record.matches(":focus-visible")) previewRecord(index);
  });
  record.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch" && !event.buttons) previewRecord(index);
  });
  record.addEventListener("pointermove", event => {
    if (index !== selectedRecord && event.pointerType !== "touch" && !event.buttons) previewRecord(index);
  });
}
selectRecord(desiredRecord);
shelfCaption.addEventListener("click", () => records[selectedRecord].click());

for (const area of [shelfBooks, shelfCaption.parentElement]) {
  area.addEventListener("pointerleave", event => {
    if (event.pointerType !== "touch") shelfPreview.hide();
  });
}
library.addEventListener("focusout", event => {
  // A mouse press in WebKit can blur the previous link before the click lands.
  if (!pointerStart && !event.target.disabled && !library.contains(event.relatedTarget)) shelfPreview.hide();
});
library.addEventListener("pointerdown", event => {
  if (!event.target.closest(".shelf-books, .shelf-controls")) shelfPreview.hide();
});
shelfBooks.addEventListener("pointerdown", event => {
  pointerStart = event.isPrimary ? [event.clientX, event.clientY] : undefined;
});
shelfBooks.addEventListener("pointercancel", () => { pointerStart = undefined; });
shelfBooks.addEventListener("pointerup", event => {
  if (!pointerStart) return;
  const dx = event.clientX - pointerStart[0];
  const dy = event.clientY - pointerStart[1];
  pointerStart = undefined;
  if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy) * 1.35) {
    suppressClickUntil = performance.now() + 170;
    previewRecord(selectedRecord - Math.sign(dx));
  }
});
shelfBooks.addEventListener("click", event => {
  if (performance.now() < suppressClickUntil) {
    event.preventDefault();
    event.stopPropagation();
  }
}, true);

for (const step of shelfSteps) {
  step.addEventListener("click", () => previewRecord(selectedRecord + Number(step.dataset.shelfStep)));
}
document.addEventListener("keydown", event => {
  const { key, target } = event;
  if (key === "Escape" && bookState === "shelf") shelfPreview.hide();
  const space = key === " ";
  if (!space && key !== "ArrowLeft" && key !== "ArrowRight") return;
  if (moving || event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (document.querySelector("dialog:modal")) return;

  const step = key === "ArrowLeft" ? -1 : 1;
  if (bookState === "shelf" && !space) {
    event.preventDefault();
    previewRecord(selectedRecord + step);
    records[selectedRecord].focus({ preventScroll: true });
  } else if (bookState === "open") {
    if (target.isContentEditable || target.closest("input, select, textarea, video, .intro-film")) return;
    if (space && target.closest(".answer-page")) return;
    if (space && target.closest("button, summary, [role='button']")) return;
    event.preventDefault();
    if (!event.repeat) stepSpread(step);
  }
});

function clearRecordLockError() {
  recordLockError.hidden = true;
  recordPasscode.removeAttribute("aria-invalid");
}

function requestLockedRecord(index) {
  const record = records[index];
  if (location.hash === record.hash) {
    history.replaceState(null, "", "#investigation");
    goTo("shelf");
  }
  pendingRecord = index;
  selectRecord(index);
  record.focus({ preventScroll: true });
  recordLock.querySelector("h2").textContent = investigations[index].file.title;
  recordLockForm.reset();
  clearRecordLockError();
  if (!recordLock.open) recordLock.showModal();
}

recordLock.querySelector("[data-close-record-lock]").addEventListener("click", () => recordLock.close());
recordPasscode.addEventListener("input", clearRecordLockError);
recordLockForm.addEventListener("submit", event => {
  event.preventDefault();
  if (recordPasscode.value !== recordPin) {
    recordPasscode.setAttribute("aria-invalid", "true");
    recordLockError.hidden = false;
    recordPasscode.select();
    return;
  }
  recordLock.close();
  desiredRecord = pendingRecord;
  history.pushState(null, "", records[desiredRecord].hash);
  goTo(recordState(desiredRecord));
});

for (const [index, record] of records.entries()) {
  record.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (isLockedRecord(index)) {
      requestLockedRecord(index);
      return;
    }
    desiredRecord = index;
    history.pushState(null, "", record.hash);
    goTo(recordState(index));
  });
}
enterButton.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, "", "#investigation");
  goTo("shelf");
});
exitButton.addEventListener("click", () => {
  history.pushState(null, "", location.pathname + location.search);
  goTo("entrance");
});
returnButton.addEventListener("click", () => {
  history.pushState(null, "", "#investigation");
  goTo("shelf");
});
window.addEventListener("hashchange", () => {
  const index = recordFromHash();
  if (isLockedRecord(index)) {
    requestLockedRecord(index);
    return;
  }
  if (recordLock.open) recordLock.close();
  if (index >= 0) {
    desiredRecord = index;
    goTo(recordState(index));
  } else {
    goTo(location.hash === "#investigation" ? "shelf" : "entrance");
  }
});
openButton.addEventListener("click", () => goTo("open"));
closeButton.addEventListener("click", () => goTo("closed"));

for (const event of ["play", "pause", "ended"]) spread.addEventListener(event, updateVolume, true);
reader.addEventListener("click", event => {
  const button = event.target.closest("button") ?? event.target.closest(".hint-card")?.querySelector(".hint-trigger");
  if (!button) return;
  if (button.hasAttribute("data-clue")) {
    const clue = Number(button.dataset.clue);
    showPage(clueSpread(clue), true, clue);
  } else if (button.hasAttribute("data-page")) {
    showPage(Number(button.dataset.page));
  } else if (button.hasAttribute("data-step")) {
    stepSpread(Number(button.dataset.step));
  } else if (button.hasAttribute("data-solution-jump")) {
    spread.querySelector(".solution-video")?.pause();
    const heading = document.getElementById(button.dataset.solutionJump);
    heading.scrollIntoView({ block: "start" });
    heading.focus({ preventScroll: true });
  } else if (button.hasAttribute("data-hint")) {
    const index = Number(button.dataset.hint);
    const hint = investigation.file.hints[index];
    if (hint.video && missingHints(index).length) return;
    if (viewedHints.has(index)) {
      if (hint.video) playHint(hint, button);
    } else {
      confirmHint(index, () => {
        viewedHints.add(index);
        if (hint.video) {
          button.querySelector("span").textContent = "영상 다시 보기";
          playHint(hint, button);
          return;
        }
        button.setAttribute("aria-expanded", "true");
        button.querySelector("use").setAttribute("href", "#icon-letter-open");
        button.nextElementSibling.setAttribute("aria-hidden", "false");
        const key = spread.querySelector("[data-video-index]");
        if (key) key.innerHTML = videoHintAction(Number(key.dataset.videoIndex));
      });
    }
  } else if (button.hasAttribute("data-light")) {
    toggleLight(button.closest(".paper"));
  } else if (button.hasAttribute("data-zoom")) {
    const paper = button.closest(".paper");
    const art = button.querySelector("img") ?? paper.querySelector(".illustration");
    const download = paper.querySelector("[data-download]");
    showArt(art, download?.download, download?.href);
  }
});

function showArt(art, filename = "", href = art.src) {
  viewer.querySelector("h2").textContent = art.alt;
  const paper = art.closest(".paper");
  const lightButton = paper?.querySelector("[data-light]")?.cloneNode(true);
  if (lightButton) {
    lightButton.className = "plate";
    lightButton.addEventListener("click", () => toggleLight(paper));
    viewer.querySelector("h2").after(lightButton);
  }
  viewerDownload.href = href;
  viewerDownload.download = filename;
  viewerScale.hidden = investigation.file === caseFile;
  setViewerScale(false);
  viewerArt.replaceChildren(art.cloneNode(true));
  viewer.showModal();
}

function setViewerScale(original) {
  viewerArt.classList.toggle("is-native-size", original);
  viewerScale.setAttribute("aria-pressed", String(original));
  viewerScale.querySelector("use").setAttribute("href", original ? "#icon-fit" : "#icon-zoom");
  viewerScale.querySelector("span").textContent = original ? "화면에 맞춤" : "원본 크기";
  viewerArt.scrollTo(0, 0);
}

viewerScale.addEventListener("click", () => setViewerScale(!viewerArt.classList.contains("is-native-size")));

function renderSuspects() {
  const { answer, suspects } = investigation.file;
  suspectPicker.classList.toggle("full-length-picker", investigation.file !== caseFile);
  suspectForm.querySelector("#suspect-prompt").textContent = answer?.question ?? "";
  suspectForm.querySelector(".suspect-practice").hidden = !answer?.practice;
  if (!answer) {
    suspectLineup.replaceChildren();
    return;
  }
  suspectLineup.innerHTML = suspects.map(suspect => `
    <label class="suspect-card">
      <input type="radio" name="suspect" value="${suspect.id}" required>
      <span class="suspect-face">
        <span class="suspect-portrait"><img src="${suspect.portrait}" alt="" draggable="false" decoding="async">
          <span class="suspect-check" aria-hidden="true">${icon("check")}</span></span>
        <span class="suspect-number">${suspectLabel(suspect)}</span>
      </span>
    </label>`).join("");
}

suspectLineup.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse" || motionPreference.matches) return;
  const card = event.target.closest(".suspect-card");
  if (!card) return;
  const { left, top, width, height } = card.getBoundingClientRect();
  const x = (event.clientX - left) / width - .5;
  const y = (event.clientY - top) / height - .5;
  card.style.setProperty("--tilt-x", `${-y * 11}deg`);
  card.style.setProperty("--tilt-y", `${x * 15}deg`);
});

function selectedSuspect() {
  const id = suspectForm.querySelector('input[name="suspect"]:checked')?.value;
  return investigation.file.suspects.find(suspect => suspect.id === id);
}

function updateSuspectSelection() {
  const suspect = selectedSuspect();
  suspectSubmit.disabled = !suspect;
  suspectStatus.textContent = suspect ? `${suspectLabel(suspect)} 선택됨` : "용의자를 한 명 선택해 주세요.";
}

answerConfirm.querySelector("form").addEventListener("submit", event => {
  if (event.submitter?.value !== "reveal") return;
  event.preventDefault();
  answerConfirm.close("reveal");
  suspectPicker.showModal();
});

suspectForm.querySelector("[data-close-picker]").addEventListener("click", () => suspectPicker.close());
suspectForm.addEventListener("change", updateSuspectSelection);
suspectForm.addEventListener("submit", event => {
  event.preventDefault();
  const suspect = selectedSuspect();
  if (!suspect) return;
  submissionConfirm.querySelector(".submission-suspect").textContent = suspectLabel(suspect);
  submissionConfirm.showModal();
});

submissionConfirm.querySelector("form").addEventListener("submit", event => {
  if (event.submitter?.value !== "yes") return;
  event.preventDefault();
  const suspect = selectedSuspect();
  if (!suspect) return;
  submittedSuspect = suspect;
  completedSeconds = elapsedSeconds();
  clearInterval(clockInterval);
  caseClock.setAttribute("data-complete", "");
  caseClock.setAttribute("aria-label", "최종 풀이 시간");
  updateClock();
  submissionConfirm.close("yes");
  suspectPicker.close();
  showPage(answerPage());
});

viewer.addEventListener("close", () => {
  viewerArt.replaceChildren();
  viewer.querySelector("[data-light]")?.remove();
});
if (bookState === "closed") setDeskRecord(desiredRecord);
showStage(bookState);
if (isLockedRecord(initialRecord)) requestLockedRecord(initialRecord);
else if (initialRecord >= 0 && recordState(initialRecord) === "open") goTo("open");
