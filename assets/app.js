(() => {
  "use strict";

  const DATA = window.CERAMIC_DATA;
  if (!DATA) return;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motionBehavior = reducedMotion ? "auto" : "smooth";

  const ICON_ARROW_NE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>';
  const ICON_ARROW_RIGHT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
  const ICON_CHEVRON_LEFT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
  const ICON_CHEVRON_RIGHT =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
  const ICON_EXPAND =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>';

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const pad2 = (value) => String(value).padStart(2, "0");
  const toClock = (seconds) => `${pad2(Math.floor(seconds / 60))}:${pad2(seconds % 60)}`;
  const escapeHTML = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const dimensionById = new Map(DATA.dimensions.map((item) => [item.id, item]));
  const caseById = new Map(DATA.cases.map((item) => [item.id, item]));
  const wideCaseIds = new Set(["04", "20", "27", "28", "30", "31", "32", "33", "43", "44", "45"]);

  const caseImage = (id) => `https://testingcf.jsdelivr.net/gh/yanglinching/ceramic-cmif@ebf25ae/assets/cases/case-${id}.png`;
  const eraLabel = (era) => (era === "ancient" ? "古代对照" : "现代");

  function renderWorkCard(item, options = {}) {
    const dim = dimensionById.get(item.dim);
    const classes = ["work-card"];
    if (options.wide || wideCaseIds.has(item.id)) classes.push("is-wide");
    if (options.related) classes.push("related-item");

    return `
      <a class="${classes.join(" ")}" href="case.html?id=${encodeURIComponent(item.id)}" style="--dim-color:${dim.color};--dim-pale:${dim.pale}">
        <div class="work-stage">
          <span class="work-era">${eraLabel(item.era)}</span>
          <img src="${caseImage(item.id)}" alt="${escapeHTML(item.title)}" loading="lazy" decoding="async">
          <span class="work-open">${ICON_ARROW_NE}</span>
        </div>
        <div class="work-copy">
          <span class="work-id">${escapeHTML(item.id)}</span>
          <div>
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.branch)} · ${escapeHTML(item.stream)}</p>
          </div>
          <span class="work-dim">${escapeHTML(dim.name)}</span>
        </div>
      </a>`;
  }

  function trapTabKey(event, container) {
    if (event.key !== "Tab") return;
    const focusable = $$(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container
    ).filter((element) => element.offsetParent !== null);
    if (!focusable.length) {
      event.preventDefault();
      container.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function initGlobal() {
    const progress = $("#pageProgress");
    const header = $("#siteHeader");
    const menuToggle = $("#menuToggle");
    const mobileMenu = $("#mobileMenu");

    let scrollQueued = false;
    const updateScrollUI = () => {
      scrollQueued = false;
      const root = document.documentElement;
      const scrollable = Math.max(1, root.scrollHeight - window.innerHeight);
      const progressValue = clamp(window.scrollY / scrollable, 0, 1);
      if (progress) progress.style.transform = `scaleX(${progressValue.toFixed(4)})`;
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 16);
    };

    const queueScrollUI = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      window.requestAnimationFrame(updateScrollUI);
    };

    updateScrollUI();
    window.addEventListener("scroll", queueScrollUI, { passive: true });
    window.addEventListener("resize", queueScrollUI);

    if (menuToggle && mobileMenu) {
      const setMenu = (open) => {
        document.body.classList.toggle("menu-open", open);
        mobileMenu.classList.toggle("is-open", open);
        mobileMenu.setAttribute("aria-hidden", String(!open));
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
      };

      menuToggle.addEventListener("click", () => {
        setMenu(!mobileMenu.classList.contains("is-open"));
      });
      mobileMenu.addEventListener("click", (event) => {
        if (event.target.closest("a")) setMenu(false);
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && mobileMenu.classList.contains("is-open")) {
          setMenu(false);
          menuToggle.focus();
        }
      });
      window.addEventListener("resize", () => {
        if (window.innerWidth > 760 && mobileMenu.classList.contains("is-open")) setMenu(false);
      });
    }

    const revealItems = $$(".reveal");
    if (!revealItems.length) return;
    if (reducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -7% 0px" }
    );
    revealItems.forEach((item) => observer.observe(item));
  }

  function initHome() {
    initPagedStory();
    initHomeStyle();
    initApplicationTree();
    initDimensionExplorer();
    initCaseRibbon();
    initHomeScores();
    initSurfaceLab();
    initPosterModal();
  }

  function initPagedStory() {
    const sections = $$("[data-story-section]");
    const railButtons = $$(".story-rail [data-story-target]");
    if (!sections.length) return;

    const root = document.documentElement;
    const body = document.body;
    const total = sections.length;
    const WHEEL_STEP = 24;
    const GESTURE_IDLE = 170;
    const PAGE_COOLDOWN = 850;
    let activeIndex = 0;
    let wheelAccumulator = 0;
    let lastWheelAt = -Infinity;
    let gestureLocked = false;
    let lockedUntil = 0;
    let programmatic = false;
    let settleTimer = 0;
    let scrollFrame = 0;
    let resizeFrame = 0;
    let lastViewportWidth = window.innerWidth;

    root.classList.add("home-paged");
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

    const sectionTop = (index) => {
      const section = sections[clamp(index, 0, total - 1)];
      return Math.round(section.getBoundingClientRect().top + window.scrollY);
    };

    const writeHash = (id) => {
      try {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${id}`);
      } catch (_error) {
        // Local previews may restrict history updates; paging still works.
      }
    };

    const applyChrome = (index, updateHistory = true) => {
      activeIndex = index;
      const currentId = sections[index].dataset.storySection;
      sections.forEach((section, sectionIndex) => {
        const current = sectionIndex === index;
        section.classList.toggle("is-current", current);
        if (current) section.setAttribute("aria-current", "step");
        else section.removeAttribute("aria-current");
      });
      railButtons.forEach((button) => {
        const current = button.dataset.storyTarget === currentId;
        button.classList.toggle("is-active", current);
        if (current) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      });
      root.dataset.storyIndex = String(index);
      root.style.setProperty("--story-progress", ((index + 1) / total).toFixed(4));
      if (updateHistory) writeHash(currentId);
    };

    const scrollInstant = (top) => {
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ top, left: 0, behavior: "auto" });
      root.style.scrollBehavior = previous;
    };

    const goToIndex = (requestedIndex, options = {}) => {
      const nextIndex = clamp(Math.round(Number(requestedIndex) || 0), 0, total - 1);
      const instant = Boolean(options.instant) || reducedMotion;
      window.clearTimeout(settleTimer);
      applyChrome(nextIndex, options.updateHistory !== false);
      const top = sectionTop(nextIndex);

      if (instant) {
        programmatic = false;
        scrollInstant(top);
      } else {
        programmatic = true;
        window.scrollTo({ top, left: 0, behavior: "smooth" });
        settleTimer = window.setTimeout(() => {
          if (activeIndex !== nextIndex) return;
          programmatic = false;
          if (Math.abs(window.scrollY - sectionTop(nextIndex)) > 2) scrollInstant(sectionTop(nextIndex));
        }, 1200);
      }
      if (options.lock !== false) lockedUntil = performance.now() + PAGE_COOLDOWN;
      return nextIndex;
    };

    const stepBy = (direction, source) => {
      const now = performance.now();
      if (now < lockedUntil) return false;
      const nextIndex = clamp(activeIndex + direction, 0, total - 1);
      if (nextIndex === activeIndex) return false;
      lockedUntil = now + PAGE_COOLDOWN;
      goToIndex(nextIndex, { lock: false });
      root.dataset.lastStepSource = source;
      return true;
    };

    const syncFromViewport = () => {
      if (programmatic) return;
      const probe = window.scrollY + window.innerHeight * 0.5;
      let nearest = 0;
      let nearestDistance = Infinity;
      sections.forEach((section, index) => {
        const rect = section.getBoundingClientRect();
        const center = window.scrollY + rect.top + rect.height * 0.5;
        const distance = Math.abs(center - probe);
        if (distance < nearestDistance) {
          nearest = index;
          nearestDistance = distance;
        }
      });
      if (nearest !== activeIndex) applyChrome(nearest);
      else if (Math.abs(window.scrollY - sectionTop(nearest)) < 2) writeHash(sections[nearest].dataset.storySection);
    };

    window.addEventListener(
      "wheel",
      (event) => {
        if (document.body.dataset.page !== "home") return;
        if (document.body.classList.contains("modal-open")) return;
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        if (!event.deltaY) return;
        event.preventDefault();
        if (document.body.classList.contains("menu-open")) return;

        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 18;
        else if (event.deltaMode === 2) delta *= window.innerHeight;

        const now = performance.now();
        if (now - lastWheelAt > GESTURE_IDLE) {
          wheelAccumulator = 0;
          gestureLocked = false;
        }
        lastWheelAt = now;
        if (gestureLocked) return;
        wheelAccumulator += delta;
        if (Math.abs(wheelAccumulator) < WHEEL_STEP) return;

        const direction = wheelAccumulator > 0 ? 1 : -1;
        wheelAccumulator = 0;
        gestureLocked = true;
        stepBy(direction, "wheel");
      },
      { passive: false }
    );

    window.addEventListener(
      "keydown",
      (event) => {
        if (document.body.dataset.page !== "home") return;
        if (document.body.classList.contains("modal-open") || document.body.classList.contains("menu-open")) return;
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;

        const target = event.target instanceof Element ? event.target : null;
        if (target?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return;
        const activationKey = event.key === " " || event.key === "Enter";
        if (activationKey && target?.closest('button, a, [role="button"], [role="link"]')) return;

        let action = null;
        if (event.key === "ArrowDown" || event.key === "PageDown" || event.key === " ") action = "next";
        if (event.key === "ArrowUp" || event.key === "PageUp") action = "prev";
        if (event.key === "Home") action = "first";
        if (event.key === "End") action = "last";
        if (!action) return;

        event.preventDefault();
        if (event.repeat) return;
        if (action === "next") stepBy(1, "keyboard");
        else if (action === "prev") stepBy(-1, "keyboard");
        else {
          const destination = action === "first" ? 0 : total - 1;
          if (performance.now() < lockedUntil) return;
          if (destination !== activeIndex) goToIndex(destination);
        }
      },
      { passive: false }
    );

    railButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const index = sections.findIndex((section) => section.dataset.storySection === button.dataset.storyTarget);
        if (index >= 0) goToIndex(index);
      });
    });

    document.addEventListener("click", (event) => {
      const trigger = event.target instanceof Element ? event.target.closest("[data-goto-section]") : null;
      if (!trigger) return;
      const index = sections.findIndex((section) => section.dataset.storySection === trigger.dataset.gotoSection);
      if (index >= 0) goToIndex(index);
    });

    window.addEventListener(
      "scroll",
      () => {
        if (scrollFrame) return;
        scrollFrame = window.requestAnimationFrame(() => {
          scrollFrame = 0;
          if (!programmatic) {
            syncFromViewport();
            return;
          }
          const targetTop = sectionTop(activeIndex);
          if (Math.abs(window.scrollY - targetTop) < 2) programmatic = false;
        });
      },
      { passive: true }
    );

    window.addEventListener("scrollend", () => {
      programmatic = false;
      syncFromViewport();
    });

    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        const width = window.innerWidth;
        if (width !== lastViewportWidth) {
          lastViewportWidth = width;
          window.clearTimeout(settleTimer);
          programmatic = false;
          scrollInstant(sectionTop(activeIndex));
        } else if (!programmatic) {
          const top = sectionTop(activeIndex);
          if (Math.abs(window.scrollY - top) > 2) scrollInstant(top);
        }
      });
    });

    const requestedHash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    const initialIndex = Math.max(
      0,
      sections.findIndex((section) => section.id === requestedHash || section.dataset.storySection === requestedHash)
    );
    applyChrome(initialIndex, false);
    programmatic = false;
    scrollInstant(sectionTop(initialIndex));
    if (requestedHash) writeHash(sections[initialIndex].dataset.storySection);
    lockedUntil = performance.now() + 240;

    window.__homePager = {
      goToIndex,
      getIndex: () => activeIndex,
      getCount: () => total,
      isLocked: () => performance.now() < lockedUntil
    };
  }

  function initHomeStyle() {
    const board = $("#homeStyleBubbles");
    if (!board) return;
    const styles = DATA.studies.style;
    const label = $("#homeStyleLabel");
    const value = $("#homeStyleValue");
    const desc = $("#homeStyleDesc");
    const positions = [
      [21, 39],
      [45, 31],
      [67, 42],
      [81, 64],
      [80, 24]
    ];
    const descriptions = [
      "最高报告值。五项并列中的突出项，体现个性表达在样本描述中的位置。",
      "第二位报告值，与清简、留白和低装饰的视觉取向形成呼应。",
      "第三位报告值，传统符号与文化记忆仍然构成可见的吸引力。",
      "自然意象提供另一条偏好线索，更适合与具体器物语境一起阅读。",
      "低频开放项，保留原始报告值，但不把它放大解释为独立趋势。"
    ];
    let selected = 0;

    board.innerHTML = styles
      .map((item, index) => {
        const size = clamp(108 + Math.sqrt(item.value) * 5.2, 105, 148);
        const position = positions[index] || [50, 50];
        return `
          <button class="style-puff${index === 0 ? " is-active" : ""}" type="button"
            data-style-index="${index}" aria-pressed="${index === 0}"
            aria-label="${escapeHTML(item.label)}，报告值 ${item.value.toFixed(2)}%"
            style="--x:${position[0]}%;--y:${position[1]}%;--size:${size.toFixed(1)}px;--puff-color:${item.color}">
            <strong>${item.value.toFixed(2)}%</strong>
            <span>${escapeHTML(item.label)}</span>
          </button>`;
      })
      .join("");

    const showReadout = (index) => {
      const item = styles[index];
      if (!item) return;
      if (label) label.textContent = item.label;
      if (value) value.textContent = `${item.value.toFixed(2)}%`;
      if (desc) desc.textContent = descriptions[index];
    };

    const setPressed = (index) => {
      $$(".style-puff", board).forEach((button) => {
        const active = Number(button.dataset.styleIndex) === index;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    $$(".style-puff", board).forEach((button, index) => {
      button.addEventListener("mouseenter", () => showReadout(index));
      button.addEventListener("focus", () => showReadout(index));
      button.addEventListener("mouseleave", () => showReadout(selected));
      button.addEventListener("blur", () => showReadout(selected));
      button.addEventListener("click", () => {
        selected = index;
        setPressed(index);
        showReadout(index);
      });
    });

    setPressed(selected);
    showReadout(selected);
  }

  function initApplicationTree() {
    const branchRoot = $("#treeBranches");
    const nodeRoot = $("#treeNodes");
    const panel = $("#treePanel");
    if (!branchRoot || !nodeRoot || !panel) return;

    const panelTag = $("#treePanelTag");
    const panelTitle = $("#treePanelTitle");
    const panelEn = $("#treePanelEn");
    const panelCopy = $("#treePanelCopy");
    const panelKeywords = $("#treePanelKeywords");
    const panelFeature = $("#treePanelFeature");
    const panelLink = $("#treePanelLink");
    const pathRoot = $(".tree-lines");

    const branchMeta = {
      warm: {
        position: [29, 16],
        featured: "21",
        nodes: ["21", "22", "05", "31"],
        nodePositions: [[44.6, 40.4], [40.7, 33.3], [36.5, 26.7]],
        linkText: "进入温厚枝的图鉴",
        href: "atlas.html?dim=warm"
      },
      clear: {
        position: [50, 9],
        featured: "03",
        nodes: ["03", "26", "38", "40"],
        nodePositions: [[49.8, 38.9], [49.7, 28.8], [49.7, 18.2]],
        linkText: "进入清简枝的图鉴",
        href: "atlas.html?dim=clear"
      },
      luxe: {
        position: [72, 15],
        featured: "29",
        nodes: ["29", "37", "39", "42"],
        nodePositions: [[59, 37.8], [62.8, 31.1], [66.7, 25.2]],
        linkText: "进入华贵枝的图鉴",
        href: "atlas.html?dim=luxe"
      },
      rigor: {
        position: [85, 44],
        featured: "44",
        nodes: ["11", "44", "25", "10"],
        nodePositions: [[64.9, 52], [71.1, 50.5], [77.5, 49.6]],
        linkText: "进入峻整枝的图鉴",
        href: "atlas.html?dim=rigor"
      },
      new: {
        position: [70, 80],
        featured: "07",
        nodes: ["07", "01", "04", "45"],
        nodePositions: [[55.3, 65.1], [59.6, 71.4], [64.3, 77.8]],
        linkText: "进入新构枝的图鉴",
        href: "atlas.html?dim=new"
      },
      daily: {
        position: [29, 84],
        featured: "04",
        nodes: ["04", "02", "23", "22"],
        nodePositions: [[45, 65.9], [41.2, 72], [37.4, 78]],
        linkText: "查看日常应用相关案例",
        href: `atlas.html?q=${encodeURIComponent("生活")}`
      },
      tech: {
        position: [12, 42],
        featured: null,
        nodes: [],
        nodePositions: [],
        linkText: "查看候选观察",
        href: `atlas.html?q=${encodeURIComponent("候选")}`
      }
    };

    const branches = DATA.dimensions.map((dimension, index) => ({
      id: dimension.id,
      index,
      name: dimension.name,
      en: dimension.en,
      color: dimension.color,
      pale: dimension.pale,
      copy: dimension.copy,
      keywords: dimension.keywords,
      ...branchMeta[dimension.id]
    }));
    branches.push(
      {
        id: "daily",
        index: 5,
        name: "日常生活",
        en: "DAILY LIFE",
        color: "#3e7d8d",
        pale: "#e3f0f5",
        copy: "陶瓷回到杯碗、花器、家居与墙面装饰，让触感与日常动作发生关系。",
        keywords: ["杯碗器物", "家居陈设", "墙面装饰"],
        ...branchMeta.daily
      },
      {
        id: "tech",
        index: 6,
        name: "高科技生产",
        en: "TECHNOLOGY",
        color: "#355f9d",
        pale: "#e4ecf9",
        copy: "海报列出陶瓷杆测针、晶圆搬运臂、静电吸盘、低膨胀反射镜与亮面墙砖等精密应用；当前图鉴没有足以一一对应的器件图像，因此保留为语境说明。",
        keywords: ["精密器件", "功能陶瓷", "工业应用"],
        ...branchMeta.tech
      }
    );
    const branchById = new Map(branches.map((branch) => [branch.id, branch]));
    let activeId = branches[0].id;

    branchRoot.innerHTML = branches
      .map(
        (branch) => `
          <button class="tree-branch${branch.id === activeId ? " is-active" : ""}" type="button"
            data-branch="${branch.id}" aria-pressed="${branch.id === activeId}"
            style="--x:${branch.position[0]}%;--y:${branch.position[1]}%;--branch-color:${branch.color};--branch-pale:${branch.pale}">
            <strong>${escapeHTML(branch.name)}</strong><small>${escapeHTML(branch.en)}</small>
          </button>`
      )
      .join("");

    const nodeMarkup = [];
    branches.forEach((branch) => {
      branch.nodes.forEach((caseId, nodeIndex) => {
        const item = caseById.get(caseId);
        const position = branch.nodePositions[nodeIndex];
        if (!item || !position) return;
        const active = branch.id === activeId;
        nodeMarkup.push(`
          <button class="tree-node${active ? "" : " is-muted"}" type="button"
            data-case-id="${escapeHTML(caseId)}" data-branch="${branch.id}"
            aria-label="${escapeHTML(item.id)} ${escapeHTML(item.title)}，来自${escapeHTML(branch.name)}枝"
            style="--x:${position[0]}%;--y:${position[1]}%;--branch-color:${branch.color}">
            <img src="${caseImage(caseId)}" alt="">
            <span>${escapeHTML(item.id)} ${escapeHTML(item.title)}</span>
          </button>`);
      });
    });
    const techBranch = branchById.get("tech");
    nodeMarkup.push(`
      <button class="tree-node is-context is-muted" type="button" data-branch="tech" data-context="true"
        aria-label="高科技生产：精密器件只作语境说明"
        style="--x:28%;--y:52%;--branch-color:${techBranch.color}">精密器件 · 语境说明</button>`);
    nodeRoot.innerHTML = nodeMarkup.join("");

    const renderFeature = (branch, caseId) => {
      if (!panelFeature) return;
      const item = caseId ? caseById.get(caseId) : null;
      if (item) {
        panelFeature.innerHTML = `
          <a class="tree-feature" href="case.html?id=${encodeURIComponent(item.id)}">
            <img src="${caseImage(item.id)}" alt="${escapeHTML(item.title)}">
            <div>
              <span>${item.id === branch.featured ? "代表案例" : "枝上节点"} · ${escapeHTML(item.id)} / 46</span>
              <strong>${escapeHTML(item.id)} ${escapeHTML(item.title)}</strong>
              <p>${escapeHTML(item.blurb)}</p>
            </div>
          </a>`;
        return;
      }
      panelFeature.innerHTML = `
        <div class="tree-feature is-context">
          <strong>只保留语境，不配伪造的器件图</strong>
          <p>海报提到陶瓷杆测针、晶圆搬运臂、静电吸盘与低膨胀反射镜；当前图鉴的 46 组图像无法与这些器件逐一对应，因此这里仅作应用语境说明。</p>
        </div>`;
    };

    const selectBranch = (id, options = {}) => {
      const branch = branchById.get(id);
      if (!branch) return;
      activeId = id;
      $$(".tree-branch", branchRoot).forEach((button) => {
        const active = button.dataset.branch === id;
        button.classList.toggle("is-active", active);
        button.classList.toggle("is-muted", !active);
        button.setAttribute("aria-pressed", String(active));
      });
      $$(".tree-node", nodeRoot).forEach((button) => {
        const active = button.dataset.branch === id;
        button.classList.toggle("is-muted", !active);
        const isSelected = active && options.caseId && button.dataset.caseId === options.caseId;
        button.classList.toggle("is-active", Boolean(isSelected));
      });
      $$("[data-tree-path]", pathRoot || document).forEach((path) => {
        const active = path.dataset.treePath === id;
        path.classList.toggle("is-active", active);
        path.classList.toggle("is-muted", !active);
        path.style.setProperty("--branch-color", branch.color);
      });

      panel.style.setProperty("--panel-color", branch.color);
      panel.style.setProperty("--panel-pale", branch.pale);
      if (panelTag) panelTag.textContent = `${branch.index < 5 ? "观察枝" : "应用枝"} ${pad2(branch.index + 1)} / 07`;
      if (panelTitle) panelTitle.textContent = branch.name;
      if (panelEn) panelEn.textContent = branch.en;
      if (panelCopy) panelCopy.textContent = branch.copy;
      if (panelKeywords) {
        panelKeywords.innerHTML = branch.keywords
          .map((keyword) => `<span>${escapeHTML(keyword)}</span>`)
          .join("");
      }
      if (panelLink) {
        panelLink.textContent = branch.linkText;
        panelLink.href = branch.href;
      }
      const featureCase = options.caseId && branch.nodes.includes(options.caseId) ? options.caseId : branch.featured;
      renderFeature(branch, featureCase);
    };

    branchRoot.addEventListener("click", (event) => {
      const button = event.target.closest(".tree-branch");
      if (button) selectBranch(button.dataset.branch);
    });
    nodeRoot.addEventListener("click", (event) => {
      const button = event.target.closest(".tree-node");
      if (!button) return;
      selectBranch(button.dataset.branch, { caseId: button.dataset.caseId || null });
    });

    selectBranch(activeId);
  }

  function initHomeScores() {
    const tabs = $("#homeScoreTabs");
    const chart = $("#homeScoreChart");
    const calloutLabel = $("#homeScoreCalloutLabel");
    const calloutDiff = $("#homeScoreDiff");
    const calloutHint = $("#homeScoreHint");
    if (!tabs || !chart) return;

    const factors = ["lightness", "hue", "pattern"];
    const defaults = {
      lightness: {
        label: "浅色 − 深色 · 实验均值差",
        value: "+2.538",
        hint: "浅色比深色平均高 2.538 分。所有均值保留三位小数。"
      },
      hue: {
        label: "暖色 − 中性色 · 实验均值差",
        value: "+0.816",
        hint: "暖色比中性色平均高 0.816 分。所有均值保留三位小数。"
      },
      pattern: {
        label: "无图案 − 有图案 · 实验均值差",
        value: "+0.584",
        hint: "无图案比有图案平均高 0.584 分。所有均值保留三位小数。"
      }
    };
    let activeFactor = "lightness";

    tabs.innerHTML = factors
      .map((factor, index) => {
        const group = DATA.studies.scores[factor];
        return `
          <button class="home-score-tab${index === 0 ? " is-active" : ""}" type="button"
            data-factor="${factor}" aria-pressed="${index === 0}">${escapeHTML(group.title)}</button>`;
      })
      .join("");
    chart.setAttribute("role", "group");

    const showDefault = (factor) => {
      const preset = defaults[factor];
      if (calloutLabel) calloutLabel.textContent = preset.label;
      if (calloutDiff) calloutDiff.textContent = preset.value;
      if (calloutHint) calloutHint.textContent = preset.hint;
    };

    const renderFactor = (factor) => {
      const group = DATA.studies.scores[factor];
      if (!group) return;
      activeFactor = factor;
      $$(".home-score-tab", tabs).forEach((button) => {
        const selected = button.dataset.factor === factor;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      const ticks = Array.from({ length: 9 }, (_, index) => index + 1);
      chart.innerHTML = `
        <div class="home-score-axis" aria-hidden="true">
          ${ticks.map((tick) => `<span style="--tick:${(((tick - 1) / 8) * 100).toFixed(3)}%">${tick}</span>`).join("")}
        </div>
        ${group.rows
          .map((row, index) => {
            const x = clamp(((row.value - 1) / 8) * 100, 0, 100);
            return `
              <div class="home-score-row">
                <span class="home-score-row-label">${escapeHTML(row.label)}</span>
                <div class="home-score-track">
                  <button class="home-score-point" type="button" data-row-index="${index}"
                    aria-pressed="false" aria-label="${escapeHTML(row.label)}，实验均值 ${row.value.toFixed(3)} 分"
                    style="--point-x:${x.toFixed(3)}%;--point-color:${row.color}">
                    <span class="home-score-value">${row.value.toFixed(3)}</span>
                    <i class="home-score-dot" aria-hidden="true"></i>
                    <span class="home-score-tag">${escapeHTML(row.label)}</span>
                  </button>
                </div>
              </div>`;
          })
          .join("")}`;
      showDefault(factor);
    };

    tabs.addEventListener("click", (event) => {
      const button = event.target.closest(".home-score-tab");
      if (!button) return;
      renderFactor(button.dataset.factor);
    });

    chart.addEventListener("click", (event) => {
      const point = event.target.closest(".home-score-point");
      if (!point) return;
      const group = DATA.studies.scores[activeFactor];
      const row = group.rows[Number(point.dataset.rowIndex)];
      if (!row) return;
      $$(".home-score-point", chart).forEach((candidate) => {
        const selected = candidate === point;
        candidate.classList.toggle("is-active", selected);
        candidate.setAttribute("aria-pressed", String(selected));
      });
      if (calloutLabel) calloutLabel.textContent = `当前条件 · ${group.title} / ${row.label}`;
      if (calloutDiff) calloutDiff.textContent = `+${row.value.toFixed(3)}`;
      if (calloutHint) {
        calloutHint.textContent = `${row.label}：${row.value.toFixed(3)} 分，20 名本科生实验均值。此读数仅对应本次图片实验。`;
      }
    });

    renderFactor(activeFactor);
  }

  function initPosterModal() {
    const modal = $("#posterModal");
    if (!modal) return;
    const dialog = $(".poster-modal-dialog", modal);
    const scrollArea = $(".poster-modal-scroll", modal);
    const poster = $(".poster-modal-scroll img", modal);
    if (!dialog || !scrollArea || !poster) return;
    let lastFocused = null;
    let focusTimer = 0;

    const setZoom = (zoomed) => {
      modal.classList.toggle("is-zoomed", zoomed);
      if (!zoomed) scrollArea.scrollTo({ top: 0, left: 0, behavior: "auto" });
    };

    const open = () => {
      if (modal.classList.contains("is-open") || document.body.classList.contains("modal-open")) return;
      lastFocused = document.activeElement;
      setZoom(false);
      scrollArea.scrollTop = 0;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(() => {
        if (modal.classList.contains("is-open")) dialog.focus({ preventScroll: true });
      }, 40);
    };

    const close = () => {
      if (!modal.classList.contains("is-open")) return;
      window.clearTimeout(focusTimer);
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      setZoom(false);
      document.body.classList.remove("modal-open");
      if (lastFocused instanceof HTMLElement && lastFocused.isConnected) lastFocused.focus({ preventScroll: true });
    };

    $$("[data-poster-zoom]").forEach((trigger) => trigger.addEventListener("click", open));
    $(".poster-frame > img")?.addEventListener("click", open);
    modal.addEventListener("click", (event) => {
      if (event.target.closest("[data-close-poster]")) close();
    });
    poster.addEventListener("click", () => setZoom(!modal.classList.contains("is-zoomed")));
    modal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      } else {
        trapTabKey(event, dialog);
      }
    });
  }

  function initStoryRail() {
    const railButtons = $$(".story-rail button[data-story-target]");
    const sections = $$("[data-story-section]");
    if (!railButtons.length || !sections.length) return;

    const setActive = (id) => {
      railButtons.forEach((button) => {
        button.classList.toggle("is-active", button.dataset.storyTarget === id);
      });
    };

    railButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const target = document.getElementById(button.dataset.storyTarget);
        if (!target) return;
        setActive(button.dataset.storyTarget);
        target.scrollIntoView({ behavior: motionBehavior, block: "start" });
      });
    });

    let queued = false;
    const updateActiveSection = () => {
      queued = false;
      const probe = window.innerHeight * 0.42;
      let activeId = sections[0].dataset.storySection;
      sections.forEach((section) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= probe && rect.bottom > probe) activeId = section.dataset.storySection;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        activeId = sections[sections.length - 1].dataset.storySection;
      }
      setActive(activeId);
    };

    const queueUpdate = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();
    window.addEventListener("scroll", queueUpdate, { passive: true });
    window.addEventListener("resize", queueUpdate);
  }

  function initSeedTree() {
    const stage = $("#seedStage");
    const tooltip = $("#seedTooltip");
    const dotLinks = $$(".seed-dot-link", stage || document);
    const groups = $$(".seed-branch-group", stage || document);
    if (!stage || !tooltip || !dotLinks.length) return;

    const clearTreeState = () => {
      tooltip.classList.remove("is-visible");
      groups.forEach((group) => group.classList.remove("is-active", "is-muted"));
    };

    const showNode = (link) => {
      const group = link.closest(".seed-branch-group");
      const dot = $(".seed-dot", link) || link;
      const stageRect = stage.getBoundingClientRect();
      const dotRect = dot.getBoundingClientRect();
      const x = clamp(dotRect.left + dotRect.width / 2 - stageRect.left, 110, stageRect.width - 110);
      const y = Math.max(92, dotRect.top + dotRect.height / 2 - stageRect.top);

      tooltip.innerHTML = `<strong>${escapeHTML(link.dataset.title)}</strong><span>${escapeHTML(link.dataset.meta)}</span>`;
      tooltip.style.left = `${x}px`;
      tooltip.style.top = `${y}px`;
      tooltip.classList.add("is-visible");

      groups.forEach((item) => {
        item.classList.toggle("is-active", item === group);
        item.classList.toggle("is-muted", item !== group);
      });
    };

    dotLinks.forEach((link) => {
      link.addEventListener("mouseenter", () => showNode(link));
      link.addEventListener("mouseleave", clearTreeState);
      link.addEventListener("focus", () => showNode(link));
      link.addEventListener("blur", clearTreeState);
    });

    groups.forEach((group) => {
      group.addEventListener("click", (event) => {
        if (event.target.closest(".seed-dot-link")) return;
        const dim = group.dataset.dim;
        if (["warm", "clear", "luxe", "rigor", "new"].includes(dim)) {
          window.location.href = `atlas.html?dim=${encodeURIComponent(dim)}`;
        } else if (dim === "daily") {
          window.location.href = "atlas.html?q=%E7%94%9F%E6%B4%BB";
        } else if (dim === "tech") {
          window.location.href = "atlas.html?q=%E5%80%99%E9%80%89";
        } else {
          window.location.href = "atlas.html";
        }
      });
    });

    if (!reducedMotion) {
      let queued = false;
      const updateParallax = () => {
        queued = false;
        const travel = Math.min(window.scrollY, window.innerHeight * 1.2);
        stage.style.setProperty("--seed-shift", `${(travel * 0.055).toFixed(1)}px`);
        stage.style.setProperty("--seed-turn", `${(travel * 0.0038).toFixed(3)}deg`);
      };
      const queueParallax = () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(updateParallax);
      };
      updateParallax();
      window.addEventListener("scroll", queueParallax, { passive: true });
    }
  }

  function initDimensionExplorer() {
    const list = $("#dimensionList");
    const panel = $("#dimensionPanel");
    const art = $("#dimensionArt");
    if (!list || !panel || !art) return;

    const representative = { warm: "21", clear: "03", luxe: "29", rigor: "44", new: "07" };
    const nodes = {
      index: $("#dimensionIndex"),
      en: $("#dimensionEn"),
      name: $("#dimensionName"),
      sub: $("#dimensionSub"),
      copy: $("#dimensionCopy"),
      feeling: $("#dimensionFeeling"),
      boundary: $("#dimensionBoundary"),
      chips: $("#dimensionChips"),
      link: $("#dimensionLink"),
      image: $("#dimensionImage"),
      caption: $("#dimensionCaption")
    };

    let activeId = DATA.dimensions[0].id;
    let imageTimer = 0;

    list.innerHTML = DATA.dimensions
      .map(
        (item, index) => `
          <button class="dimension-row${index === 0 ? " is-active" : ""}" type="button"
            data-dim="${item.id}" aria-pressed="${index === 0}"
            style="--dim-color:${item.color};--dim-pale:${item.pale}">
            <span class="dimension-row-num">${escapeHTML(item.number)}</span>
            <span>
              <span class="dimension-row-name">${escapeHTML(item.name)}</span>
              <span class="dimension-row-question">${escapeHTML(item.question)}</span>
            </span>
            <span class="dimension-row-arrow">${ICON_ARROW_RIGHT}</span>
          </button>`
      )
      .join("");

    const rows = $$(".dimension-row", list);
    const applyDimension = (id, animate) => {
      const item = dimensionById.get(id);
      if (!item) return;
      activeId = id;
      const featured = caseById.get(representative[id]) || DATA.cases[0];

      rows.forEach((row) => {
        const selected = row.dataset.dim === id;
        row.classList.toggle("is-active", selected);
        row.setAttribute("aria-pressed", String(selected));
      });

      panel.style.setProperty("--dim-color", item.color);
      panel.style.setProperty("--dim-pale", item.pale);
      nodes.index.textContent = `${item.number} / 05`;
      nodes.en.textContent = item.en;
      nodes.name.textContent = item.name;
      nodes.sub.textContent = item.subtitle;
      nodes.copy.textContent = item.copy;
      nodes.feeling.textContent = item.feeling;
      nodes.boundary.textContent = `边界提示：${item.boundary}`;
      nodes.chips.innerHTML = item.keywords
        .map((keyword) => `<span class="dim-chip">${escapeHTML(keyword)}</span>`)
        .join("");
      nodes.link.href = `atlas.html?dim=${encodeURIComponent(item.id)}`;
      nodes.link.innerHTML = `查看「${escapeHTML(item.name)}」全部案例 ${ICON_ARROW_RIGHT}`;

      const setArtwork = () => {
        nodes.image.src = caseImage(featured.id);
        nodes.image.alt = featured.title;
        nodes.caption.textContent = `代表案例 · ${featured.id} ${featured.title}`;
        art.dataset.caseId = featured.id;
        art.setAttribute("aria-label", `查看代表案例：${featured.id} ${featured.title}`);
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => art.classList.remove("is-changing")));
      };

      window.clearTimeout(imageTimer);
      if (!animate || reducedMotion) {
        art.classList.remove("is-changing");
        setArtwork();
        return;
      }

      art.classList.add("is-changing");
      imageTimer = window.setTimeout(setArtwork, 190);
    };

    list.addEventListener("click", (event) => {
      const row = event.target.closest(".dimension-row");
      if (!row || row.dataset.dim === activeId) return;
      applyDimension(row.dataset.dim, true);
    });

    art.tabIndex = 0;
    art.setAttribute("role", "link");
    art.addEventListener("click", () => {
      const id = art.dataset.caseId || representative[activeId];
      window.location.href = `case.html?id=${encodeURIComponent(id)}`;
    });
    art.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const id = art.dataset.caseId || representative[activeId];
      window.location.href = `case.html?id=${encodeURIComponent(id)}`;
    });

    applyDimension(activeId, false);
  }

  function initCaseRibbon() {
    const ribbon = $("#caseRibbon");
    const prev = $("#ribbonPrev");
    const next = $("#ribbonNext");
    if (!ribbon) return;

    ribbon.innerHTML = DATA.featuredIds
      .map((id) => caseById.get(id))
      .filter(Boolean)
      .map((item) => {
        const dim = dimensionById.get(item.dim);
        return `
          <a class="case-tile" href="case.html?id=${encodeURIComponent(item.id)}" style="--dim-color:${dim.color};--dim-pale:${dim.pale}">
            <div class="case-tile-stage">
              <span class="case-tile-index">${escapeHTML(item.id)} / 46</span>
              <span class="case-tile-arrow">${ICON_ARROW_NE}</span>
              <img src="${caseImage(item.id)}" alt="${escapeHTML(item.title)}" loading="lazy" decoding="async">
            </div>
            <div class="case-tile-copy">
              <div>
                <h3>${escapeHTML(item.title)}</h3>
                <span>${escapeHTML(dim.name)} · ${escapeHTML(item.branch)}</span>
              </div>
              <span class="case-tile-branch">${escapeHTML(eraLabel(item.era))}</span>
            </div>
          </a>`;
      })
      .join("");

    const scrollRibbon = (direction) => {
      const first = $(".case-tile", ribbon);
      const distance = first ? first.getBoundingClientRect().width + 18 : ribbon.clientWidth * 0.78;
      ribbon.scrollBy({ left: direction * distance, behavior: motionBehavior });
    };

    prev?.addEventListener("click", () => scrollRibbon(-1));
    next?.addEventListener("click", () => scrollRibbon(1));
  }

  function initPosterLab() {
    const track = $("#posterTrack");
    const canvas = $("#posterCanvas");
    const focus = $("#posterFocus");
    const cueFill = $("#posterCueFill");
    const cueLabel = $("#posterCueLabel");
    const detailTitle = $("#posterDetailTitle");
    const detailText = $("#posterDetailText");
    const detailLink = $("#posterDetailLink");
    if (!track || !canvas) return;

    const chapters = [
      {
        title: "五项并列，不是 100% 构成",
        text: "五项报告值合计 167.85%，本页不归一化，也不把它们改写为市场份额。",
        href: "data.html#style",
        x: 68,
        y: 15,
        scale: 1.56
      },
      {
        title: "三种空腔，三种独立任务",
        text: "盛水、导水与减重来自三个独立案例，不拼成时间线或同型号对照。",
        href: "data.html#cavity",
        x: 21,
        y: 34,
        scale: 1.68
      },
      {
        title: "只描述实验条件下的评分",
        text: "20 名本科生完成 1–9 分评分；平均值不外推消费者，也不推导组合结果。",
        href: "data.html#scores",
        x: 24,
        y: 80,
        scale: 1.74
      },
      {
        title: "停留更久，不等于更喜欢",
        text: "5 名建筑专业人士、单一展厅、201 次触摸和 807 秒，仅为探索性现场观察。",
        href: "data.html#touch",
        x: 74,
        y: 82,
        scale: 1.82
      }
    ];

    const chapterButtons = $$(".poster-chapter", track);
    const hotspots = $$(".poster-hotspot", canvas);
    const desktopQuery = window.matchMedia("(min-width: 1021px)");
    let activeIndex = -1;
    let currentProgress = 0;

    const styleCanvas = (index) => {
      const chapter = chapters[index];
      const scale = reducedMotion ? 1 : chapter.scale;
      const maxShift = (scale - 1) / 2;
      const px = chapter.x / 100;
      const py = chapter.y / 100;
      const shiftX = clamp(-(px - 0.5) * scale * 0.95, -maxShift, maxShift) * 100;
      const shiftY = clamp(-(py - 0.5) * scale * 0.95, -maxShift, maxShift) * 100;
      canvas.style.transform = `translate3d(${shiftX.toFixed(2)}%, ${shiftY.toFixed(2)}%, 0) scale(${scale.toFixed(3)})`;
      if (focus) {
        focus.style.left = `${chapter.x}%`;
        focus.style.top = `${chapter.y}%`;
        focus.classList.add("is-visible");
      }
    };

    const activateChapter = (index) => {
      const safeIndex = clamp(index, 0, chapters.length - 1);
      if (safeIndex === activeIndex) return;
      activeIndex = safeIndex;
      const chapter = chapters[safeIndex];

      chapterButtons.forEach((button) => {
        const selected = Number(button.dataset.chapter) === safeIndex;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      hotspots.forEach((hotspot) => {
        hotspot.classList.toggle("is-active", Number(hotspot.dataset.hotspot) === safeIndex);
      });
      if (detailTitle) detailTitle.textContent = chapter.title;
      if (detailText) detailText.textContent = chapter.text;
      if (detailLink) detailLink.href = chapter.href;
      styleCanvas(safeIndex);
    };

    const scrollToChapter = (index) => {
      if (!desktopQuery.matches) {
        activateChapter(index);
        return;
      }
      const trackRect = track.getBoundingClientRect();
      const trackTop = trackRect.top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const stops = [0.1, 0.375, 0.625, 0.88];
      window.scrollTo({
        top: trackTop + scrollable * stops[clamp(index, 0, 3)],
        behavior: motionBehavior
      });
    };

    chapterButtons.forEach((button) => {
      button.addEventListener("click", () => scrollToChapter(Number(button.dataset.chapter)));
    });
    hotspots.forEach((hotspot) => {
      hotspot.addEventListener("click", () => scrollToChapter(Number(hotspot.dataset.hotspot)));
    });

    let queued = false;
    const updateFromScroll = () => {
      queued = false;
      if (!desktopQuery.matches) {
        track.style.setProperty("--poster-progress", "0");
        if (cueLabel) cueLabel.textContent = `${pad2(activeIndex + 1)} / 04`;
        return;
      }

      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = clamp(-rect.top / scrollable, 0, 1);
      currentProgress = progress;
      track.style.setProperty("--poster-progress", progress.toFixed(4));
      const index = Math.min(chapters.length - 1, Math.floor(progress * chapters.length));
      activateChapter(index);
      if (cueLabel) cueLabel.textContent = `${pad2(index + 1)} / 04`;
      if (cueFill) cueFill.style.opacity = progress >= 0.999 ? "1" : "0.96";
    };

    const queueUpdate = () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(updateFromScroll);
    };

    activateChapter(0);
    updateFromScroll();
    window.addEventListener("scroll", queueUpdate, { passive: true });
    window.addEventListener("resize", queueUpdate);
    desktopQuery.addEventListener?.("change", queueUpdate);
  }

  function initSurfaceLab() {
    const preview = $("#sensePreview");
    const swatches = $("#surfaceSwatches");
    const selectedName = $("#senseSelectedName");
    const selectedMeta = $("#senseSelectedMeta");
    const modal = $("#insightModal");
    const dialog = $(".insight-dialog", modal || document);
    const chart = $("#insightChart");
    const summary = $("#insightSummary");
    if (!preview || !swatches || !modal || !dialog || !chart) return;

    const touch = DATA.studies.touch;
    const maxSeconds = Math.max(...touch.map((item) => item.seconds));
    const totalSeconds = touch.reduce((sum, item) => sum + item.seconds, 0);
    const descriptions = [
      "自然纹理在本次观察中停留最久，也录得最多触摸次数；这只描述当前展厅样本，不代表普遍偏好。",
      "缎面平滑而不过度反光，累计停留位居第二，介于自然肌理与低反光饰面之间。",
      "哑光面反射较低、视觉干扰少，触摸次数与停留时长都处在中间位置。",
      "亮面凭高反射吸引注意，但累计停留短于自然纹理、缎面与哑光面。",
      "粗糙饰面带来明显肌理与短暂探索，接触次数不多，却能让触觉信息迅速显现。",
      "抛光面光泽最强，本次观察中的累计停留时长最短；高光并不自动等于更久的触摸。"
    ];

    let selectedIndex = 0;
    let changeTimer = 0;
    let lastFocused = null;

    const applyPreview = (index, animate = true) => {
      const item = touch[index];
      if (!item) return;
      preview.dataset.surface = String(index);
      preview.style.setProperty("--surface-color", item.color);
      preview.setAttribute("aria-label", `当前预览：${item.label}，${item.seconds} 秒，${item.count} 次触摸`);
      if (selectedName) selectedName.textContent = item.label;
      if (selectedMeta) selectedMeta.textContent = `${item.seconds} 秒 · ${item.count} 次 · ${item.share.toFixed(1)}%`;

      window.clearTimeout(changeTimer);
      if (!animate || reducedMotion) return;
      preview.classList.add("is-changing");
      changeTimer = window.setTimeout(() => preview.classList.remove("is-changing"), 320);
    };

    const setSelected = (index) => {
      selectedIndex = index;
      $$(".surface-swatch", swatches).forEach((button) => {
        const selected = Number(button.dataset.surface) === index;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    };

    swatches.innerHTML = touch
      .map(
        (item, index) => `
          <button class="surface-swatch${index === 0 ? " is-active" : ""}" type="button"
            data-surface="${index}" aria-pressed="${index === 0}" style="--surface-color:${item.color}">
            <span class="surface-chip" data-surface="${index}" style="--surface-color:${item.color}" aria-hidden="true"></span>
            <span class="surface-swatch-copy">
              <strong>${escapeHTML(item.label)}</strong>
              <span>${item.share.toFixed(1)}% · ${item.count} 次</span>
            </span>
          </button>`
      )
      .join("");

    const swatchButtons = $$(".surface-swatch", swatches);
    const renderInsightChart = (highlightIndex) => {
      if (!chart) return;
      chart.innerHTML = `
        <div class="insight-chart-head" aria-hidden="true">
          <span>饰面</span><span>相对累计时长</span><span>秒数 / 次数</span>
        </div>
        ${touch
          .map((item, index) => {
            const width = (item.seconds / maxSeconds) * 100;
            return `
              <div class="insight-row${index === highlightIndex ? " is-highlighted" : ""}">
                <span class="insight-row-label">${escapeHTML(item.label)}</span>
                <div class="insight-track" aria-hidden="true">
                  <span class="insight-fill" style="--bar-width:${width.toFixed(2)}%;--row-color:${item.color}"></span>
                </div>
                <div class="insight-values">
                  <strong>${item.seconds}s</strong>
                  <span>${item.count} 次</span>
                </div>
              </div>`;
          })
          .join("")}`;
    };

    const closeModal = () => {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocused instanceof HTMLElement) lastFocused.focus();
    };

    const openModal = (index) => {
      const item = touch[index];
      if (!item) return;
      lastFocused = document.activeElement;
      renderInsightChart(index);
      if (summary) {
        summary.textContent = `${item.label}累计接触 ${item.seconds} 秒、${item.count} 次，占 ${totalSeconds} 秒总时长的 ${item.share.toFixed(1)}%。其余饰面并列显示，便于比较停留时长与触摸次数；停留更久不等于更喜欢。`;
      }
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.setTimeout(() => {
        if (modal.classList.contains("is-open")) dialog.focus({ preventScroll: true });
      }, reducedMotion ? 0 : 80);
    };

    swatchButtons.forEach((button, index) => {
      button.addEventListener("mouseenter", () => applyPreview(index));
      button.addEventListener("focus", () => applyPreview(index));
      button.addEventListener("mouseleave", () => applyPreview(selectedIndex, false));
      button.addEventListener("blur", () => applyPreview(selectedIndex, false));
      button.addEventListener("click", () => {
        setSelected(index);
        applyPreview(index);
        openModal(index);
      });
    });

    $$("[data-close-insight]", modal).forEach((control) => {
      control.addEventListener("click", closeModal);
    });
    modal.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        closeModal();
      } else {
        trapTabKey(event, dialog);
      }
    });

    setSelected(0);
    applyPreview(0, false);
  }

  function initAtlas() {
    const filters = $("#dimensionFilters");
    const eraToggle = $("#eraToggle");
    const search = $("#atlasSearch");
    const grid = $("#atlasGrid");
    const count = $("#atlasCount");
    const note = $("#atlasNote");
    const empty = $("#atlasEmpty");
    const reset = $("#atlasReset");
    if (!filters || !grid || !count) return;

    const params = new URLSearchParams(window.location.search);
    const dimIds = new Set(DATA.dimensions.map((item) => item.id));
    const requestedDim = params.get("dim") || "all";
    const requestedEra = params.get("era") || "all";
    const state = {
      dim: dimIds.has(requestedDim) ? requestedDim : "all",
      era: ["all", "modern", "ancient"].includes(requestedEra) ? requestedEra : "all",
      query: (params.get("q") || "").trim()
    };
    if (search) search.value = state.query;

    const counts = DATA.cases.reduce((map, item) => {
      map.set(item.dim, (map.get(item.dim) || 0) + 1);
      return map;
    }, new Map());

    filters.innerHTML = [
      `<button class="filter-chip" type="button" data-filter-dim="all" style="--chip-color:#245b98">全部 <span>${DATA.cases.length}</span></button>`,
      ...DATA.dimensions.map(
        (item) =>
          `<button class="filter-chip" type="button" data-filter-dim="${item.id}" style="--chip-color:${item.color}">${escapeHTML(item.name)} <span>${counts.get(item.id) || 0}</span></button>`
      )
    ].join("");

    const syncUrl = () => {
      const next = new URLSearchParams();
      if (state.dim !== "all") next.set("dim", state.dim);
      if (state.era !== "all") next.set("era", state.era);
      if (state.query) next.set("q", state.query);
      const query = next.toString();
      try {
        window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
      } catch (_error) {
        // Local file previews can restrict history updates; filtering still works.
      }
    };

    const render = () => {
      const filterButtons = $$(".filter-chip", filters);
      filterButtons.forEach((button) => {
        const selected = button.dataset.filterDim === state.dim;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });

      $$(".era-btn", eraToggle || document).forEach((button) => {
        const selected = button.dataset.era === state.era;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });

      const keyword = state.query.toLocaleLowerCase("zh-CN");
      const filtered = DATA.cases.filter((item) => {
        if (state.dim !== "all" && item.dim !== state.dim) return false;
        if (state.era !== "all" && item.era !== state.era) return false;
        if (!keyword) return true;
        const primary = dimensionById.get(item.dim);
        const secondary = dimensionById.get(item.secondary);
        const haystack = [
          item.id,
          item.title,
          item.branch,
          item.stream,
          item.blurb,
          item.detail,
          ...item.tags,
          primary?.name,
          primary?.en,
          secondary?.name,
          secondary?.en
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("zh-CN");
        return haystack.includes(keyword);
      });

      count.innerHTML = `找到 <strong>${filtered.length}</strong> / ${DATA.cases.length} 组图像`;
      grid.innerHTML = filtered.map((item) => renderWorkCard(item)).join("");
      empty?.classList.toggle("is-visible", filtered.length === 0);

      if (note) {
        const scope = [];
        if (state.dim !== "all") scope.push(`主维度「${dimensionById.get(state.dim).name}」`);
        if (state.era !== "all") scope.push(eraLabel(state.era));
        if (state.query) scope.push(`关键词「${state.query}」`);
        note.textContent = scope.length
          ? `当前筛选：${scope.join("、")}。卡片按五维观察坐标整理；合图与同款多视角按原整理表保留。`
          : "当前展示全部案例。现代案例来自项目图版；古代器物作为风格与结构的对照出现，合图与同款多视角按整理表保留。";
      }
      syncUrl();
    };

    filters.addEventListener("click", (event) => {
      const button = event.target.closest(".filter-chip");
      if (!button) return;
      state.dim = button.dataset.filterDim || "all";
      render();
    });

    eraToggle?.addEventListener("click", (event) => {
      const button = event.target.closest(".era-btn");
      if (!button) return;
      state.era = button.dataset.era || "all";
      render();
    });

    search?.addEventListener("input", () => {
      state.query = search.value.trim();
      render();
    });

    reset?.addEventListener("click", () => {
      state.dim = "all";
      state.era = "all";
      state.query = "";
      if (search) search.value = "";
      render();
    });

    render();
  }

  function initCase() {
    const article = $("#caseArticle");
    const crumb = $("#crumbCurrent");
    const lightbox = $("#lightbox");
    const lightboxImage = $("#lightboxImage");
    const lightboxCaption = $("#lightboxCaption");
    const lightboxClose = $("#lightboxClose");
    if (!article) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    const item = caseById.get(requestedId) || DATA.cases[0];
    const primary = dimensionById.get(item.dim);
    const secondary = dimensionById.get(item.secondary);

    if (requestedId !== item.id) {
      try {
        window.history.replaceState(null, "", `${window.location.pathname}?id=${encodeURIComponent(item.id)}${window.location.hash}`);
      } catch (_error) {
        // Ignore history restrictions in local previews.
      }
    }

    document.title = `${item.id} ${item.title}｜瓷韵千年`;
    if (crumb) crumb.textContent = `${item.id} ${item.title}`;

    const related = DATA.cases
      .filter((candidate) => candidate.id !== item.id)
      .map((candidate) => {
        let score = 0;
        if (candidate.branch === item.branch) score += 5;
        if (candidate.dim === item.dim) score += 3;
        if (candidate.secondary === item.secondary) score += 1;
        if (candidate.era === item.era) score += 0.5;
        return { candidate, score };
      })
      .sort((a, b) => b.score - a.score || a.candidate.id.localeCompare(b.candidate.id))
      .slice(0, 3)
      .map((entry) => entry.candidate);

    const index = DATA.cases.findIndex((candidate) => candidate.id === item.id);
    const prevCase = DATA.cases[(index - 1 + DATA.cases.length) % DATA.cases.length];
    const nextCase = DATA.cases[(index + 1) % DATA.cases.length];

    const cx = 95;
    const cy = 95;
    const nodeRadius = 58;
    const labelRadius = 38;
    const constellationNodes = DATA.dimensions
      .map((dim, dimIndex) => {
        const angle = ((-90 + dimIndex * 72) * Math.PI) / 180;
        const nx = cx + Math.cos(angle) * nodeRadius;
        const ny = cy + Math.sin(angle) * nodeRadius;
        const lx = cx + Math.cos(angle) * labelRadius;
        const ly = cy + Math.sin(angle) * labelRadius + 4;
        const isPrimary = dim.id === primary.id;
        const isSecondary = dim.id === secondary.id;
        const nodeClass = `constellation-node${isPrimary ? " is-primary" : isSecondary ? " is-secondary" : ""}`;
        const labelClass = `constellation-label${isPrimary || isSecondary ? " is-active" : ""}`;
        const radius = isPrimary ? 7 : isSecondary ? 5.5 : 4.2;
        return `
          <line class="constellation-spoke" x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}"/>
          <circle class="${nodeClass}" cx="${nx.toFixed(1)}" cy="${ny.toFixed(1)}" r="${radius}"/>
          <text class="${labelClass}" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle"
            stroke="#f2f7fd" stroke-width="3" paint-order="stroke">${escapeHTML(dim.name)}</text>`;
      })
      .join("");

    const caution = item.caution
      ? `<p class="case-caution"><strong>待核提示：</strong>${escapeHTML(item.caution)}</p>`
      : "";

    article.innerHTML = `
      <div class="case-layout" style="--dim-color:${primary.color};--dim-pale:${primary.pale}">
        <div class="case-media-col">
          <div class="case-visual">
            <img src="${caseImage(item.id)}" alt="${escapeHTML(item.title)}" decoding="async">
            <button class="case-expand" type="button" aria-label="放大查看 ${escapeHTML(item.title)}">
              ${ICON_EXPAND}<span>放大查看</span>
            </button>
          </div>
          <div class="case-visual-caption">
            <span>图版 ${escapeHTML(item.id)} / 46</span>
            <span>${escapeHTML(item.stream)}</span>
          </div>
        </div>

        <div class="case-copy-col">
          <div class="case-topline">
            <span class="case-pill">主维 · ${escapeHTML(primary.name)}</span>
            <span class="case-pill neutral">次维 · ${escapeHTML(secondary.name)}</span>
            <span class="case-pill neutral">${escapeHTML(eraLabel(item.era))}</span>
          </div>
          <h1 class="case-title">${escapeHTML(item.title)}</h1>
          <p class="case-blurb">${escapeHTML(item.blurb)}</p>
          <p class="case-detail">${escapeHTML(item.detail)}</p>
          ${caution}

          <div class="case-meta-grid">
            <div class="case-meta-item"><span>主维度</span><strong>${escapeHTML(primary.name)} · ${escapeHTML(primary.en)}</strong></div>
            <div class="case-meta-item"><span>次维度</span><strong>${escapeHTML(secondary.name)} · ${escapeHTML(secondary.en)}</strong></div>
            <div class="case-meta-item"><span>子枝</span><strong>${escapeHTML(item.branch)}</strong></div>
            <div class="case-meta-item"><span>研究语境</span><strong>${escapeHTML(item.stream)}</strong></div>
          </div>

          <div class="constellation">
            <svg viewBox="0 0 190 190" role="img" aria-label="${escapeHTML(primary.name)}为主维度，${escapeHTML(secondary.name)}为次维度的五维关系图">
              <circle class="constellation-ring" cx="${cx}" cy="${cy}" r="${nodeRadius}"/>
              ${constellationNodes}
              <circle class="constellation-node" cx="${cx}" cy="${cy}" r="3"/>
            </svg>
            <div class="constellation-copy">
              <span>观察坐标 / OBSERVATION AXES</span>
              <strong>${escapeHTML(primary.name)} × ${escapeHTML(secondary.name)}</strong>
              <p>以「${escapeHTML(primary.name)}」为主读法，再由「${escapeHTML(secondary.name)}」补充另一侧线索。五维是本次研究的观察坐标，不是行业标准分类。</p>
            </div>
          </div>

          <div class="case-actions">
            <a class="btn btn-solid" href="atlas.html?dim=${encodeURIComponent(primary.id)}">查看全部「${escapeHTML(primary.name)}」案例</a>
            <a class="btn" href="index.html#poster">回到应用篇海报 ${ICON_ARROW_NE}</a>
          </div>

          <p class="case-source-note">
            当前图版：<a href="${caseImage(item.id)}" target="_blank" rel="noopener">case-${escapeHTML(item.id)}.png</a>。案例说明依据项目素材整理；五维与相关推荐为观察分类，不替代年代、材质与工艺考证。
          </p>
        </div>
      </div>

      <section class="related-section" aria-labelledby="relatedTitle">
        <div class="related-head">
          <div>
            <p class="eyebrow">相邻观察 / RELATED</p>
            <h2 id="relatedTitle">沿着相近的子枝继续看</h2>
          </div>
          <a class="text-link" href="atlas.html?dim=${encodeURIComponent(primary.id)}">进入「${escapeHTML(primary.name)}」图鉴 ${ICON_ARROW_RIGHT}</a>
        </div>
        <div class="related-grid">
          ${related.map((relatedCase) => renderWorkCard(relatedCase, { related: true })).join("")}
        </div>
      </section>

      <nav class="case-nav" aria-label="相邻案例">
        <a class="case-nav-link" href="case.html?id=${encodeURIComponent(prevCase.id)}">
          ${ICON_CHEVRON_LEFT}
          <div><span>上一件 · ${escapeHTML(prevCase.id)}</span><strong>${escapeHTML(prevCase.title)}</strong></div>
        </a>
        <a class="case-nav-link next" href="case.html?id=${encodeURIComponent(nextCase.id)}">
          <div><span>下一件 · ${escapeHTML(nextCase.id)}</span><strong>${escapeHTML(nextCase.title)}</strong></div>
          ${ICON_CHEVRON_RIGHT}
        </a>
      </nav>`;

    if (!lightbox || !lightboxImage) return;
    let lastFocused = null;

    const closeLightbox = () => {
      if (!lightbox.classList.contains("is-open")) return;
      lightbox.classList.remove("is-open");
      lightbox.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastFocused instanceof HTMLElement) lastFocused.focus();
    };

    const openLightbox = () => {
      lastFocused = document.activeElement;
      lightboxImage.src = caseImage(item.id);
      lightboxImage.alt = item.title;
      if (lightboxCaption) lightboxCaption.textContent = `${item.id} · ${item.title}｜${item.stream}`;
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.setTimeout(() => lightboxClose?.focus(), reducedMotion ? 0 : 80);
    };

    $(".case-expand", article)?.addEventListener("click", openLightbox);
    $(".case-visual img", article)?.addEventListener("click", openLightbox);
    lightboxClose?.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLightbox();
    });
    lightbox.addEventListener("keydown", (event) => trapTabKey(event, lightbox));
  }

  function initData() {
    initStyleStudy();
    initCavityStudy();
    initScoreStudy();
    initTouchStudy();
  }

  function initStyleStudy() {
    const bubbles = $("#styleBubbles");
    const bars = $("#styleBars");
    const toggle = $("#styleViewToggle");
    const valueEl = $("#styleSelectedValue");
    const labelEl = $("#styleSelectedLabel");
    const descEl = $("#styleSelectedDesc");
    if (!bubbles || !bars) return;

    const style = DATA.studies.style;
    const maxValue = Math.max(...style.map((item) => item.value));
    const descriptions = [
      "最高报告值。五项并列中的突出项，体现个性表达在样本描述中的位置。",
      "第二位报告值，与清简、留白和低装饰的视觉取向形成呼应。",
      "第三位报告值，传统符号与文化记忆仍然构成可见的吸引力。",
      "自然意象提供另一条偏好线索，更适合与具体器物语境一起阅读。",
      "低频开放项，保留原始报告值，但不把它放大解释为独立趋势。"
    ];
    let selected = 0;

    bubbles.innerHTML = style
      .map((item, index) => {
        const size = clamp(70 + Math.sqrt(item.value) * 18.5, 98, 212);
        return `
          <button class="style-bubble${index === 0 ? " is-active" : ""}" type="button" data-style-index="${index}"
            aria-pressed="${index === 0}" aria-label="${escapeHTML(item.label)} ${item.value.toFixed(2)}%"
            style="--bubble-color:${item.color};--bubble-size:${size.toFixed(1)}px">
            <strong>${item.value.toFixed(2)}%</strong>
            <span>${escapeHTML(item.label)}</span>
          </button>`;
      })
      .join("");

    bars.innerHTML = style
      .map(
        (item, index) => `
          <div class="style-bar-row">
            <button class="${index === 0 ? "is-active" : ""}" type="button" data-style-index="${index}">${escapeHTML(item.label)}</button>
            <div class="style-bar-track" style="--bar-color:${item.color}">
              <span class="style-bar-fill" style="width:${((item.value / maxValue) * 100).toFixed(2)}%;--bar-color:${item.color}"></span>
            </div>
            <strong>${item.value.toFixed(2)}%</strong>
          </div>`
      )
      .join("");

    const selectStyle = (index) => {
      const item = style[index];
      if (!item) return;
      selected = index;
      $$("[data-style-index]", bubbles).forEach((button) => {
        const active = Number(button.dataset.styleIndex) === index;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      $$("[data-style-index]", bars).forEach((button) => {
        button.classList.toggle("is-active", Number(button.dataset.styleIndex) === index);
      });
      if (valueEl) valueEl.textContent = `${item.value.toFixed(2)}%`;
      if (labelEl) labelEl.textContent = item.label;
      if (descEl) descEl.textContent = descriptions[index];
    };

    const viewButtons = $$("[data-style-view]", toggle || document);
    const setView = (view) => {
      const isBar = view === "bar";
      bubbles.classList.toggle("is-hidden", isBar);
      bars.classList.toggle("is-visible", isBar);
      viewButtons.forEach((button) => {
        const active = button.dataset.styleView === view;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    const handleStyleClick = (event) => {
      const button = event.target.closest("[data-style-index]");
      if (!button) return;
      selectStyle(Number(button.dataset.styleIndex));
    };

    bubbles.addEventListener("click", handleStyleClick);
    bars.addEventListener("click", handleStyleClick);
    viewButtons.forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.styleView));
    });

    selectStyle(selected);
    setView("bubble");
  }

  function initCavityStudy() {
    const stage = $("#cavityStage");
    const detail = $("#cavityDetail");
    if (!stage || !detail) return;

    const cases = [
      {
        title: "MEISSEN 注浆杯",
        functionText: "把水留在杯腔里",
        copy: "注浆成形让杯体获得连续杯壁与内部空腔；空腔首先服务于盛装，轮廓、把手与口沿围绕这一功能组织。",
        note: "来源：MEISSEN「From Mine to Mug」工艺记录。"
      },
      {
        title: "GSI Pura Ø42 / 882811 形态参考",
        functionText: "把水导向排水口",
        copy: "盆腔的曲面与出水口组织水流路径，重点是排水效率和表面连续性。",
        note: "仅作形态参考，不能证明该型号由 SACMI ADM 生产。"
      },
      {
        title: "TOTO 薄壁中空展品",
        functionText: "减轻自重，同时保持刚性",
        copy: "多腔与薄壁将材料分布到受力位置，以更少材料维持外壳刚性。本图是概念示意，并非精确工程剖面。",
        note: "概念示意，不是精确工程剖面；同页其他 SiSiC 样品数值不可移用。"
      }
    ];
    const buttons = $$(".cavity-case", stage);

    const selectCavity = (index) => {
      const entry = cases[index];
      if (!entry) return;
      buttons.forEach((button) => {
        const selected = Number(button.dataset.cavity) === index;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      detail.innerHTML = `
        <span class="cavity-detail-tag">独立案例 ${pad2(index + 1)} / 03</span>
        <h3>${escapeHTML(entry.title)}</h3>
        <p class="cavity-detail-function">${escapeHTML(entry.functionText)}</p>
        <p class="cavity-detail-copy">${escapeHTML(entry.copy)}</p>
        <p class="cavity-detail-note">${escapeHTML(entry.note)}</p>`;
    };

    stage.addEventListener("click", (event) => {
      const button = event.target.closest(".cavity-case");
      if (!button) return;
      selectCavity(Number(button.dataset.cavity));
    });
    selectCavity(0);
  }

  function initScoreStudy() {
    const tabs = $("#scoreTabs");
    const rowsRoot = $("#scoreRows");
    const hint = $("#scoreHint");
    if (!tabs || !rowsRoot) return;

    const factors = ["lightness", "hue", "pattern"];
    let activeFactor = "lightness";

    tabs.innerHTML = factors
      .map((factor, index) => {
        const group = DATA.studies.scores[factor];
        return `
          <button class="score-tab${index === 0 ? " is-active" : ""}" type="button" data-factor="${factor}"
            aria-pressed="${index === 0}">
            <span>${escapeHTML(group.title)}</span>
            <small>${group.rows.length} 组均值 · 点击切换</small>
          </button>`;
      })
      .join("");

    const renderFactor = (factor) => {
      const group = DATA.studies.scores[factor];
      if (!group) return;
      activeFactor = factor;
      $$(".score-tab", tabs).forEach((button) => {
        const selected = button.dataset.factor === factor;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (hint) hint.textContent = group.hint;

      rowsRoot.innerHTML = group.rows
        .map((row) => {
          const x = clamp(((row.value - 1) / 8) * 100, 0, 100);
          return `
            <div class="score-row">
              <span class="score-row-label">${escapeHTML(row.label)}</span>
              <div class="score-track">
                <button class="score-point" type="button" aria-label="${escapeHTML(row.label)}，${row.value.toFixed(3)} 分"
                  style="--point-x:${x.toFixed(2)}%;--point-color:${row.color}">
                  <span class="score-point-label">${escapeHTML(row.label)}</span>
                  <span class="score-point-value">${row.value.toFixed(3)}</span>
                </button>
              </div>
            </div>`;
        })
        .join("");
    };

    tabs.addEventListener("click", (event) => {
      const button = event.target.closest(".score-tab");
      if (!button || button.dataset.factor === activeFactor) return;
      renderFactor(button.dataset.factor);
    });

    rowsRoot.addEventListener("click", (event) => {
      const point = event.target.closest(".score-point");
      if (!point) return;
      $$(".score-point", rowsRoot).forEach((candidate) => {
        candidate.classList.toggle("is-active", candidate === point);
      });
    });

    renderFactor(activeFactor);
  }

  function initTouchStudy() {
    const rowsRoot = $("#touchRows");
    if (!rowsRoot) return;

    const touch = DATA.studies.touch;
    const maxSeconds = Math.max(...touch.map((item) => item.seconds));
    const notes = [
      "停留最久，也是触摸次数最多。自然肌理带来持续探索，但这只描述当前单一展厅中的 5 位参与者。",
      "平滑而不过度反光，累计停留位居第二；缎面在触觉反馈与视觉光泽之间保持平衡。",
      "低反光、视觉干扰较少，触感相对稳定；本次观察中的停留时长处在中间位置。",
      "高反射吸引注意，但累计停留不及自然纹理、缎面与哑光面，说明“看见”与“持续触摸”并不相同。",
      "明显肌理触发短暂而集中的探索。触摸次数不多，表面信息却容易被迅速感知。",
      "高光表面，停留时间最短、触摸次数最少；抛光并不必然带来更久停留。"
    ];
    const detail = {
      title: $("#touchDetailTitle"),
      seconds: $("#touchDetailSeconds"),
      share: $("#touchDetailShare"),
      count: $("#touchDetailCount"),
      clock: $("#touchDetailClock"),
      note: $("#touchDetailNote")
    };
    let selectedIndex = 0;

    rowsRoot.innerHTML = touch
      .map(
        (item, index) => `
          <button class="touch-row${index === 0 ? " is-active" : ""}" type="button" data-touch-index="${index}"
            aria-pressed="${index === 0}" style="--row-color:${item.color};--bar-width:${((item.seconds / maxSeconds) * 100).toFixed(2)}%">
            <span class="touch-label">${escapeHTML(item.label)}</span>
            <span class="touch-bar-track" aria-hidden="true"><span class="touch-bar-fill"></span></span>
            <span class="touch-seconds">${item.seconds}</span>
            <span class="touch-count">${item.count}</span>
          </button>`
      )
      .join("");

    const selectTouch = (index) => {
      const item = touch[index];
      if (!item) return;
      selectedIndex = index;
      $$("[data-touch-index]", rowsRoot).forEach((button) => {
        const selected = Number(button.dataset.touchIndex) === index;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (detail.title) detail.title.textContent = item.label;
      if (detail.seconds) detail.seconds.textContent = String(item.seconds);
      if (detail.share) detail.share.textContent = `秒 · 占总时长 ${item.share.toFixed(1)}%`;
      if (detail.count) detail.count.textContent = `${item.count} 次`;
      if (detail.clock) detail.clock.textContent = toClock(item.seconds);
      if (detail.note) detail.note.textContent = notes[index];
    };

    rowsRoot.addEventListener("click", (event) => {
      const button = event.target.closest("[data-touch-index]");
      if (!button) return;
      selectTouch(Number(button.dataset.touchIndex));
    });
    selectTouch(selectedIndex);
  }

  function init() {
    initGlobal();
    const page = document.body.dataset.page;
    if (page === "home") initHome();
    if (page === "atlas") initAtlas();
    if (page === "case") initCase();
    if (page === "data") initData();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
