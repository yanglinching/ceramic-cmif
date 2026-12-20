(function () {
  "use strict";

  const DATA = window.CERAMIC_DATA || { dimensions: [], cases: [], studies: {}, featuredIds: [] };
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const pad2 = (value) => String(value).padStart(2, "0");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(",");
  const MUSIC_VOLUME = 0.34;
  const MUSIC_PREFERENCE_KEY = "ceramic-cmfj-music-preference";
  const MUSIC_TIME_KEY = "ceramic-cmfj-music-time";
  const fineHoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  const ceramicTooltip = (() => {
    let root = null;
    let eyebrow = null;
    let title = null;
    let meta = null;
    let note = null;
    let frame = 0;
    let pointer = null;

    function ensure() {
      if (root) return root;
      root = document.createElement("div");
      root.id = "ceramicMotionTooltip";
      root.className = "motion-tooltip";
      root.setAttribute("role", "tooltip");
      root.setAttribute("aria-hidden", "true");
      root.innerHTML =
        '<span class="motion-tooltip-eyebrow"></span><strong class="motion-tooltip-title"></strong><span class="motion-tooltip-meta"></span><span class="motion-tooltip-note"></span>';
      document.body.append(root);
      eyebrow = $(".motion-tooltip-eyebrow", root);
      title = $(".motion-tooltip-title", root);
      meta = $(".motion-tooltip-meta", root);
      note = $(".motion-tooltip-note", root);
      return root;
    }

    function place(x, y) {
      if (!root) return;
      const width = root.offsetWidth;
      const height = root.offsetHeight;
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const gap = 12;
      let left = x + gap;
      let top = y + 14;
      if (left + width > viewportWidth - 10) left = x - width - gap;
      if (top + height > viewportHeight - 10) top = y - height - 14;
      left = clamp(left, 10, Math.max(10, viewportWidth - width - 10));
      top = clamp(top, 10, Math.max(10, viewportHeight - height - 10));
      root.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    }

    function show(data, x, y) {
      if (!data) return;
      ensure();
      eyebrow.textContent = data.eyebrow || "陶瓷 CMF";
      title.textContent = data.title || "";
      meta.textContent = data.meta || "";
      note.textContent = data.note || "";
      eyebrow.hidden = !data.eyebrow;
      meta.hidden = !data.meta;
      note.hidden = !data.note;
      root.classList.add("is-visible");
      root.setAttribute("aria-hidden", "false");
      place(x, y);
    }

    function move(x, y) {
      if (!root || !root.classList.contains("is-visible")) return;
      pointer = { x, y };
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        if (pointer) place(pointer.x, pointer.y);
      });
    }

    function hide() {
      if (!root) return;
      root.classList.remove("is-visible");
      root.setAttribute("aria-hidden", "true");
      pointer = null;
    }

    function isVisible() {
      return Boolean(root && root.classList.contains("is-visible"));
    }

    return { show, move, hide, isVisible };
  })();

  function createPlateFocusLayer(frame, source) {
    if (!frame || !source) return null;
    let layer = $(".plate-focus-layer", frame);
    if (!layer) {
      layer = document.createElement("span");
      layer.className = "plate-focus-layer";
      layer.setAttribute("aria-hidden", "true");
      const image = frame.querySelector(":scope > img");
      frame.insertBefore(layer, image ? image.nextSibling : frame.firstChild);
    }
    layer.style.backgroundImage = `url("${source}")`;
    return layer;
  }

  function createPreviewController(config) {
    const {
      host,
      items,
      getKey = (item) => item.dataset.key || item.getAttribute("data-key") || "",
      baseKey = null,
      onChange,
      onCommit,
      getTooltip,
      keyboard = true,
      clearOnOutside = true
    } = config;
    if (!host || !items.length) return null;

    const itemSet = new Set(items);
    let previewKey = null;
    let lockedKey = null;
    let lastPointerType = "mouse";
    let touchPreviewKey = null;
    let touchPreviewAt = 0;

    const keyOf = (item) => String(getKey(item) ?? "");
    const itemFromEvent = (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return null;
      const direct = target.closest("[data-preview-item]");
      if (direct && itemSet.has(direct)) return direct;
      for (const item of items) {
        if (item === target || item.contains(target)) return item;
      }
      return null;
    };
    const activeKey = () => (previewKey !== null ? previewKey : lockedKey !== null ? lockedKey : baseKey);
    const inspecting = () => previewKey !== null || lockedKey !== null;

    function showTooltipFor(item, x, y) {
      if (!item || !getTooltip) return;
      const data = getTooltip(item);
      if (data) ceramicTooltip.show(data, x, y);
    }

    function showTooltipAtItem(item) {
      if (!item) return;
      const rect = item.getBoundingClientRect();
      showTooltipFor(item, rect.left + rect.width * 0.58, rect.top + rect.height * 0.42);
    }

    function render(meta = {}) {
      const active = activeKey();
      const isInspecting = inspecting();
      host.dataset.previewKey = previewKey ?? "";
      host.dataset.lockedKey = lockedKey ?? "";
      host.classList.toggle("is-inspecting", isInspecting);
      host.classList.toggle("is-locked", lockedKey !== null);
      items.forEach((item) => {
        const key = keyOf(item);
        const activeItem = key === active;
        item.classList.toggle("is-active", activeItem);
        item.classList.toggle("is-dimmed", active !== null && key !== active);
        item.classList.toggle("is-preview-target", previewKey !== null && key === previewKey);
        item.classList.toggle("is-locked", lockedKey !== null && key === lockedKey);
        if (item.hasAttribute("aria-pressed")) item.setAttribute("aria-pressed", activeItem ? "true" : "false");
      });
      if (onChange) {
        onChange(active, {
          previewKey,
          lockedKey,
          inspecting: isInspecting,
          ...meta
        });
      }
    }

    function setPreview(key, item, point) {
      previewKey = key;
      render({ source: "preview" });
      if (point) showTooltipFor(item, point.x, point.y);
      else showTooltipAtItem(item);
    }

    function clearPreview() {
      if (previewKey === null) return;
      previewKey = null;
      touchPreviewKey = null;
      ceramicTooltip.hide();
      render({ source: "leave" });
    }

    function clearAll(source = "clear") {
      const hadState = previewKey !== null || lockedKey !== null;
      previewKey = null;
      lockedKey = null;
      touchPreviewKey = null;
      ceramicTooltip.hide();
      if (hadState) render({ source });
    }

    function commit(item, event) {
      const key = keyOf(item);
      const wasLocked = lockedKey === key;
      previewKey = null;
      touchPreviewKey = null;
      lockedKey = wasLocked ? null : key;
      render({ source: wasLocked ? "unlock" : "lock" });
      if (lockedKey === key) {
        if (event && Number.isFinite(event.clientX)) {
          showTooltipFor(item, event.clientX, event.clientY);
        } else {
          showTooltipAtItem(item);
        }
        if (onCommit) onCommit(key, item, { locked: true, event });
      } else {
        ceramicTooltip.hide();
        if (onCommit) onCommit(key, item, { locked: false, event });
      }
    }

    host.addEventListener("pointerover", (event) => {
      if (!fineHoverQuery.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const item = itemFromEvent(event);
      if (!item) return;
      const relatedItem = event.relatedTarget instanceof Element ? itemFromEvent({ target: event.relatedTarget }) : null;
      if (relatedItem === item) return;
      setPreview(keyOf(item), item, { x: event.clientX, y: event.clientY });
    });

    host.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch" || event.pointerType === "pen") return;
      const item = itemFromEvent(event);
      if (item && ceramicTooltip.isVisible()) ceramicTooltip.move(event.clientX, event.clientY);
    });

    host.addEventListener("pointerout", (event) => {
      if (!fineHoverQuery.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      const item = itemFromEvent(event);
      if (!item) return;
      const relatedItem = event.relatedTarget instanceof Element ? itemFromEvent({ target: event.relatedTarget }) : null;
      if (relatedItem === item) return;
      if (previewKey === keyOf(item)) clearPreview();
    });

    host.addEventListener("pointerleave", (event) => {
      if (!fineHoverQuery.matches || event.pointerType === "touch" || event.pointerType === "pen") return;
      clearPreview();
    });

    host.addEventListener("pointerdown", (event) => {
      lastPointerType = event.pointerType || "mouse";
    });

    host.addEventListener("focusin", (event) => {
      const item = event.target === host ? null : itemFromEvent(event);
      if (!item) return;
      const key = keyOf(item);
      if (previewKey !== key) {
        previewKey = key;
        render({ source: "focus" });
      }
      if (!host.matches(":hover")) showTooltipAtItem(item);
    });

    host.addEventListener("focusout", (event) => {
      const relatedItem = event.relatedTarget instanceof Element ? itemFromEvent({ target: event.relatedTarget }) : null;
      if (relatedItem) return;
      clearPreview();
    });

    host.addEventListener("click", (event) => {
      const item = itemFromEvent(event);
      if (!item) return;
      const key = keyOf(item);
      const touchLike = lastPointerType === "touch" || lastPointerType === "pen";
      if (touchLike) {
        const now = performance.now();
        const armed = touchPreviewKey === key && now - touchPreviewAt < 2600;
        if (!armed) {
          touchPreviewKey = key;
          touchPreviewAt = now;
          setPreview(key, item, { x: event.clientX, y: event.clientY });
          return;
        }
        touchPreviewKey = null;
      }
      commit(item, event);
    });

    if (keyboard) {
      host.addEventListener("keydown", (event) => {
        const item = itemFromEvent(event);
        if (!item) return;
        const key = keyOf(item);
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          lastPointerType = "keyboard";
          commit(item, null);
          return;
        }
        let nextIndex = null;
        const index = items.indexOf(item);
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % items.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + items.length) % items.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = items.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        event.stopPropagation();
        const next = items[nextIndex];
        next.focus();
        previewKey = keyOf(next);
        render({ source: "keyboard" });
        showTooltipAtItem(next);
      });
    }

    if (clearOnOutside) {
      document.addEventListener("pointerdown", (event) => {
        if (host.contains(event.target)) return;
        if (event.target instanceof Element && event.target.closest(".motion-tooltip, .modal, .modal-backdrop, [role='dialog']")) return;
        if (previewKey === null && lockedKey === null) return;
        previewKey = null;
        lockedKey = null;
        touchPreviewKey = null;
        ceramicTooltip.hide();
        render({ source: "outside" });
      });
    }

    window.addEventListener("keydown", (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.body.classList.contains("modal-open") || document.body.classList.contains("menu-open")) return;
      if (previewKey === null && lockedKey === null) return;
      event.preventDefault();
      clearAll("escape");
    });

    render({ source: "init" });
    return {
      render,
      clear: clearAll,
      setPreview,
      getActiveKey: activeKey,
      getPreviewKey: () => previewKey,
      getLockedKey: () => lockedKey,
      isInspecting: inspecting,
      itemFromEvent
    };
  }

  function init() {
    initHeader();
    initBackgroundMusic();
    if (document.body.dataset.page === "home") initHome();

    window.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (document.body.classList.contains("menu-open")) closeMobileMenu();
    });
  }

  function initHeader() {
    const toggle = $("#menuToggle");
    const menu = $("#mobileMenu");
    const header = $("#siteHeader");

    if (toggle && menu) {
      toggle.addEventListener("click", () => {
        if (document.body.classList.contains("menu-open")) closeMobileMenu();
        else openMobileMenu();
      });
      $$("a", menu).forEach((link) => link.addEventListener("click", closeMobileMenu));
      window.addEventListener("resize", () => {
        if (window.innerWidth > 900 && document.body.classList.contains("menu-open")) closeMobileMenu();
      });
    }

    if (header) {
      const syncHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
      syncHeader();
      window.addEventListener("scroll", syncHeader, { passive: true });
    }
  }

  function initBackgroundMusic() {
    const audio = $("#siteMusic");
    const toggle = $("#musicToggle");
    if (!audio || !toggle) return;

    const label = $(".music-toggle-label", toggle);
    const readStorage = (storage, key) => {
      try {
        return storage.getItem(key);
      } catch (error) {
        return null;
      }
    };
    const writeStorage = (storage, key, value) => {
      try {
        storage.setItem(key, value);
      } catch (error) {
        // Playback still works when storage is unavailable.
      }
    };

    let preference = readStorage(window.localStorage, MUSIC_PREFERENCE_KEY) === "off" ? "off" : "on";
    let blocked = false;
    let unavailable = false;
    let gestureArmed = false;
    let savedSecond = -1;
    let pendingTime = null;

    audio.loop = true;
    try {
      audio.volume = MUSIC_VOLUME;
    } catch (error) {
      // Some privacy modes restrict direct volume assignment.
    }

    const savedTime = Number(readStorage(window.sessionStorage, MUSIC_TIME_KEY));
    if (Number.isFinite(savedTime) && savedTime > 0.5) pendingTime = savedTime;

    const applySavedTime = () => {
      if (pendingTime === null || audio.readyState < 1) return;
      const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : null;
      const target = duration ? Math.min(pendingTime, Math.max(0, duration - 0.5)) : pendingTime;
      try {
        audio.currentTime = target;
        pendingTime = null;
      } catch (error) {
        // Metadata may still be resolving on slower devices.
      }
    };

    const saveTime = () => {
      if (!Number.isFinite(audio.currentTime) || audio.currentTime <= 0) return;
      writeStorage(window.sessionStorage, MUSIC_TIME_KEY, String(audio.currentTime));
    };

    const syncMusicUI = () => {
      const playing = !audio.paused && !audio.ended;
      toggle.classList.toggle("is-playing", playing);
      toggle.classList.toggle("is-blocked", blocked && !playing && !unavailable);
      toggle.classList.toggle("is-error", unavailable);
      toggle.setAttribute("aria-pressed", String(playing));
      toggle.setAttribute("aria-label", unavailable ? "背景音乐暂不可用" : "背景音乐");
      toggle.title = unavailable ? "背景音乐暂不可用" : playing ? "暂停背景音乐" : blocked ? "点击开启背景音乐" : "播放背景音乐";
      toggle.disabled = unavailable;
      if (label) label.textContent = unavailable ? "暂无" : playing ? "配乐" : "开启";
      document.documentElement.dataset.musicState = unavailable
        ? "error"
        : playing
          ? "playing"
          : preference === "off"
            ? "paused"
            : blocked
              ? "blocked"
              : "idle";
    };

    const onFirstGesture = (event) => {
      if (preference === "off") return;
      const target = event.target;
      if (target instanceof Element && target.closest("#musicToggle")) return;
      void attemptPlay();
    };

    const armGestureStart = () => {
      if (gestureArmed || unavailable || preference === "off") return;
      gestureArmed = true;
      window.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("touchstart", onFirstGesture, { capture: true, passive: true });
      window.addEventListener("keydown", onFirstGesture, true);
    };

    const disarmGestureStart = () => {
      if (!gestureArmed) return;
      gestureArmed = false;
      window.removeEventListener("pointerdown", onFirstGesture, { capture: true });
      window.removeEventListener("touchstart", onFirstGesture, { capture: true });
      window.removeEventListener("keydown", onFirstGesture, true);
    };

    const attemptPlay = async () => {
      if (unavailable || preference === "off") return false;
      if (!audio.paused && !audio.ended) {
        blocked = false;
        syncMusicUI();
        return true;
      }

      try {
        const playback = audio.play();
        if (playback && typeof playback.then === "function") await playback;
        blocked = false;
        disarmGestureStart();
        syncMusicUI();
        return true;
      } catch (error) {
        if (error && error.name === "NotAllowedError") {
          blocked = true;
          armGestureStart();
        } else if (!error || error.name !== "AbortError") {
          unavailable = true;
          blocked = false;
          disarmGestureStart();
        }
        syncMusicUI();
        return false;
      }
    };

    const pauseFromControl = () => {
      preference = "off";
      blocked = false;
      writeStorage(window.localStorage, MUSIC_PREFERENCE_KEY, "off");
      disarmGestureStart();
      audio.pause();
      saveTime();
      syncMusicUI();
    };

    toggle.addEventListener("click", () => {
      if (unavailable) return;
      if (!audio.paused && !audio.ended) {
        pauseFromControl();
        return;
      }
      preference = "on";
      blocked = false;
      writeStorage(window.localStorage, MUSIC_PREFERENCE_KEY, "on");
      syncMusicUI();
      void attemptPlay();
    });

    audio.addEventListener("loadedmetadata", applySavedTime);
    audio.addEventListener("play", syncMusicUI);
    audio.addEventListener("playing", () => {
      blocked = false;
      disarmGestureStart();
      syncMusicUI();
    });
    audio.addEventListener("pause", () => {
      saveTime();
      syncMusicUI();
    });
    audio.addEventListener("ended", syncMusicUI);
    audio.addEventListener("timeupdate", () => {
      if (audio.paused) return;
      const second = Math.floor(audio.currentTime);
      if (second === savedSecond) return;
      savedSecond = second;
      saveTime();
    });

    const markUnavailable = () => {
      unavailable = true;
      blocked = false;
      disarmGestureStart();
      syncMusicUI();
    };
    audio.addEventListener("error", markUnavailable);
    $$("source", audio).forEach((source) => source.addEventListener("error", markUnavailable));
    window.addEventListener("pagehide", saveTime);
    window.addEventListener("beforeunload", saveTime);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") saveTime();
    });

    applySavedTime();
    syncMusicUI();
    if (preference === "on") void attemptPlay();
  }

  function openMobileMenu() {
    const toggle = $("#menuToggle");
    const menu = $("#mobileMenu");
    if (!toggle || !menu) return;
    document.body.classList.add("menu-open");
    menu.classList.add("is-open");
    menu.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "关闭导航菜单");
    const firstLink = $("a", menu);
    if (firstLink) window.setTimeout(() => firstLink.focus(), 80);
  }

  function closeMobileMenu() {
    const toggle = $("#menuToggle");
    const menu = $("#mobileMenu");
    if (!toggle || !menu) return;
    const wasOpen = document.body.classList.contains("menu-open");
    document.body.classList.remove("menu-open");
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "打开导航菜单");
    if (wasOpen) toggle.focus();
  }

  function trapFocus(event, container) {
    if (event.key !== "Tab") return;
    const items = $$(focusableSelector, container).filter(
      (element) => element.offsetParent !== null || element === document.activeElement
    );
    if (!items.length) {
      event.preventDefault();
      container.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === container)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function initHome() {
    const pager = initStoryPager();
    const lightbox = initLightbox();
    const surface = initSurfaceExperience(lightbox);
    initCarousel();
    initTreePanel();
    initStylePlate();
    initScorePlate();
    initProcessExperience();
    initSurfacePlates(lightbox);
    if (surface) surface.init();
    initPosterDecks();
    initPartnerShowcase(pager);
    initHomeHotspots(pager);
    initImmersiveHome();
  }

  function initStoryPager() {
    const root = document.documentElement;
    const sections = $$(".story-screen[data-story-section]");
    const railButtons = $$(".story-rail [data-story-target]");
    if (!sections.length) return null;

    const total = sections.length;
    const WHEEL_STEP = 22;
    const GESTURE_IDLE = 175;
    const PAGE_COOLDOWN = 760;
    const aliases = {
      dimensions: "tree",
      dimension: "tree",
      cases: "cases",
      cavity: "touch",
      surface: "touch",
      touch: "touch"
    };

    let activeIndex = 0;
    let lockedUntil = performance.now() + 260;
    let wheelAccumulator = 0;
    let lastWheelAt = -Infinity;
    let gestureLocked = false;
    let touchStart = null;
    let resizeFrame = 0;

    root.classList.add("home-paged");
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

    const sectionId = (section) => section.dataset.storySection || section.id;

    function indexFromHash(rawHash) {
      const raw = decodeURIComponent(String(rawHash || "").replace(/^#/, ""));
      const resolved = aliases[raw] || raw;
      const index = sections.findIndex((section) => section.id === resolved || section.dataset.storySection === resolved);
      return index >= 0 ? index : 0;
    }

    function writeHash(id) {
      try {
        window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${id}`);
      } catch (_error) {
        // Hash updates are optional in restricted local preview contexts.
      }
    }

    function applyState(index, updateHistory) {
      activeIndex = clamp(index, 0, total - 1);
      const activeId = sectionId(sections[activeIndex]);

      sections.forEach((section, sectionIndex) => {
        const current = sectionIndex === activeIndex;
        section.classList.toggle("is-current", current);
        section.classList.toggle("is-before", sectionIndex < activeIndex);
        section.classList.toggle("is-after", sectionIndex > activeIndex);
        section.inert = !current;
        section.setAttribute("aria-hidden", current ? "false" : "true");
        if (current) section.setAttribute("aria-current", "step");
        else section.removeAttribute("aria-current");
      });

      railButtons.forEach((button) => {
        const current = button.dataset.storyTarget === activeId;
        button.classList.toggle("is-active", current);
        if (current) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      });

      root.dataset.storyIndex = String(activeIndex);
      root.dataset.storyActive = activeId;
      root.style.setProperty("--story-progress", ((activeIndex + 1) / total).toFixed(4));
      if (updateHistory !== false) writeHash(activeId);
      window.dispatchEvent(new CustomEvent("ceramic:storychange", { detail: { id: activeId, index: activeIndex } }));
    }

    function goToIndex(requestedIndex, options = {}) {
      const nextIndex = clamp(Math.round(Number(requestedIndex) || 0), 0, total - 1);
      applyState(nextIndex, options.updateHistory !== false);
      if (options.resetScroll !== false) {
        const target = sections[nextIndex];
        if (target && target.scrollTop) target.scrollTop = 0;
      }
      if (options.lock !== false) lockedUntil = performance.now() + PAGE_COOLDOWN;
      return nextIndex;
    }

    function goTo(id, options) {
      const index = sections.findIndex((section) => section.id === id || section.dataset.storySection === id);
      if (index < 0) return activeIndex;
      return goToIndex(index, options);
    }

    function canScrollWithinActive(direction) {
      const section = sections[activeIndex];
      if (!section) return false;
      const overflowY = window.getComputedStyle(section).overflowY;
      if (overflowY !== "auto" && overflowY !== "scroll") return false;
      if (section.scrollHeight <= section.clientHeight + 2) return false;
      if (direction > 0) return section.scrollTop + section.clientHeight < section.scrollHeight - 2;
      return section.scrollTop > 2;
    }

    function stepBy(direction, source) {
      const now = performance.now();
      if (now < lockedUntil) return false;
      const nextIndex = clamp(activeIndex + direction, 0, total - 1);
      if (nextIndex === activeIndex) return false;
      lockedUntil = now + PAGE_COOLDOWN;
      goToIndex(nextIndex, { lock: false });
      root.dataset.lastStepSource = source;
      return true;
    }

    window.addEventListener(
      "wheel",
      (event) => {
        if (document.body.classList.contains("modal-open")) return;
        if (document.body.classList.contains("menu-open")) {
          event.preventDefault();
          return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        if (!event.deltaY) return;

        let delta = event.deltaY;
        if (event.deltaMode === 1) delta *= 18;
        else if (event.deltaMode === 2) delta *= window.innerHeight;

        if (canScrollWithinActive(delta > 0 ? 1 : -1)) {
          wheelAccumulator = 0;
          gestureLocked = true;
          return;
        }

        event.preventDefault();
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
        if (document.body.classList.contains("modal-open") || document.body.classList.contains("menu-open")) return;
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
        const target = event.target instanceof Element ? event.target : null;
        if (target && target.closest("input, textarea, select, [contenteditable='true'], [contenteditable='']")) return;

        const activationKey = event.key === " " || event.key === "Enter";
        if (activationKey && target && target.closest("button, a, [role='button'], [role='link'], [data-plate-key]")) return;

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
          if (performance.now() < lockedUntil) return;
          const destination = action === "first" ? 0 : total - 1;
          if (destination !== activeIndex) goToIndex(destination);
        }
      },
      { passive: false }
    );

    sections.forEach((section) => {
      section.addEventListener(
        "touchstart",
        (event) => {
          if (event.touches.length !== 1 || document.body.classList.contains("modal-open")) {
            touchStart = null;
            return;
          }
          if (
            event.target instanceof Element &&
            event.target.closest(".case-carousel, .process-compare, .poster-deck-scroll, input[type='range']")
          ) {
            touchStart = null;
            return;
          }
          const touch = event.touches[0];
          touchStart = { x: touch.clientX, y: touch.clientY, at: performance.now() };
        },
        { passive: true }
      );

      section.addEventListener(
        "touchend",
        (event) => {
          if (!touchStart || !event.changedTouches.length) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - touchStart.x;
          const dy = touch.clientY - touchStart.y;
          const elapsed = performance.now() - touchStart.at;
          touchStart = null;
          if (elapsed > 700 || Math.abs(dy) < 58 || Math.abs(dy) < Math.abs(dx) * 1.25) return;
          const direction = dy < 0 ? 1 : -1;
          if (canScrollWithinActive(direction)) return;
          if (stepBy(direction, "touch")) event.preventDefault();
        },
        { passive: false }
      );
    });

    railButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const index = sections.findIndex(
          (section) => section.dataset.storySection === button.dataset.storyTarget || section.id === button.dataset.storyTarget
        );
        if (index >= 0) goToIndex(index);
      });
    });

    window.addEventListener("hashchange", () => {
      const requested = indexFromHash(window.location.hash);
      if (requested !== activeIndex) goToIndex(requested, { updateHistory: false });
    });

    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        if (!canScrollWithinActive(-1)) sections[activeIndex].scrollTop = 0;
      });
    });

    const initialIndex = indexFromHash(window.location.hash);
    applyState(initialIndex, false);
    if (window.location.hash) writeHash(sectionId(sections[initialIndex]));

    const api = {
      goToIndex,
      goTo,
      next: () => stepBy(1, "api"),
      prev: () => stepBy(-1, "api"),
      getIndex: () => activeIndex,
      getActiveId: () => sectionId(sections[activeIndex]),
      getCount: () => total,
      isLocked: () => performance.now() < lockedUntil
    };
    window.__homePager = api;
    return api;
  }

  function initHomeHotspots(pager) {
    if (!pager) return;
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented) return;
      const trigger = event.target instanceof Element ? event.target.closest("[data-goto-section]") : null;
      if (!trigger) return;
      if (trigger instanceof HTMLAnchorElement) {
        if (trigger.target && trigger.target !== "_self") return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
      }
      if (trigger.dataset.partnerTarget) {
        document.dispatchEvent(
          new CustomEvent("ceramic:partner-request", {
            detail: { target: trigger.dataset.partnerTarget }
          })
        );
      }
      pager.goTo(trigger.dataset.gotoSection);
    });
  }

  function initPartnerShowcase(pager) {
    const screen = $("#partner-showcase");
    if (!screen || !pager) return;
    const frame = $("#partnerFrame", screen);
    const loading = $("#partnerLoading", screen);
    const tabs = $$("[data-partner-jump]", screen);
    const tabBar = $(".partner-tabs", screen);
    if (!frame) return;

    const source = frame.dataset.src;
    let ready = false;
    let loadTimer = 0;
    let syncFrame = 0;
    let pendingTarget = null;
    let frameWindow = null;
    let currentPartnerTab = "s1";

    function normalizeTarget(target) {
      return target === "s7" || target === "s12" ? target : "s1";
    }

    function postToPartner(message) {
      try {
        frame.contentWindow.postMessage(message, window.location.origin);
      } catch (_error) {
        // The local preview may briefly reject cross-document messaging while loading.
      }
    }

    function setActiveTab(target) {
      const current = normalizeTarget(target);
      currentPartnerTab = current;
      let activeButton = null;
      tabs.forEach((button) => {
        const active = button.dataset.partnerJump === current;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
        if (active) activeButton = button;
      });
      if (tabBar && activeButton && activeButton.offsetWidth) {
        tabBar.style.setProperty("--tab-x", `${activeButton.offsetLeft}px`);
        tabBar.style.setProperty("--tab-w", `${activeButton.offsetWidth}px`);
      }
    }

    function syncTabFromPartner() {
      syncFrame = 0;
      if (!ready || !frameWindow) return;
      try {
        const doc = frameWindow.document;
        const y = frameWindow.scrollY || doc.documentElement.scrollTop || 0;
        const maxScroll = Math.max(
          1,
          doc.documentElement.scrollHeight - (frameWindow.innerHeight || window.innerHeight)
        );
        screen.style.setProperty("--partner-progress", clamp(y / maxScroll, 0, 1).toFixed(4));
        screen.classList.toggle("has-progress", y > 120);
        const probe = y + frameWindow.innerHeight * 0.42;
        const anchors = ["s1", "s7", "s12"]
          .map((id) => {
            const section = doc.getElementById(id);
            return { id, top: section ? section.offsetTop : Number.POSITIVE_INFINITY };
          })
          .filter((item) => Number.isFinite(item.top));
        let current = "s1";
        anchors.forEach((item) => {
          if (probe >= item.top - 80) current = item.id;
        });
        setActiveTab(current);
      } catch (_error) {
        // Keep the last known chapter when the embedded document is mid-navigation.
      }
    }

    function queueTabSync() {
      if (syncFrame) return;
      syncFrame = window.requestAnimationFrame(syncTabFromPartner);
    }

    function attachFrameWindow() {
      try {
        frameWindow = frame.contentWindow;
        if (!frameWindow || frameWindow === window) return;
        if (!frameWindow.__ceramicParentBound) {
          frameWindow.__ceramicParentBound = true;
          frameWindow.addEventListener("scroll", queueTabSync, { passive: true });
        }
        queueTabSync();
      } catch (_error) {
        frameWindow = null;
      }
    }

    function markReady() {
      if (ready) return;
      ready = true;
      window.clearTimeout(loadTimer);
      attachFrameWindow();
      screen.classList.add("is-ready");
      if (loading) loading.setAttribute("aria-hidden", "true");
      setActiveTab(pendingTarget || "s1");
    }

    function ensureFrameLoaded() {
      if (frame.getAttribute("src")) return;
      screen.classList.remove("is-ready", "is-slow");
      frame.setAttribute("src", source);
      loadTimer = window.setTimeout(() => {
        if (!ready) screen.classList.add("is-slow");
      }, 7000);
    }

    function requestPartnerTarget(target) {
      pendingTarget = normalizeTarget(target);
      setActiveTab(pendingTarget);
      ensureFrameLoaded();
      if (!ready || pager.getActiveId() !== "partner-showcase") return;
      postToPartner({ type: "ceramic-partner-jump", id: pendingTarget });
      pendingTarget = null;
    }

    function syncPartnerState() {
      const active = pager.getActiveId() === "partner-showcase";
      screen.classList.toggle("is-engaged", active);
      if (!active) {
        if (ready) postToPartner({ type: "ceramic-partner-active", active: false });
        return;
      }
      ensureFrameLoaded();
      if (!ready) return;
      postToPartner({ type: "ceramic-partner-active", active: true });
      if (pendingTarget) {
        postToPartner({ type: "ceramic-partner-jump", id: pendingTarget });
        setActiveTab(pendingTarget);
        pendingTarget = null;
      } else if (!screen.dataset.partnerEntered) {
        screen.dataset.partnerEntered = "true";
        postToPartner({ type: "ceramic-partner-enter" });
      }
    }

    window.addEventListener("message", (event) => {
      if (event.origin !== window.location.origin) return;
      if (frame.contentWindow && event.source !== frame.contentWindow) return;
      const data = event.data || {};
      if (data.type === "ceramic-partner-ready") {
        markReady();
        syncPartnerState();
      } else if (data.type === "ceramic-partner-boundary" && pager.getActiveId() === "partner-showcase") {
        if (data.direction === "next") pager.next();
        else if (data.direction === "prev") pager.prev();
      } else if (data.type === "ceramic-partner-section") {
        setActiveTab(data.id);
      }
    });

    document.addEventListener("ceramic:partner-request", (event) => {
      const target = event.detail && event.detail.target;
      if (target) requestPartnerTarget(target);
    });

    tabs.forEach((button) => {
      button.addEventListener("click", () => {
        requestPartnerTarget(button.dataset.partnerJump);
      });
    });

    window.addEventListener("ceramic:storychange", syncPartnerState);
    window.addEventListener("resize", () => setActiveTab(currentPartnerTab));
    syncPartnerState();
  }

  function initPosterDecks() {
    $$(".poster-deck-scroll").forEach((scroller) => {
      const stage = scroller.closest(".poster-deck-stage");
      const dots = stage ? $$(".poster-deck-progress i", stage) : [];
      const cards = $$(".poster-card", scroller);
      if (!dots.length || !cards.length) return;

      let frame = 0;

      function updateProgress() {
        frame = 0;
        const maxScroll = scroller.scrollWidth - scroller.clientWidth;
        let active = 0;
        if (maxScroll > 2) {
          const anchor = scroller.getBoundingClientRect().left + scroller.clientWidth * 0.36;
          let nearest = Infinity;
          cards.forEach((card, index) => {
            const rect = card.getBoundingClientRect();
            const distance = Math.abs(rect.left + rect.width / 2 - anchor);
            if (distance < nearest) {
              nearest = distance;
              active = index;
            }
          });
        }
        dots.forEach((dot, index) => dot.classList.toggle("is-active", index === active));
        scroller.dataset.activeCard = String(active + 1);
      }

      function queueProgress() {
        if (frame) return;
        frame = window.requestAnimationFrame(updateProgress);
      }

      scroller.addEventListener("scroll", queueProgress, { passive: true });
      window.addEventListener("resize", queueProgress);
      scroller.addEventListener("keydown", (event) => {
        if (event.target instanceof Element && event.target.closest(".poster-card-link")) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        if (scroller.scrollWidth <= scroller.clientWidth + 2) return;
        event.preventDefault();
        const current = Number(scroller.dataset.activeCard || 1) - 1;
        const next = clamp(current + (event.key === "ArrowRight" ? 1 : -1), 0, cards.length - 1);
        cards[next].scrollIntoView({
          behavior: reducedMotion.matches ? "auto" : "smooth",
          block: "nearest",
          inline: "start"
        });
      });

      createPreviewController({
        host: scroller,
        items: cards,
        getKey: (card) => String(cards.indexOf(card)),
        keyboard: false,
        getTooltip(card) {
          const number = $(".poster-card-number", card)?.textContent?.trim() || "";
          const title = $(".poster-card-title", card)?.textContent?.trim() || "";
          const meta = $(".poster-card-desc", card)?.textContent?.trim() || "";
          const note = $(".poster-card-action", card)?.textContent?.trim() || "";
          return {
            eyebrow: `五张终稿 · ${number}`,
            title,
            meta,
            note
          };
        }
      });

      updateProgress();
    });
  }

  function initImmersiveHome() {
    let pointerFrame = 0;
    let pointerPoint = null;
    const tiltResetters = [];

    function paintDecorParallax() {
      pointerFrame = 0;
      if (!pointerPoint || reducedMotion.matches) return;
      const nx = clamp((pointerPoint.x / Math.max(window.innerWidth, 1)) * 2 - 1, -1, 1);
      const ny = clamp((pointerPoint.y / Math.max(window.innerHeight, 1)) * 2 - 1, -1, 1);
      const current = $(".story-screen.is-current");
      if (!current) return;
      const decorDepth = [1.12, 1.52, 0.82];
      $$(".screen-decor", current).forEach((decor, index) => {
        const depth = decorDepth[index % decorDepth.length];
        decor.style.setProperty("--decor-x", `${(nx * 10 * depth).toFixed(2)}px`);
        decor.style.setProperty("--decor-y", `${(ny * 7 * depth).toFixed(2)}px`);
      });
    }

    function resetDecorParallax() {
      if (pointerFrame) window.cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      pointerPoint = null;
      $$(".screen-decor").forEach((decor) => {
        decor.style.removeProperty("--decor-x");
        decor.style.removeProperty("--decor-y");
      });
    }

    function bindTiltZone(zone, target, options = {}) {
      if (!zone || !target) return;
      const { maxX = 2, maxY = 3, lift = 10, shadow = 8, skip = "" } = options;
      let frame = 0;
      let point = null;

      function paintTilt() {
        frame = 0;
        if (!point || reducedMotion.matches) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = clamp(((point.x - rect.left) / rect.width) * 2 - 1, -1, 1);
        const ny = clamp(((point.y - rect.top) / rect.height) * 2 - 1, -1, 1);
        const energy = Math.hypot(nx, ny);
        target.style.setProperty("--tilt-x", `${(-ny * maxX).toFixed(3)}deg`);
        target.style.setProperty("--tilt-y", `${(nx * maxY).toFixed(3)}deg`);
        target.style.setProperty("--tilt-z", `${(lift * (0.48 + energy * 0.52)).toFixed(2)}px`);
        target.style.setProperty("--glint-x", `${((nx + 1) * 50).toFixed(2)}%`);
        target.style.setProperty("--glint-y", `${((ny + 1) * 50).toFixed(2)}%`);
        target.style.setProperty("--shadow-x", `${(-nx * shadow).toFixed(2)}px`);
        target.style.setProperty("--shadow-y", `${(24 + ny * shadow * 0.45).toFixed(2)}px`);
        target.style.setProperty("--shadow-blur", `${(58 + Math.abs(nx) * shadow).toFixed(2)}px`);
        zone.style.setProperty("--tilt-shift-x", `${(nx * 5).toFixed(2)}px`);
        zone.style.setProperty("--tilt-shift-y", `${(ny * 4).toFixed(2)}px`);
        zone.classList.add("is-tilting");
        if (target !== zone) target.classList.add("is-tilting");
      }

      function onPointerMove(event) {
        if (reducedMotion.matches || event.pointerType === "touch") return;
        if (skip && event.target instanceof Element && event.target.closest(skip)) {
          if (frame) {
            window.cancelAnimationFrame(frame);
            frame = 0;
          }
          point = null;
          return;
        }
        point = { x: event.clientX, y: event.clientY };
        if (!frame) frame = window.requestAnimationFrame(paintTilt);
      }

      function reset() {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        point = null;
        target.style.setProperty("--tilt-x", "0deg");
        target.style.setProperty("--tilt-y", "0deg");
        target.style.setProperty("--tilt-z", "0px");
        target.style.setProperty("--glint-x", "50%");
        target.style.setProperty("--glint-y", "44%");
        target.style.setProperty("--shadow-x", "0px");
        target.style.setProperty("--shadow-y", "24px");
        target.style.setProperty("--shadow-blur", "58px");
        zone.style.setProperty("--tilt-shift-x", "0px");
        zone.style.setProperty("--tilt-shift-y", "0px");
        zone.classList.remove("is-tilting");
        if (target !== zone) target.classList.remove("is-tilting");
      }

      zone.addEventListener("pointermove", onPointerMove, { passive: true });
      zone.addEventListener("pointerleave", reset);
      zone.addEventListener("pointercancel", reset);
      if (typeof reducedMotion.addEventListener === "function") {
        reducedMotion.addEventListener("change", () => {
          if (reducedMotion.matches) reset();
        });
      }
      tiltResetters.push(reset);
    }

    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch" || reducedMotion.matches) return;
        pointerPoint = { x: event.clientX, y: event.clientY };
        if (!pointerFrame) pointerFrame = window.requestAnimationFrame(paintDecorParallax);
      },
      { passive: true }
    );
    document.addEventListener("mouseleave", resetDecorParallax);
    window.addEventListener("blur", () => {
      resetDecorParallax();
      tiltResetters.forEach((reset) => reset());
    });
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) resetDecorParallax();
      });
    }

    $$(".hero-poster").forEach((zone) => {
      bindTiltZone(zone, $(".poster-sheet", zone), {
        maxX: 2.3,
        maxY: 3.8,
        lift: 16,
        shadow: 10,
        skip: ".poster-hotspot, .plate-zoom"
      });
    });
    bindTiltZone($(".tree-layout"), $(".tree-figure"), {
      maxX: 1.4,
      maxY: 2.3,
      lift: 10,
      shadow: 8,
      skip: ".tree-node, .tree-panel"
    });
    $$(".score-figure").forEach((zone) => {
      bindTiltZone(zone, $(".plate-frame", zone), {
        maxX: 1.5,
        maxY: 2.5,
        lift: 10,
        shadow: 8,
        skip: ".chart-hotspot, .plate-zoom"
      });
    });
    $$(".touch-figure").forEach((zone) => {
      bindTiltZone(zone, $(".plate-frame", zone), {
        maxX: 1.4,
        maxY: 2.4,
        lift: 10,
        shadow: 8,
        skip: ".touch-hotspot, .touch-dot-hotspot, .plate-zoom"
      });
    });

    function watchReadout(element) {
      if (!element || typeof MutationObserver === "undefined") return;
      let clearTimer = 0;
      const observer = new MutationObserver(() => {
        if (reducedMotion.matches) return;
        window.clearTimeout(clearTimer);
        if (!element.classList.contains("is-updating")) element.classList.add("is-updating");
        clearTimer = window.setTimeout(() => element.classList.remove("is-updating"), 480);
      });
      observer.observe(element, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }

    watchReadout($("#treePanel"));
    watchReadout($("#scoreReadout"));
    watchReadout($("#touchReadout"));
  }

  function initCarousel() {
    const viewport = $("#caseViewport");
    const track = $("#caseTrack");
    const prevButton = $("#casePrev");
    const nextButton = $("#caseNext");
    const progress = $("#caseProgress");
    const currentLabel = $("#caseCurrent");
    if (!viewport || !track) return;

    const cases = DATA.cases || [];
    const dimMap = new Map((DATA.dimensions || []).map((dimension) => [dimension.id, dimension]));
    const ids = (DATA.featuredIds || []).filter((id) => cases.some((item) => item.id === id));
    if (!ids.length) return;

    const itemById = new Map(cases.map((item) => [item.id, item]));
    const slides = [];
    for (let cycle = 0; cycle < 3; cycle += 1) {
      ids.forEach((id, index) => {
        const item = itemById.get(id);
        const primary = dimMap.get(item.dim) || { name: item.dim, color: "#2d62c5" };
        slides.push(`
          <div class="case-slide" data-case-index="${index}" data-cycle="${cycle}">
            <a class="case-card" href="case.html?id=${encodeURIComponent(item.id)}" draggable="false" aria-label="${escapeHTML(item.title)}，进入案例说明">
              <div class="case-card-visual" style="--dim-color:${primary.color}">
                <span class="case-slide-number">${pad2(index + 1)}</span>
                <img src="assets/cases/centered/case-${item.id}.webp" alt="${escapeHTML(item.title)}" draggable="false" ${cycle === 1 && index < 5 ? 'fetchpriority="high"' : 'loading="lazy"'}>
                <span class="case-slide-dim">${escapeHTML(primary.name)}</span>
              </div>
              <div class="case-card-copy">
                <strong>${escapeHTML(item.title)}</strong>
                <span>${escapeHTML(item.branch)}</span>
              </div>
            </a>
          </div>
        `);
      });
    }
    track.innerHTML = slides.join("");
    const slideElements = $$(".case-slide", track);

    const count = ids.length;
    let step = 0;
    let cycleWidth = 0;
    let railOffset = 0;
    let x = 0;
    let targetK = 0;
    let activePointer = null;
    let animationFrame = 0;
    let animation = null;
    let suppressClickUntil = 0;
    let wheelAccumulator = 0;
    let wheelLastAt = -Infinity;
    let wheelLocked = false;
    let currentIndex = 0;

    const gap = () => parseFloat(getComputedStyle(track).gap || getComputedStyle(track).columnGap || "20") || 20;

    function measure() {
      const first = $(".case-slide", track);
      if (!first) return;
      step = first.getBoundingClientRect().width + gap();
      cycleWidth = step * count;
      const viewportStyle = getComputedStyle(viewport);
      const availableWidth =
        viewport.clientWidth -
        (parseFloat(viewportStyle.paddingLeft) || 0) -
        (parseFloat(viewportStyle.paddingRight) || 0);
      const pairWidth = step * 2 - gap();
      railOffset = Math.max(0, (availableWidth - pairWidth) / 2);
    }

    function normalize(value) {
      if (!cycleWidth) return value;
      let next = value;
      while (next >= 0) next -= cycleWidth;
      while (next < -cycleWidth) next += cycleWidth;
      return next;
    }

    function rawKFor(value) {
      return (-cycleWidth - value) / step;
    }

    function targetForK(k) {
      return -cycleWidth - k * step;
    }

    function updateMeta(value) {
      const rawIndex = rawKFor(value);
      const nextIndex = ((Math.round(rawIndex) % count) + count) % count;
      if (nextIndex === currentIndex && progress.style.width) return;
      currentIndex = nextIndex;
      if (currentLabel) currentLabel.textContent = pad2(currentIndex + 1);
      if (progress) progress.style.width = `${((currentIndex + 1) / count) * 100}%`;
      track.dataset.activeIndex = String(currentIndex);
      viewport.dataset.activeIndex = String(currentIndex);
    }

    function paintTrack() {
      if (!cycleWidth) measure();
      const displayed = normalize(x);
      track.style.transform = `translate3d(${(displayed + railOffset).toFixed(2)}px, 0, 0)`;
      updateMeta(displayed);
    }

    function render() {
      paintTrack();
    }

    function cancelAnimation() {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      animation = null;
    }

    function easeOutCubic(progressValue) {
      return 1 - Math.pow(1 - progressValue, 3);
    }

    function animateToK(k, duration = 430) {
      cancelAnimation();
      targetK = k;
      const startX = x;
      const destination = targetForK(k);
      const effectiveDuration = reducedMotion.matches ? 0 : Math.max(1, duration);
      if (effectiveDuration === 0) {
        x = normalize(destination);
        render();
        return;
      }
      const startedAt = performance.now();
      animation = { startX, destination, startedAt, duration: effectiveDuration };
      const tick = (now) => {
        if (!animation) return;
        const t = clamp((now - animation.startedAt) / animation.duration, 0, 1);
        x = animation.startX + (animation.destination - animation.startX) * easeOutCubic(t);
        paintTrack();
        if (t < 1) {
          animationFrame = window.requestAnimationFrame(tick);
        } else {
          x = normalize(animation.destination);
          animation = null;
          animationFrame = 0;
          render();
        }
      };
      animationFrame = window.requestAnimationFrame(tick);
    }

    function goBy(direction) {
      const baseK = animation ? targetK : Math.round(rawKFor(x));
      animateToK(baseK + direction, 440);
    }

    function startInertia(velocity) {
      cancelAnimation();
      if (reducedMotion.matches || Math.abs(velocity) < 0.018) {
        animateToK(Math.round(rawKFor(x)), 300);
        return;
      }
      let currentVelocity = clamp(velocity, -3.4, 3.4);
      let lastTime = performance.now();
      const glide = (now) => {
        const dt = clamp(now - lastTime, 0, 34);
        lastTime = now;
        x += currentVelocity * dt;
        currentVelocity *= Math.exp(-dt / 235);
        paintTrack();
        if (Math.abs(currentVelocity) > 0.018) {
          animationFrame = window.requestAnimationFrame(glide);
        } else {
          animationFrame = 0;
          animateToK(Math.round(rawKFor(x)), 360);
        }
      };
      animationFrame = window.requestAnimationFrame(glide);
    }

    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", () => {
        paintTrack();
      });
    }

    viewport.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      activePointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastAt: performance.now(),
        startOffset: x,
        velocity: 0,
        horizontal: null,
        dragging: false
      };
    });

    viewport.addEventListener("pointermove", (event) => {
      if (!activePointer || activePointer.id !== event.pointerId) return;
      const dx = event.clientX - activePointer.startX;
      const dy = event.clientY - activePointer.startY;
      if (!activePointer.dragging && activePointer.horizontal === null && Math.max(Math.abs(dx), Math.abs(dy)) > 7) {
        activePointer.horizontal = Math.abs(dx) > Math.abs(dy) * 1.05;
        if (!activePointer.horizontal) return;
        activePointer.dragging = true;
        activePointer.startOffset = x;
        cancelAnimation();
        try {
          viewport.setPointerCapture(event.pointerId);
        } catch (_error) {
          // Older browsers may not support pointer capture here.
        }
      }
      if (!activePointer.dragging) return;
      event.preventDefault();
      const now = performance.now();
      const dt = Math.max(1, now - activePointer.lastAt);
      const instantVelocity = (event.clientX - activePointer.lastX) / dt;
      activePointer.velocity = activePointer.velocity * 0.68 + instantVelocity * 0.32;
      activePointer.lastX = event.clientX;
      activePointer.lastAt = now;
      viewport.classList.add("is-dragging");
      x = activePointer.startOffset + dx;
      render();
    });

    function finishPointer(event) {
      if (!activePointer || activePointer.id !== event.pointerId) return;
      const pointer = activePointer;
      activePointer = null;
      viewport.classList.remove("is-dragging");
      if (pointer.dragging) {
        try {
          viewport.releasePointerCapture(event.pointerId);
        } catch (_error) {
          // Pointer capture may already be released by the browser.
        }
      }
      if (!pointer.dragging) return;
      suppressClickUntil = performance.now() + 130;
      if (event.type === "pointercancel" || performance.now() - pointer.lastAt > 150) pointer.velocity = 0;
      if (Math.abs(pointer.velocity) > 0.045) startInertia(pointer.velocity);
      else animateToK(Math.round(rawKFor(x)), 310);
    }

    viewport.addEventListener("pointerup", finishPointer);
    viewport.addEventListener("pointercancel", finishPointer);
    viewport.addEventListener("dragstart", (event) => event.preventDefault());

    viewport.addEventListener(
      "click",
      (event) => {
        if (performance.now() < suppressClickUntil) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true
    );

    if (prevButton) prevButton.addEventListener("click", () => goBy(-1));
    if (nextButton) nextButton.addEventListener("click", () => goBy(1));

    viewport.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        event.stopPropagation();
        goBy(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        goBy(1);
      }
    });

    viewport.addEventListener(
      "wheel",
      (event) => {
        if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 1) return;
        event.preventDefault();
        event.stopPropagation();
        const now = performance.now();
        if (now - wheelLastAt > GESTURE_IDLE) {
          wheelAccumulator = 0;
          wheelLocked = false;
        }
        wheelLastAt = now;
        if (wheelLocked) return;
        wheelAccumulator += event.deltaX;
        if (Math.abs(wheelAccumulator) < 24) return;
        const direction = wheelAccumulator > 0 ? -1 : 1;
        wheelAccumulator = 0;
        wheelLocked = true;
        goBy(direction);
      },
      { passive: false }
    );

    let resizeFrame = 0;
    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        const indexBefore = ((Math.round(rawKFor(x)) % count) + count) % count;
        cancelAnimation();
        measure();
        targetK = indexBefore;
        x = normalize(targetForK(targetK));
        render();
      });
    });

    measure();
    targetK = 0;
    x = -cycleWidth;
    render();
    setTimeout(() => {
      measure();
      targetK = 0;
      x = -cycleWidth;
      render();
    }, 120);

    window.__caseCarousel = {
      next: () => goBy(1),
      prev: () => goBy(-1),
      getIndex: () => currentIndex,
      getOffset: () => normalize(x) + railOffset,
      isAnimating: () => Boolean(animation || animationFrame || activePointer?.dragging)
    };
  }

  function initProcessExperience() {
    initProcessResearch();
    initProcessStructure();
    initProcessCalibration();
    initProcessCompare();
  }

  function activateTabList(tabs, activate, orientation = "horizontal") {
    const previousKeys = orientation === "vertical" ? ["ArrowUp"] : ["ArrowLeft"];
    const nextKeys = orientation === "vertical" ? ["ArrowDown"] : ["ArrowRight"];

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activate(index, false));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (previousKeys.includes(event.key)) nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (nextKeys.includes(event.key)) nextIndex = (index + 1) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;

        event.preventDefault();
        event.stopPropagation();
        activate(nextIndex, true);
      });
    });
  }

  function initProcessResearch() {
    const root = $("[data-research-workbench]");
    if (!root) return;
    const tabs = $$("[data-research-tab]", root);
    const panels = $$("[data-research-panel]", root);
    const sheets = $$("[data-research-sheet]", root);
    if (!tabs.length) return;

    function activate(index, moveFocus) {
      const key = tabs[index].dataset.researchTab;
      tabs.forEach((tab, tabIndex) => {
        const active = tabIndex === index;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        const active = panel.dataset.researchPanel === key;
        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });
      sheets.forEach((sheet) => {
        sheet.hidden = sheet.dataset.researchSheet !== key;
      });
      root.dataset.activeResearch = key;
      if (moveFocus) tabs[index].focus();
    }

    activateTabList(tabs, activate, "vertical");
    activate(0, false);
  }

  function initProcessStructure() {
    const root = $("[data-process-structure]");
    if (!root) return;
    const tabs = $$("[data-structure-branch]", root);
    const title = $("#structureBranchTitle", root);
    const kicker = $("#structureBranchKicker", root);
    const signal = $("#structureBranchSignal", root);
    const meta = $("#structureBranchMeta", root);
    const counter = $("#structureBranchCounter", root);
    const bar = $("#structureBranchBar", root);
    const list = $("#structureNodeList", root);
    if (!tabs.length || !title || !signal || !list) return;

    const branches = [
      {
        key: "warm",
        name: "温厚",
        color: "#855635",
        existing: 5,
        pending: 0,
        signal: "粗粝、手作与暖土色，先由触感留下印象。",
        nodes: ["浮游山影浅褐杯", "棕褐方形器皿组", "留坯抱石杯", "留坯月窝杯", "折纸船咖啡杯"]
      },
      {
        key: "plain",
        name: "清简",
        color: "#2f756f",
        existing: 1,
        pending: 1,
        signal: "留白、轻透与单色，让器形自己说话。",
        nodes: ["白瓷叶形把手杯", "绿釉碗"]
      },
      {
        key: "ornate",
        name: "华贵",
        color: "#835f24",
        existing: 2,
        pending: 0,
        signal: "花卉、蓝白与密集纹样，把装饰推到前景。",
        nodes: ["黄地花卉杯", "蓝花瓷盘"]
      },
      {
        key: "ordered",
        name: "峻整",
        color: "#4f5f75",
        existing: 3,
        pending: 0,
        signal: "折面、成套秩序与黑陶轮廓，形成硬朗的几何感。",
        nodes: ["黑陶折面壶", "留坯三杯组图（折山杯）", "冰山茶具"]
      },
      {
        key: "newform",
        name: "新构",
        color: "#2d61b4",
        existing: 7,
        pending: 0,
        signal: "结构重组、曲面变形与参数化，把陶瓷带离惯常器形。",
        nodes: [
          "灰白镂空把手杯",
          "无杯底把杯",
          "捏形分茶器",
          "海芋花形高脚器",
          "参数化白瓷花器",
          "光感温变陶瓷壁饰",
          "佛龛电路陶瓷装置"
        ]
      },
      {
        key: "daily",
        name: "日常生活",
        color: "#266b88",
        existing: 1,
        pending: 3,
        signal: "餐具、柜钮与墙砖，进入最熟悉的日常动作。",
        nodes: ["白瓷餐盘", "炻器烤盘", "白瓷柜钮", "亮面墙砖"]
      },
      {
        key: "industry",
        name: "高科技生产",
        color: "#28558d",
        existing: 0,
        pending: 4,
        signal: "半导体与精密仪器部件，把陶瓷推到看不见的生产现场。",
        nodes: ["静电吸盘", "晶圆搬运臂", "陶瓷杆测针", "低膨胀反射镜"]
      }
    ];

    function activate(index, moveFocus) {
      const branch = branches[index];
      if (!branch) return;
      tabs.forEach((tab, tabIndex) => {
        const active = tabIndex === index;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
      });
      root.dataset.activeBranch = branch.key;
      root.style.setProperty("--branch-color", branch.color);
      if (kicker) kicker.textContent = `主枝 ${pad2(index + 1)} · ${branch.name}`;
      title.textContent = branch.name;
      signal.textContent = branch.signal;
      if (meta) {
        meta.innerHTML = `<span>首轮已有 <b>${branch.existing}</b></span><span>终稿补入 <b>${branch.pending}</b></span>`;
      }
      if (counter) counter.textContent = `${pad2(branch.nodes.length)} / 27 个叶点`;
      if (bar) bar.style.width = `${(branch.nodes.length / 27) * 100}%`;
      list.innerHTML = branch.nodes
        .map(
          (node, nodeIndex) =>
            `<li style="--node-index:${nodeIndex}"><span>${pad2(nodeIndex + 1)}</span><strong>${escapeHTML(node)}</strong></li>`
        )
        .join("");
      if (moveFocus) tabs[index].focus();
    }

    activateTabList(tabs, activate, "vertical");
    activate(0, false);
  }

  function initProcessCalibration() {
    const root = $("[data-process-calibration]");
    if (!root) return;
    const tabs = $$("[data-cal-tab]", root);
    const panels = $$("[data-cal-panel]", root);
    if (!tabs.length) return;

    function activate(index, moveFocus) {
      const key = tabs[index].dataset.calTab;
      tabs.forEach((tab, tabIndex) => {
        const active = tabIndex === index;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel) => {
        const active = panel.dataset.calPanel === key;
        panel.classList.toggle("is-active", active);
        panel.hidden = !active;
      });
      root.dataset.activeCalibration = key;
      if (moveFocus) tabs[index].focus();
    }

    activateTabList(tabs, activate, "vertical");
    activate(0, false);
  }

  function initProcessCompare() {
    const stage = $("[data-process-compare]");
    const range = $("#visualCompare");
    const output = $("#compareOutput");
    if (!stage || !range) return;

    function sync() {
      const value = clamp(Math.round(Number(range.value) || 0), 0, 100);
      stage.style.setProperty("--compare-pos", `${value}%`);
      range.style.setProperty("--compare-pos", `${value}%`);
      range.setAttribute("aria-valuetext", `暖金初稿 ${value}%，蓝底终稿 ${100 - value}%`);
      if (output) output.textContent = `暖稿 ${value}% · 蓝稿 ${100 - value}%`;
    }

    range.addEventListener("input", sync);
    sync();
  }

  function initTreePanel() {
    const nodes = $$(".tree-node[data-tree-node]");
    const panel = $("#treePanel");
    if (!nodes.length || !panel) return;
    const layout = $("#treeLayout") || nodes[0].closest(".tree-layout");
    const kicker = $("#treePanelKicker");
    const copy = $("#treePanelCopy");
    const keywords = $("#treePanelKeywords");
    const link = $("#treePanelLink");
    const linkText = $("#treePanelLinkText");
    const dimensionById = new Map((DATA.dimensions || []).map((item) => [item.id, item]));
    const caseById = new Map((DATA.cases || []).map((item) => [item.id, item]));

    const overview = {
      label: "陶瓷万象应用图",
      kicker: "五维 × 两条应用枝",
      copy: "以肌理、素面、彩饰、几何、新构五条感知枝脉，加上生活日用与精密制造两条应用枝，串起 27 件器物与部件。把鼠标移到任一器物或部件上，可逐件查看它在主图中的位置与出处。",
      keywords: ["五维观察", "两条应用枝", "27 件"],
      href: "atlas.html",
      linkText: "进入完整图鉴"
    };

    const products = {
      "product-bowl": {
        label: "绿釉碗",
        kicker: "应用图器物 · 绿釉碗",
        copy: "绿釉碗位于「彩饰」枝，对应彩釉光泽一节。连续绿釉把视线引向碗的弧面与口沿，在主图中作为单色釉彩的例子。",
        keywords: ["绿釉", "碗", "彩釉光泽"],
        query: "釉",
        linkText: "在图鉴中看釉色案例"
      },
      "product-flora": {
        label: "黄地花卉杯",
        kicker: "应用图器物 · 黄地花卉杯",
        copy: "黄地花卉杯位于「彩饰」枝的密集纹样一节。黄色地色承托连续花卉纹样，和相邻的素面、留白路径形成对照。",
        keywords: ["黄地", "花卉纹", "密集纹样"],
        query: "花卉",
        linkText: "在图鉴中看花卉纹饰"
      },
      "product-lace": {
        label: "蓝花瓷盘",
        kicker: "应用图器物 · 蓝花瓷盘",
        copy: "蓝花瓷盘位于「彩饰」枝。蓝色花卉纹样沿盘面展开，用来呈现纹饰密度与色彩在盘面上的组织方式。",
        keywords: ["蓝花", "瓷盘", "密集纹样"],
        query: "青花",
        linkText: "在图鉴中看青花纹样"
      },
      "product-plate": {
        label: "白瓷餐盘",
        kicker: "应用图器物 · 白瓷餐盘",
        copy: "白瓷餐盘位于「生活日用」枝的饮食器具一节。素白盘面把装饰降到很低，以器形、光洁表面和日常盛放关系进入主图。",
        keywords: ["白瓷", "餐盘", "饮食器具"],
        query: "白瓷",
        linkText: "在图鉴中看白瓷器物"
      },
      "product-pie": {
        label: "炻器烤盘",
        kicker: "应用图器物 · 炻器烤盘",
        copy: "炻器烤盘位于「生活日用」枝的饮食器具一节。深色盘体与厚实边缘强调烘烤与承托的用途，让陶瓷从陈设回到厨房场景。",
        keywords: ["炻器", "烤盘", "厨房日用"],
        query: "陶",
        linkText: "在图鉴中看陶器案例"
      },
      "product-knob": {
        label: "白瓷柜钮",
        kicker: "应用图器物 · 白瓷柜钮",
        copy: "白瓷柜钮位于「生活日用」枝的家居制品一节。它把陶瓷缩小到握持与开合的家具细节中，显示日用陶瓷不只承担盛装。",
        keywords: ["白瓷", "柜钮", "家居制品"],
        query: "白瓷",
        linkText: "在图鉴中看白瓷器物"
      },
      "product-tile": {
        label: "亮面墙砖",
        kicker: "应用图器物 · 亮面墙砖",
        copy: "亮面墙砖位于「生活日用」枝的家居制品一节。它以可反光的釉面进入墙面，连接了前面的饰面触感研究与展厅观察。",
        keywords: ["墙砖", "亮面", "家居制品"],
        query: "表面",
        linkText: "在图鉴中看表面案例"
      },
      "product-esc": {
        label: "静电吸盘",
        kicker: "应用图器物 · 静电吸盘",
        copy: "静电吸盘位于「精密制造」枝的半导体制造一节。它从日常器皿转向制造设备中的功能部件，体现陶瓷在耐磨、绝缘等工程场景中的应用。",
        keywords: ["静电吸盘", "半导体制造", "功能部件"],
        query: "功能",
        linkText: "在图鉴中看功能陶瓷"
      },
      "product-arm": {
        label: "晶圆搬运臂",
        kicker: "应用图器物 · 晶圆搬运臂",
        copy: "晶圆搬运臂位于「精密制造」枝的半导体制造一节。它与静电吸盘并列，指向陶瓷部件在晶圆搬运环节中的工程角色。",
        keywords: ["晶圆搬运臂", "半导体制造", "工程结构"],
        query: "结构",
        linkText: "在图鉴中看结构案例"
      },
      "product-probe": {
        label: "陶瓷杆测针",
        kicker: "应用图器物 · 陶瓷杆测针",
        copy: "陶瓷杆测针位于「精密制造」枝的精密仪器一节。细长杆状轮廓对应测量场景，和相邻的低膨胀反射镜共同构成仪器部件组。",
        keywords: ["陶瓷杆测针", "精密仪器", "测量部件"],
        query: "功能",
        linkText: "在图鉴中看功能陶瓷"
      },
      "product-mirror": {
        label: "低膨胀反射镜",
        kicker: "应用图器物 · 低膨胀反射镜",
        copy: "低膨胀反射镜位于「精密制造」枝的精密仪器一节。圆盘式部件与测针相邻，把观察尺度从器物外观推进到稳定、精密的材料性能。",
        keywords: ["低膨胀反射镜", "精密仪器", "稳定性能"],
        query: "功能",
        linkText: "在图鉴中看功能陶瓷"
      }
    };

    function contentFor(key) {
      if (!key) return overview;
      if (products[key]) {
        const product = products[key];
        return {
          ...product,
          href: `atlas.html?q=${encodeURIComponent(product.query)}`
        };
      }
      const match = /^photo-(.+)$/.exec(key);
      if (!match) return overview;
      const caseId = match[1].replace(/-.*$/, "");
      const item = caseById.get(caseId);
      if (!item) return overview;
      const dimension = dimensionById.get(item.dim);
      return {
        label: item.title,
        kicker: `器物案例 ${item.id} · ${dimension ? dimension.name : item.dim} / ${item.branch}`,
        copy: item.blurb,
        keywords: item.tags || [],
        href: `case.html?id=${encodeURIComponent(item.id)}`,
        linkText: `查看「${item.title}」`
      };
    }

    function select(key) {
      const content = contentFor(key);
      const activeKey = content === overview ? "" : key;
      kicker.textContent = content.kicker;
      copy.textContent = content.copy;
      keywords.innerHTML = content.keywords.map((keyword) => `<span>${escapeHTML(keyword)}</span>`).join("");
      link.href = content.href;
      if (linkText) linkText.textContent = content.linkText;
      panel.dataset.activeTree = activeKey || "overview";
      panel.setAttribute("aria-label", `${content.label}说明`);
    }

    let guideSvg = null;
    let guidePath = null;
    let guideDot = null;
    let activeTreeKey = "";

    function ensureGuide() {
      if (guideSvg || !layout) return;
      const svgNS = "http://www.w3.org/2000/svg";
      guideSvg = document.createElementNS(svgNS, "svg");
      guideSvg.setAttribute("class", "tree-guide");
      guideSvg.setAttribute("aria-hidden", "true");
      guideSvg.setAttribute("focusable", "false");
      guidePath = document.createElementNS(svgNS, "path");
      guidePath.setAttribute("class", "tree-guide-line");
      guideDot = document.createElementNS(svgNS, "circle");
      guideDot.setAttribute("class", "tree-guide-dot");
      guideDot.setAttribute("r", "3.5");
      guideSvg.append(guidePath, guideDot);
      layout.append(guideSvg);
    }

    function syncTreeGuide(key = activeTreeKey) {
      activeTreeKey = key || "";
      ensureGuide();
      if (!guideSvg || !layout || !activeTreeKey) {
        if (guideSvg) guideSvg.classList.remove("is-visible");
        return;
      }
      const node = nodes.find((entry) => entry.dataset.treeNode === activeTreeKey);
      if (!node) {
        guideSvg.classList.remove("is-visible");
        return;
      }
      const layoutRect = layout.getBoundingClientRect();
      const nodeRect = node.getBoundingClientRect();
      const panelRect = panel.getBoundingClientRect();
      if (!layoutRect.width || !layoutRect.height || !nodeRect.width || !panelRect.width) {
        guideSvg.classList.remove("is-visible");
        return;
      }
      guideSvg.setAttribute("viewBox", `0 0 ${layoutRect.width.toFixed(2)} ${layoutRect.height.toFixed(2)}`);

      let x1 = nodeRect.right - layoutRect.left - 2;
      let y1 = nodeRect.top + nodeRect.height * 0.5 - layoutRect.top;
      let x2 = panelRect.left - layoutRect.left + 1;
      let y2 = clamp(y1, panelRect.top - layoutRect.top + 42, panelRect.bottom - layoutRect.top - 42);
      let pathData = "";

      if (x2 > x1 + 18) {
        const bend = Math.max(24, (x2 - x1) * 0.48);
        pathData = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${(x1 + bend).toFixed(2)} ${y1.toFixed(2)}, ${(x2 - bend).toFixed(2)} ${y2.toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      } else {
        x1 = nodeRect.left + nodeRect.width * 0.5 - layoutRect.left;
        y1 = nodeRect.bottom - layoutRect.top - 2;
        x2 = clamp(x1, panelRect.left - layoutRect.left + 24, panelRect.right - layoutRect.left - 24);
        y2 = panelRect.top - layoutRect.top + 1;
        const bend = Math.max(20, (y2 - y1) * 0.48);
        pathData = `M ${x1.toFixed(2)} ${y1.toFixed(2)} C ${x1.toFixed(2)} ${(y1 + bend).toFixed(2)}, ${x2.toFixed(2)} ${(y2 - bend).toFixed(2)}, ${x2.toFixed(2)} ${y2.toFixed(2)}`;
      }

      guidePath.setAttribute("d", pathData);
      guideDot.setAttribute("cx", x2.toFixed(2));
      guideDot.setAttribute("cy", y2.toFixed(2));
      const length = guidePath.getTotalLength();
      guidePath.style.setProperty("--guide-length", `${length.toFixed(2)}px`);
      guideSvg.classList.add("is-visible");
      guidePath.classList.remove("is-drawing");
      void guidePath.getBoundingClientRect();
      guidePath.classList.add("is-drawing");
    }

    const controller = createPreviewController({
      host: layout || nodes[0].parentElement,
      items: nodes,
      getKey: (node) => node.dataset.treeNode,
      baseKey: "",
      onChange(active) {
        select(active);
        syncTreeGuide(active);
      },
      getTooltip(node) {
        const content = contentFor(node.dataset.treeNode);
        return {
          eyebrow: content.kicker,
          title: content.label,
          meta: content.keywords.join(" · "),
          note: "点击锁定 · 再点、点空白或 Esc 复位"
        };
      }
    });

    if (layout) {
      window.addEventListener("resize", () => syncTreeGuide());
      if ("ResizeObserver" in window) {
        const guideObserver = new ResizeObserver(() => syncTreeGuide());
        guideObserver.observe(layout);
        guideObserver.observe(panel);
      }
    }
    window.addEventListener("ceramic:storychange", () => {
      if (controller) controller.clear("storychange");
    });
    requestAnimationFrame(() => syncTreeGuide());
  }

  function initStylePlate() {
    const hotspots = $$(".bubble-hotspot[data-style-key]");
    const readout = $("#styleReadout");
    if (!hotspots.length || !readout) return;
    const figure = hotspots[0].closest(".style-figure");
    const frame = hotspots[0].closest(".plate-frame");
    const styles = DATA.studies.style || [];
    const notes = [
      "最高报告值，在五项并列描述中最为突出。",
      "第二项报告值，与简约、留白和低装饰的视觉取向相呼应。",
      "第三项报告值，传统符号与文化记忆仍构成可见的吸引力。",
      "自然意象提供另一条偏好线索，更适合结合具体器物语境阅读。",
      "低频开放项，保留 3.57% 的原始报告值，不把它放大为独立趋势。"
    ];
    const value = $("#styleValue");
    const name = $("#styleName");
    const note = $("#styleNote");
    let selected = -1;
    let displayedValue = styles[0]?.value || 0;
    let countFrame = 0;
    let swapTimer = 0;
    let tiltFrame = 0;
    let pendingPoint = null;
    const rippleTimers = new WeakMap();

    function syncLensGeometry() {
      if (!frame) return;
      const frameStyle = window.getComputedStyle(frame);
      const frameWidth = parseFloat(frameStyle.width);
      const frameHeight = parseFloat(frameStyle.height);
      if (!frameWidth || !frameHeight) return;
      hotspots.forEach((hotspot) => {
        const x = (parseFloat(hotspot.style.getPropertyValue("--x")) || 0) / 100;
        const y = (parseFloat(hotspot.style.getPropertyValue("--y")) || 0) / 100;
        const width = (parseFloat(hotspot.style.getPropertyValue("--w")) || 0) / 100;
        const height = (parseFloat(hotspot.style.getPropertyValue("--h")) || 0) / 100;
        const buttonWidth = frameWidth * width;
        const buttonHeight = frameHeight * height;
        hotspot.style.setProperty("--lens-w", `${frameWidth.toFixed(2)}px`);
        hotspot.style.setProperty("--lens-h", `${frameHeight.toFixed(2)}px`);
        hotspot.style.setProperty("--lens-x", `${(buttonWidth / 2 - x * frameWidth).toFixed(2)}px`);
        hotspot.style.setProperty("--lens-y", `${(buttonHeight / 2 - y * frameHeight).toFixed(2)}px`);
      });
    }

    function pulse(hotspot) {
      if (reducedMotion.matches) return;
      hotspot.classList.remove("is-rippling");
      void hotspot.offsetWidth;
      hotspot.classList.add("is-rippling");
      window.clearTimeout(rippleTimers.get(hotspot));
      rippleTimers.set(
        hotspot,
        window.setTimeout(() => hotspot.classList.remove("is-rippling"), 820)
      );
    }

    function setDisplayedValue(nextValue, exact = false) {
      displayedValue = nextValue;
      value.textContent = `${(exact ? nextValue : displayedValue).toFixed(2)}%`;
    }

    function animateValue(fromValue, toValue) {
      if (countFrame) window.cancelAnimationFrame(countFrame);
      countFrame = 0;
      if (reducedMotion.matches || Math.abs(fromValue - toValue) < 0.005) {
        setDisplayedValue(toValue, true);
        return;
      }
      const startedAt = performance.now();
      const duration = 360;
      const tick = (now) => {
        const progress = clamp((now - startedAt) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayedValue(fromValue + (toValue - fromValue) * eased);
        if (progress < 1) {
          countFrame = window.requestAnimationFrame(tick);
        } else {
          countFrame = 0;
          setDisplayedValue(toValue, true);
        }
      };
      countFrame = window.requestAnimationFrame(tick);
    }

    function markReadoutSwap() {
      window.clearTimeout(swapTimer);
      readout.classList.remove("is-updating");
      void readout.offsetWidth;
      readout.classList.add("is-updating");
      swapTimer = window.setTimeout(() => readout.classList.remove("is-updating"), 460);
    }

    function select(index, options = {}) {
      const item = styles[index];
      if (!item) return;
      const previous = selected;
      if (previous === index) return;
      const shouldAnimate = options.animate !== false && previous >= 0 && previous !== index;
      selected = index;
      hotspots.forEach((hotspot) => {
        const active = Number(hotspot.dataset.styleKey) === index;
        hotspot.classList.toggle("is-active", active);
        hotspot.setAttribute("aria-pressed", active ? "true" : "false");
      });
      name.textContent = item.label;
      note.textContent = notes[index] || "保留海报原始报告值。";
      readout.dataset.selected = String(index);
      readout.style.setProperty("--selected-color", item.color);
      if (shouldAnimate) {
        animateValue(displayedValue, item.value);
        markReadoutSwap();
      } else {
        if (countFrame) window.cancelAnimationFrame(countFrame);
        countFrame = 0;
        setDisplayedValue(item.value, true);
      }
    }

    function trackGlint(hotspot, event) {
      const rect = hotspot.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const glintX = clamp(((event.clientX - rect.left) / rect.width) * 100, 10, 90);
      const glintY = clamp(((event.clientY - rect.top) / rect.height) * 100, 10, 90);
      hotspot.style.setProperty("--glint-x", `${glintX.toFixed(1)}%`);
      hotspot.style.setProperty("--glint-y", `${glintY.toFixed(1)}%`);
    }

    function applyTilt() {
      tiltFrame = 0;
      if (!figure || !frame || !pendingPoint) return;
      const rect = figure.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = clamp(((pendingPoint.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      const ny = clamp(((pendingPoint.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      frame.style.setProperty("--tilt-y", `${(nx * 1.15).toFixed(3)}deg`);
      frame.style.setProperty("--tilt-x", `${(-ny * 0.85).toFixed(3)}deg`);
      frame.style.setProperty("--spot-x", `${((nx + 1) * 50).toFixed(2)}%`);
      frame.style.setProperty("--spot-y", `${((ny + 1) * 50).toFixed(2)}%`);
    }

    function resetTilt() {
      if (tiltFrame) window.cancelAnimationFrame(tiltFrame);
      tiltFrame = 0;
      pendingPoint = null;
      if (!figure || !frame) return;
      figure.classList.remove("is-tilting");
      frame.style.setProperty("--tilt-x", "0deg");
      frame.style.setProperty("--tilt-y", "0deg");
      frame.style.setProperty("--spot-x", "50%");
      frame.style.setProperty("--spot-y", "42%");
    }

    hotspots.forEach((hotspot) => {
      const index = Number(hotspot.dataset.styleKey);
      hotspot.setAttribute("aria-pressed", index === 0 ? "true" : "false");
      hotspot.addEventListener("pointermove", (event) => trackGlint(hotspot, event));
    });

    createPreviewController({
      host: frame || figure,
      items: hotspots,
      getKey: (hotspot) => hotspot.dataset.styleKey,
      baseKey: "0",
      onChange(active, meta) {
        const index = Number(active);
        if (!Number.isFinite(index) || !styles[index]) return;
        select(index, { animate: meta.source !== "init" && meta.source !== "escape" });
        if (meta.source === "preview" || meta.source === "lock" || meta.source === "keyboard") {
          pulse(hotspots[index]);
          const item = styles[index];
          if (frame) {
            frame.style.setProperty("--focus-color", item.color);
          }
        }
      },
      getTooltip(hotspot) {
        const index = Number(hotspot.dataset.styleKey);
        const item = styles[index];
        if (!item) return null;
        return {
          eyebrow: `风格偏好 · ${pad2(index + 1)} / 05`,
          title: `${item.label} ${item.value.toFixed(2)}%`,
          meta: notes[index] || "保留海报原始报告值。",
          note: "点击锁定 · 再点、点空白或 Esc 复位"
        };
      }
    });

    if (figure && frame) {
      figure.addEventListener("pointermove", (event) => {
        if (reducedMotion.matches || event.pointerType === "touch") return;
        pendingPoint = { clientX: event.clientX, clientY: event.clientY };
        figure.classList.add("is-tilting");
        if (!tiltFrame) tiltFrame = window.requestAnimationFrame(applyTilt);
      });
      figure.addEventListener("pointerleave", resetTilt);
      figure.addEventListener("pointercancel", resetTilt);
    }

    syncLensGeometry();
    window.requestAnimationFrame(syncLensGeometry);
    window.addEventListener("load", syncLensGeometry, { once: true });
    if ("ResizeObserver" in window && frame) {
      const lensObserver = new ResizeObserver(syncLensGeometry);
      lensObserver.observe(frame);
    } else {
      window.addEventListener("resize", syncLensGeometry);
    }
    if (typeof reducedMotion.addEventListener === "function") {
      reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) resetTilt();
      });
    }
    if (selected < 0) select(0);
  }

  function initScorePlate() {
    const hotspots = $$(".row-hotspot[data-score-key]");
    if (!hotspots.length) return;
    const figure = hotspots[0].closest(".score-figure") || hotspots[0].parentElement;
    const scores = DATA.studies.scores || {};
    const dimensionLabel = $("#scoreDimension");
    const valuesHost = $("#scoreValues");
    const hint = $("#scoreHint");
    const readout = $("#scoreReadout");

    function select(key) {
      const item = scores[key];
      if (!item) return;
      dimensionLabel.textContent = item.title;
      const numeric = item.rows.map((row) => row.value);
      const diff = Math.max(...numeric) - Math.min(...numeric);
      valuesHost.innerHTML = item.rows
        .map(
          (row) => `
            <span class="score-value-chip">
              ${escapeHTML(row.label)}
              <strong>${row.value.toFixed(3)}</strong>
            </span>`
        )
        .join("") + `<span class="score-value-chip is-diff">分差 <strong>${diff.toFixed(3)}</strong></span>`;
      hint.textContent = `${item.hint}。`;
      readout.dataset.selected = key;
    }

    hotspots.forEach((hotspot) => hotspot.setAttribute("aria-pressed", "false"));

    const controller = createPreviewController({
      host: figure,
      items: hotspots,
      getKey: (hotspot) => hotspot.dataset.scoreKey,
      baseKey: "lightness",
      onChange(active) {
        select(active);
      },
      getTooltip(hotspot) {
        const key = hotspot.dataset.scoreKey;
        const item = scores[key];
        if (!item) return null;
        const numeric = item.rows.map((row) => row.value);
        const diff = Math.max(...numeric) - Math.min(...numeric);
        return {
          eyebrow: "瓷砖外观评分 · 20 名本科生",
          title: item.title,
          meta: `${item.rows.map((row) => `${row.label} ${row.value.toFixed(3)}`).join(" · ")} · 分差 ${diff.toFixed(3)}`,
          note: "点击锁定 · 再点、点空白或 Esc 复位"
        };
      }
    });
    window.addEventListener("ceramic:storychange", () => {
      if (controller) controller.clear("storychange");
    });
  }

  function initSurfacePlates(lightbox) {
    const modal = $("#surfacePlateModal");
    if (!modal) return;

    const modalImage = $("#plateModalImage");
    const modalRing = $("#plateModalRing");
    const modalBar = $("#plateModalBar");
    const modalFigure = $("#plateModalFigure");
    const modalEyebrow = $("#plateModalEyebrow");
    const modalTitle = $("#plateModalTitle");
    const modalMeta = $("#plateModalMeta");
    const modalFacts = $("#plateModalFacts");
    const modalHeading = $("#plateModalHeading");
    const modalCopy = $("#plateModalCopy");
    const modalSource = $("#plateModalSource");
    const modalTags = $("#plateModalTags");
    const modalPosition = $("#plateModalPosition");
    const modalPrev = $("#plateModalPrev");
    const modalNext = $("#plateModalNext");
    const modalClose = $("[data-plate-close].modal-close", modal);

    let activeGroup = null;
    let activeKey = "";
    let returnFocus = null;

    const matrixColumns = ["无釉", "透明亮釉", "青釉", "青花"];
    const matrixRows = ["素面", "刻花", "印花", "刷浆"];
    const matrixTitles = [
      "胎体本貌", "亮釉素面", "青釉素面", "青花素面",
      "无釉刻花", "亮釉刻花", "青釉刻花", "青花刻花",
      "无釉印花", "亮釉印花", "青釉印花", "青花印花",
      "无釉刷浆", "亮釉刷浆", "青釉刷浆", "青花刷浆"
    ];
    const matrixCopies = [
      "无釉素面保留胎体颗粒与本色，是观察后续釉色和纹饰变化之前最基础的参照。",
      "透明亮釉覆盖在平整胎面，釉层本身成为主角；柔和高光显出表面的平滑与通透。",
      "青釉在素面上形成均匀的青绿色釉层，细密开片与柔和反光共同显露釉面肌理。",
      "素面青花以钴蓝花卉铺满画面，变化主要来自笔意、深浅与构图，而非胎面的起伏。",
      "无釉刻花让刻线直接暴露在胎体上，连续弧线在粗糙颗粒中形成明暗起伏。",
      "透明釉填入刻花沟槽，亮面高光顺着波浪形起伏移动，让线条更深、更有触感。",
      "青釉附着在刻花表面，釉层在凸起处变浅、凹处聚色，弧线因此更显立体。",
      "流动刻纹与钴蓝纹样叠加，蓝白色带沿起伏折叠，把起伏和彩绘两种视觉节奏合在一起。",
      "模具在胎面压出放射状花瓣，花蕊与瓣脉不依赖色彩，只靠浮雕阴影被看见。",
      "透明釉覆盖压印花纹，每个凸起都接住高光，白色浮雕因此显得更圆润。",
      "青釉沿花瓣的凹凸聚散，凹处颜色更深，中心密集花蕊在绿色釉层下更加清晰。",
      "青花纹样贴合花瓣与花蕊的浮雕结构，钴蓝在凹处积聚，让平面彩绘同时拥有立体起伏。",
      "无釉表面留下斜向刷痕与胎体颗粒，涂层边缘和方向感清楚可见。",
      "透明釉罩住刷浆纹路，斜向笔触被高光轻轻托起，显得克制而细腻。",
      "青釉与斜向刷痕叠加，釉色在条纹间深浅交替，形成方向鲜明的绿色肌理。",
      "钴蓝随刷浆方向拖出斜向色带，快速移动的笔触与白底形成强烈对比。"
    ];
    const matrixItems = matrixCopies.map((copy, index) => {
      const row = Math.floor(index / 4);
      const column = index % 4;
      const number = index + 1;
      return {
        id: `matrix-${pad2(number)}`,
        title: matrixTitles[index],
        kicker: `${matrixColumns[column]} · ${matrixRows[row]}`,
        copy,
        tags: [matrixColumns[column], matrixRows[row]],
        facts: [
          ["釉色", matrixColumns[column]],
          ["工艺", matrixRows[row]],
          ["矩阵位置", `${pad2(number)} / 16`]
        ],
        image: `assets/poster-final/surface/details/matrix-${pad2(number)}.webp`,
        alt: `百工成纹原图局部：${matrixColumns[column]}${matrixRows[row]}`
      };
    });

    const craftStages = [
      {
        id: "stage-01",
        title: "胚体成形",
        kicker: "一器千层 · 阶段 01",
        copy: "瓶身从泥料与模具的初步成形开始。海报把刻花、印花、激光雕刻与喷砂放在同一阶段的两侧：左侧偏向手工压印与纹样落实，右侧转向激光与颗粒喷射形成的精密肌理。",
        tags: ["胚体成形", "刻花 · 印花", "激光雕刻 · 喷砂"],
        facts: [["阶段", "01 / 04"], ["工艺节点", "4 项"], ["加工路径", "手工 / 精密"]],
        image: "assets/poster-final/surface/details/craft-stage-01.webp",
        alt: "一器千层原图局部：胚体成形阶段 01",
        x: 71.07,
        y: 13.94
      },
      {
        id: "stage-02",
        title: "覆层工艺",
        kicker: "一器千层 · 阶段 02",
        copy: "覆层决定釉料或薄膜如何附着到坯体表面。左侧浸釉与浇釉依靠釉浆包裹器身，右侧自动喷釉与 PVD 镀膜则把覆层控制推进到喷涂与真空镀膜层面。",
        tags: ["覆层工艺", "浸釉 · 浇釉", "自动喷釉 · PVD"],
        facts: [["阶段", "02 / 04"], ["工艺节点", "4 项"], ["加工路径", "手工 / 自动"]],
        image: "assets/poster-final/surface/details/craft-stage-02.webp",
        alt: "一器千层原图局部：覆层工艺阶段 02",
        x: 82.78,
        y: 36.34
      },
      {
        id: "stage-03",
        title: "纹样装饰",
        kicker: "一器千层 · 阶段 03",
        copy: "纹样装饰把色彩与图案落实到釉面。青花、粉彩代表两类手绘传统，数码喷墨与丝网印刷则对应可复制的现代图像转移方式。",
        tags: ["纹样装饰", "青花 · 粉彩", "数码喷墨 · 丝印"],
        facts: [["阶段", "03 / 04"], ["工艺节点", "4 项"], ["加工路径", "手绘 / 复制"]],
        image: "assets/poster-final/surface/details/craft-stage-03.webp",
        alt: "一器千层原图局部：纹样装饰阶段 03",
        x: 82.97,
        y: 60.02
      },
      {
        id: "stage-04",
        title: "表面精整",
        kicker: "一器千层 · 阶段 04",
        copy: "表面精整处理成器最后的触感与光泽。左侧手工打磨、磨光保留逐处修整的手工判断，右侧金刚石磨削与机械抛光以磨料与设备获得更稳定的平整度和反射效果。",
        tags: ["表面精整", "手工打磨 · 磨光", "磨削 · 机械抛光"],
        facts: [["阶段", "04 / 04"], ["工艺节点", "4 项"], ["加工路径", "手工 / 机械"]],
        image: "assets/poster-final/surface/details/craft-stage-04.webp",
        alt: "一器千层原图局部：表面精整阶段 04",
        x: 73.45,
        y: 79.74
      }
    ];

    const craftIcons = [
      ["engrave", "刻花", "在坯体表面刻出线条与凹凸，让纹样同时成为可触摸的肌理。它位于第一阶段瓶身左侧，与印花并列。", ["胚体成形", "手工线条", "物理肌理"], 62.57, 12.09],
      ["stamp", "印花", "用模具在胎面压出起伏纹样。和刻花的线性划刻相比，印花更强调由模具重复压印形成的浮雕结构。", ["胚体成形", "模具压印", "浮雕纹样"], 62.57, 16.41],
      ["laser", "激光雕刻", "以受控激光在表面刻蚀纹路，位于第一阶段右侧，与喷砂一起代表现代精密加工路径。", ["胚体成形", "精密加工", "激光刻蚀"], 79.95, 12.09],
      ["sandblast", "喷砂", "高速颗粒冲击表面，形成均匀的漫反射与颗粒触感，与激光雕刻同在胚体成形阶段右侧。", ["胚体成形", "精密加工", "颗粒触感"], 79.95, 16.41],
      ["dip", "浸釉", "把坯体浸入釉浆，让釉层沿器身均匀附着。海报把浸釉放在第二阶段左侧的手工覆层组。", ["覆层工艺", "釉浆包覆", "手工路径"], 73.98, 34.89],
      ["pour", "浇釉", "将釉浆浇淋在坯体表面，形成连续釉层；与浸釉并列，代表以液态釉浆包覆器身的做法。", ["覆层工艺", "釉浆包覆", "手工路径"], 73.98, 39.49],
      ["spray", "自动喷釉", "以喷枪或自动化设备把釉浆雾化后附着到表面，位于覆层工艺右侧，和手工浸、浇釉形成路径对照。", ["覆层工艺", "喷雾附着", "自动设备"], 92.27, 34.89],
      ["pvd", "PVD 镀膜", "物理气相沉积在表面形成薄膜，属于海报中更偏精密制造的覆层方式，与自动喷釉并列。", ["覆层工艺", "真空镀膜", "精密制造"], 92.27, 39.49],
      ["blue-paint", "青花", "以钴料在釉下描绘纹样，烧成后呈蓝色。海报把它放在纹样装饰阶段左侧，与粉彩并列。", ["纹样装饰", "钴蓝纹样", "手绘路径"], 74.22, 58.22],
      ["famille", "粉彩", "粉彩以柔和的多色层次与丰富色阶见长，和青花同处纹样装饰的手工彩绘路径。", ["纹样装饰", "多色釉上彩", "手绘路径"], 74.22, 62.20],
      ["inkjet", "数码喷墨", "将数字图案以喷墨方式转移到陶瓷表面，位于纹样装饰右侧，与丝网印刷同属现代图像复制路径。", ["纹样装饰", "数字图案", "喷墨转移"], 92.33, 58.08],
      ["screen", "丝网印刷", "通过网版把图案转印至表面，适合重复性的平面纹样；在图中与数码喷墨并列。", ["纹样装饰", "网版转印", "重复纹样"], 92.33, 62.09],
      ["manual-polish", "手工打磨", "以手工方式修整表面细节，让触感与光洁度在局部得到控制，位于表面精整阶段左侧。", ["表面精整", "手工修整", "局部触感"], 65.05, 78.48],
      ["buff", "磨光", "对表面进行磨光处理，以降低粗糙感并提升光泽，与手工打磨构成表面精整的手工路径。", ["表面精整", "提升光泽", "手工路径"], 65.05, 82.40],
      ["diamond", "金刚石磨削", "利用金刚石磨料去除表面起伏，属于表面精整阶段的精密加工路径，与机械抛光并列。", ["表面精整", "精密加工", "磨料去除"], 82.97, 78.48],
      ["machine-polish", "机械抛光", "借助机械设备进行抛光，让表面获得更均匀的反射与平整度，是图中最靠右的表面精整方式。", ["表面精整", "机械加工", "均匀反射"], 82.97, 82.40]
    ].map(([id, title, copy, tags, x, y]) => ({
      id,
      kind: "icon",
      title,
      kicker: `一器千层 · ${title}`,
      copy,
      tags,
      facts: [["所在阶段", tags[0]], ["工艺名称", title]],
      image: `assets/poster-final/surface/details/craft-${id}.webp`,
      alt: `一器千层原图局部：${title}`,
      x,
      y
    }));
    const craftItems = craftStages.flatMap((stage, index) => [
      { ...stage, kind: "stage" },
      ...craftIcons.slice(index * 4, index * 4 + 4)
    ]);

    const glazeValues = [40.8, 25.4, 7.8, 6.5, 6.3, 13.2];
    const glazeColors = ["rgb(101,145,252)", "rgb(129,200,254)", "rgb(241,206,228)", "rgb(157,166,245)", "rgb(187,221,249)", "rgb(198,184,243)"];
    const glazeItems = [
      ["frit", "熔块", "熔块由原料熔融后急冷制成，是海报中占比最大的制釉原料。它位于圆环顶部起始位置，占 40.8%。", ["占比最高", "40.8%", "起始扇区"]],
      ["water", "水", "水占 25.4%，把熔块、长石等粉体带入可流动的釉浆状态，是第二大分组。", ["占比第二", "25.4%", "液态介质"]],
      ["feldspar", "长石", "长石在高温下参与熔融并帮助形成玻璃相，占比 7.8%。", ["高温熔融", "7.8%", "玻璃相"]],
      ["kaolin", "高岭土", "高岭土帮助釉浆悬浮并调节与坯体的结合，在图中占 6.5%。", ["釉浆悬浮", "6.5%", "坯釉结合"]],
      ["clay", "黏土", "黏土赋予釉浆可塑与悬浮性，占圆环 6.3%。", ["可塑性", "6.3%", "悬浮性"]],
      ["others", "其余十项", "除前五类外，原图还将其余十项合并为一个 13.2% 的紫色分组，避免细小份额让图例过密。", ["合并分组", "13.2%", "其余十项"]]
    ].map(([id, title, copy, tags], index) => ({
      id,
      title,
      kicker: "制釉原料构成",
      copy,
      tags,
      value: glazeValues[index],
      color: glazeColors[index],
      facts: [["占比", `${glazeValues[index].toFixed(1)}%`], ["图例序号", `${pad2(index + 1)} / 06`]],
      image: "assets/poster-final/surface/glaze-ring.webp",
      alt: `制釉原料构成原始圆环图，高亮${title}`
    }));

    const energyNotes = [
      "烧成为最高项，比第二位原料混合高 304.8 Wh/m²，占十项合计约 22.4%。",
      "原料混合位列第二，低于烧成 304.8 Wh/m²，占合计约 17.1%。",
      "压制成型与原料混合非常接近，仅低 28.7 Wh/m²，占约 16.6%。",
      "包装位列第四，高于喷雾干燥 17.2 Wh/m²，占约 11.8%。",
      "喷雾干燥略低于包装，二者相差 17.2 Wh/m²，占约 11.5%。",
      "定尺加工占约 9.9%，是前六项中占比接近或超过一成的最后一项。",
      "制釉耗电为 281.8 Wh/m²，占约 5.0%，明显低于前六项。",
      "施釉耗电 195.5 Wh/m²，占约 3.5%，与制釉同处较低区间。",
      "废物处理耗电 126.5 Wh/m²，占约 2.2%。",
      "熔块制备为最低项，仅 5.2 Wh/m²，在柱图中只露出贴近基线的一小段。"
    ];
    const energyData = [
      ["firing", "烧成", 1270.8, 22.4, 174],
      ["mixing", "原料混合", 966.0, 17.1, 267],
      ["pressing", "压制成型", 937.3, 16.6, 360],
      ["packaging", "包装", 667.0, 11.8, 453],
      ["drying", "喷雾干燥", 649.8, 11.5, 546],
      ["sizing", "定尺加工", 563.5, 9.9, 639],
      ["glaze-prep", "制釉", 281.8, 5.0, 732],
      ["glazing", "施釉", 195.5, 3.5, 825],
      ["waste", "废物处理", 126.5, 2.2, 918],
      ["frit-prep", "熔块制备", 5.2, 0.1, 1011]
    ].map(([id, title, value, share, x], index) => ({
      id,
      title,
      value,
      share,
      x,
      copy: energyNotes[index],
      kicker: `陶瓷工序耗电 · 第 ${index + 1} 项`,
      tags: [`第 ${index + 1} / 10`, `占合计 ${share.toFixed(1)}%`],
      facts: [
        ["耗电", `${value.toFixed(1)} Wh/m²`],
        ["十项占比", `${share.toFixed(1)}%`],
        ["排序", `${pad2(index + 1)} / 10`]
      ],
      image: "assets/poster-final/surface/energy-bars.webp",
      alt: `陶瓷工序耗电原始柱状图，高亮${title}`
    }));

    function ringSectorPath(startShare, share) {
      const cx = 505.5;
      const cy = 752.5;
      const outer = 419.5;
      const inner = 264;
      const full = Math.PI * 2;
      const start = -Math.PI / 2 + (startShare / 100) * full;
      const end = -Math.PI / 2 + ((startShare + share) / 100) * full;
      const point = (radius, angle) => `${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`;
      const large = share > 50 ? 1 : 0;
      return [
        `M ${point(outer, start)}`,
        `A ${outer} ${outer} 0 ${large} 1 ${point(outer, end)}`,
        `L ${point(inner, end)}`,
        `A ${inner} ${inner} 0 ${large} 0 ${point(inner, start)}`,
        "Z"
      ].join(" ");
    }

    let glazeCursor = 0;
    glazeItems.forEach((item, index) => {
      item.path = ringSectorPath(glazeCursor, glazeValues[index]);
      const midAngle = -Math.PI / 2 + ((glazeCursor + glazeValues[index] / 2) / 100) * Math.PI * 2;
      item.liftX = Math.cos(midAngle) * 26;
      item.liftY = Math.sin(midAngle) * 26;
      glazeCursor += glazeValues[index];
    });

    const energyBaselineY = 1468;
    const energyMaxHeight = 988;
    const energyMax = 1270.8;
    energyData.forEach((item) => {
      const barHeight = (item.value / energyMax) * energyMaxHeight;
      const y = energyBaselineY - barHeight;
      item.topPercent = (y / 1980) * 100;
      item.heightPercent = (barHeight / 1980) * 100;
    });

    const matrixHost = $("#matrixHotspots");
    if (matrixHost) {
      const xs = [25.09, 41.91, 58.59, 75.41];
      const ys = [35.36, 51.84, 68.29, 84.75];
      matrixHost.innerHTML = matrixItems
        .map((item, index) => {
          const x = xs[index % 4];
          const y = ys[Math.floor(index / 4)];
          return `<button class="surface-matrix-hotspot" type="button" data-plate-key="${item.id}" style="--x:${x}%;--y:${y}%;--stagger:${index * 14}ms" aria-label="${escapeHTML(item.kicker)}，${escapeHTML(item.title)}，点击查看原图局部" aria-pressed="false" aria-haspopup="dialog"></button>`;
        })
        .join("");
    }

    const craftHost = $("#craftHotspots");
    if (craftHost) {
      craftHost.innerHTML = craftItems
        .map((item, index) => {
          const className = item.kind === "stage" ? "surface-craft-hotspot is-stage" : "surface-craft-hotspot is-icon";
          const roleText = item.kind === "stage" ? "阶段" : "工艺图标";
          return `<button class="${className}" type="button" data-plate-key="${item.id}" style="--x:${item.x}%;--y:${item.y}%;--stagger:${index * 11}ms" aria-label="${roleText}${escapeHTML(item.title)}，点击查看原图局部" aria-pressed="false" aria-haspopup="dialog"></button>`;
        })
        .join("");
    }

    const glazeOverlay = $("#glazeOverlay");
    if (glazeOverlay) {
      glazeOverlay.innerHTML = glazeItems
        .map(
          (item, index) =>
            `<path class="surface-ring-sector" d="${item.path}" tabindex="0" role="button" data-plate-key="${item.id}" style="--sector:${item.color};--sector-lift-x:${item.liftX.toFixed(2)}px;--sector-lift-y:${item.liftY.toFixed(2)}px;--stagger:${index * 60}ms" aria-label="制釉原料${escapeHTML(item.title)}，占比${item.value.toFixed(1)}%，点击展开说明" aria-pressed="false" aria-haspopup="dialog"></path>`
        )
        .join("");
    }

    const energyHost = $("#energyHotspots");
    if (energyHost) {
      energyHost.innerHTML = energyData
        .map(
          (item, index) =>
            `<button class="surface-energy-hotspot" type="button" data-plate-key="${item.id}" style="--x:${((item.x / 1150) * 100).toFixed(2)}%;--top:${item.topPercent.toFixed(2)}%;--bar-height:${item.heightPercent.toFixed(2)}%;--stagger:${index * 18}ms" aria-label="工序${escapeHTML(item.title)}，${item.value.toFixed(1)} Wh/m²，占十项合计${item.share.toFixed(1)}%，点击展开说明" aria-pressed="false" aria-haspopup="dialog"></button>`
        )
        .join("");
    }

    function paintPanel(panel, content) {
      Object.entries(content.fields).forEach(([selector, value]) => {
        const element = $(selector);
        if (element) element.textContent = value;
      });
      const tags = $(content.tagsSelector);
      if (tags) tags.innerHTML = content.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join("");
      if (panel) {
        panel.dataset.selected = content.key;
        panel.classList.remove("is-refreshing");
        if (!reducedMotion.matches) {
          void panel.offsetWidth;
          panel.classList.add("is-refreshing");
        }
      }
    }

    function openGroupModal(groupOrId, key, trigger) {
      const group = resolveGroup(groupOrId);
      if (!group) return;
      if (lightbox && lightbox.isOpen()) lightbox.close(false);
      returnFocus = trigger || document.activeElement;
      activeGroup = group;
      activeKey = key || group.selected;
      group.select(activeKey, true);
      renderModalItem(activeKey);
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.setTimeout(() => (modalClose || $(".surface-plate-dialog", modal) || modal).focus(), 30);
    }

    function resolveGroup(groupOrId) {
      return typeof groupOrId === "string" ? groups.get(groupOrId) : groupOrId;
    }

    function createGroup(config) {
      const host = $(config.hostSelector);
      const panel = $(config.panelSelector);
      const detailButton = $(config.detailSelector);
      const group = {
        id: config.id,
        items: config.items,
        host,
        panel,
        detailButton,
        controller: null,
        selected: config.items[0].id,
        select(key, animate = true) {
          const item = config.items.find((entry) => entry.id === key) || config.items[0];
          group.selected = item.id;
          if (host) {
            $$("[data-plate-key]", host).forEach((node) => {
              const active = node.dataset.plateKey === item.id;
              node.classList.toggle("is-active", active);
              node.setAttribute("aria-pressed", active ? "true" : "false");
            });
          }
          if (animate) paintPanel(panel, { ...config.panelContent(item), key: item.id, tagsSelector: config.tagsSelector });
          else if (panel) panel.dataset.selected = item.id;
          return item;
        }
      };
      if (detailButton) {
        detailButton.setAttribute("aria-haspopup", "dialog");
        detailButton.addEventListener("click", () => openGroupModal(group, group.selected, detailButton));
      }
      if (host) wireHotspots(host, group);
      group.select(config.items[0].id, true);
      return group;
    }

    function wireHotspots(host, group) {
      const items = $$("[data-plate-key]", host);
      if (!items.length) return;
      items.forEach((item) => {
        if (!item.hasAttribute("aria-pressed")) item.setAttribute("aria-pressed", "false");
      });
      group.controller = createPreviewController({
        host,
        items,
        getKey: (item) => item.dataset.plateKey,
        baseKey: group.items[0].id,
        onChange(active) {
          if (active) group.select(active, true);
        },
        onCommit(key, item, { locked }) {
          if (locked) openGroupModal(group, key, item);
        },
        getTooltip(item) {
          const entry = group.items.find((candidate) => candidate.id === item.dataset.plateKey);
          if (!entry) return null;
          return {
            eyebrow: entry.kicker,
            title: entry.title,
            meta: entry.tags.join(" · "),
            note: "点击展开原图局部 · 再点、空白或 Esc 复位"
          };
        }
      });
    }

    const craftGroup = createGroup({
      id: "craft",
      hostSelector: "#craftHotspots",
      panelSelector: "#craftPanel",
      detailSelector: "#craftDetailButton",
      tagsSelector: "#craftPanelTags",
      items: craftItems,
      panelContent(item) {
        const index = craftItems.findIndex((entry) => entry.id === item.id);
        return {
          tags: item.tags,
          fields: {
            "#craftPanelKicker": item.kicker,
            "#craftPanelCount": item.kind === "stage" ? `阶段 ${item.id.replace("stage-", "")} / 04` : `图标 ${pad2(index + 1)} / ${craftItems.length}`,
            "#craftPanelTitle": item.title,
            "#craftPanelCopy": item.copy
          }
        };
      }
    });

    const matrixGroup = createGroup({
      id: "matrix",
      hostSelector: "#matrixHotspots",
      panelSelector: "#matrixPanel",
      detailSelector: "#matrixDetailButton",
      tagsSelector: "#matrixPanelTags",
      items: matrixItems,
      panelContent(item) {
        const index = matrixItems.findIndex((entry) => entry.id === item.id);
        return {
          tags: item.tags,
          fields: {
            "#matrixPanelKicker": item.kicker,
            "#matrixPanelCount": `${pad2(index + 1)} / 16`,
            "#matrixPanelTitle": item.title,
            "#matrixPanelCopy": item.copy
          }
        };
      }
    });

    const glazeGroup = createGroup({
      id: "glaze",
      hostSelector: "#glazeOverlay",
      panelSelector: "#glazePanel",
      detailSelector: "#glazeDetailButton",
      tagsSelector: "#glazeTags",
      items: glazeItems,
      panelContent(item) {
        const index = glazeItems.indexOf(item);
        const swatch = $("#glazeSwatch");
        if (swatch) swatch.style.setProperty("--swatch", item.color);
        return {
          tags: item.tags,
          fields: {
            "#glazePanelKicker": item.kicker,
            "#glazePanelCount": `${pad2(index + 1)} / 06`,
            "#glazeValue": `${item.value.toFixed(1)}%`,
            "#glazeName": item.title,
            "#glazeNote": item.copy
          }
        };
      }
    });

    const energyGroup = createGroup({
      id: "energy",
      hostSelector: "#energyHotspots",
      panelSelector: "#energyPanel",
      detailSelector: "#energyDetailButton",
      tagsSelector: "#energyTags",
      items: energyData,
      panelContent(item) {
        const index = energyData.indexOf(item);
        return {
          tags: item.tags,
          fields: {
            "#energyPanelKicker": "陶瓷工序耗电 · Wh/m²",
            "#energyPanelCount": `${pad2(index + 1)} / 10`,
            "#energyValue": item.value.toFixed(1),
            "#energyName": item.title,
            "#energyNote": item.copy
          }
        };
      }
    });

    const groups = new Map([craftGroup, matrixGroup, glazeGroup, energyGroup].map((group) => [group.id, group]));

    function initSpatialSurface() {
      const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
      const targetFromEvent = (event) =>
        event.target instanceof Element ? event.target.closest("[data-plate-key]") : null;
      const scenes = [
        { id: "craft", frame: $("#craftFigure"), host: $("#craftHotspots"), panel: $("#craftPanel") },
        { id: "matrix", frame: $("#matrixFigure"), host: $("#matrixHotspots"), panel: $("#matrixPanel") },
        { id: "glaze", frame: $("#glazeFigure"), host: $("#glazeOverlay"), panel: $("#glazePanel") },
        { id: "energy", frame: $("#energyFigure"), host: $("#energyHotspots"), panel: $("#energyPanel") }
      ].filter((scene) => scene.frame && scene.host && scene.panel);

      scenes.forEach(({ id, frame, host, panel }) => {
        const current = { rx: 0, ry: 0, z: 0 };
        let drag = null;
        let frameFrame = 0;
        let latestPoint = null;
        const cancelScheduledFrame = () => {
          if (frameFrame) window.cancelAnimationFrame(frameFrame);
          frameFrame = 0;
          latestPoint = null;
        };
        const hotspotFromPoint = (clientX, clientY) => {
          const hit = document.elementFromPoint(clientX, clientY);
          return hit instanceof Element ? hit.closest("[data-plate-key]") : null;
        };

        function applyFrameState(rx, ry, z) {
          current.rx = rx;
          current.ry = ry;
          current.z = z;
          frame.style.setProperty("--frame-rx", `${rx.toFixed(2)}deg`);
          frame.style.setProperty("--frame-ry", `${ry.toFixed(2)}deg`);
          frame.style.setProperty("--frame-z", `${z.toFixed(2)}px`);
          frame.style.setProperty("--shadow-x", `${clamp(ry * 1.55, -18, 18).toFixed(2)}px`);
          frame.style.setProperty("--shadow-y", `${(22 + Math.abs(rx) * 2.35 + Math.max(0, z) * 0.42).toFixed(2)}px`);
          frame.style.setProperty("--shadow-blur", `${(38 + (Math.abs(rx) + Math.abs(ry)) * 2.2).toFixed(2)}px`);
        }

        function resetFrame() {
          cancelScheduledFrame();
          frame.classList.remove("is-tilting", "is-dragging", "is-focused");
          panel.classList.remove("is-linked");
          applyFrameState(0, 0, 0);
        }

        function scheduleFrame(clientX, clientY) {
          latestPoint = { clientX, clientY };
          if (frameFrame) return;
          frameFrame = window.requestAnimationFrame(() => {
            frameFrame = 0;
            if (!latestPoint || !finePointer.matches || reducedMotion.matches) return;
            if (hotspotFromPoint(latestPoint.clientX, latestPoint.clientY)) return;
            const rect = frame.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = clamp((latestPoint.clientX - rect.left) / rect.width, 0, 1);
            const ny = clamp((latestPoint.clientY - rect.top) / rect.height, 0, 1);
            const rx = (0.5 - ny) * 7.4;
            const ry = (nx - 0.5) * 9.2;
            applyFrameState(rx, ry, 12);
            frame.style.setProperty("--glare-x", `${(nx * 100).toFixed(2)}%`);
            frame.style.setProperty("--glare-y", `${(ny * 100).toFixed(2)}%`);
            frame.style.setProperty("--sheen-angle", `${(90 + Math.atan2(ny - 0.5, nx - 0.5) * (180 / Math.PI)).toFixed(2)}deg`);
          });
        }

        frame.addEventListener("pointerenter", (event) => {
          if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
          if (hotspotFromPoint(event.clientX, event.clientY)) return;
          frame.classList.add("is-tilting");
          panel.classList.add("is-linked");
          scheduleFrame(event.clientX, event.clientY);
        });

        frame.addEventListener("pointermove", (event) => {
          if (drag && event.pointerId === drag.pointerId) {
            const rect = frame.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const dx = (event.clientX - drag.x) / rect.width;
            const dy = (event.clientY - drag.y) / rect.height;
            const rx = clamp(drag.rx - dy * 46, -10, 10);
            const ry = clamp(drag.ry + dx * 54, -12, 12);
            applyFrameState(rx, ry, 24);
            frame.style.setProperty("--glare-x", `${clamp(((event.clientX - rect.left) / rect.width) * 100, 0, 100).toFixed(2)}%`);
            frame.style.setProperty("--glare-y", `${clamp(((event.clientY - rect.top) / rect.height) * 100, 0, 100).toFixed(2)}%`);
            frame.style.setProperty(
              "--sheen-angle",
              `${(90 + Math.atan2(event.clientY - (rect.top + rect.height / 2), event.clientX - (rect.left + rect.width / 2)) * (180 / Math.PI)).toFixed(2)}deg`
            );
            return;
          }
          if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
          // Freeze the base plane while a raised marker is under the pointer so its hit area never moves away.
          if (hotspotFromPoint(event.clientX, event.clientY)) return;
          scheduleFrame(event.clientX, event.clientY);
        });

        frame.addEventListener("pointerdown", (event) => {
          if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch" || event.button !== 0) return;
          if (
            hotspotFromPoint(event.clientX, event.clientY) ||
            (event.target instanceof Element && event.target.closest("button, [role='button']"))
          ) {
            return;
          }
          drag = {
            pointerId: event.pointerId,
            x: event.clientX,
            y: event.clientY,
            rx: current.rx,
            ry: current.ry
          };
          frame.classList.add("is-dragging", "is-tilting");
          panel.classList.add("is-linked");
          if (frame.setPointerCapture) frame.setPointerCapture(event.pointerId);
          event.preventDefault();
        });

        function endDrag(event) {
          if (!drag || (event.pointerId !== undefined && event.pointerId !== drag.pointerId)) return;
          const pointerId = drag.pointerId;
          drag = null;
          frame.classList.remove("is-dragging");
          if (frame.hasPointerCapture && frame.hasPointerCapture(pointerId)) frame.releasePointerCapture(pointerId);
          if (event.type === "pointerup" && frame.matches(":hover")) scheduleFrame(event.clientX, event.clientY);
          else resetFrame();
        }

        frame.addEventListener("pointerup", endDrag);
        frame.addEventListener("pointercancel", endDrag);
        frame.addEventListener("lostpointercapture", endDrag);
        frame.addEventListener("pointerleave", () => {
          if (drag) return;
          resetFrame();
        });
        frame.addEventListener("dragstart", (event) => event.preventDefault());

        let hotFrame = 0;
        let hotPoint = null;
        let hotTarget = null;

        function clearHotTarget(target = hotTarget) {
          if (!target) return;
          target.classList.remove("is-tracking");
          target.style.removeProperty("--spot-rx");
          target.style.removeProperty("--spot-ry");
          target.style.removeProperty("--spot-x");
          target.style.removeProperty("--spot-y");
          if (target === hotTarget) {
            if (hotFrame) window.cancelAnimationFrame(hotFrame);
            hotFrame = 0;
            hotPoint = null;
            hotTarget = null;
          }
        }

        function updateHotCenter(target) {
          const targetRect = target.getBoundingClientRect();
          const frameRect = frame.getBoundingClientRect();
          if (!frameRect.width || !frameRect.height) return;
          frame.style.setProperty(
            "--halo-x",
            `${(clamp((targetRect.left + targetRect.width / 2 - frameRect.left) / frameRect.width, 0, 1) * 100).toFixed(2)}%`
          );
          frame.style.setProperty(
            "--halo-y",
            `${(clamp((targetRect.top + targetRect.height / 2 - frameRect.top) / frameRect.height, 0, 1) * 100).toFixed(2)}%`
          );
        }

        host.addEventListener("pointerover", (event) => {
          if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
          const target = targetFromEvent(event);
          if (!target || !host.contains(target)) return;
          if (hotTarget && hotTarget !== target) clearHotTarget();
          hotTarget = target;
          target.classList.add("is-tracking");
          frame.classList.add("is-focused");
          panel.classList.add("is-linked");
          updateHotCenter(target);
        });

        host.addEventListener("pointermove", (event) => {
          if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
          const target = targetFromEvent(event);
          if (!target || !host.contains(target)) return;
          if (hotTarget !== target) {
            if (hotTarget) clearHotTarget();
            hotTarget = target;
            target.classList.add("is-tracking");
            frame.classList.add("is-focused");
            updateHotCenter(target);
          }
          hotPoint = { target, x: event.clientX, y: event.clientY };
          if (hotFrame) return;
          hotFrame = window.requestAnimationFrame(() => {
            hotFrame = 0;
            if (!hotPoint || !hotPoint.target.isConnected) return;
            const { target: pointTarget, x, y } = hotPoint;
            const rect = pointTarget.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = clamp((x - rect.left) / rect.width, 0, 1);
            const ny = clamp((y - rect.top) / rect.height, 0, 1);
            const rxStrength = id === "energy" ? 5.4 : id === "craft" ? 10.5 : 9.2;
            const ryStrength = id === "glaze" ? 0 : id === "energy" ? 9.5 : id === "craft" ? 12.5 : 11.4;
            pointTarget.style.setProperty("--spot-rx", `${((0.5 - ny) * rxStrength).toFixed(2)}deg`);
            pointTarget.style.setProperty("--spot-ry", `${((nx - 0.5) * ryStrength).toFixed(2)}deg`);
            pointTarget.style.setProperty("--spot-x", `${(nx * 100).toFixed(2)}%`);
            pointTarget.style.setProperty("--spot-y", `${(ny * 100).toFixed(2)}%`);
          });
        });

        host.addEventListener("pointerout", (event) => {
          const target = targetFromEvent(event);
          if (!target || !host.contains(target)) return;
          const related = event.relatedTarget;
          if (related instanceof Node && target.contains(related)) return;
          clearHotTarget(target);
          const next = related instanceof Element ? related.closest("[data-plate-key]") : null;
          if (!next || !host.contains(next)) {
            frame.classList.remove("is-focused");
            if (!drag) panel.classList.remove("is-linked");
          }
        });

        host.addEventListener("pointerleave", () => {
          clearHotTarget();
          frame.classList.remove("is-focused");
          if (!drag) panel.classList.remove("is-linked");
        });

        let panelFrame = 0;
        let panelPoint = null;
        if (panel) {
          panel.addEventListener("pointerenter", (event) => {
            if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
            if (event.target instanceof Element && event.target.closest("a, button")) return;
            panel.classList.add("is-engaged");
          });
          panel.addEventListener("pointermove", (event) => {
            if (!finePointer.matches || reducedMotion.matches || event.pointerType === "touch") return;
            if (event.target instanceof Element && event.target.closest("a, button")) return;
            panelPoint = { x: event.clientX, y: event.clientY };
            if (panelFrame) return;
            panelFrame = window.requestAnimationFrame(() => {
              panelFrame = 0;
              if (!panelPoint) return;
              const rect = panel.getBoundingClientRect();
              if (!rect.width || !rect.height) return;
              const nx = clamp((panelPoint.x - rect.left) / rect.width, 0, 1);
              const ny = clamp((panelPoint.y - rect.top) / rect.height, 0, 1);
              panel.style.setProperty("--panel-rx", `${((0.5 - ny) * 6.4).toFixed(2)}deg`);
              panel.style.setProperty("--panel-ry", `${((nx - 0.5) * 8.2).toFixed(2)}deg`);
              panel.style.setProperty("--panel-x", `${(nx * 100).toFixed(2)}%`);
              panel.style.setProperty("--panel-y", `${(ny * 100).toFixed(2)}%`);
            });
          });
          panel.addEventListener("pointerleave", () => {
            if (panelFrame) window.cancelAnimationFrame(panelFrame);
            panelFrame = 0;
            panelPoint = null;
            panel.classList.remove("is-engaged");
            panel.style.setProperty("--panel-rx", "0deg");
            panel.style.setProperty("--panel-ry", "0deg");
            panel.style.setProperty("--panel-x", "10%");
            panel.style.setProperty("--panel-y", "0%");
          });
        }

        if (reducedMotion.addEventListener) {
          reducedMotion.addEventListener("change", () => {
            if (reducedMotion.matches) resetFrame();
          });
        }
      });
    }

    initSpatialSurface();

    function renderModalItem(key) {
      if (!activeGroup) return;
      const item = activeGroup.items.find((entry) => entry.id === key) || activeGroup.items[0];
      const index = activeGroup.items.indexOf(item);
      activeKey = item.id;
      modal.dataset.group = activeGroup.id;
      modal.dataset.key = item.id;
      modalEyebrow.textContent = item.kicker;
      modalTitle.textContent = item.title;
      modalMeta.textContent = `${activeGroup.id === "craft" ? "一器千层" : activeGroup.id === "matrix" ? "百工成纹" : activeGroup.id === "glaze" ? "制釉原料构成" : "陶瓷工序耗电"} · 原图局部`;
      modalHeading.textContent = item.title;
      modalCopy.textContent = item.copy;
      modalSource.textContent =
        activeGroup.id === "energy"
          ? "来源：现代釉面砖案例 · B. Atılgan Türkmen 等，表 3、表 5。"
          : activeGroup.id === "glaze"
            ? "位置：表面处理篇终稿海报 · 制釉原料构成圆环。"
            : "位置：表面处理篇终稿海报 · 原始图版局部。";
      modalFacts.innerHTML = item.facts.map(([label, value]) => `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("");
      modalTags.innerHTML = item.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join("");
      modalPosition.textContent = `${pad2(index + 1)} / ${pad2(activeGroup.items.length)}`;
      modalImage.src = item.image;
      modalImage.alt = item.alt || `${item.title}原图局部`;
      modalFigure.className = `surface-plate-figure is-${activeGroup.id}`;
      modalFigure.hidden = false;
      modalRing.hidden = true;
      modalRing.innerHTML = "";
      modalBar.hidden = true;
      modalBar.removeAttribute("style");

      if (activeGroup.id === "glaze") {
        modalRing.hidden = false;
        modalRing.innerHTML = `<path d="${item.path}" fill="${item.color}" fill-opacity="0.76" stroke="rgba(255,255,255,0.96)" stroke-width="5"></path>`;
      } else if (activeGroup.id === "energy") {
        modalBar.hidden = false;
        modalBar.style.setProperty("--x", `${((item.x / 1150) * 100).toFixed(2)}%`);
        modalBar.style.setProperty("--top", `calc(${item.topPercent.toFixed(2)}% - 4px)`);
        modalBar.style.setProperty("--height", `max(14px, calc(${item.heightPercent.toFixed(2)}% + 4px))`);
      }
    }

    function closeGroupModal(restoreFocus = true) {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      if (!lightbox || !lightbox.isOpen()) document.body.classList.remove("modal-open");
      if (activeGroup && activeGroup.controller) activeGroup.controller.clear("modal-close");
      if (restoreFocus && returnFocus && document.contains(returnFocus)) returnFocus.focus();
    }

    function stepModal(direction) {
      if (!activeGroup) return;
      const index = Math.max(0, activeGroup.items.findIndex((entry) => entry.id === activeKey));
      const next = activeGroup.items[(index + direction + activeGroup.items.length) % activeGroup.items.length];
      activeGroup.select(next.id, true);
      renderModalItem(next.id);
    }

    modal.addEventListener("click", (event) => {
      const closer = event.target instanceof Element ? event.target.closest("[data-plate-close]") : null;
      if (closer) closeGroupModal(true);
    });
    modal.addEventListener("keydown", (event) => {
      const dialog = $(".surface-plate-dialog", modal);
      if (dialog) trapFocus(event, dialog);
    });
    if (modalPrev) modalPrev.addEventListener("click", () => stepModal(-1));
    if (modalNext) modalNext.addEventListener("click", () => stepModal(1));
    window.addEventListener("keydown", (event) => {
      if (!modal.classList.contains("is-open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeGroupModal(true);
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        stepModal(event.key === "ArrowRight" ? 1 : -1);
      }
    });
    window.addEventListener("ceramic:storychange", () => {
      groups.forEach((group) => {
        if (group.controller) group.controller.clear("storychange");
      });
    });

    window.__surfacePlates = {
      groups: Array.from(groups.values()).map((group) => ({ id: group.id, count: group.items.length })),
      open: openGroupModal,
      close: closeGroupModal,
      step: stepModal,
      isOpen: () => modal.classList.contains("is-open")
    };
  }

  function initSurfaceExperience(lightbox) {
    const host = $("#touchHotspots");
    const modal = $("#surfaceModal");
    if (!host || !modal) return null;
    const items = DATA.studies.touch || [];
    if (!items.length) return null;

    const notes = [
      "自然纹理饰面累计接触 326 秒，为六类饰面中最高；占全部触摸时长的 40.4%。",
      "缎面累计接触 166 秒、35 次，占全部触摸时长的 20.6%。",
      "哑光面累计接触 123 秒、25 次，平均每次约 4.92 秒，为六类中最高。",
      "亮面累计接触 81 秒、18 次，平均每次约 4.50 秒。",
      "粗糙面累计接触 67 秒、16 次，平均每次约 4.19 秒。",
      "抛光面累计接触 44 秒、11 次，平均每次约 4.00 秒。"
    ];
    const rowTops = [15.4, 29.2, 43.0, 56.8, 70.6, 84.4];
    const dotPositions = [
      [64.42, 23.82],
      [43.67, 36.79],
      [38.125, 49.70],
      [32.67, 62.62],
      [30.83, 75.54],
      [27.875, 88.56]
    ];
    const touchHotspotSelector = ".touch-hotspot, .touch-dot-hotspot";
    const displayName = (label) => label.replace("自然纹理饰面", "自然纹理面").replace("粗糙饰面", "粗糙面");
    const touchName = $("#touchName");
    const seconds = $("#touchSeconds");
    const count = $("#touchCount");
    const share = $("#touchShare");
    const per = $("#touchPer");
    const touchNote = $("#touchNote");
    const readout = $("#touchReadout");
    const detailButton = $("#touchDetailButton");
    const modalTitle = $("#surfaceModalTitle");
    const modalKicker = $("#surfaceModalKicker");
    const modalSeconds = $("#modalSurfaceSeconds");
    const modalCount = $("#modalSurfaceCount");
    const modalShare = $("#modalSurfaceShare");
    const modalPer = $("#modalSurfacePer");
    const modalNote = $("#modalSurfaceNote");
    const modalRowFocus = $("#modalRowFocus");
    let selectedIndex = 0;
    let lastTrigger = null;
    let controller = null;

    function select(index, updateModal = true) {
      const item = items[index];
      if (!item) return;
      selectedIndex = index;
      const label = displayName(item.label);
      const perValue = item.seconds / item.count;
      const noteText = notes[index] || `${label}累计接触 ${item.seconds} 秒、${item.count} 次，占 ${item.share.toFixed(1)}%。`;
      $$(touchHotspotSelector, host).forEach((hotspot) => {
        const active = Number(hotspot.dataset.touchIndex) === index;
        hotspot.classList.toggle("is-active", active);
        hotspot.setAttribute("aria-pressed", active ? "true" : "false");
      });
      touchName.textContent = label;
      seconds.textContent = String(item.seconds);
      count.textContent = String(item.count);
      share.textContent = item.share.toFixed(1);
      per.textContent = perValue.toFixed(2);
      touchNote.textContent = noteText;
      readout.dataset.selected = String(index);
      if (updateModal) {
        modal.style.setProperty("--modal-row", String(index));
        modalTitle.textContent = label;
        modalKicker.textContent = `${label} · ${pad2(index + 1)} / 06`;
        modalSeconds.textContent = `${item.seconds} 秒`;
        modalCount.textContent = `${item.count} 次`;
        modalShare.textContent = `${item.share.toFixed(1)}%`;
        modalPer.textContent = `${perValue.toFixed(2)} 秒`;
        modalNote.textContent = noteText;
        if (modalRowFocus) modalRowFocus.style.setProperty("--modal-row", String(index));
      }
    }

    const rowMarkup = items
      .map((item, index) => {
        const label = displayName(item.label);
        return `<button class="chart-hotspot touch-hotspot" type="button" data-touch-index="${index}" style="left:1.4%;top:${rowTops[index]}%;width:97.2%;height:11.5%" aria-label="${escapeHTML(label)}，${item.seconds} 秒，${item.count} 次，点击展开说明"></button>`;
      })
      .join("");
    const dotMarkup = items
      .map((item, index) => {
        const label = displayName(item.label);
        const [x, y] = dotPositions[index];
        return `<button class="touch-dot-hotspot" type="button" data-touch-index="${index}" style="--x:${x}%;--y:${y}%" aria-label="定位到${escapeHTML(label)}的小圆点，${item.seconds} 秒，${item.count} 次，点击展开说明" aria-pressed="false"></button>`;
      })
      .join("");
    host.innerHTML = rowMarkup + dotMarkup;

    function closeSurface(restoreFocus = true) {
      if (!modal.classList.contains("is-open")) return;
      modal.classList.remove("is-open");
      modal.setAttribute("aria-hidden", "true");
      if (!lightbox || !lightbox.isOpen()) document.body.classList.remove("modal-open");
      if (controller) controller.clear("modal-close");
      if (restoreFocus && lastTrigger && document.contains(lastTrigger)) lastTrigger.focus();
    }

    function openSurface(index, trigger) {
      if (lightbox && lightbox.isOpen()) lightbox.close(false);
      select(index, true);
      lastTrigger = trigger || detailButton;
      modal.classList.add("is-open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      const dialog = $(".surface-dialog", modal);
      window.setTimeout(() => {
        const closeButton = $("[data-surface-close].modal-close", modal);
        (closeButton || dialog || modal).focus();
      }, 30);
    }

    modal.addEventListener("keydown", (event) => {
      const dialog = $(".surface-dialog", modal);
      if (dialog) trapFocus(event, dialog);
    });
    modal.addEventListener("click", (event) => {
      const closer = event.target instanceof Element ? event.target.closest("[data-surface-close]") : null;
      if (closer) closeSurface(true);
    });

    if (detailButton) detailButton.addEventListener("click", () => openSurface(selectedIndex, detailButton));

    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && modal.classList.contains("is-open")) {
        event.preventDefault();
        closeSurface(true);
      } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && modal.classList.contains("is-open")) {
        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        select((selectedIndex + direction + items.length) % items.length, true);
      }
    });

    select(0, true);
    controller = createPreviewController({
      host,
      items: $$(touchHotspotSelector, host),
      getKey: (hotspot) => hotspot.dataset.touchIndex,
      baseKey: "0",
      onChange(active) {
        const index = Number(active);
        if (Number.isFinite(index) && items[index]) select(index, true);
      },
      onCommit(key, item, { locked }) {
        if (locked) openSurface(Number(key), item);
      },
      getTooltip(hotspot) {
        const index = Number(hotspot.dataset.touchIndex);
        const item = items[index];
        if (!item) return null;
        const label = displayName(item.label);
        return {
          eyebrow: `展厅触摸行为 · ${pad2(index + 1)} / 06`,
          title: `${label} ${item.seconds} 秒`,
          meta: `${item.count} 次 · 占比 ${item.share.toFixed(1)}% · 平均每次 ${(item.seconds / item.count).toFixed(2)} 秒`,
          note: "点击展开说明 · 再点、点空白或 Esc 复位"
        };
      }
    });
    window.addEventListener("ceramic:storychange", () => {
      if (controller) controller.clear("storychange");
    });
    return { init: () => {} };
  }

  function initLightbox() {
    const root = $("#plateLightbox");
    const image = $("#lightboxImage");
    const title = $("#lightboxTitle");
    if (!root || !image || !title) return null;
    const dialog = $(".lightbox-dialog", root);
    let returnFocus = null;

    function isOpen() {
      return root.classList.contains("is-open");
    }

    function close(restoreFocus = true) {
      if (!isOpen()) return;
      root.classList.remove("is-open");
      root.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (restoreFocus && returnFocus && document.contains(returnFocus)) returnFocus.focus();
    }

    function open(source, heading, alt, trigger) {
      returnFocus = trigger || document.activeElement;
      image.src = source;
      image.alt = alt || heading || "原始图版放大";
      title.textContent = heading || "原始图版";
      root.classList.add("is-open");
      root.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      window.setTimeout(() => {
        const closeButton = $("[data-lightbox-close].modal-close", root);
        (closeButton || dialog || root).focus();
      }, 30);
    }

    document.addEventListener("click", (event) => {
      const trigger = event.target instanceof Element ? event.target.closest("[data-zoom-src]") : null;
      if (!trigger) return;
      event.preventDefault();
      const source = trigger.dataset.zoomSrc;
      const heading = trigger.dataset.zoomTitle || "原始图版";
      const linkedImage = trigger.closest("figure, .poster-sheet, .case-stage")?.querySelector("img");
      open(source, heading, linkedImage ? linkedImage.alt : heading, trigger);
    });

    root.addEventListener("click", (event) => {
      const closer = event.target instanceof Element ? event.target.closest("[data-lightbox-close]") : null;
      if (closer) close(true);
    });
    root.addEventListener("keydown", (event) => {
      if (dialog) trapFocus(event, dialog);
    });
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen()) {
        event.preventDefault();
        close(true);
      }
    });

    return { open, close, isOpen };
  }

  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  init();
})();
