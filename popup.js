(() => {
  "use strict";

  const DEFAULT_SETTINGS = {
    autoImage: true,
    imageMode: "percent",
    imageMaxWidthPct: 80,
    toggleImagesHotkeyEnabled: true,
    toggleImagesHotkey: "Alt+Q",
    showFloor: true,
    autoUpdatePush: true,
    highlightAuthor: true,
    authorColor: "#4da6ff",
    sameUserHighlight: true,
    sameUserStyle: "bg-border",
    sameUserColor: "#4da6ff",
    sameUserOpacity: 25,
    pushHoverHighlight: true,
    pushHoverColor: "#ffd54f",
    pushHoverOpacity: 20,
    fontFamily: "Microsoft JhengHei",
    customFont: "",
  };

  const els = {
    autoImage: document.getElementById("autoImage"),
    imageOptions: document.getElementById("imageOptions"),
    imageMode: document.getElementById("imageMode"),
    percentControl: document.getElementById("percentControl"),
    imageMaxWidthPct: document.getElementById("imageMaxWidthPct"),
    percentValue: document.getElementById("percentValue"),
    toggleImagesHotkeyEnabled: document.getElementById("toggleImagesHotkeyEnabled"),
    toggleImagesHotkeyOptions: document.getElementById("toggleImagesHotkeyOptions"),
    toggleImagesHotkey: document.getElementById("toggleImagesHotkey"),
    resetImagesHotkey: document.getElementById("resetImagesHotkey"),
    fontFamily: document.getElementById("fontFamily"),
    customFontGroup: document.getElementById("customFontGroup"),
    customFont: document.getElementById("customFont"),
    showFloor: document.getElementById("showFloor"),
    autoUpdatePush: document.getElementById("autoUpdatePush"),
    highlightAuthor: document.getElementById("highlightAuthor"),
    authorColorOptions: document.getElementById("authorColorOptions"),
    authorColor: document.getElementById("authorColor"),
    authorColorText: document.getElementById("authorColorText"),
    authorColorPreview: document.getElementById("authorColorPreview"),
    resetAuthorColor: document.getElementById("resetAuthorColor"),
    sameUserHighlight: document.getElementById("sameUserHighlight"),
    sameUserOptions: document.getElementById("sameUserOptions"),
    sameUserStyle: document.getElementById("sameUserStyle"),
    sameUserColor: document.getElementById("sameUserColor"),
    sameUserColorText: document.getElementById("sameUserColorText"),
    resetSameUserColor: document.getElementById("resetSameUserColor"),
    sameUserOpacityGroup: document.getElementById("sameUserOpacityGroup"),
    sameUserOpacity: document.getElementById("sameUserOpacity"),
    sameUserOpacityValue: document.getElementById("sameUserOpacityValue"),
    sameUserPreview: document.getElementById("sameUserPreview"),
    pushHoverHighlight: document.getElementById("pushHoverHighlight"),
    pushHoverOptions: document.getElementById("pushHoverOptions"),
    pushHoverColor: document.getElementById("pushHoverColor"),
    pushHoverColorText: document.getElementById("pushHoverColorText"),
    resetPushHoverColor: document.getElementById("resetPushHoverColor"),
    pushHoverOpacity: document.getElementById("pushHoverOpacity"),
    pushHoverOpacityValue: document.getElementById("pushHoverOpacityValue"),
    pushHoverPreview: document.getElementById("pushHoverPreview"),
    exportSettingsBtn: document.getElementById("exportSettingsBtn"),
    copySettingsBtn: document.getElementById("copySettingsBtn"),
    importFileBtn: document.getElementById("importFileBtn"),
    importSettingsFile: document.getElementById("importSettingsFile"),
    fileImportBanner: document.getElementById("fileImportBanner"),
    bannerSelectFileBtn: document.getElementById("bannerSelectFileBtn"),
    bannerImportStatus: document.getElementById("bannerImportStatus"),
    togglePasteImportBtn: document.getElementById("togglePasteImportBtn"),
    pasteImportGroup: document.getElementById("pasteImportGroup"),
    importJsonText: document.getElementById("importJsonText"),
    applyPasteImportBtn: document.getElementById("applyPasteImportBtn"),
    cancelPasteImportBtn: document.getElementById("cancelPasteImportBtn"),
    statusText: document.getElementById("statusText"),
  };

  const urlParams = new URLSearchParams(window.location.search);
  const isFullPage = urlParams.get("full") === "1";
  const isImportMode = urlParams.get("import") === "1";
  if (isFullPage) {
    document.body.classList.add("full-page");
  }
  if (isImportMode && els.fileImportBanner) {
    els.fileImportBanner.classList.remove("hidden");
  }

  let statusTimer = null;
  let saveDebounceTimer = null;

  function showStatusMessage(message, type = "saved") {
    els.statusText.textContent = message;
    els.statusText.classList.remove("saved", "error");
    els.statusText.classList.add(type);
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      els.statusText.textContent = "設定會自動儲存並即時套用";
      els.statusText.classList.remove("saved", "error");
    }, 2500);
  }

  function showSavedStatus() {
    showStatusMessage("已儲存並即時套用至 PTT 頁面", "saved");
  }

  function hexToRgba(hex, opacityPct) {
    const cleaned = (hex || "#ffd54f").replace("#", "").trim();
    const num = parseInt(cleaned.padEnd(6, "0").slice(0, 6), 16);
    const r = Number.isNaN(num) ? 255 : (num >> 16) & 255;
    const g = Number.isNaN(num) ? 213 : (num >> 8) & 255;
    const b = Number.isNaN(num) ? 79 : num & 255;
    return `rgba(${r}, ${g}, ${b}, ${(Number(opacityPct) || 20) / 100})`;
  }

  function updateVisibility() {
    els.imageOptions.classList.toggle("disabled-block", !els.autoImage.checked);
    els.percentControl.classList.toggle("hidden", els.imageMode.value !== "percent");
    els.toggleImagesHotkeyOptions.classList.toggle(
      "disabled-block",
      !els.toggleImagesHotkeyEnabled.checked
    );
    els.customFontGroup.classList.toggle("hidden", els.fontFamily.value !== "custom");
    els.pushHoverOptions.classList.toggle("disabled-block", !els.pushHoverHighlight.checked);
    els.authorColorOptions.classList.toggle("disabled-block", !els.highlightAuthor.checked);
    els.sameUserOptions.classList.toggle("disabled-block", !els.sameUserHighlight.checked);
    els.sameUserOpacityGroup.classList.toggle("hidden", els.sameUserStyle.value === "outline");

    const authorClr = els.authorColor.value || "#4da6ff";
    els.authorColorText.textContent = authorClr.toUpperCase();
    els.authorColorPreview.style.color = authorClr;

    const sameClr = els.sameUserColor.value || "#4da6ff";
    const sameOp = Number(els.sameUserOpacity.value) || 25;
    const sameStyle = els.sameUserStyle.value || "bg-border";
    els.sameUserColorText.textContent = sameClr.toUpperCase();
    els.sameUserOpacityValue.textContent = `${sameOp}%`;
    if (sameStyle === "outline") {
      els.sameUserPreview.style.backgroundColor = "transparent";
      els.sameUserPreview.style.boxShadow = `inset 0 0 0 1px ${sameClr}`;
    } else if (sameStyle === "bg-only") {
      els.sameUserPreview.style.backgroundColor = hexToRgba(sameClr, sameOp);
      els.sameUserPreview.style.boxShadow = "none";
    } else {
      els.sameUserPreview.style.backgroundColor = hexToRgba(sameClr, sameOp);
      els.sameUserPreview.style.boxShadow = `inset 3px 0 0 ${sameClr}`;
    }

    const color = els.pushHoverColor.value || "#ffd54f";
    const opacity = Number(els.pushHoverOpacity.value) || 20;
    els.pushHoverColorText.textContent = color.toUpperCase();
    els.pushHoverOpacityValue.textContent = `${opacity}%`;
    els.pushHoverPreview.style.backgroundColor = hexToRgba(color, opacity);
  }

  function getCurrentFormSettings() {
    const hotkeyVal = els.toggleImagesHotkey.value.trim();
    return {
      autoImage: els.autoImage.checked,
      imageMode: els.imageMode.value,
      imageMaxWidthPct: Number(els.imageMaxWidthPct.value),
      toggleImagesHotkeyEnabled: els.toggleImagesHotkeyEnabled.checked,
      toggleImagesHotkey:
        hotkeyVal && hotkeyVal !== "請按下熱鍵..."
          ? hotkeyVal
          : previousHotkey || DEFAULT_SETTINGS.toggleImagesHotkey,
      showFloor: els.showFloor.checked,
      autoUpdatePush: els.autoUpdatePush.checked,
      highlightAuthor: els.highlightAuthor.checked,
      authorColor: els.authorColor.value,
      sameUserHighlight: els.sameUserHighlight.checked,
      sameUserStyle: els.sameUserStyle.value,
      sameUserColor: els.sameUserColor.value,
      sameUserOpacity: Number(els.sameUserOpacity.value),
      pushHoverHighlight: els.pushHoverHighlight.checked,
      pushHoverColor: els.pushHoverColor.value,
      pushHoverOpacity: Number(els.pushHoverOpacity.value),
      fontFamily: els.fontFamily.value,
      customFont: els.customFont.value.trim(),
    };
  }

  function saveSettings(immediate = true) {
    clearTimeout(saveDebounceTimer);
    const persist = () => {
      const settings = getCurrentFormSettings();
      chrome.storage.local.set(settings, () => {
        if (!chrome.runtime.lastError) {
          showSavedStatus();
        }
      });
    };
    if (immediate) {
      persist();
    } else {
      saveDebounceTimer = setTimeout(persist, 150);
    }
  }

  function applySettingsToForm(items) {
    els.autoImage.checked = Boolean(items.autoImage);
    els.imageMode.value = items.imageMode || "percent";
    els.imageMaxWidthPct.value = items.imageMaxWidthPct || 80;
    els.percentValue.textContent = `${els.imageMaxWidthPct.value}%`;
    els.toggleImagesHotkeyEnabled.checked = Boolean(items.toggleImagesHotkeyEnabled);
    els.toggleImagesHotkey.value = items.toggleImagesHotkey || DEFAULT_SETTINGS.toggleImagesHotkey;
    previousHotkey = els.toggleImagesHotkey.value;
    els.fontFamily.value = items.fontFamily || "Microsoft JhengHei";
    els.customFont.value = items.customFont || "";
    els.showFloor.checked = Boolean(items.showFloor);
    els.autoUpdatePush.checked = Boolean(items.autoUpdatePush);
    els.highlightAuthor.checked = Boolean(items.highlightAuthor);
    els.authorColor.value = items.authorColor || "#4da6ff";
    els.sameUserHighlight.checked = Boolean(items.sameUserHighlight);
    els.sameUserStyle.value = items.sameUserStyle || "bg-border";
    els.sameUserColor.value = items.sameUserColor || "#4da6ff";
    els.sameUserOpacity.value = items.sameUserOpacity || 25;
    els.pushHoverHighlight.checked = Boolean(items.pushHoverHighlight);
    els.pushHoverColor.value = items.pushHoverColor || "#ffd54f";
    els.pushHoverOpacity.value = items.pushHoverOpacity || 20;
    updateVisibility();
  }

  // 熱鍵錄製邏輯
  let previousHotkey = DEFAULT_SETTINGS.toggleImagesHotkey;

  // 載入已儲存設定（優先 local，首次升級相容讀取既有 sync 設定）
  chrome.storage.local.get(null, (localItems) => {
    if (!chrome.runtime.lastError && localItems && Object.keys(localItems).length > 0) {
      applySettingsToForm({ ...DEFAULT_SETTINGS, ...localItems });
    } else if (chrome.storage.sync) {
      chrome.storage.sync.get(DEFAULT_SETTINGS, (syncItems) => {
        const merged = chrome.runtime.lastError
          ? { ...DEFAULT_SETTINGS }
          : { ...DEFAULT_SETTINGS, ...syncItems };
        chrome.storage.local.set(merged);
        applySettingsToForm(merged);
      });
    } else {
      applySettingsToForm(DEFAULT_SETTINGS);
    }
  });

  els.autoImage.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.imageMode.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.imageMaxWidthPct.addEventListener("input", () => {
    els.percentValue.textContent = `${els.imageMaxWidthPct.value}%`;
    saveSettings(false);
  });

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

  els.toggleImagesHotkeyEnabled.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.toggleImagesHotkey.addEventListener("focus", () => {
    previousHotkey = els.toggleImagesHotkey.value || DEFAULT_SETTINGS.toggleImagesHotkey;
    els.toggleImagesHotkey.classList.add("recording");
    els.toggleImagesHotkey.value = "請按下熱鍵...";
  });

  els.toggleImagesHotkey.addEventListener("blur", () => {
    els.toggleImagesHotkey.classList.remove("recording");
    if (els.toggleImagesHotkey.value === "請按下熱鍵...") {
      els.toggleImagesHotkey.value = previousHotkey;
    }
  });

  els.toggleImagesHotkey.addEventListener("keydown", (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.key === "Escape") {
      els.toggleImagesHotkey.value = previousHotkey;
      els.toggleImagesHotkey.blur();
      return;
    }

    const combo = formatHotkeyEvent(e);
    if (!combo) return;

    previousHotkey = combo;
    els.toggleImagesHotkey.value = combo;
    els.toggleImagesHotkey.blur();
    saveSettings();
  });

  els.resetImagesHotkey.addEventListener("click", () => {
    previousHotkey = DEFAULT_SETTINGS.toggleImagesHotkey;
    els.toggleImagesHotkey.value = DEFAULT_SETTINGS.toggleImagesHotkey;
    saveSettings();
  });

  els.fontFamily.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.customFont.addEventListener("input", () => {
    saveSettings(false);
  });

  els.showFloor.addEventListener("change", () => {
    saveSettings();
  });

  els.autoUpdatePush.addEventListener("change", () => {
    saveSettings();
  });

  els.highlightAuthor.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.authorColor.addEventListener("input", () => {
    updateVisibility();
    saveSettings(false);
  });

  els.resetAuthorColor.addEventListener("click", () => {
    els.authorColor.value = DEFAULT_SETTINGS.authorColor;
    updateVisibility();
    saveSettings();
  });

  els.sameUserHighlight.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.sameUserStyle.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.sameUserColor.addEventListener("input", () => {
    updateVisibility();
    saveSettings(false);
  });

  els.sameUserOpacity.addEventListener("input", () => {
    updateVisibility();
    saveSettings(false);
  });

  els.resetSameUserColor.addEventListener("click", () => {
    els.sameUserStyle.value = DEFAULT_SETTINGS.sameUserStyle;
    els.sameUserColor.value = DEFAULT_SETTINGS.sameUserColor;
    els.sameUserOpacity.value = DEFAULT_SETTINGS.sameUserOpacity;
    updateVisibility();
    saveSettings();
  });

  els.pushHoverHighlight.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.pushHoverColor.addEventListener("input", () => {
    updateVisibility();
    saveSettings(false);
  });

  els.pushHoverOpacity.addEventListener("input", () => {
    updateVisibility();
    saveSettings(false);
  });

  els.resetPushHoverColor.addEventListener("click", () => {
    els.pushHoverColor.value = DEFAULT_SETTINGS.pushHoverColor;
    els.pushHoverOpacity.value = DEFAULT_SETTINGS.pushHoverOpacity;
    updateVisibility();
    saveSettings();
  });

  // ===== 設定匯出與匯入 =====
  function buildExportPayload() {
    return {
      app: "ptt-edge-extension",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: getCurrentFormSettings(),
    };
  }

  function sanitizeImportedSettings(raw) {
    const source = raw && typeof raw === "object" && raw.settings && typeof raw.settings === "object"
      ? raw.settings
      : raw;

    if (!source || typeof source !== "object" || Array.isArray(source)) {
      throw new Error("格式錯誤：找不到有效的設定物件");
    }

    const clamp = (val, min, max, fallback) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    };

    const validHex = (val, fallback) =>
      typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

    const merged = { ...DEFAULT_SETTINGS };

    if ("autoImage" in source) merged.autoImage = Boolean(source.autoImage);
    if (["percent", "fit", "original"].includes(source.imageMode)) {
      merged.imageMode = source.imageMode;
    }
    if ("imageMaxWidthPct" in source) {
      merged.imageMaxWidthPct = clamp(source.imageMaxWidthPct, 10, 100, DEFAULT_SETTINGS.imageMaxWidthPct);
    }
    if ("toggleImagesHotkeyEnabled" in source) {
      merged.toggleImagesHotkeyEnabled = Boolean(source.toggleImagesHotkeyEnabled);
    }
    if (typeof source.toggleImagesHotkey === "string" && source.toggleImagesHotkey.trim()) {
      merged.toggleImagesHotkey = source.toggleImagesHotkey.trim();
    }
    if ("showFloor" in source) merged.showFloor = Boolean(source.showFloor);
    if ("autoUpdatePush" in source) merged.autoUpdatePush = Boolean(source.autoUpdatePush);
    if ("highlightAuthor" in source) merged.highlightAuthor = Boolean(source.highlightAuthor);
    if ("authorColor" in source) {
      merged.authorColor = validHex(source.authorColor, DEFAULT_SETTINGS.authorColor);
    }
    if ("sameUserHighlight" in source) merged.sameUserHighlight = Boolean(source.sameUserHighlight);
    if (["bg-border", "bg-only", "outline"].includes(source.sameUserStyle)) {
      merged.sameUserStyle = source.sameUserStyle;
    }
    if ("sameUserColor" in source) {
      merged.sameUserColor = validHex(source.sameUserColor, DEFAULT_SETTINGS.sameUserColor);
    }
    if ("sameUserOpacity" in source) {
      merged.sameUserOpacity = clamp(source.sameUserOpacity, 5, 100, DEFAULT_SETTINGS.sameUserOpacity);
    }
    if ("pushHoverHighlight" in source) {
      merged.pushHoverHighlight = Boolean(source.pushHoverHighlight);
    }
    if ("pushHoverColor" in source) {
      merged.pushHoverColor = validHex(source.pushHoverColor, DEFAULT_SETTINGS.pushHoverColor);
    }
    if ("pushHoverOpacity" in source) {
      merged.pushHoverOpacity = clamp(source.pushHoverOpacity, 5, 100, DEFAULT_SETTINGS.pushHoverOpacity);
    }
    if (typeof source.fontFamily === "string" && source.fontFamily.trim()) {
      merged.fontFamily = source.fontFamily.trim();
    }
    if (typeof source.customFont === "string") {
      merged.customFont = source.customFont.trim();
    }

    return merged;
  }

  function setBannerStatus(message, type) {
    if (!els.bannerImportStatus) return;
    els.bannerImportStatus.textContent = message;
    els.bannerImportStatus.classList.remove("saved", "error");
    if (type) els.bannerImportStatus.classList.add(type);
  }

  function importFromJsonString(jsonText) {
    try {
      const parsed = JSON.parse(jsonText);
      const sanitized = sanitizeImportedSettings(parsed);
      chrome.storage.local.set(sanitized, () => {
        if (chrome.runtime.lastError) {
          showStatusMessage("匯入儲存失敗，請重試", "error");
          setBannerStatus("匯入儲存失敗，請重試", "error");
          return;
        }
        applySettingsToForm(sanitized);
        els.pasteImportGroup.classList.add("hidden");
        els.importJsonText.value = "";
        showStatusMessage("已成功匯入並套用所有設定！", "saved");
        setBannerStatus("已成功匯入並套用所有設定！（已即時同步至 PTT 分頁）", "saved");
      });
    } catch (err) {
      const msg = `匯入失敗：${err.message || "JSON 格式不正確"}`;
      showStatusMessage(msg, "error");
      setBannerStatus(msg, "error");
    }
  }

  function readAndImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importFromJsonString(String(reader.result || ""));
    };
    reader.onerror = () => {
      showStatusMessage("讀取檔案失敗，請重試", "error");
      setBannerStatus("讀取檔案失敗，請重試", "error");
    };
    reader.readAsText(file, "utf-8");
  }

  els.exportSettingsBtn.addEventListener("click", () => {
    const json = JSON.stringify(buildExportPayload(), null, 2);
    // 使用 data URL 避免 Popup 失焦關閉時釋放 blob URL 導致產生 .crdownload
    const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = "ptt-extension-settings.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    showStatusMessage("已匯出 ptt-extension-settings.json", "saved");
  });

  els.copySettingsBtn.addEventListener("click", async () => {
    const json = JSON.stringify(buildExportPayload(), null, 2);
    try {
      await navigator.clipboard.writeText(json);
      showStatusMessage("已複製設定 JSON 到剪貼簿", "saved");
    } catch {
      showStatusMessage("複製失敗，請改用「匯出 JSON 檔」", "error");
    }
  });

  els.importFileBtn.addEventListener("click", () => {
    // Windows 擴充功能彈出視窗開啟系統選檔會自動關閉，故切換到獨立分頁進行選檔匯入
    if (!isFullPage && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?full=1&import=1") });
      return;
    }
    els.importSettingsFile.value = "";
    els.importSettingsFile.click();
  });

  if (els.bannerSelectFileBtn) {
    els.bannerSelectFileBtn.addEventListener("click", () => {
      els.importSettingsFile.value = "";
      els.importSettingsFile.click();
    });
  }

  if (els.fileImportBanner) {
    els.fileImportBanner.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.fileImportBanner.classList.add("dragover");
    });
    els.fileImportBanner.addEventListener("dragleave", () => {
      els.fileImportBanner.classList.remove("dragover");
    });
    els.fileImportBanner.addEventListener("drop", (e) => {
      e.preventDefault();
      els.fileImportBanner.classList.remove("dragover");
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      readAndImportFile(file);
    });
  }

  els.importSettingsFile.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    readAndImportFile(file);
  });

  els.togglePasteImportBtn.addEventListener("click", () => {
    els.pasteImportGroup.classList.toggle("hidden");
    if (!els.pasteImportGroup.classList.contains("hidden")) {
      els.importJsonText.focus();
    }
  });

  els.cancelPasteImportBtn.addEventListener("click", () => {
    els.pasteImportGroup.classList.add("hidden");
    els.importJsonText.value = "";
  });

  els.applyPasteImportBtn.addEventListener("click", () => {
    const text = els.importJsonText.value.trim();
    if (!text) {
      showStatusMessage("請先貼上設定 JSON 內容", "error");
      return;
    }
    importFromJsonString(text);
  });
})();
