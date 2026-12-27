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
    statusText: document.getElementById("statusText"),
  };

  let statusTimer = null;
  let saveDebounceTimer = null;

  function showSavedStatus() {
    els.statusText.textContent = "已儲存並即時套用至 PTT 頁面";
    els.statusText.classList.add("saved");
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      els.statusText.textContent = "設定會自動儲存並即時套用";
      els.statusText.classList.remove("saved");
    }, 1500);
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
})();
