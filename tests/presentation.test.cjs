const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setupPresentation() {
  const element = () => ({
    hidden: false, disabled: false, textContent: "", style: {}, dataset: {},
    listeners: {},
    addEventListener(type, handler) { this.listeners[type] = handler; }
  });
  const elements = Object.fromEntries([
    "profileFrame", "frameError", "frameHelp", "previousSlide", "nextSlide",
    "slideTitle", "slideSubtitle", "slideCount", "levelPoints", "interestPoints"
  ].map(id => [id, element()]));
  const app = { querySelector: () => ({}), getBoundingClientRect: () => ({bottom:400}) };
  const frameDocument = {
    body: {}, documentElement: {dataset: {}, scrollHeight:550}, listeners: {},
    head: {append() {}},
    createElement: element,
    getElementById: () => app,
    addEventListener(type, handler) { this.listeners[type] = handler; }
  };
  elements.profileFrame.contentDocument = frameDocument;
  elements.profileFrame.contentWindow = {scrollY: 0};
  const document = {
    listeners: {},
    getElementById: id => elements[id],
    addEventListener(type, handler) { this.listeners[type] = handler; }
  };
  const observer = class { observe() {} disconnect() {} };
  const context = vm.createContext({
    document, window: {location: {href: "https://example.test/presentation/"}},
    URL, console, MutationObserver: observer, ResizeObserver: observer,
    requestAnimationFrame: callback => callback()
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "presentation", "presentation.js"), "utf8"), context);
  elements.profileFrame.listeners.load();
  return {elements, document, frameDocument};
}

test("presentation switches slides and keeps profile state in sync", () => {
  const {elements, frameDocument} = setupPresentation();
  assert.equal(frameDocument.documentElement.dataset.presentationSlide, "level");
  assert.equal(elements.levelPoints.hidden, false);
  assert.equal(elements.interestPoints.hidden, true);
  assert.equal(elements.previousSlide.disabled, true);
  elements.nextSlide.listeners.click();
  assert.equal(frameDocument.documentElement.dataset.presentationSlide, "interests");
  assert.equal(elements.levelPoints.hidden, true);
  assert.equal(elements.interestPoints.hidden, false);
  assert.equal(elements.nextSlide.disabled, true);
  elements.previousSlide.listeners.click();
  assert.equal(frameDocument.documentElement.dataset.presentationSlide, "level");
});

test("arrow keys work inside the profile but do not interrupt form inputs", () => {
  const {frameDocument} = setupPresentation();
  let prevented = false;
  const event = {key:"ArrowRight", target:{closest: () => null}, preventDefault() { prevented = true; }};
  frameDocument.listeners.keydown(event);
  assert.equal(prevented, true);
  assert.equal(frameDocument.documentElement.dataset.presentationSlide, "interests");
  frameDocument.listeners.keydown({key:"ArrowLeft", target:{closest: () => ({})}, preventDefault() { throw new Error("Input key intercepted"); }});
  assert.equal(frameDocument.documentElement.dataset.presentationSlide, "interests");
});
