(() => {
  "use strict";

  const fineHoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const replayTimers = new WeakMap();
  const screenTimers = new WeakMap();
  const inspectorResets = new Set();
  const surfaceGuides = [];
  let currentStoryId = "";
  let researchReplay = null;
  let structureReplay = null;
  let calibrationReplay = null;
  let visualReplay = null;
  let finalReplay = null;
  let structureGuide = null;
  let researchGuide = null;
  let calibrationGuide = null;
  let compareStage = null;
  let compareRange = null;
  let visualRoot = null;
  let compareResetTimer = 0;
  let ambientFrame = 0;
  let ambientScreen = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const isEditableTarget = (target) =>
    target instanceof Element &&
    Boolean(target.closest("input, textarea, select, [contenteditable='true']"));

  function setMotionIndexes(items, property = "--motion-index") {
    items.forEach((item, index) => item.style.setProperty(property, String(index)));
  }

  function replayClass(root, className, prepare, duration = 1250) {
    if (!root) return;
    if (prepare) prepare();
    const existingTimer = replayTimers.get(root);
    if (existingTimer) window.clearTimeout(existingTimer);
    root.classList.remove(className);
    void root.offsetWidth;
    window.requestAnimationFrame(() => {
      if (!root.isConnected) return;
      root.classList.add(className);
      const timer = window.setTimeout(() => {
        root.classList.remove(className);
        replayTimers.delete(root);
      }, duration);
      replayTimers.set(root, timer);
    });
  }

  function replayScreen(screen, className, duration = 1450) {
    if (!screen) return;
    const existing = screenTimers.get(screen);
    if (existing) window.clearTimeout(existing);
    screen.classList.remove(className);
    void screen.offsetWidth;
    window.requestAnimationFrame(() => {
      if (!screen.isConnected) return;
      screen.classList.add(className);
      const timer = window.setTimeout(() => {
        screen.classList.remove(className);
        screenTimers.delete(screen);
      }, duration);
      screenTimers.set(screen, timer);
    });
  }

  function setSequence(items, className = "motion-rise") {
    items.forEach((item, index) => {
      if (!item) return;
      item.classList.add(className);
      item.style.setProperty("--enter-index", String(index));
    });
  }

  function createGuide(host, baseClass) {
    if (!host) return null;
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const path = document.createElementNS(svgNS, "path");
    const orbit = document.createElementNS(svgNS, "circle");
    const dot = document.createElementNS(svgNS, "circle");
    svg.setAttribute("class", baseClass);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    path.setAttribute("class", `${baseClass}-line`);
    orbit.setAttribute("class", `${baseClass}-orbit`);
    orbit.setAttribute("r", "2.7");
    dot.setAttribute("class", `${baseClass}-dot`);
    dot.setAttribute("r", "3.5");
    svg.append(path, orbit, dot);
    host.append(svg);
    return { svg, path, orbit, dot };
  }

  function paintGuide(guide, pathData, endX, endY, animate = false) {
    if (!guide) return;
    guide.path.setAttribute("d", pathData);
    guide.dot.setAttribute("cx", endX.toFixed(2));
    guide.dot.setAttribute("cy", endY.toFixed(2));
    guide.orbit.style.setProperty("offset-path", `path("${pathData}")`);
    const length = guide.path.getTotalLength();
    guide.path.style.setProperty("--guide-length", `${length.toFixed(2)}px`);
    guide.svg.classList.add("is-visible");
    guide.path.classList.remove("is-drawing");
    guide.orbit.classList.remove("is-orbiting");
    if (animate) {
      guide.path.style.removeProperty("stroke-dashoffset");
      void guide.path.getBoundingClientRect();
      guide.path.classList.add("is-drawing");
      void guide.orbit.getBoundingClientRect();
      guide.orbit.classList.add("is-orbiting");
    } else {
      guide.path.style.strokeDashoffset = "0";
      guide.orbit.classList.add("is-orbiting");
    }
  }

  function replayResearch() {
    if (researchReplay) researchReplay();
  }

  function replayStructure() {
    if (structureReplay) structureReplay();
  }

  function replayCalibration() {
    if (calibrationReplay) calibrationReplay();
  }

  function resetAllInspectors() {
    let didReset = false;
    inspectorResets.forEach((reset) => {
      if (reset()) didReset = true;
    });
    return didReset;
  }

  function clearCompareAdjustment() {
    if (compareResetTimer) {
      window.clearTimeout(compareResetTimer);
      compareResetTimer = 0;
    }
    if (compareStage) compareStage.classList.remove("is-adjusting");
  }

  function initResearchMotion() {
    const root = $("[data-research-workbench]");
    if (!root) return;
    const tabs = $$("[data-research-tab]", root);
    const shared = $$(".research-shared b", root);
    const panelsHost = $(".research-panels", root);
    const stage = $(".research-stage", root);
    const guide = createGuide(root, "research-route");

    function prepare() {
      setMotionIndexes(shared);
      setMotionIndexes(tabs, "--research-index");
    }

    function drawRoute(animate = false) {
      const activeTab =
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ||
        tabs.find((tab) => tab.classList.contains("is-active"));
      const activePanel = $(".research-panel.is-active", root) || $(".research-panel:not([hidden])", root);
      const activeSheet = $(".research-sheet:not([hidden])", root);
      const target = activeSheet ? $(".research-sheet-mat", activeSheet) : activePanel;
      if (!guide || !activeTab || !activePanel || !target) return;

      const rootRect = root.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      const panelRect = activePanel.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      if (!rootRect.width || !tabRect.width || !panelRect.width || !targetRect.width) {
        guide.svg.classList.remove("is-visible");
        return;
      }

      const x1 = clamp(tabRect.right - rootRect.left - 1, 0, rootRect.width);
      const y1 = clamp(tabRect.top + tabRect.height * 0.5 - rootRect.top, 16, rootRect.height - 16);
      const x2 = clamp(panelRect.left - rootRect.left + panelRect.width * 0.3, 0, rootRect.width);
      const y2 = clamp(panelRect.top - rootRect.top + 38, 18, rootRect.height - 18);
      const x3 = clamp(targetRect.left - rootRect.left + targetRect.width * 0.63, 0, rootRect.width);
      const y3 = clamp(targetRect.top - rootRect.top + targetRect.height * 0.42, 24, rootRect.height - 24);
      const pathData = [
        `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        `C ${(x1 + 20).toFixed(2)} ${y1.toFixed(2)}, ${(x2 - 24).toFixed(2)} ${y2.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`,
        `C ${(x2 + 34).toFixed(2)} ${y2.toFixed(2)}, ${(x3 - 42).toFixed(2)} ${y3.toFixed(2)}, ${x3.toFixed(2)} ${y3.toFixed(2)}`
      ].join(" ");
      paintGuide(guide, pathData, x3, y3, animate);
    }

    function replay() {
      replayClass(root, "is-replaying", prepare, 1250);
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => drawRoute(true));
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", replay);
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        replay();
      });
    });

    window.addEventListener("resize", () => drawRoute(false));
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => drawRoute(false));
      observer.observe(root);
      if (panelsHost) observer.observe(panelsHost);
      if (stage) observer.observe(stage);
    }
    if (typeof MutationObserver === "function") {
      const observer = new MutationObserver(() => {
        window.requestAnimationFrame(() => drawRoute(false));
      });
      tabs.forEach((tab) => observer.observe(tab, { attributes: true, attributeFilter: ["class", "aria-selected"] }));
      $$(".research-panel", root).forEach((panel) => observer.observe(panel, { attributes: true, attributeFilter: ["class", "hidden"] }));
    }

    researchGuide = { draw: drawRoute, replay };
    researchReplay = replay;
    prepare();
    window.requestAnimationFrame(() => drawRoute(false));
  }

  function initStructureMotion() {
    const root = $(".structure-workbench");
    const detail = $("#structureDetail");
    const tabs = $$("[data-structure-branch]", root || document);
    if (!root || !detail || !tabs.length) return;

    const intro = $(".structure-intro");
    let atlas = null;
    if (intro && !$(".branch-atlas", intro)) {
      atlas = document.createElement("section");
      atlas.className = "branch-atlas";
      atlas.setAttribute("aria-label", "七枝总图，点击枝点切换主枝");
      atlas.innerHTML =
        '<div class="branch-atlas-head"><span>七枝总图</span><small>点击枝点 · 回到同一套收拢逻辑</small></div>' +
        '<div class="branch-atlas-track"></div>';
      const track = $(".branch-atlas-track", atlas);
      const lift = [13, 5, 15, 8, 2, 12, 6];
      tabs.forEach((tab, index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "branch-atlas-node";
        button.dataset.atlasBranch = tab.dataset.structureBranch || "";
        button.style.setProperty("--tone", getComputedStyle(tab).getPropertyValue("--tone").trim() || "#2e5a88");
        button.style.setProperty("--lift", `${lift[index % lift.length]}px`);
        button.setAttribute("aria-label", `${tab.querySelector("strong")?.textContent || ""}，${tab.querySelector("small")?.textContent || ""}`);
        button.innerHTML = `<i aria-hidden="true"></i><b>${tab.querySelector("strong")?.textContent || ""}</b><small>${tab.querySelector("small")?.textContent?.replace(/\D/g, "") || ""}</small>`;
        button.addEventListener("click", () => tab.click());
        track.append(button);
      });
      intro.append(atlas);
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const guide = document.createElementNS(svgNS, "svg");
    const path = document.createElementNS(svgNS, "path");
    const dot = document.createElementNS(svgNS, "circle");
    guide.setAttribute("class", "structure-guide");
    guide.setAttribute("aria-hidden", "true");
    guide.setAttribute("focusable", "false");
    path.setAttribute("class", "structure-guide-line");
    dot.setAttribute("class", "structure-guide-dot");
    dot.setAttribute("r", "3.4");
    guide.append(path, dot);
    root.append(guide);

    const sharedItems = $$(".structure-shared li", root);
    const atlasNodes = $$(".branch-atlas-node", intro || document);

    function prepare() {
      setMotionIndexes(sharedItems, "--shared-index");
      setMotionIndexes(atlasNodes, "--atlas-index");
    }

    function syncAtlas() {
      const activeKey = $(".structure-layout")?.dataset.activeBranch || tabs.find((tab) => tab.classList.contains("is-active"))?.dataset.structureBranch;
      atlasNodes.forEach((node) => {
        const active = node.dataset.atlasBranch === activeKey;
        node.classList.toggle("is-active", active);
        node.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    function drawGuide(animate = false) {
      const activeTab =
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true") ||
        tabs.find((tab) => tab.classList.contains("is-active"));
      if (!activeTab) {
        guide.classList.remove("is-visible");
        return;
      }

      const rootRect = root.getBoundingClientRect();
      const tabRect = activeTab.getBoundingClientRect();
      const detailRect = detail.getBoundingClientRect();
      if (
        rootRect.width < 1 ||
        rootRect.height < 1 ||
        tabRect.width < 1 ||
        detailRect.width < 1 ||
        tabRect.bottom <= rootRect.top ||
        tabRect.top >= rootRect.bottom
      ) {
        guide.classList.remove("is-visible");
        return;
      }

      guide.setAttribute("viewBox", `0 0 ${rootRect.width.toFixed(2)} ${rootRect.height.toFixed(2)}`);
      let x1;
      let y1;
      let x2;
      let y2;
      let pathData;

      const isStacked = detailRect.top >= tabRect.bottom - 1;
      if (isStacked) {
        x1 = clamp(tabRect.left + tabRect.width * 0.5 - rootRect.left, 18, rootRect.width - 18);
        y1 = tabRect.bottom - rootRect.top - 1;
        x2 = clamp(x1, detailRect.left - rootRect.left + 24, detailRect.right - rootRect.left - 24);
        y2 = detailRect.top - rootRect.top + 1;
        const bend = Math.max(14, Math.min(34, Math.abs(y2 - y1) * 0.7 + 10));
        pathData = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${x1.toFixed(2)} ${(y1 + bend).toFixed(2)}, ${x2.toFixed(2)} ${(y2 - bend).toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      } else {
        x1 = tabRect.right - rootRect.left - 1;
        y1 = clamp(tabRect.top + tabRect.height * 0.5 - rootRect.top, 18, rootRect.height - 18);
        x2 = detailRect.left - rootRect.left + 20;
        y2 = clamp(
          detailRect.top - rootRect.top + Math.min(58, detailRect.height * 0.22),
          detailRect.top - rootRect.top + 26,
          detailRect.bottom - rootRect.top - 26
        );
        const bend = Math.max(12, Math.min(38, Math.abs(x2 - x1) * 0.8 + 8));
        pathData = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${(x1 + bend).toFixed(2)} ${y1.toFixed(2)}, ${(x2 - bend).toFixed(2)} ${y2.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      }

      path.setAttribute("d", pathData);
      dot.setAttribute("cx", x2.toFixed(2));
      dot.setAttribute("cy", y2.toFixed(2));
      const length = path.getTotalLength();
      path.style.setProperty("--structure-guide-length", `${length.toFixed(2)}px`);
      guide.classList.add("is-visible");
      path.classList.remove("is-drawing");
      if (animate) {
        path.style.removeProperty("stroke-dashoffset");
        void path.getBoundingClientRect();
        path.classList.add("is-drawing");
      } else {
        path.style.strokeDashoffset = "0";
      }
    }

    function replay() {
      replayClass(root, "is-replaying", prepare, 1300);
      syncAtlas();
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => drawGuide(true));
      });
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", replay);
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        replay();
      });
    });

    window.addEventListener("resize", () => drawGuide(false));
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => drawGuide(false));
      observer.observe(root);
      observer.observe(detail);
    }

    structureGuide = {
      draw: drawGuide,
      replay
    };
    if (typeof MutationObserver === "function") {
      const layout = $(".structure-layout");
      if (layout) {
        const observer = new MutationObserver(() => {
          syncAtlas();
          window.requestAnimationFrame(() => drawGuide(true));
        });
        observer.observe(layout, { attributes: true, attributeFilter: ["data-active-branch"] });
      }
    }
    structureReplay = replay;
    prepare();
    syncAtlas();
    window.requestAnimationFrame(() => drawGuide(false));
  }

  function initCalibrationMotion() {
    const root = $("[data-process-calibration]");
    if (!root) return;
    const tabs = $$("[data-cal-tab]", root);

    function prepare() {
      const activePanel = $(".calibration-panel.is-active", root) || $(".calibration-panel:not([hidden])", root);
      if (!activePanel) return;
      const bars = $$(".cal-bar-track i, .factor-track i, .cal-touch-track i", activePanel);
      setMotionIndexes(bars);
    }

    function replay() {
      replayClass(root, "is-replaying", prepare, 1250);
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", replay);
      tab.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        replay();
      });
    });

    calibrationReplay = replay;
    prepare();
  }

  function initCompareMotion() {
    const stage = $("[data-process-compare]");
    const range = $("#visualCompare");
    if (!stage || !range) return;
    compareStage = stage;
    range.addEventListener("input", () => {
      stage.classList.add("is-adjusting");
      if (compareResetTimer) window.clearTimeout(compareResetTimer);
      compareResetTimer = window.setTimeout(() => {
        stage.classList.remove("is-adjusting");
        compareResetTimer = 0;
      }, 460);
    });
  }

  function initFigureInspector(root, selector) {
    if (!root) return null;
    const items = $$(selector, root);
    if (!items.length) return null;
    let preview = null;
    let locked = null;
    let lastPointerType = "mouse";
    let touchPreviewItem = null;
    let touchPreviewAt = 0;

    items.forEach((item, index) => {
      if (!item.hasAttribute("tabindex")) item.tabIndex = 0;
      if (!item.hasAttribute("role")) item.setAttribute("role", "button");
      item.setAttribute("aria-pressed", "false");
      if (!item.hasAttribute("aria-label")) {
        const image = $("img", item);
        const label =
          item.dataset.inspectLabel ||
          item.querySelector("figcaption")?.textContent?.replace(/\s+/g, " ").trim() ||
          image?.alt ||
          `查看第 ${index + 1} 张图`;
        item.setAttribute("aria-label", label);
      }
    });

    function itemFromEvent(event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return null;
      const item = target.closest(selector);
      return item && root.contains(item) && items.includes(item) ? item : null;
    }

    function render() {
      const active = preview || locked;
      const inspecting = Boolean(active);
      root.classList.toggle("is-inspecting", inspecting);
      root.classList.toggle("is-locked", Boolean(locked));
      items.forEach((item) => {
        const isActive = item === active;
        item.classList.toggle("is-dimmed", inspecting && !isActive);
        item.classList.toggle("is-spotlit", isActive);
        item.classList.toggle("is-locked", item === locked && isActive);
        item.setAttribute("aria-pressed", item === locked && isActive ? "true" : "false");
      });
    }

    function reset() {
      if (preview === null && locked === null) return false;
      preview = null;
      locked = null;
      touchPreviewItem = null;
      touchPreviewAt = 0;
      render();
      return true;
    }

    root.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });
    root.addEventListener("pointerover", (event) => {
      if (!fineHoverQuery.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const item = itemFromEvent(event);
      if (!item || item === preview) return;
      preview = item;
      render();
    });
    root.addEventListener("pointerleave", (event) => {
      if (!fineHoverQuery.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      if (preview === null) return;
      preview = null;
      render();
    });
    root.addEventListener("focusin", (event) => {
      const item = itemFromEvent(event);
      if (!item || item === preview) return;
      preview = item;
      render();
    });
    root.addEventListener("focusout", (event) => {
      const next = event.relatedTarget instanceof Element ? itemFromEvent({ target: event.relatedTarget }) : null;
      if (next) return;
      if (preview === null) return;
      preview = null;
      render();
    });
    root.addEventListener("click", (event) => {
      const item = itemFromEvent(event);
      if (!item) {
        reset();
        return;
      }
      const touchLike = lastPointerType === "touch" || lastPointerType === "pen";
      if (touchLike && locked !== item) {
        const now = performance.now();
        const armed = touchPreviewItem === item && now - touchPreviewAt < 2600;
        if (!armed) {
          touchPreviewItem = item;
          touchPreviewAt = now;
          preview = item;
          render();
          return;
        }
        touchPreviewItem = null;
        touchPreviewAt = 0;
      }
      locked = locked === item ? null : item;
      preview = null;
      render();
    });
    root.addEventListener("keydown", (event) => {
      const item = itemFromEvent(event);
      if (!item) return;
      const index = items.indexOf(item);
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        locked = locked === item ? null : item;
        preview = null;
        render();
        return;
      }
      let nextIndex = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % items.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + items.length) % items.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = items.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      event.stopPropagation();
      const next = items[nextIndex];
      next.focus();
      preview = next;
      render();
    });
    document.addEventListener("pointerdown", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target || root.contains(target)) return;
      if (target.closest(".modal, .modal-backdrop, [role='dialog'], .motion-tooltip")) return;
      reset();
    });

    inspectorResets.add(reset);
    render();
    return { reset };
  }

  function initVisualFocus() {
    initFigureInspector($(".motif-strip"), "figure");
    initFigureInspector($(".group-grammar-strip"), "figure");
  }

  function initFinalFocus() {
    initFigureInspector($(".final-gallery"), ".final-poster");
  }

  function currentSectionId() {
    const current = $(".story-screen.is-current");
    return current?.id || document.documentElement.dataset.storyActive || "";
  }

  function onStoryEntry(id) {
    if (!id) return;
    const changed = id !== currentStoryId;
    currentStoryId = id;
    resetAllInspectors();
    clearCompareAdjustment();
    if (!changed) return;

    if (id === "process-research") replayResearch();
    if (id === "process-structure") replayStructure();
    if (id === "process-calibration") replayCalibration();
    if (id === "process-visual") {
      window.requestAnimationFrame(() => {
        if (structureGuide) structureGuide.draw(false);
      });
    }
  }

  function bindGlobalReset() {
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || isEditableTarget(event.target)) return;
      if (document.body.classList.contains("modal-open") || document.body.classList.contains("menu-open")) return;
      if (resetAllInspectors()) event.preventDefault();
    });
    window.addEventListener("ceramic:storychange", (event) => {
      onStoryEntry(event.detail?.id || currentSectionId());
    });
    window.addEventListener("resize", () => {
      if (structureGuide) structureGuide.draw(false);
    });
    window.addEventListener("load", () => onStoryEntry(currentSectionId()));
  }

  function init() {
    initResearchMotion();
    initStructureMotion();
    initCalibrationMotion();
    initCompareMotion();
    initVisualFocus();
    initFinalFocus();
    bindGlobalReset();
    window.requestAnimationFrame(() => onStoryEntry(currentSectionId()));
    window.addEventListener("DOMContentLoaded", () => onStoryEntry(currentSectionId()), { once: true });
  }

  init();
})();
