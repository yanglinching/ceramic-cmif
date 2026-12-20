(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const replayTimers = new WeakMap();
  const controllers = [];
  let activeController = null;
  let currentScreenId = "";
  let lastTick = performance.now();

  function writeMotionState(host, state, index) {
    const screen = host.closest(".story-screen");
    [host, screen].filter(Boolean).forEach((node) => {
      node.dataset.motionState = state;
      if (index !== undefined && index !== null) node.dataset.motionIndex = String(index);
    });
  }

  function replayClass(root, className, duration = 1200, prepare) {
    if (!root) return;
    if (prepare) prepare();
    const previous = replayTimers.get(root);
    if (previous) window.clearTimeout(previous);
    root.classList.remove(className);
    void root.offsetWidth;
    root.classList.add(className);
    const timer = window.setTimeout(() => {
      root.classList.remove(className);
      replayTimers.delete(root);
    }, duration);
    replayTimers.set(root, timer);
  }

  function setBarIndexes(panel) {
    if (!panel) return;
    $$(".cal-bar-track i, .factor-track i, .cal-touch-track i", panel).forEach((bar, index) => {
      bar.style.setProperty("--motion-index", String(index));
      bar.style.setProperty("--node-index", String(index));
    });
  }

  function makeSvg(className, withFlow = false) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    const line = document.createElementNS(ns, "path");
    line.setAttribute("class", `${className}-line`);
    const flow = withFlow ? document.createElementNS(ns, "path") : null;
    if (flow) flow.setAttribute("class", `${className}-flow`);
    const dot = document.createElementNS(ns, "circle");
    dot.setAttribute("class", `${className}-dot`);
    dot.setAttribute("r", "3.4");
    svg.append(...[line, flow, dot].filter(Boolean));
    return { svg, line, flow, dot };
  }

  function animateGuide(line, flow, length, animate) {
    if (!line) return;
    line.style.setProperty("--guide-length", `${length.toFixed(2)}px`);
    if (flow) flow.style.setProperty("--guide-length", `${length.toFixed(2)}px`);
    line.classList.remove("is-drawing");
    if (!animate || reducedMotion.matches) {
      line.style.strokeDashoffset = "0";
      return;
    }
    void line.getBoundingClientRect();
    line.classList.add("is-drawing");
    window.setTimeout(() => line.classList.remove("is-drawing"), 800);
  }

  function bindRovingKeys(container, selector, activate) {
    if (!container) return;
    container.addEventListener(
      "keydown",
      (event) => {
        const target = event.target instanceof Element ? event.target.closest(selector) : null;
        if (!target || !container.contains(target)) return;
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        const items = $$(selector, container).filter((item) => !item.disabled && item.offsetParent !== null);
        const current = items.indexOf(target);
        if (current < 0) return;
        let next = current;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % items.length;
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (current - 1 + items.length) % items.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = items.length - 1;
        event.preventDefault();
        event.stopPropagation();
        const item = items[next];
        item.focus();
        activate(item, true);
      },
      true
    );
  }

  function canRunMotion() {
    return !document.hidden && !document.body.classList.contains("modal-open") && !document.body.classList.contains("menu-open");
  }

  /* CH.01 — evidence workbench: three research moves with shared poster highlights. */
  function initResearchController() {
    const root = $("[data-research-workbench]");
    if (!root) return;
    const screen = root.closest(".story-screen");
    const tabs = $$("[data-research-tab]", root);
    const shared = $$(".research-shared b", root);
    if (!screen || !tabs.length) return;
    const sharedSets = {
      ask: ["表面处理", "总体介绍", "现代应用"],
      search: ["总体介绍", "材质", "色彩"],
      verify: ["表面处理", "材质", "色彩"]
    };
    const guide = makeSvg("research-route", true);
    root.append(guide.svg);
    let previewKey = null;
    let lockedKey = null;
    let autoIndex = 0;
    let elapsed = 0;
    let pendingKey = null;
    let touchPreviewKey = null;
    let touchPreviewAt = 0;
    let lastPointerType = "mouse";

    function keyOfTab(tab) {
      return tab?.dataset.researchTab || "";
    }

    function activeKey() {
      return (
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.researchTab ||
        tabs.find((tab) => tab.classList.contains("is-active"))?.dataset.researchTab ||
        tabs[0].dataset.researchTab ||
        "ask"
      );
    }

    function focusKey() {
      return lockedKey || previewKey || activeKey();
    }

    function drawRoute(animate) {
      const tabIndex = Math.max(0, tabs.findIndex((tab) => keyOfTab(tab) === focusKey()));
      const tab = tabs[tabIndex] || tabs[0];
      const panel = $(".research-panel.is-active", root) || $(".research-panel:not([hidden])", root);
      const sheet = $(".research-sheet:not([hidden]) .research-sheet-mat", root);
      if (!tab || !panel || !sheet) {
        guide.svg.classList.remove("is-visible");
        return;
      }
      const rootRect = root.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      const sheetRect = sheet.getBoundingClientRect();
      if (!rootRect.width || !tabRect.width || !panelRect.width || !sheetRect.width) {
        guide.svg.classList.remove("is-visible");
        return;
      }
      const x1 = clamp(tabRect.right - rootRect.left - 1, 2, rootRect.width - 2);
      const y1 = clamp(tabRect.top + tabRect.height * 0.5 - rootRect.top, 12, rootRect.height - 12);
      const x2 = clamp(panelRect.left - rootRect.left + Math.min(32, panelRect.width * 0.12), 0, rootRect.width);
      const y2 = clamp(panelRect.top - rootRect.top + Math.min(40, panelRect.height * 0.18), 10, rootRect.height - 10);
      const x3 = clamp(sheetRect.left + sheetRect.width * 0.62 - rootRect.left, 0, rootRect.width);
      const y3 = clamp(sheetRect.top + sheetRect.height * 0.42 - rootRect.top, 14, rootRect.height - 14);
      const d = [
        `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        `C ${(x1 + 22).toFixed(2)} ${y1.toFixed(2)}, ${(x2 - 26).toFixed(2)} ${y2.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`,
        `C ${(x2 + 34).toFixed(2)} ${y2.toFixed(2)}, ${(x3 - 38).toFixed(2)} ${y3.toFixed(2)}, ${x3.toFixed(2)} ${y3.toFixed(2)}`
      ].join(" ");
      guide.line.setAttribute("d", d);
      if (guide.flow) guide.flow.setAttribute("d", d);
      guide.dot.setAttribute("cx", x3.toFixed(2));
      guide.dot.setAttribute("cy", y3.toFixed(2));
      guide.svg.classList.add("is-visible");
      const length = guide.line.getTotalLength();
      animateGuide(guide.line, guide.flow, length, animate);
    }

    function render(animate = false, updateIndex = true) {
      const key = focusKey();
      const state = lockedKey ? "locked" : previewKey ? "preview" : "auto";
      if (updateIndex) autoIndex = Math.max(0, tabs.findIndex((tab) => keyOfTab(tab) === activeKey()));
      writeMotionState(root, state, lockedKey || previewKey ? tabs.findIndex((tab) => keyOfTab(tab) === key) : autoIndex);
      const names = sharedSets[key] || [];
      shared.forEach((badge) => {
        const text = badge.textContent.trim();
        const spot = names.includes(text);
        badge.classList.toggle("is-spotlit", spot);
        badge.classList.toggle("is-dimmed", !spot);
      });
      tabs.forEach((tab) => {
        tab.classList.toggle("research-tab-preview", tab.dataset.researchTab === previewKey);
        tab.classList.toggle("research-tab-lock", tab.dataset.researchTab === lockedKey);
      });
      const panel = $(".research-panel.is-active", root) || $(".research-panel:not([hidden])", root);
      if (panel) panel.classList.toggle("is-motion-preview", state !== "auto");
      const sheet = $(".research-sheet:not([hidden])", root);
      if (sheet) sheet.classList.toggle("is-motion-preview", state !== "auto");
      drawRoute(animate);
    }

    function resetInteractive() {
      previewKey = null;
      lockedKey = null;
      touchPreviewKey = null;
      touchPreviewAt = 0;
    }

    function activate(tab, keyboard = false) {
      if (!tab) return;
      const key = keyOfTab(tab);
      if (keyboard) pendingKey = key;
      tab.click();
      pendingKey = null;
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", (event) => {
        const key = keyOfTab(tab);
        const userAction = event.isTrusted || pendingKey === key;
        if (userAction) {
          if (lastPointerType === "touch" || lastPointerType === "pen") {
            const now = performance.now();
            const armed = touchPreviewKey === key && now - touchPreviewAt < 2600;
            if (!armed && lockedKey !== key) {
              touchPreviewKey = key;
              touchPreviewAt = now;
              previewKey = key;
              render(true);
              return;
            }
          }
          lockedKey = lockedKey === key ? null : key;
          previewKey = null;
          touchPreviewKey = null;
          autoIndex = Math.max(0, tabs.indexOf(tab));
          replayClass(root, "is-replaying", 1180);
        }
        render(true);
      });
    });

    bindRovingKeys($(".research-tabs", root), "[data-research-tab]", (tab) => activate(tab, true));

    root.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });
    root.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const tab = event.target instanceof Element ? event.target.closest("[data-research-tab]") : null;
      if (!tab || !root.contains(tab)) return;
      const key = keyOfTab(tab);
      if (previewKey === key) return;
      previewKey = key;
      render(false);
    });
    root.addEventListener("pointerleave", () => {
      if (!previewKey) return;
      previewKey = null;
      render(false);
    });
    root.addEventListener("focusin", (event) => {
      const tab = event.target instanceof Element ? event.target.closest("[data-research-tab]") : null;
      if (!tab || !root.contains(tab)) return;
      previewKey = keyOfTab(tab);
      render(false);
    });
    root.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next instanceof Element && next.closest("[data-research-tab]")) return;
      if (!previewKey) return;
      previewKey = null;
      render(false);
    });

    controllers.push({
      screenId: screen.id,
      enter() {
        resetInteractive();
        elapsed = 0;
        autoIndex = Math.max(0, tabs.findIndex((tab) => keyOfTab(tab) === activeKey()));
        replayClass(root, "is-replaying", 1180);
        render(false);
        window.requestAnimationFrame(() => drawRoute(true));
      },
      leave() {
        resetInteractive();
      },
      tick(dt) {
        if (lockedKey || previewKey) return;
        elapsed += dt;
        if (elapsed < 3200) return;
        elapsed = 0;
        autoIndex = (autoIndex + 1) % tabs.length;
        tabs[autoIndex].click();
      },
      tickResize() {
        drawRoute(false);
      },
      reset() {
        if (!previewKey && !lockedKey) return false;
        resetInteractive();
        render(false);
        return true;
      },
      clearOutside(target) {
        if (!target.closest("[data-research-tab]")) this.reset();
      },
      refresh() {
        render(false);
      }
    });
  }

  /* CH.02 — seven-branch atlas with preview, lock and drawn guidance. */
  function initStructureController() {
    const layout = $("[data-process-structure]");
    const workbench = $(".structure-workbench");
    const tabs = $$("[data-structure-branch]", layout || document);
    if (!layout || !workbench || !tabs.length) return;
    const screen = layout.closest(".story-screen");
    if (!screen) return;
    const intro = $(".structure-intro", layout);
    const flow = $(".structure-flow", layout);
    const atlas = document.createElement("section");
    atlas.className = "branch-atlas";
    atlas.setAttribute("aria-label", "七枝总图，选择一条主枝查看详情");
    atlas.innerHTML = '<div class="branch-atlas-head"><span>七枝总图</span><small>悬停预览 · 点击锁定 · Esc 复位</small></div><div class="branch-atlas-track"></div>';
    const track = $(".branch-atlas-track", atlas);
    tabs.forEach((tab) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "branch-atlas-node";
      button.dataset.atlasBranch = tab.dataset.structureBranch || "";
      button.style.setProperty("--tone", tab.style.getPropertyValue("--tone").trim() || getComputedStyle(tab).getPropertyValue("--tone").trim() || "#2e5a88");
      const title = $("strong", tab)?.textContent.trim() || "";
      const count = $("small", tab)?.textContent.trim() || "";
      button.setAttribute("aria-label", `${title}，${count}`);
      button.setAttribute("aria-pressed", "false");
      button.innerHTML = `<i aria-hidden="true"></i><b>${title}</b><small>${count.replace(/\D/g, "")}</small>`;
      track.append(button);
    });
    if (flow && flow.parentNode === intro) flow.insertAdjacentElement("afterend", atlas);
    else intro?.append(atlas);
    const nodes = $$(".branch-atlas-node", atlas);
    const guide = makeSvg("structure-guide", false);
    workbench.append(guide.svg);
    let previewKey = null;
    let lockedKey = null;
    let autoIndex = 0;
    let elapsed = 0;
    let suppressTabClick = false;
    let pendingKey = null;
    let touchPreviewKey = null;
    let touchPreviewAt = 0;
    let lastPointerType = "mouse";

    function activeKey() {
      return (
        $(".structure-layout")?.dataset.activeBranch ||
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.structureBranch ||
        tabs[0].dataset.structureBranch
      );
    }

    function focusKey() {
      return lockedKey || previewKey || activeKey();
    }

    function tabForKey(key) {
      return tabs.find((tab) => tab.dataset.structureBranch === key) || tabs[0];
    }

    function drawGuide(animate) {
      const tab = tabForKey(focusKey());
      const detail = $("#structureDetail");
      if (!tab || !detail) return;
      const rootRect = workbench.getBoundingClientRect();
      const tabRect = tab.getBoundingClientRect();
      const detailRect = detail.getBoundingClientRect();
      if (!rootRect.width || !tabRect.width || !detailRect.width) {
        guide.svg.classList.remove("is-visible");
        return;
      }
      guide.svg.setAttribute("viewBox", `0 0 ${rootRect.width.toFixed(2)} ${rootRect.height.toFixed(2)}`);
      const stacked = detailRect.top >= tabRect.bottom - 2;
      let x1;
      let y1;
      let x2;
      let y2;
      let d;
      if (stacked) {
        x1 = clamp(tabRect.left + tabRect.width * 0.5 - rootRect.left, 16, rootRect.width - 16);
        y1 = clamp(tabRect.bottom - rootRect.top, 2, rootRect.height - 2);
        x2 = clamp(x1, detailRect.left - rootRect.left + 22, detailRect.right - rootRect.left - 22);
        y2 = clamp(detailRect.top - rootRect.top, 2, rootRect.height - 2);
        const bend = clamp(Math.abs(y2 - y1) * 0.65 + 8, 10, 30);
        d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${x1.toFixed(2)} ${(y1 + bend).toFixed(2)}, ${x2.toFixed(2)} ${(y2 - bend).toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      } else {
        x1 = clamp(tabRect.right - rootRect.left - 1, 2, rootRect.width - 2);
        y1 = clamp(tabRect.top + tabRect.height * 0.5 - rootRect.top, 12, rootRect.height - 12);
        x2 = clamp(detailRect.left - rootRect.left + 18, 2, rootRect.width - 2);
        y2 = clamp(detailRect.top - rootRect.top + Math.min(54, detailRect.height * 0.22), detailRect.top - rootRect.top + 20, detailRect.bottom - rootRect.top - 20);
        const bend = clamp(Math.abs(x2 - x1) * 0.72 + 7, 10, 34);
        d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${(x1 + bend).toFixed(2)} ${y1.toFixed(2)}, ${(x2 - bend).toFixed(2)} ${y2.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      }
      guide.line.setAttribute("d", d);
      guide.dot.setAttribute("cx", x2.toFixed(2));
      guide.dot.setAttribute("cy", y2.toFixed(2));
      guide.svg.classList.add("is-visible");
      animateGuide(guide.line, null, guide.line.getTotalLength(), animate);
    }

    function render(animate = false) {
      const active = activeKey();
      const focus = focusKey();
      const state = lockedKey ? "locked" : previewKey ? "preview" : "auto";
      const selectedIndex = Math.max(0, tabs.findIndex((tab) => tab.dataset.structureBranch === focus));
      writeMotionState(layout, state, selectedIndex);
      nodes.forEach((node) => {
        const key = node.dataset.atlasBranch;
        node.classList.toggle("is-active", key === active);
        node.classList.toggle("is-spotlit", key === focus && state !== "auto");
        node.classList.toggle("is-dimmed", state !== "auto" && key !== focus);
        node.classList.toggle("is-locked", key === lockedKey);
        node.setAttribute("aria-pressed", key === lockedKey ? "true" : "false");
      });
      tabs.forEach((tab) => {
        const key = tab.dataset.structureBranch;
        tab.classList.toggle("is-preview", state === "preview" && key === previewKey);
        tab.classList.toggle("is-locked", key === lockedKey);
        tab.classList.toggle("is-dimmed", state !== "auto" && key !== focus);
      });
      const tone = tabForKey(active).style.getPropertyValue("--tone").trim();
      workbench.style.setProperty("--branch-color", tone || "#2e5a88");
      drawGuide(animate);
    }

    function replay() {
      setBarIndexes($("#structureNodeList")?.closest(".structure-detail"));
      $$("#structureNodeList li", layout).forEach((item, index) => item.style.setProperty("--node-index", String(index)));
      $$(".structure-shared li", layout).forEach((item, index) => item.style.setProperty("--shared-index", String(index)));
      replayClass(workbench, "is-replaying", 1300);
    }

    function clearInteractive() {
      previewKey = null;
      lockedKey = null;
      touchPreviewKey = null;
      touchPreviewAt = 0;
    }

    function choose(key, userAction, keyboard = false) {
      const tab = tabForKey(key);
      if (!tab) return;
      if (keyboard) pendingKey = key;
      suppressTabClick = true;
      tab.click();
      suppressTabClick = false;
      pendingKey = null;
      if (userAction) {
        if (lastPointerType === "touch" || lastPointerType === "pen") {
          const now = performance.now();
          const armed = touchPreviewKey === key && now - touchPreviewAt < 2600;
          if (!armed && lockedKey !== key) {
            touchPreviewKey = key;
            touchPreviewAt = now;
            previewKey = key;
            render(true);
            return;
          }
        }
        lockedKey = lockedKey === key ? null : key;
        previewKey = null;
        touchPreviewKey = null;
        autoIndex = Math.max(0, tabs.indexOf(tab));
        replay();
      }
      render(true);
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", (event) => {
        if (suppressTabClick) {
          render(true);
          return;
        }
        const key = tab.dataset.structureBranch;
        if (event.isTrusted || pendingKey === key) {
          lockedKey = lockedKey === key ? null : key;
          previewKey = null;
          touchPreviewKey = null;
          autoIndex = Math.max(0, tabs.indexOf(tab));
          replay();
        }
        render(true);
      });
    });
    nodes.forEach((node) => {
      node.addEventListener("click", () => choose(node.dataset.atlasBranch, true));
    });
    bindRovingKeys($(".structure-branches", workbench), "[data-structure-branch]", (tab) => choose(tab.dataset.structureBranch, true, true));

    layout.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });
    layout.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const node = event.target instanceof Element ? event.target.closest(".branch-atlas-node, [data-structure-branch]") : null;
      if (!node || !layout.contains(node)) return;
      const key = node.dataset.atlasBranch || node.dataset.structureBranch;
      if (!key || previewKey === key) return;
      previewKey = key;
      render(false);
    });
    layout.addEventListener("pointerleave", () => {
      if (!previewKey) return;
      previewKey = null;
      render(false);
    });
    layout.addEventListener("focusin", (event) => {
      const node = event.target instanceof Element ? event.target.closest(".branch-atlas-node, [data-structure-branch]") : null;
      if (!node) return;
      previewKey = node.dataset.atlasBranch || node.dataset.structureBranch;
      render(false);
    });
    layout.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next instanceof Element && next.closest(".branch-atlas-node, [data-structure-branch]")) return;
      if (!previewKey) return;
      previewKey = null;
      render(false);
    });

    controllers.push({
      screenId: screen.id,
      enter() {
        clearInteractive();
        elapsed = 0;
        autoIndex = Math.max(0, tabs.findIndex((tab) => tab.dataset.structureBranch === activeKey()));
        replay();
        render(false);
      },
      leave() {
        clearInteractive();
      },
      tick(dt) {
        if (lockedKey || previewKey) return;
        elapsed += dt;
        if (elapsed < 2200) return;
        elapsed = 0;
        autoIndex = (autoIndex + 1) % tabs.length;
        suppressTabClick = true;
        tabs[autoIndex].click();
        suppressTabClick = false;
        render(true);
      },
      tickResize() {
        drawGuide(false);
      },
      reset() {
        if (!previewKey && !lockedKey) return false;
        clearInteractive();
        render(false);
        return true;
      },
      clearOutside(target) {
        if (!target.closest(".branch-atlas-node, [data-structure-branch]")) this.reset();
      },
      refresh() {
        render(false);
      }
    });
  }

  /* CH.03 — three review tabs plus cyclic cross-poster card focus. */
  function initCalibrationController() {
    const root = $("[data-process-calibration]");
    if (!root) return;
    const screen = root.closest(".story-screen");
    const tabs = $$("[data-cal-tab]", root);
    if (!screen || !tabs.length) return;
    const allCards = $$(".cal-transfer-grid > div", root);
    allCards.forEach((card, index) => {
      if (!card.hasAttribute("tabindex")) card.tabIndex = 0;
      card.setAttribute("role", "button");
      card.setAttribute("aria-pressed", "false");
      if (!card.hasAttribute("aria-label")) card.setAttribute("aria-label", card.textContent.replace(/\s+/g, " ").trim());
      card.dataset.transferIndex = String(index);
    });
    let previewTab = null;
    let lockedTab = null;
    let previewCard = null;
    let lockedCard = null;
    let autoIndex = 0;
    let cardIndex = 0;
    let tabElapsed = 0;
    let cardElapsed = 0;
    let pendingKey = null;
    let touchCard = null;
    let touchCardAt = 0;
    let lastPointerType = "mouse";

    function activeKey() {
      return (
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.calTab ||
        tabs.find((tab) => tab.classList.contains("is-active"))?.dataset.calTab ||
        tabs[0].dataset.calTab
      );
    }

    function activePanel() {
      return $(".calibration-panel.is-active", root) || $(".calibration-panel:not([hidden])", root);
    }

    function cardsInActivePanel() {
      const panel = activePanel();
      return panel ? $$(".cal-transfer-grid > div", panel) : [];
    }

    function cardId(card) {
      return card ? `${activeKey()}:${cardsInActivePanel().indexOf(card)}` : "";
    }

    function replay() {
      const panel = activePanel();
      setBarIndexes(panel);
      replayClass(root, "is-replaying", 1250);
    }

    function render() {
      const panel = activePanel();
      const cards = cardsInActivePanel();
      const key = activeKey();
      const state = lockedTab || lockedCard ? "locked" : previewTab || previewCard ? "preview" : "auto";
      writeMotionState(root, state, previewTab || lockedTab ? tabs.findIndex((tab) => tab.dataset.calTab === (lockedTab || previewTab)) : autoIndex);
      const focusedTab = lockedTab || previewTab || key;
      tabs.forEach((tab) => {
        tab.classList.toggle("is-preview", state === "preview" && tab.dataset.calTab === previewTab);
        tab.classList.toggle("is-locked", tab.dataset.calTab === lockedTab);
        tab.classList.toggle("is-dimmed", state !== "auto" && tab.dataset.calTab !== focusedTab);
      });
      let visibleIndex = cardIndex;
      if (lockedCard && cards.includes(lockedCard)) visibleIndex = cards.indexOf(lockedCard);
      else if (previewCard && cards.includes(previewCard)) visibleIndex = cards.indexOf(previewCard);
      cards.forEach((card, index) => {
        const isVisible = index === clamp(visibleIndex, 0, Math.max(0, cards.length - 1));
        card.classList.toggle("is-spotlit", state !== "auto" && isVisible);
        card.classList.toggle("is-dimmed", state !== "auto" && !isVisible);
        card.classList.toggle("is-locked", card === lockedCard);
        card.setAttribute("aria-pressed", card === lockedCard ? "true" : "false");
      });
      if (panel) panel.dataset.focusCard = String(clamp(visibleIndex, 0, Math.max(0, cards.length - 1)));
    }

    function clearInteractive() {
      previewTab = null;
      lockedTab = null;
      previewCard = null;
      lockedCard = null;
      touchCard = null;
      touchCardAt = 0;
    }

    function selectTab(tab, userAction, keyboard = false) {
      if (!tab) return;
      const key = tab.dataset.calTab;
      if (keyboard) pendingKey = key;
      tab.click();
      pendingKey = null;
      if (!userAction) return;
      if (lockedTab === key) {
        lockedTab = null;
      } else {
        lockedTab = key;
      }
      lockedCard = null;
      previewTab = null;
      previewCard = null;
      autoIndex = Math.max(0, tabs.indexOf(tab));
      cardIndex = 0;
      replay();
      render();
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", (event) => {
        const key = tab.dataset.calTab;
        const userAction = event.isTrusted || pendingKey === key;
        if (userAction) {
          lockedTab = lockedTab === key ? null : key;
          lockedCard = null;
          previewTab = null;
          previewCard = null;
          autoIndex = Math.max(0, tabs.indexOf(tab));
          cardIndex = 0;
          replay();
        }
        render();
      });
    });
    bindRovingKeys($(".calibration-tabs", root), "[data-cal-tab]", (tab) => selectTab(tab, true, true));

    allCards.forEach((card) => {
      card.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest("a, button")) return;
        const currentPanel = activePanel();
        if (!currentPanel || !currentPanel.contains(card)) return;
        if (lastPointerType === "touch" || lastPointerType === "pen") {
          const now = performance.now();
          const armed = touchCard === card && now - touchCardAt < 2600;
          if (!armed && lockedCard !== card) {
            touchCard = card;
            touchCardAt = now;
            previewCard = card;
            render();
            return;
          }
        }
        lockedTab = null;
        lockedCard = lockedCard === card ? null : card;
        previewCard = null;
        previewTab = null;
        touchCard = null;
        cardIndex = Math.max(0, cardsInActivePanel().indexOf(card));
        render();
      });
      card.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        lockedTab = null;
        lockedCard = lockedCard === card ? null : card;
        previewCard = null;
        render();
      });
    });

    root.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });
    root.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const target = event.target instanceof Element ? event.target : null;
      const tab = target?.closest("[data-cal-tab]");
      if (tab && root.contains(tab)) {
        if (previewTab !== tab.dataset.calTab) {
          previewTab = tab.dataset.calTab;
          previewCard = null;
          render();
        }
        return;
      }
      const card = target?.closest(".cal-transfer-grid > div");
      if (card && activePanel()?.contains(card)) {
        if (previewCard !== card) {
          previewCard = card;
          previewTab = null;
          render();
        }
      }
    });
    root.addEventListener("pointerleave", () => {
      if (!previewTab && !previewCard) return;
      previewTab = null;
      previewCard = null;
      render();
    });
    root.addEventListener("focusin", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const tab = target?.closest("[data-cal-tab]");
      const card = target?.closest(".cal-transfer-grid > div");
      if (tab) previewTab = tab.dataset.calTab;
      else if (card && activePanel()?.contains(card)) previewCard = card;
      else return;
      render();
    });
    root.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next instanceof Element && next.closest("[data-cal-tab], .cal-transfer-grid > div")) return;
      if (!previewTab && !previewCard) return;
      previewTab = null;
      previewCard = null;
      render();
    });

    controllers.push({
      screenId: screen.id,
      enter() {
        clearInteractive();
        autoIndex = Math.max(0, tabs.findIndex((tab) => tab.dataset.calTab === activeKey()));
        cardIndex = 0;
        tabElapsed = 0;
        cardElapsed = 0;
        setBarIndexes(activePanel());
        replay();
        render();
      },
      leave() {
        clearInteractive();
      },
      tick(dt) {
        if (lockedTab || previewTab || lockedCard || previewCard) return;
        tabElapsed += dt;
        cardElapsed += dt;
        if (cardElapsed >= 1300) {
          cardElapsed = 0;
          cardIndex = (cardIndex + 1) % Math.max(1, cardsInActivePanel().length);
          render();
        }
        if (tabElapsed < 4400) return;
        tabElapsed = 0;
        cardElapsed = 0;
        autoIndex = (autoIndex + 1) % tabs.length;
        tabs[autoIndex].click();
        cardIndex = 0;
        render();
      },
      reset() {
        if (!previewTab && !lockedTab && !previewCard && !lockedCard) return false;
        clearInteractive();
        render();
        return true;
      },
      clearOutside(target) {
        if (!target.closest("[data-cal-tab], .cal-transfer-grid > div")) this.reset();
      },
      refresh() {
        render();
      }
    });
  }

  function initFigureInspector(container, selector) {
    if (!container) return null;
    const items = $$(selector, container);
    if (!items.length) return null;
    let preview = null;
    let locked = null;
    items.forEach((item, index) => {
      if (!item.hasAttribute("tabindex")) item.tabIndex = 0;
      if (!item.hasAttribute("role")) item.setAttribute("role", "button");
      item.setAttribute("aria-pressed", "false");
      if (!item.hasAttribute("aria-label")) {
        item.setAttribute("aria-label", item.querySelector("figcaption")?.textContent.replace(/\s+/g, " ").trim() || `查看第 ${index + 1} 张图`);
      }
    });
    function render() {
      const active = locked || preview;
      container.classList.toggle("is-inspecting", Boolean(active));
      container.classList.toggle("is-locked", Boolean(locked));
      items.forEach((item) => {
        item.classList.toggle("is-spotlit", item === active);
        item.classList.toggle("is-dimmed", Boolean(active) && item !== active);
        item.classList.toggle("is-locked", item === locked);
        item.setAttribute("aria-pressed", item === locked ? "true" : "false");
      });
    }
    function itemAt(target) {
      const item = target instanceof Element ? target.closest(selector) : null;
      return item && container.contains(item) ? item : null;
    }
    container.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const item = itemAt(event.target);
      if (!item || item === preview) return;
      preview = item;
      render();
    });
    container.addEventListener("pointerleave", () => {
      if (!preview) return;
      preview = null;
      render();
    });
    container.addEventListener("focusin", (event) => {
      const item = itemAt(event.target);
      if (!item) return;
      preview = item;
      render();
    });
    container.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Element && itemAt(event.relatedTarget)) return;
      preview = null;
      render();
    });
    container.addEventListener("click", (event) => {
      const item = itemAt(event.target);
      if (!item) return;
      event.stopPropagation();
      locked = locked === item ? null : item;
      preview = null;
      render();
    });
    container.addEventListener("keydown", (event) => {
      const item = itemAt(event.target);
      if (!item || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      event.stopPropagation();
      locked = locked === item ? null : item;
      preview = null;
      render();
    });
    return {
      reset() {
        if (!preview && !locked) return false;
        preview = null;
        locked = null;
        render();
        return true;
      },
      clearOutside(target) {
        if (!itemAt(target)) this.reset();
      }
    };
  }

  /* CH.04 — continuous compare scan, note linking and manual takeover. */
  function initVisualController() {
    const screen = $("#process-visual");
    const stage = $("[data-process-compare]", screen || document);
    const range = $("#visualCompare", screen || document);
    const output = $("#compareOutput", screen || document);
    const notes = $$(".visual-note", screen || document);
    if (!screen || !stage || !range || !notes.length) return;
    const motifInspector = initFigureInspector($(".motif-strip", screen), "figure");
    const grammarInspector = initFigureInspector($(".group-grammar-strip", screen), "figure");
    const noteTargets = [28, 50, 72];
    let previewNote = null;
    let lockedNote = null;
    let autoNote = 1;
    let phase = 0;
    let stageHover = false;
    let manualUntil = 0;
    let lastPointerType = "mouse";
    let touchNote = null;
    let touchNoteAt = 0;

    notes.forEach((note, index) => {
      if (!note.hasAttribute("tabindex")) note.tabIndex = 0;
      note.setAttribute("role", "button");
      note.setAttribute("aria-pressed", "false");
      note.setAttribute("aria-label", note.textContent.replace(/\s+/g, " ").trim());
      note.dataset.visualNote = String(index);
    });

    function noteForValue(value) {
      if (value < 42) return 0;
      if (value > 58) return 2;
      return 1;
    }

    function writeCompare(value, auto = false) {
      const raw = clamp(Number(value) || 0, 0, 100);
      const rounded = clamp(Math.round(raw), 0, 100);
      range.value = String(rounded);
      stage.style.setProperty("--compare-pos", `${raw.toFixed(2)}%`);
      range.style.setProperty("--compare-pos", `${rounded}%`);
      range.setAttribute("aria-valuetext", `暖金初稿 ${rounded}%，蓝底终稿 ${100 - rounded}%`);
      if (output) output.textContent = `暖稿 ${rounded}% · 蓝稿 ${100 - rounded}%`;
      autoNote = noteForValue(raw);
      stage.classList.toggle("is-auto-scan", Boolean(auto));
    }

    function currentNoteIndex() {
      if (lockedNote !== null) return lockedNote;
      if (previewNote !== null) return previewNote;
      return noteForValue(Number(range.value));
    }

    function render() {
      const manual = performance.now() < manualUntil;
      const state = lockedNote !== null ? "locked" : previewNote !== null || stageHover || manual ? "preview" : "auto";
      writeMotionState(screen, state, currentNoteIndex());
      const active = currentNoteIndex();
      notes.forEach((note, index) => {
        note.classList.toggle("is-spotlit", state !== "auto" && index === active);
        note.classList.toggle("is-dimmed", state !== "auto" && index !== active);
        note.classList.toggle("is-locked", index === lockedNote);
        note.setAttribute("aria-pressed", index === lockedNote ? "true" : "false");
      });
    }

    function selectNote(note, index, userAction) {
      if (!userAction) {
        render();
        return;
      }
      if (lastPointerType === "touch" || lastPointerType === "pen") {
        const now = performance.now();
        const armed = touchNote === note && now - touchNoteAt < 2600;
        if (!armed && lockedNote !== index) {
          touchNote = note;
          touchNoteAt = now;
          previewNote = note;
          render();
          return;
        }
      }
      lockedNote = lockedNote === index ? null : index;
      previewNote = null;
      touchNote = null;
      manualUntil = 0;
      if (lockedNote !== null) {
        writeCompare(noteTargets[index], false);
        phase = Math.asin(clamp((Number(range.value) - 48) / 20, -1, 1));
      }
      render();
    }

    notes.forEach((note, index) => {
      note.addEventListener("click", (event) => {
        if (event.target instanceof Element && event.target.closest(".motif-strip figure, .group-grammar-strip figure")) return;
        selectNote(note, index, event.isTrusted);
      });
      note.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        selectNote(note, index, true);
      });
    });

    screen.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
      if (event.target instanceof Element && event.target.closest(".compare-stage, #visualCompare")) {
        manualUntil = performance.now() + 2400;
        stage.classList.remove("is-auto-scan");
        stage.classList.add("is-adjusting");
        render();
      }
    });
    stage.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      stageHover = true;
      render();
    });
    stage.addEventListener("pointerleave", () => {
      stageHover = false;
      render();
    });
    range.addEventListener("focus", () => {
      stageHover = true;
      render();
    });
    range.addEventListener("blur", () => {
      stageHover = false;
      render();
    });
    range.addEventListener("input", () => {
      manualUntil = performance.now() + 2400;
      stage.classList.remove("is-auto-scan");
      stage.classList.add("is-adjusting");
      const value = Number(range.value);
      stage.style.setProperty("--compare-pos", `${value}%`);
      render();
    });
    screen.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const note = event.target instanceof Element ? event.target.closest(".visual-note") : null;
      if (!note || !screen.contains(note)) return;
      if (previewNote === note) return;
      previewNote = note;
      render();
    });
    screen.addEventListener("pointerleave", () => {
      stageHover = false;
      if (!previewNote) return;
      previewNote = null;
      render();
    });
    screen.addEventListener("focusin", (event) => {
      const note = event.target instanceof Element ? event.target.closest(".visual-note") : null;
      if (!note) return;
      previewNote = note;
      render();
    });
    screen.addEventListener("focusout", (event) => {
      if (event.relatedTarget instanceof Element && event.relatedTarget.closest(".visual-note")) return;
      if (!previewNote) return;
      previewNote = null;
      render();
    });

    controllers.push({
      screenId: screen.id,
      enter() {
        previewNote = null;
        lockedNote = null;
        stageHover = false;
        manualUntil = 0;
        phase = Math.asin(clamp((Number(range.value) - 48) / 20, -1, 1));
        writeCompare(Number(range.value) || 50, !reducedMotion.matches);
        render();
      },
      leave() {
        previewNote = null;
        lockedNote = null;
        stageHover = false;
        stage.classList.remove("is-auto-scan", "is-adjusting");
      },
      tick(dt, now) {
        if (manualUntil && now >= manualUntil) {
          manualUntil = 0;
          stage.classList.remove("is-adjusting");
          phase = Math.asin(clamp((Number(range.value) - 48) / 20, -1, 1));
          render();
        }
        if (lockedNote !== null || previewNote !== null || stageHover || now < manualUntil) {
          stage.classList.remove("is-auto-scan");
          return;
        }
        phase += dt * 0.0009;
        const value = 48 + 20 * Math.sin(phase);
        writeCompare(value, true);
        render();
      },
      reset() {
        const didReset = Boolean(previewNote || lockedNote !== null || manualUntil || (motifInspector && motifInspector.reset()) || (grammarInspector && grammarInspector.reset()));
        previewNote = null;
        lockedNote = null;
        manualUntil = 0;
        stage.classList.remove("is-adjusting");
        render();
        return didReset;
      },
      clearOutside(target) {
        if (!target.closest(".visual-note, .motif-strip figure, .group-grammar-strip figure, #visualCompare, .compare-stage")) this.reset();
        if (motifInspector) motifInspector.clearOutside(target);
        if (grammarInspector) grammarInspector.clearOutside(target);
      },
      refresh() {
        render();
      }
    });
  }

  /* CH.05 — five final posters tour in place while links keep native navigation. */
  function initFinalController() {
    const root = $("[data-final-gallery]");
    const screen = root?.closest(".story-screen");
    const series = $$(".final-series-item", root || document);
    const evolution = $(".final-evolution", root || document);
    const posters = $$(".final-poster", root || document);
    if (!root || !screen || !series.length) return;
    let preview = null;
    let locked = null;
    let autoIndex = 0;
    let elapsed = 0;
    let lastPointerType = "mouse";

    function targetFor(element) {
      if (!(element instanceof Element)) return null;
      const seriesItem = element.closest(".final-series-item");
      if (seriesItem && root.contains(seriesItem)) return { type: "series", index: series.indexOf(seriesItem), element: seriesItem };
      const poster = element.closest(".final-poster");
      if (poster && root.contains(poster)) return { type: "poster", index: posters.indexOf(poster), element: poster };
      return null;
    }

    function render() {
      const active = locked || preview;
      const state = locked ? "locked" : preview ? "preview" : "auto";
      const index = active ? active.index : autoIndex;
      writeMotionState(root, state, index);
      root.classList.toggle("is-touring", !active);
      series.forEach((item, itemIndex) => {
        const selected = itemIndex === index;
        item.classList.toggle("is-spotlit", selected);
        item.classList.toggle("is-dimmed", !selected);
        item.classList.toggle("is-locked", Boolean(locked && locked.type === "series" && locked.index === itemIndex));
      });
      evolution?.classList.toggle("is-inspecting", Boolean(active && active.type === "poster"));
      posters.forEach((poster, posterIndex) => {
        const selected = active && active.type === "poster" && active.index === posterIndex;
        poster.classList.toggle("is-spotlit", Boolean(selected));
        poster.classList.toggle("is-dimmed", Boolean(active && active.type === "poster" && !selected));
        poster.classList.toggle("is-locked", Boolean(locked && locked.type === "poster" && locked.index === posterIndex));
      });
    }

    root.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });
    root.addEventListener("pointerover", (event) => {
      if (!fineHover.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const target = targetFor(event.target);
      if (!target) {
        if (preview) {
          preview = null;
          render();
        }
        return;
      }
      if (preview && preview.element === target.element) return;
      preview = target;
      locked = null;
      render();
    });
    root.addEventListener("pointerleave", () => {
      if (!preview) return;
      preview = null;
      render();
    });
    root.addEventListener("focusin", (event) => {
      const target = targetFor(event.target);
      if (!target) return;
      preview = target;
      render();
    });
    root.addEventListener("focusout", (event) => {
      const next = targetFor(event.relatedTarget);
      if (next) return;
      if (!preview) return;
      preview = null;
      render();
    });
    series.forEach((item, index) => {
      item.addEventListener("click", (event) => {
        if (event.defaultPrevented) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (lastPointerType === "touch" || lastPointerType === "pen") {
          const now = performance.now();
          const armed = preview && preview.element === item && now - Number(item.dataset.touchAt || 0) < 2600;
          if (!armed && !(locked && locked.element === item)) {
            item.dataset.touchAt = String(now);
            preview = { type: "series", index, element: item };
            render();
            event.preventDefault();
            event.stopImmediatePropagation();
            return;
          }
        }
        locked = locked && locked.element === item ? null : { type: "series", index, element: item };
        preview = null;
        autoIndex = index;
        render();
      });
    });
    posters.forEach((poster, index) => {
      poster.addEventListener("click", () => {
        locked = locked && locked.element === poster ? null : { type: "poster", index, element: poster };
        preview = null;
        autoIndex = (index + 1) % series.length;
        render();
      });
      poster.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        locked = locked && locked.element === poster ? null : { type: "poster", index, element: poster };
        preview = null;
        render();
      });
    });

    controllers.push({
      screenId: screen.id,
      enter() {
        preview = null;
        locked = null;
        elapsed = 0;
        autoIndex = Math.max(0, series.findIndex((item) => item.classList.contains("is-touring")));
        render();
      },
      leave() {
        preview = null;
        locked = null;
        root.classList.remove("is-touring");
      },
      tick(dt) {
        if (preview || locked) return;
        elapsed += dt;
        if (elapsed < 3100) return;
        elapsed = 0;
        autoIndex = (autoIndex + 1) % series.length;
        render();
      },
      reset() {
        if (!preview && !locked) return false;
        preview = null;
        locked = null;
        render();
        return true;
      },
      clearOutside(target) {
        if (!targetFor(target)) this.reset();
      },
      refresh() {
        render();
      }
    });
  }

  function tick(now) {
    if (!activeController || !canRunMotion() || reducedMotion.matches) {
      lastTick = now;
      return;
    }
    const dt = Math.min(80, Math.max(0, now - lastTick));
    lastTick = now;
    activeController.tick(dt, now);
  }

  function syncScreen(id) {
    if (!id || (id === currentScreenId && activeController)) return;
    if (activeController?.leave) activeController.leave();
    activeController = controllers.find((controller) => controller.screenId === id) || null;
    currentScreenId = id;
    if (activeController?.enter) activeController.enter();
    lastTick = performance.now();
  }

  function currentSectionId() {
    return $(".story-screen.is-current")?.id || document.documentElement.dataset.storyActive || "";
  }

  function init() {
    initResearchController();
    initStructureController();
    initCalibrationController();
    initVisualController();
    initFinalController();

    window.addEventListener("ceramic:storychange", (event) => syncScreen(event.detail?.id || currentSectionId()));
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (document.body.classList.contains("modal-open") || document.body.classList.contains("menu-open")) return;
      const target = event.target;
      if (target instanceof Element && target.closest("input:not([type='range']), textarea, select, [contenteditable='true']")) return;
      let handled = false;
      controllers.forEach((controller) => {
        if (controller.reset && controller.reset()) handled = true;
      });
      if (handled) event.preventDefault();
    });
    document.addEventListener(
      "pointerdown",
      (event) => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target || !activeController) return;
        if (target.closest(".modal, .modal-backdrop, [role='dialog'], .motion-tooltip")) return;
        if (activeController.clearOutside) activeController.clearOutside(target);
      },
      true
    );
    window.addEventListener(
      "resize",
      () => {
        if (activeController?.tickResize) activeController.tickResize();
      },
      { passive: true }
    );
    reducedMotion.addEventListener?.("change", () => {
      if (activeController?.refresh) activeController.refresh();
      lastTick = performance.now();
    });
    document.addEventListener("visibilitychange", () => {
      lastTick = performance.now();
    });
    window.setInterval(() => tick(performance.now()), 40);
    syncScreen(currentSectionId());
    window.addEventListener("load", () => syncScreen(currentSectionId()), { once: true });
    window.addEventListener("DOMContentLoaded", () => syncScreen(currentSectionId()), { once: true });
  }

  init();
})();
