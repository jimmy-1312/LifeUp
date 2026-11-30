"use strict";

const slides = [
  {
    id: "level",
    title: "Turn progress into motivation.",
    subtitle: "A little game design can make everyday moments feel worth celebrating."
  },
  {
    id: "interests",
    title: "Find common ground, faster.",
    subtitle: "A profile that makes starting a conversation feel a little less awkward."
  }
];
const frame = document.getElementById("profileFrame");
const errorMessage = document.getElementById("frameError");
const previous = document.getElementById("previousSlide");
const next = document.getElementById("nextSlide");
let currentSlide = 0;
let frameDocument = null;
let frameObserver = null;
let resizeObserver = null;
let resizePending = false;

function resizeFrame() {
  if (!frameDocument || resizePending) return;
  resizePending = true;
  requestAnimationFrame(() => {
    resizePending = false;
    if (!frameDocument) return;
    const app = frameDocument.getElementById("app");
    const profile = app?.querySelector(".hero");
    document.getElementById("frameHelp").hidden = Boolean(profile);
    const height = profile
      ? Math.ceil(app.getBoundingClientRect().bottom + frame.contentWindow.scrollY + 16)
      : Math.max(550, frameDocument.documentElement.scrollHeight);
    if (frame.style.height !== `${height}px`) frame.style.height = `${height}px`;
  });
}

function showSlide(index) {
  currentSlide = Math.max(0, Math.min(slides.length - 1, index));
  const slide = slides[currentSlide];
  document.getElementById("slideTitle").textContent = slide.title;
  document.getElementById("slideSubtitle").textContent = slide.subtitle;
  document.getElementById("slideCount").textContent = `0${currentSlide + 1} / 0${slides.length}`;
  document.getElementById("levelPoints").hidden = slide.id !== "level";
  document.getElementById("interestPoints").hidden = slide.id !== "interests";
  previous.disabled = currentSlide === 0;
  next.disabled = currentSlide === slides.length - 1;
  if (frameDocument) {
    frameDocument.documentElement.dataset.presentationSlide = slide.id;
    resizeFrame();
  }
}

function handleSlideKeys(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input, textarea, select, [contenteditable='true']")) return;
  if (event.key === "ArrowRight") { event.preventDefault(); showSlide(currentSlide + 1); }
  if (event.key === "ArrowLeft") { event.preventDefault(); showSlide(currentSlide - 1); }
}

frame.addEventListener("load", () => {
  frameObserver?.disconnect();
  resizeObserver?.disconnect();
  frameDocument = null;
  try {
    frameDocument = frame.contentDocument;
    if (!frameDocument?.head || !frameDocument.body) throw new Error("Profile document is unavailable.");
    const stylesheet = frameDocument.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = new URL("profile-frame.css", window.location.href).href;
    stylesheet.addEventListener("load", resizeFrame);
    stylesheet.addEventListener("error", () => { errorMessage.hidden = false; });
    frameDocument.head.append(stylesheet);
    frameObserver = new MutationObserver(resizeFrame);
    frameObserver.observe(frameDocument.body, { childList: true, subtree: true, attributes: true, characterData: true });
    resizeObserver = new ResizeObserver(resizeFrame);
    resizeObserver.observe(frameDocument.getElementById("app"));
    frameDocument.addEventListener("keydown", handleSlideKeys);
    frameDocument.addEventListener("click", event => {
      if (frameDocument.getElementById("app").querySelector(".hero") && event.target.closest("#app .hero, #app .profile-main-column")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
    errorMessage.hidden = true;
    showSlide(currentSlide);
  } catch (error) {
    frameDocument = null;
    errorMessage.hidden = false;
    console.error("Could not initialize the presentation profile:", error);
  }
});

previous.addEventListener("click", () => showSlide(currentSlide - 1));
next.addEventListener("click", () => showSlide(currentSlide + 1));
document.addEventListener("keydown", handleSlideKeys);
showSlide(0);
