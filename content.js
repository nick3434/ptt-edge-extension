(() => {
  "use strict";

  const DEFAULT_SETTINGS = {
    autoImage: true,
    imageMode: "percent", // "fit" | "original" | "percent"
    imageMaxWidthPct: 80,
    toggleImagesHotkeyEnabled: true,
    toggleImagesHotkey: "Alt+Q",
    showFloor: true,
    autoUpdatePush: true,
    highlightAuthor: true,
    authorColor: "#4da6ff",
    sameUserHighlight: true,
    sameUserStyle: "bg-border", // "bg-border" | "bg-only" | "outline"
    sameUserColor: "#4da6ff",
    sameUserOpacity: 25,
    pushHoverHighlight: true,
    pushHoverColor: "#ffd54f",
    pushHoverOpacity: 20,
    fontFamily: "Microsoft JhengHei",
    customFont: "",
  };

  const FONT_MAP = {
    "Microsoft JhengHei": '"Microsoft JhengHei", "微軟正黑體", sans-serif',
    PMingLiU: '"PMingLiU", "新細明體", serif',
    "DFKai-SB": '"DFKai-SB", "標楷體", serif',
    "Noto Sans TC": '"Noto Sans TC", "思源黑體", "Microsoft JhengHei", sans-serif',
    "PingFang TC": '"PingFang TC", "蘋方-繁", "Microsoft JhengHei", sans-serif',
    Consolas: '"Consolas", "MingLiU", "細明體", monospace',
    original: "",
  };

  const DIRECT_IMG_EXT_RE = /\.(jpe?g|png|gif|webp|avif|bmp|svg)(\?.*)?(#.*)?$/i;

  let currentSettings = { ...DEFAULT_SETTINGS };
  let fontStyleEl = null;
  let autoUpdateInitialized = false;
  let mainContentObserverStarted = false;
  let pushClickHandlerBound = false;
  let imageHotkeyBound = false;
  let selectedPushUserId = null;
  let userHighlightBadgeEl = null;
  let toastEl = null;
  let toastTimer = null;
  let cachedAuthorId = undefined;

  // ===== 1. 字型設定 =====
  function applyFont(settings) {
    if (!fontStyleEl) {
      fontStyleEl = document.createElement("style");
      fontStyleEl.id = "ptt-ext-font-style";
      document.head.appendChild(fontStyleEl);
    }

    let cssFont = "";
    if (settings.fontFamily === "custom") {
      const cleaned = (settings.customFont || "").trim().replace(/[;{}<>]/g, "");
      if (cleaned) {
        cssFont = `"${cleaned}", "Microsoft JhengHei", sans-serif`;
      }
    } else if (FONT_MAP[settings.fontFamily]) {
      cssFont = FONT_MAP[settings.fontFamily];
    }

    if (!cssFont) {
      fontStyleEl.textContent = "";
      return;
    }

    fontStyleEl.textContent = `
      body,
      .bbs-screen,
      .bbs-content,
      #main-content,
      .r-ent,
      .r-ent .title,
      .r-ent .meta,
      .push,
      .push span,
      .article-metaline,
      .article-metaline-right,
      .action-bar,
      .search-bar input,
      #topbar,
      .b-ent {
        font-family: ${cssFont} !important;
      }

      /* 切換非原始字型時放寬內文與推文行高，避免上下行文字與選取框重疊 */
      #main-content,
      .bbs-content,
      #main-content .push {
        line-height: 1.5 !important;
      }
    `;
  }

  // ===== 2. 圖片顯示模式與大小 =====
  function applyImageMode(settings) {
    const root = document.documentElement;
    const mode = ["fit", "original", "percent"].includes(settings.imageMode)
      ? settings.imageMode
      : "percent";
    const pct = Math.min(100, Math.max(10, Number(settings.imageMaxWidthPct) || 80));

    root.setAttribute("data-ptt-img-mode", mode);
    root.style.setProperty("--ptt-ext-img-max-vw", `${pct}vw`);
  }

  // ===== 3. 常見圖床 URL 解析 =====
  /**
   * 回傳 { type: "image" | "video", urls: string[] } 或 null
   * urls 為依序嘗試的候選圖片網址（當無副檔名時支援 fallback）
   */
  function resolveMediaFromUrl(rawHref) {
    if (!rawHref) return null;
    let url;
    try {
      url = new URL(rawHref);
    } catch {
      return null;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return null;

    const host = url.hostname.toLowerCase();
    const path = url.pathname;

    // 3.1 Imgur (.gifv 影片)
    if ((host === "i.imgur.com" || host === "imgur.com" || host === "m.imgur.com") && /\.gifv$/i.test(path)) {
      const mp4Url = `https://i.imgur.com${path.replace(/\.gifv$/i, ".mp4")}`;
      return { type: "video", urls: [mp4Url] };
    }

    // 3.2 Imgur 無副檔名單張圖片連結: https://imgur.com/MZKtvU7 或 https://i.imgur.com/MZKtvU7
    if (host === "imgur.com" || host === "m.imgur.com" || host === "i.imgur.com" || host === "www.imgur.com") {
      if (DIRECT_IMG_EXT_RE.test(path)) {
        const directUrl = `https://i.imgur.com${path}${url.search}`;
        return { type: "image", urls: [directUrl] };
      }
      const m = path.match(/^\/([a-zA-Z0-9]{5,12})\/?$/);
      if (m) {
        const id = m[1];
        return {
          type: "image",
          urls: [
            `https://i.imgur.com/${id}.jpeg`,
            `https://i.imgur.com/${id}.png`,
            `https://i.imgur.com/${id}.gif`,
          ],
        };
      }
      return null;
    }

    // 3.3 meee.com.tw 無副檔名頁面連結: https://meee.com.tw/arFBhJB
    if (host === "meee.com.tw" || host === "www.meee.com.tw") {
      const m = path.match(/^\/([a-zA-Z0-9_-]{4,20})\/?$/);
      if (m) {
        const id = m[1];
        return {
          type: "image",
          urls: [
            `https://i.meee.com.tw/${id}.png`,
            `https://i.meee.com.tw/${id}.jpg`,
            `https://i.meee.com.tw/${id}.jpeg`,
            `https://i.meee.com.tw/${id}.webp`,
            `https://i.meee.com.tw/${id}.gif`,
          ],
        };
      }
    }

    // 3.4 Twitter / X 圖片: https://pbs.twimg.com/media/xxx?format=jpg&name=large
    if (host === "pbs.twimg.com" && path.startsWith("/media/")) {
      return { type: "image", urls: [url.href] };
    }

    // 3.5 Gyazo: https://gyazo.com/<hash>
    if (host === "gyazo.com" || host === "www.gyazo.com") {
      const m = path.match(/^\/([a-f0-9]{20,40})\/?$/i);
      if (m) {
        const id = m[1];
        return {
          type: "image",
          urls: [
            `https://i.gyazo.com/${id}.png`,
            `https://i.gyazo.com/${id}.jpg`,
            `https://i.gyazo.com/${id}.gif`,
          ],
        };
      }
    }

    // 3.6 Google Drive 圖片分享連結
    if (host === "drive.google.com") {
      const fileMatch = path.match(/^\/file\/d\/([^/]+)/);
      const id = fileMatch ? fileMatch[1] : url.searchParams.get("id");
      if (id && (fileMatch || path === "/open" || path === "/uc")) {
        return {
          type: "image",
          urls: [
            `https://lh3.googleusercontent.com/d/${id}`,
            `https://drive.google.com/thumbnail?id=${id}&sz=w1600`,
          ],
        };
      }
    }

    // 3.7 所有直接圖片連結（涵蓋 i.meee.com.tw, i.mopix.cc, i.ibb.co, i.postimg.cc,
    //     i.redd.it, files.catbox.moe, cdn.discordapp.com, media.discordapp.net,
    //     duk.tw, upload.cc, live.staticflickr.com, media.giphy.com 等）
    if (DIRECT_IMG_EXT_RE.test(path)) {
      return { type: "image", urls: [url.href] };
    }

    return null;
  }

  /**
   * 檢查該連結是否已由 PTT 原生 .richcontent 開圖，避免重複顯示
   */
  function normalizeUrlForCompare(u) {
    try {
      const parsed = new URL(u);
      return (parsed.hostname + parsed.pathname).toLowerCase().replace(/^www\./, "");
    } catch {
      return (u || "").toLowerCase();
    }
  }

  function hasNativeRichContent(anchor, candidateUrls) {
    const normalizedCandidates = new Set(
      [anchor.href, ...candidateUrls].map(normalizeUrlForCompare)
    );

    // 尋找緊接在 anchor 或其所在 .push 之後的 .richcontent 兄弟節點
    const pushParent = anchor.closest(".push");
    let cursor = pushParent ? pushParent.nextSibling : anchor.nextSibling;
    let steps = 0;

    while (cursor && steps < 6) {
      if (cursor.nodeType === Node.ELEMENT_NODE) {
        if (cursor.classList.contains("richcontent")) {
          const img = cursor.querySelector("img");
          if (img && img.src) {
            const imgNorm = normalizeUrlForCompare(img.src);
            if (normalizedCandidates.has(imgNorm)) {
              return true;
            }
            // PTT 有時會透過 cache.ptt.cc 或同檔名嵌入
            const imgFile = imgNorm.split("/").pop();
            for (const cand of normalizedCandidates) {
              const candFile = cand.split("/").pop();
              if (imgFile && candFile && imgFile === candFile) {
                return true;
              }
            }
          }
        } else if (cursor.classList.contains("push") || cursor.tagName === "A") {
          break;
        }
        steps++;
      }
      cursor = cursor.nextSibling;
    }
    return false;
  }

  /**
   * 建立帶 no-referrer 與自動 fallback 的媒體元素
   */
  function createMediaContainer(media, originalHref) {
    const wrap = document.createElement("div");
    wrap.className = "ptt-ext-img-wrap";
    wrap.dataset.pttExtSource = originalHref;

    if (media.type === "video") {
      const video = document.createElement("video");
      video.src = media.urls[0];
      video.autoplay = true;
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
      video.controls = true;
      video.addEventListener("error", () => {
        wrap.remove();
      });
      wrap.appendChild(video);
      return wrap;
    }

    const img = document.createElement("img");
    img.referrerPolicy = "no-referrer";
    img.loading = "lazy";
    img.decoding = "async";
    img.alt = originalHref;

    let idx = 0;
    img.addEventListener("error", () => {
      idx += 1;
      if (idx < media.urls.length) {
        img.src = media.urls[idx];
      } else {
        // 所有候選網址都無法載入時移除容器，避免破圖
        wrap.remove();
      }
    });

    img.src = media.urls[0];

    const link = document.createElement("a");
    link.href = originalHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.appendChild(img);

    wrap.appendChild(link);
    return wrap;
  }

  function processImages() {
    const mainContent = document.getElementById("main-content");
    if (!mainContent) return;

    // 修正 PTT 原生 .richcontent 內若有因 Referer 失敗的圖片
    mainContent.querySelectorAll(".richcontent img").forEach((img) => {
      if (!img.referrerPolicy) {
        img.referrerPolicy = "no-referrer";
      }
    });

    if (!currentSettings.autoImage) {
      document.querySelectorAll(".ptt-ext-img-wrap").forEach((el) => el.remove());
      mainContent.querySelectorAll("a[data-ptt-ext-processed]").forEach((a) => {
        delete a.dataset.pttExtProcessed;
      });
      return;
    }

    const anchors = mainContent.querySelectorAll("a[href]");
    anchors.forEach((anchor) => {
      if (anchor.dataset.pttExtProcessed === "1") return;
      if (anchor.closest(".ptt-ext-img-wrap") || anchor.closest(".richcontent")) return;

      const media = resolveMediaFromUrl(anchor.href);
      if (!media) return;

      anchor.dataset.pttExtProcessed = "1";

      // 若 PTT 原生已經展開這張圖，則不重複插入
      if (hasNativeRichContent(anchor, media.urls)) {
        return;
      }

      const container = createMediaContainer(media, anchor.href);

      const pushParent = anchor.closest(".push");
      if (pushParent && pushParent.parentNode) {
        // 推文中的圖片插入在該則 .push 下方（與 PTT 原生行為一致）
        let insertAfter = pushParent;
        while (
          insertAfter.nextElementSibling &&
          (insertAfter.nextElementSibling.classList.contains("richcontent") ||
            insertAfter.nextElementSibling.classList.contains("ptt-ext-img-wrap"))
        ) {
          insertAfter = insertAfter.nextElementSibling;
        }
        insertAfter.insertAdjacentElement("afterend", container);
      } else {
        // 本文中的圖片插入在該連結後方
        anchor.insertAdjacentElement("afterend", container);
      }
    });
  }

  // ===== 3.5 一鍵開啟／隱藏圖片熱鍵 =====
  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "ptt-ext-toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("show");
    }, 1500);
  }

  function formatHotkeyEvent(e) {
    const code = e.code || "";
    if (
      [
        "ControlLeft",
        "ControlRight",
        "ShiftLeft",
        "ShiftRight",
        "AltLeft",
        "AltRight",
        "MetaLeft",
        "MetaRight",
      ].includes(code) ||
      ["Control", "Shift", "Alt", "Meta"].includes(e.key)
    ) {
      return null;
    }

    const parts = [];
    if (e.ctrlKey) parts.push("Ctrl");
    if (e.altKey) parts.push("Alt");
    if (e.shiftKey) parts.push("Shift");
    if (e.metaKey) parts.push("Meta");

    let mainKey = "";
    if (/^Key([A-Z])$/.test(code)) {
      mainKey = code.slice(3);
    } else if (/^Digit([0-9])$/.test(code)) {
      mainKey = code.slice(5);
    } else if (/^Numpad([0-9])$/.test(code)) {
      mainKey = `Num${code.slice(6)}`;
    } else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) {
      mainKey = code;
    } else if (code === "Space" || e.key === " ") {
      mainKey = "Space";
    } else if (e.key && e.key !== "Process" && e.key !== "Unidentified") {
      mainKey = e.key.length === 1 ? e.key.toUpperCase() : e.key;
    } else if (code) {
      mainKey = code;
    }

    if (!mainKey) return null;
    parts.push(mainKey);
    return parts.join("+");
  }

  function bindToggleImagesHotkey() {
    if (imageHotkeyBound) return;
    imageHotkeyBound = true;

    window.addEventListener(
      "keydown",
      (e) => {
        if (!currentSettings.toggleImagesHotkeyEnabled) return;
        const targetHotkey = (currentSettings.toggleImagesHotkey || "").trim();
        if (!targetHotkey) return;

        // 在輸入框內打字時不觸發熱鍵
        const active = document.activeElement;
        if (
          active &&
          (active.tagName === "INPUT" ||
            active.tagName === "TEXTAREA" ||
            active.tagName === "SELECT" ||
            active.isContentEditable)
        ) {
          return;
        }

        const pressed = formatHotkeyEvent(e);
        if (!pressed || pressed.toLowerCase() !== targetHotkey.toLowerCase()) return;

        e.preventDefault();
        e.stopPropagation();
        const hidden = document.documentElement.classList.toggle("ptt-ext-images-hidden");
        showToast(hidden ? `已隱藏頁面圖片 (${targetHotkey})` : `已顯示頁面圖片 (${targetHotkey})`);
      },
      true
    );
  }

  // ===== 4. 推文樓層顯示 =====
  function addPushFloors() {
    const mainContent = document.getElementById("main-content");
    if (!mainContent) return;

    const pushes = mainContent.querySelectorAll(".push");
    pushes.forEach((push, index) => {
      if (push.dataset.pttExtFloorAdded === "1") return;
      push.dataset.pttExtFloorAdded = "1";

      const floorSpan = document.createElement("span");
      floorSpan.className = "ptt-ext-floor";
      floorSpan.textContent = `${index + 1}F `;
      push.insertBefore(floorSpan, push.firstChild);
    });
  }

  function applyFloorVisibility(settings) {
    document.documentElement.classList.toggle("ptt-ext-hide-floor", !settings.showFloor);
  }

  // ===== 4.5 推文滑鼠懸停高亮 =====
  function hexToRgba(hex, opacityPct) {
    const cleaned = (hex || "#ffd54f").replace("#", "").trim();
    const full =
      cleaned.length === 3
        ? cleaned
            .split("")
            .map((c) => c + c)
            .join("")
        : cleaned.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    const r = Number.isNaN(num) ? 255 : (num >> 16) & 255;
    const g = Number.isNaN(num) ? 213 : (num >> 8) & 255;
    const b = Number.isNaN(num) ? 79 : num & 255;
    const alpha = Math.min(100, Math.max(0, Number(opacityPct) || 20)) / 100;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function applyPushHoverHighlight(settings) {
    const root = document.documentElement;
    root.classList.toggle("ptt-ext-push-hover", Boolean(settings.pushHoverHighlight));
    const rgba = hexToRgba(settings.pushHoverColor, settings.pushHoverOpacity);
    root.style.setProperty("--ptt-ext-push-hover-bg", rgba);
  }

  // ===== 4.55 推文列表作者 ID 標色 =====
  function getArticleAuthorId() {
    if (cachedAuthorId !== undefined) return cachedAuthorId;
    const metalines = document.querySelectorAll("#main-content .article-metaline");
    for (const line of metalines) {
      const tag = (line.querySelector(".article-meta-tag")?.textContent || "").trim();
      if (tag === "作者") {
        const val = (line.querySelector(".article-meta-value")?.textContent || "").trim();
        const m = val.match(/^([A-Za-z0-9]+)/);
        cachedAuthorId = m ? m[1].toLowerCase() : null;
        return cachedAuthorId;
      }
    }
    cachedAuthorId = null;
    return null;
  }

  function markAuthorPushes() {
    const authorId = getArticleAuthorId();
    if (!authorId) return;
    const userids = document.querySelectorAll("#main-content .push .push-userid");
    userids.forEach((el) => {
      if (el.dataset.pttExtAuthorChecked === "1") return;
      el.dataset.pttExtAuthorChecked = "1";
      const id = (el.textContent || "").trim().toLowerCase();
      if (id === authorId) {
        el.classList.add("ptt-ext-author-id");
      }
    });
  }

  function applyAuthorHighlight(settings) {
    const root = document.documentElement;
    root.classList.toggle("ptt-ext-highlight-author", Boolean(settings.highlightAuthor));
    const color = (settings.authorColor || "#4da6ff").trim();
    root.style.setProperty("--ptt-ext-author-color", color);
  }

  // ===== 4.56 點擊推文列凸顯同 ID 所有推文 =====
  function applySameUserStyle(settings) {
    const root = document.documentElement;
    const enabled = Boolean(settings.sameUserHighlight);
    const style = ["bg-border", "bg-only", "outline"].includes(settings.sameUserStyle)
      ? settings.sameUserStyle
      : "bg-border";
    const color = (settings.sameUserColor || "#4da6ff").trim();
    const rgba = hexToRgba(color, settings.sameUserOpacity);

    root.classList.toggle("ptt-ext-same-user-enabled", enabled);
    root.setAttribute("data-ptt-same-user-style", style);
    root.style.setProperty("--ptt-ext-same-user-color", color);
    root.style.setProperty("--ptt-ext-same-user-bg", rgba);

    if (!enabled && selectedPushUserId) {
      selectedPushUserId = null;
      updateSameUserHighlight();
    }
  }

  function updateSameUserHighlight() {
    const pushes = document.querySelectorAll("#main-content .push");
    let count = 0;

    pushes.forEach((push) => {
      const id = (push.querySelector(".push-userid")?.textContent || "").trim();
      const matched = Boolean(
        selectedPushUserId && id.toLowerCase() === selectedPushUserId.toLowerCase()
      );
      push.classList.toggle("ptt-ext-same-user-highlight", matched);
      if (matched) count++;
    });

    if (!selectedPushUserId || count === 0) {
      if (userHighlightBadgeEl) {
        userHighlightBadgeEl.remove();
        userHighlightBadgeEl = null;
      }
      return;
    }

    if (!userHighlightBadgeEl) {
      userHighlightBadgeEl = document.createElement("div");
      userHighlightBadgeEl.className = "ptt-ext-user-badge";
      document.body.appendChild(userHighlightBadgeEl);
    }

    userHighlightBadgeEl.innerHTML = "";
    const label = document.createElement("span");
    label.innerHTML = `凸顯 ID：<strong></strong>（共 ${count} 則）`;
    label.querySelector("strong").textContent = selectedPushUserId;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.title = "取消凸顯 (Esc)";
    closeBtn.textContent = "✕";
    closeBtn.addEventListener("click", () => {
      selectedPushUserId = null;
      updateSameUserHighlight();
    });

    userHighlightBadgeEl.appendChild(label);
    userHighlightBadgeEl.appendChild(closeBtn);
  }

  function bindPushClickHighlight() {
    if (pushClickHandlerBound) return;
    const mainContent = document.getElementById("main-content");
    if (!mainContent) return;
    pushClickHandlerBound = true;

    mainContent.addEventListener("click", (e) => {
      if (!currentSettings.sameUserHighlight) return;
      // 點擊連結或圖片時不觸發凸顯
      if (e.target.closest("a, img, video, button, input")) return;
      // 使用者正在反白選取文字時不觸發凸顯
      const sel = window.getSelection();
      if (sel && sel.toString().length > 0) return;

      const push = e.target.closest(".push");
      if (!push) return;

      const id = (push.querySelector(".push-userid")?.textContent || "").trim();
      if (!id) return;

      if (selectedPushUserId && selectedPushUserId.toLowerCase() === id.toLowerCase()) {
        selectedPushUserId = null;
      } else {
        selectedPushUserId = id;
      }
      updateSameUserHighlight();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && selectedPushUserId) {
        selectedPushUserId = null;
        updateSameUserHighlight();
      }
    });
  }

  // ===== 4.6 預設自動開啟「推文自動更新」 =====
  function initAutoUpdatePush(settings) {
    if (autoUpdateInitialized || !settings.autoUpdatePush) return;
    const pollingEl = document.getElementById("article-polling");
    if (!pollingEl) return;
    autoUpdateInitialized = true;

    let attempts = 0;
    const MAX_ATTEMPTS = 5;

    function tryEnablePolling() {
      const text = (pollingEl.textContent || "").trim();
      if (!text) return false;
      if (text.includes("已關閉")) {
        pollingEl.click();
        return true;
      }
      // 已經是開啟或其他狀態
      return true;
    }

    // 若 PTT 的 bbs.js 已完成初始化，嘗試點擊開啟；若尚未初始化則監聽變更
    const observer = new MutationObserver(() => {
      const text = (pollingEl.textContent || "").trim();
      if (text.includes("已關閉")) {
        // 稍微延遲確保 PTT 原生 click listener 已綁定完成
        setTimeout(() => {
          if ((pollingEl.textContent || "").includes("已關閉") && attempts < MAX_ATTEMPTS) {
            attempts++;
            pollingEl.click();
          }
          if (!(pollingEl.textContent || "").includes("已關閉") || attempts >= MAX_ATTEMPTS) {
            observer.disconnect();
          }
        }, 80);
      } else if (text) {
        observer.disconnect();
      }
    });

    observer.observe(pollingEl, {
      childList: true,
      characterData: true,
      subtree: true,
    });

    // 若頁面載入時文字已經存在
    if ((pollingEl.textContent || "").includes("已關閉")) {
      setTimeout(() => {
        if ((pollingEl.textContent || "").includes("已關閉")) {
          attempts++;
          tryEnablePolling();
        }
      }, 80);
    }

    // 最多觀察 8 秒避免長期佔用
    setTimeout(() => observer.disconnect(), 8000);
  }

  // ===== 4.7 監聽推文自動更新後的新增推文，補上樓層與自動開圖 =====
  function observeDynamicPushes() {
    if (mainContentObserverStarted) return;
    const mainContent = document.getElementById("main-content");
    if (!mainContent) return;
    mainContentObserverStarted = true;

    const observer = new MutationObserver((mutations) => {
      let hasNewPush = false;
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (
            node.nodeType === Node.ELEMENT_NODE &&
            (node.classList.contains("push") || node.querySelector?.(".push"))
          ) {
            hasNewPush = true;
            break;
          }
        }
        if (hasNewPush) break;
      }
      if (hasNewPush) {
        addPushFloors();
        markAuthorPushes();
        updateSameUserHighlight();
        processImages();
      }
    });

    observer.observe(mainContent, { childList: true });
  }

  // ===== 5. 看板文章列表新增「爆文」按鈕 =====
  function addHotArticlesButton() {
    const dirGroup = document.querySelector(".action-bar .btn-group.btn-group-dir");
    const searchForm = document.getElementById("search-bar");
    if (!dirGroup || !searchForm) return;
    if (dirGroup.querySelector(".ptt-ext-hot-btn")) return;

    const hotBtn = document.createElement("a");
    hotBtn.className = "btn ptt-ext-hot-btn";
    hotBtn.textContent = "爆文";
    hotBtn.href = "#";
    hotBtn.title = "搜尋推文數達 100 以上的爆文 (recommend:100)";

    // 若目前已經在搜尋 recommend:100，標示為選中狀態
    const currentParams = new URLSearchParams(window.location.search);
    if ((currentParams.get("q") || "").trim().toLowerCase() === "recommend:100") {
      hotBtn.classList.add("selected");
    }

    hotBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const input = searchForm.querySelector('input[name="q"], input.query');
      if (input) {
        input.value = "recommend:100";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        searchForm.submit();
      }
    });

    dirGroup.appendChild(hotBtn);
  }

  // ===== 初始化與設定同步 =====
  function applyAllSettings(settings) {
    currentSettings = { ...DEFAULT_SETTINGS, ...settings };
    applyFont(currentSettings);
    applyImageMode(currentSettings);
    applyFloorVisibility(currentSettings);
    applyPushHoverHighlight(currentSettings);
    applyAuthorHighlight(currentSettings);
    applySameUserStyle(currentSettings);
    addPushFloors();
    markAuthorPushes();
    bindPushClickHighlight();
    bindToggleImagesHotkey();
    processImages();
    addHotArticlesButton();
    initAutoUpdatePush(currentSettings);
    observeDynamicPushes();
  }

  if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
    chrome.storage.local.get(null, (localItems) => {
      if (chrome.runtime.lastError) {
        applyAllSettings(DEFAULT_SETTINGS);
        return;
      }
      if (localItems && Object.keys(localItems).length > 0) {
        applyAllSettings({ ...DEFAULT_SETTINGS, ...localItems });
      } else if (chrome.storage.sync) {
        // 首次切換至 local 時，相容讀取既有 sync 設定
        chrome.storage.sync.get(DEFAULT_SETTINGS, (syncItems) => {
          const merged = chrome.runtime.lastError
            ? { ...DEFAULT_SETTINGS }
            : { ...DEFAULT_SETTINGS, ...syncItems };
          chrome.storage.local.set(merged);
          applyAllSettings(merged);
        });
      } else {
        applyAllSettings(DEFAULT_SETTINGS);
      }
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") return;
      const updated = { ...currentSettings };
      for (const [key, { newValue }] of Object.entries(changes)) {
        updated[key] = newValue;
      }
      applyAllSettings(updated);
    });
  } else {
    applyAllSettings(DEFAULT_SETTINGS);
  }
})();
