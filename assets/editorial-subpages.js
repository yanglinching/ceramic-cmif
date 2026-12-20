(function () {
  "use strict";

  const DATA = window.CERAMIC_DATA || { dimensions: [], cases: [], studies: {}, featuredIds: [] };
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const dimensionById = new Map(DATA.dimensions.map((item) => [item.id, item]));
  const caseById = new Map(DATA.cases.map((item) => [item.id, item]));
  const focusableSelector = [
    "a[href]",
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "[tabindex]:not([tabindex='-1'])"
  ].join(",");

  const eraLabel = (era) => (era === "ancient" ? "古代对照" : "现代");
  const caseImage = (id) => `https://testingcf.jsdelivr.net/gh/yanglinching/ceramic-cmif@ebf25ae/assets/cases/case-${encodeURIComponent(id)}.png`;

  function escapeHTML(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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

  function initLightbox() {
    const root = $("#plateLightbox");
    const image = $("#lightboxImage");
    const title = $("#lightboxTitle");
    if (!root || !image || !title) return null;
    const dialog = $(".lightbox-dialog", root);
    let returnFocus = null;

    const isOpen = () => root.classList.contains("is-open");

    function close(restoreFocus = true) {
      if (!isOpen()) return;
      root.classList.remove("is-open");
      root.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (restoreFocus && returnFocus && document.contains(returnFocus)) returnFocus.focus();
    }

    function open(source, heading, alt, trigger) {
      if (!source) return;
      returnFocus = trigger || document.activeElement;
      image.src = source;
      image.alt = alt || heading || "原始图版放大";
      title.textContent = heading || "原始图版";
      root.classList.add("is-open");
      root.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      const closeButton = $("[data-lightbox-close].modal-close", root);
      const focusTarget = closeButton || dialog || root;
      window.requestAnimationFrame(() => {
        if (isOpen()) focusTarget.focus();
      });
      window.setTimeout(() => {
        if (isOpen()) focusTarget.focus();
      }, 40);
    }

    document.addEventListener("click", (event) => {
      const trigger = event.target instanceof Element ? event.target.closest("[data-zoom-src]") : null;
      if (!trigger) return;
      event.preventDefault();
      const source = trigger.dataset.zoomSrc;
      const heading = trigger.dataset.zoomTitle || "原始图版";
      const linkedImage = trigger.closest(".study-plate, figure, .case-stage")?.querySelector("img");
      open(source, heading, linkedImage?.alt || heading, trigger);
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

    const validDimensions = new Set(DATA.dimensions.map((item) => item.id));
    const validEras = new Set(["all", "modern", "ancient"]);
    const counts = DATA.cases.reduce((map, item) => {
      map.set(item.dim, (map.get(item.dim) || 0) + 1);
      return map;
    }, new Map());

    filters.innerHTML = [
      `<button class="filter-btn" type="button" data-filter-dim="all" style="--chip-color:#245bb9" aria-label="全部 ${DATA.cases.length} 组图像"><small>${DATA.cases.length}</small>全部</button>`,
      ...DATA.dimensions.map((item) => {
        const total = counts.get(item.id) || 0;
        return `<button class="filter-btn" type="button" data-filter-dim="${escapeHTML(item.id)}" style="--chip-color:${item.color}" aria-label="${escapeHTML(item.name)} ${total} 组图像"><small>${total}</small>${escapeHTML(item.name)}</button>`;
      })
    ].join("");

    function readState() {
      const params = new URLSearchParams(window.location.search);
      const requestedDim = params.get("dim") || "all";
      const requestedEra = params.get("era") || "all";
      return {
        dim: validDimensions.has(requestedDim) ? requestedDim : "all",
        era: validEras.has(requestedEra) ? requestedEra : "all",
        stream: (params.get("stream") || "").trim(),
        query: (params.get("q") || "").trim()
      };
    }

    let state = readState();
    if (search) search.value = state.query;

    function syncUrl() {
      const next = new URLSearchParams();
      if (state.dim !== "all") next.set("dim", state.dim);
      if (state.era !== "all") next.set("era", state.era);
      if (state.stream) next.set("stream", state.stream);
      if (state.query) next.set("q", state.query);
      const query = next.toString();
      try {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`
        );
      } catch (_error) {
        // Local file previews can restrict history updates; filtering still works.
      }
    }

    function cardMarkup(item, index) {
      const primary = dimensionById.get(item.dim);
      const loading = index < 8 ? "eager" : "lazy";
      return `
        <a class="artifact-card" href="case.html?id=${encodeURIComponent(item.id)}"
          style="--dim-color:${primary.color};--dim-pale:${primary.pale}"
          aria-label="查看 ${escapeHTML(item.id)} 号 ${escapeHTML(item.title)} 的说明">
          <div class="artifact-visual">
            <img src="${caseImage(item.id)}" width="640" height="470" alt="${escapeHTML(item.title)} 透明器物图"
              loading="${loading}" decoding="async">
          </div>
          <div class="artifact-body">
            <h2 class="artifact-card-title" title="${escapeHTML(item.title)}">${escapeHTML(item.title)}</h2>
            <span class="artifact-card-id">${escapeHTML(item.id)} / 46</span>
            <p class="artifact-card-branch" title="${escapeHTML(item.branch)} · ${escapeHTML(item.stream)}">${escapeHTML(item.branch)} · ${escapeHTML(item.stream)}</p>
            <div class="artifact-card-foot">
              <span class="artifact-dim-tag" style="--dim-color:${primary.color}">${escapeHTML(primary.name)}</span>
              <span class="artifact-era">${escapeHTML(eraLabel(item.era))}</span>
            </div>
          </div>
        </a>`;
    }

    function render() {
      $$(".filter-btn", filters).forEach((button) => {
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
        if (state.stream && item.stream !== state.stream) return false;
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
          item.caution,
          ...item.tags,
          primary?.name,
          primary?.en,
          primary?.feeling,
          secondary?.name,
          secondary?.en,
          secondary?.feeling
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("zh-CN");
        return haystack.includes(keyword);
      });

      count.innerHTML = `找到 <strong>${filtered.length}</strong> / ${DATA.cases.length} 组图像`;
      grid.innerHTML = filtered.map(cardMarkup).join("");
      empty?.classList.toggle("is-visible", filtered.length === 0);

      if (note) {
        const scope = [];
        if (state.dim !== "all") scope.push(`主维度「${dimensionById.get(state.dim).name}」`);
        if (state.era !== "all") scope.push(state.era === "ancient" ? "古代对照" : "现代");
        if (state.stream) scope.push(`研究语境「${state.stream}」`);
        if (state.query) scope.push(`关键词「${state.query}」`);
        const description = scope.length
          ? `当前筛选：${scope.join("、")}。卡片按五维观察坐标整理；合图与同款多视角按原整理表保留。`
          : "当前展示全部案例。现代案例来自项目图版；古代器物作为风格与结构的对照出现，合图与同款多视角按整理表保留。";
        note.innerHTML = `${escapeHTML(description)}${
          state.stream
            ? ' <button class="inline-link inline-link-button atlas-stream-clear" type="button">清除语境筛选</button>'
            : ""
        }`;
      }
      syncUrl();
    }

    filters.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest(".filter-btn") : null;
      if (!button) return;
      state.dim = button.dataset.filterDim || "all";
      render();
    });

    eraToggle?.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest(".era-btn") : null;
      if (!button) return;
      state.era = button.dataset.era || "all";
      render();
    });

    search?.addEventListener("input", () => {
      state.query = search.value.trim();
      render();
    });

    note?.addEventListener("click", (event) => {
      const button = event.target instanceof Element ? event.target.closest(".atlas-stream-clear") : null;
      if (!button) return;
      state.stream = "";
      render();
      search?.focus();
    });

    reset?.addEventListener("click", () => {
      state = { dim: "all", era: "all", stream: "", query: "" };
      if (search) search.value = "";
      render();
      search?.focus();
    });

    window.addEventListener("popstate", () => {
      state = readState();
      if (search) search.value = state.query;
      render();
    });

    render();
  }

  function resolveCase(requestedId) {
    const raw = String(requestedId || "").trim();
    const normalized = /^\d+$/.test(raw) ? raw.padStart(2, "0") : raw;
    return caseById.get(raw) || caseById.get(normalized) || DATA.cases[0];
  }

  function initCase() {
    const article = $("#caseArticle");
    const crumb = $("#crumbCurrent");
    if (!article || !DATA.cases.length) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    const item = resolveCase(requestedId);
    const primary = dimensionById.get(item.dim) || DATA.dimensions[0];
    const secondary = dimensionById.get(item.secondary) || DATA.dimensions[0];
    const index = DATA.cases.findIndex((candidate) => candidate.id === item.id);
    const prevCase = DATA.cases[(index - 1 + DATA.cases.length) % DATA.cases.length];
    const nextCase = DATA.cases[(index + 1) % DATA.cases.length];
    const imageSource = caseImage(item.id);
    const imageAlt = `${item.title} 的透明背景器物图`;

    if (requestedId !== item.id) {
      try {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}?id=${encodeURIComponent(item.id)}${window.location.hash}`
        );
      } catch (_error) {
        // Ignore history restrictions in local previews.
      }
    }

    document.title = `${item.id} ${item.title}｜五维图鉴｜瓷韵千年`;
    const description = $('meta[name="description"]');
    if (description) description.content = `${item.id} ${item.title}：以${primary.name}为主维度、${secondary.name}为次维度观察，附器物原图、研究语境与读图边界。`;
    if (crumb) crumb.textContent = `${item.id} ${item.title}`;

    const cautionCopy = item.caution
      ? `${item.caution} 五维关系是本次研究的观察坐标，不替代年代、材质与工艺考证。`
      : "本页依据项目素材作视觉与结构观察；五维关系与相邻推荐是本次研究的观察坐标，不替代年代、材质与工艺考证。";

    article.style.setProperty("--dim-color", primary.color);
    article.style.setProperty("--dim-pale", primary.pale);
    article.innerHTML = `
      <div class="case-visual-col">
        <div class="case-stage" style="--case-pale:${primary.pale};--case-color:${primary.color}">
          <span class="case-stage-number">图版 ${escapeHTML(item.id)} / 46</span>
          <img src="${imageSource}" width="1120" height="900" alt="${escapeHTML(imageAlt)}" decoding="async" fetchpriority="high">
          <button class="plate-zoom case-stage-zoom" type="button"
            data-zoom-src="${imageSource}" data-zoom-title="${escapeHTML(item.id)} ${escapeHTML(item.title)} · 器物原图"
            aria-label="放大查看 ${escapeHTML(item.title)}">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>
          </button>
        </div>
        <p class="case-visual-caption">
          <span>项目器物图版 · 透明背景原图</span>
          <span>${escapeHTML(item.stream)}</span>
        </p>
      </div>

      <div class="case-info">
        <div class="case-tags" aria-label="器物标签">
          <span>${escapeHTML(eraLabel(item.era))}</span>
          <span>${escapeHTML(item.branch)}</span>
          ${item.tags.map((tag) => `<span>${escapeHTML(tag)}</span>`).join("")}
        </div>
        <h1 class="case-title">${escapeHTML(item.title)}</h1>
        <div class="case-dimensions" aria-label="五维观察坐标">
          <a class="case-dim-link" href="atlas.html?dim=${encodeURIComponent(primary.id)}" style="--dim-color:${primary.color}">
            <span>主维度 · PRIMARY</span>
            <strong>${escapeHTML(primary.name)}</strong>
            <small>${escapeHTML(primary.en)}</small>
          </a>
          <a class="case-dim-link" href="atlas.html?dim=${encodeURIComponent(secondary.id)}" style="--dim-color:${secondary.color}">
            <span>次维度 · SECONDARY</span>
            <strong>${escapeHTML(secondary.name)}</strong>
            <small>${escapeHTML(secondary.en)}</small>
          </a>
        </div>
        <p class="case-blurb">${escapeHTML(item.blurb)}</p>
        <p class="case-detail">${escapeHTML(item.detail)}</p>
        <p class="case-caution"><strong>${item.caution ? "待核提示：" : "读法边界："}</strong>${escapeHTML(cautionCopy)}</p>

        <dl class="case-facts">
          <div><dt>子枝线索</dt><dd>${escapeHTML(item.branch)}</dd></div>
          <div><dt>研究语境</dt><dd>${escapeHTML(item.stream)}</dd></div>
          <div><dt>年代坐标</dt><dd>${escapeHTML(eraLabel(item.era))}</dd></div>
          <div><dt>图版编号</dt><dd>${escapeHTML(item.id)} / ${DATA.cases.length}</dd></div>
        </dl>

        <nav class="case-nav" aria-label="相邻器物">
          <a href="case.html?id=${encodeURIComponent(prevCase.id)}">
            <span>上一件 · ${escapeHTML(prevCase.id)}</span>
            <strong>${escapeHTML(prevCase.title)}</strong>
          </a>
          <a href="case.html?id=${encodeURIComponent(nextCase.id)}">
            <span>下一件 · ${escapeHTML(nextCase.id)}</span>
            <strong>${escapeHTML(nextCase.title)}</strong>
          </a>
        </nav>
      </div>`;
  }

  function initData() {
    const links = $$(".data-index a");
    const sections = links
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean);
    if (!links.length || !sections.length) return;

    let scheduled = false;
    function syncIndex() {
      scheduled = false;
      const header = $("#siteHeader");
      const offset = (header?.offsetHeight || 68) + 180;
      let active = sections[0].id;
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= offset) active = section.id;
      });
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3;
      if (atBottom) active = sections[sections.length - 1].id;
      links.forEach((link) => {
        const selected = link.getAttribute("href") === `#${active}`;
        link.classList.toggle("is-active", selected);
        if (selected) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }

    function requestSync() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(syncIndex);
    }

    links.forEach((link) => {
      link.addEventListener("click", () => {
        links.forEach((candidate) => {
          candidate.classList.toggle("is-active", candidate === link);
          if (candidate === link) candidate.setAttribute("aria-current", "location");
          else candidate.removeAttribute("aria-current");
        });
      });
    });
    window.addEventListener("scroll", requestSync, { passive: true });
    window.addEventListener("resize", requestSync);
    window.addEventListener("hashchange", requestSync);
    syncIndex();
  }

  function init() {
    initLightbox();
    const page = document.body.dataset.page;
    if (page === "atlas") initAtlas();
    else if (page === "case") initCase();
    else if (page === "data") initData();
  }

  init();
})();
