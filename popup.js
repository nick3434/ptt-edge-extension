(() => {
  "use strict";

  const DEFAULT_SETTINGS = {
    autoImage: true,
    imageMode: "percent",
    imageMaxWidthPct: 80,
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
    sameUserHighlight: document.getElementById("sameUserHighlight"),
    sameUserOptions: document.getElementById("sameUserOptions"),
    sameUserStyle: document.getElementById("sameUserStyle"),
    sameUserColor: document.getElementById("sameUserColor"),
    sameUserColorText: document.getElementById("sameUserColorText"),
    sameUserOpacityGroup: document.getElementById("sameUserOpacityGroup"),
    sameUserOpacity: document.getElementById("sameUserOpacity"),
    sameUserOpacityValue: document.getElementById("sameUserOpacityValue"),
    sameUserPreview: document.getElementById("sameUserPreview"),
    pushHoverHighlight: document.getElementById("pushHoverHighlight"),
    pushHoverOptions: document.getElementById("pushHoverOptions"),
    pushHoverColor: document.getElementById("pushHoverColor"),
    pushHoverColorText: document.getElementById("pushHoverColorText"),
    pushHoverOpacity: document.getElementById("pushHoverOpacity"),
    pushHoverOpacityValue: document.getElementById("pushHoverOpacityValue"),
    pushHoverPreview: document.getElementById("pushHoverPreview"),
    statusText: document.getElementById("statusText"),
  };

  let saveTimer = null;

  function showSavedStatus() {
    els.statusText.textContent = "已儲存並即時套用至 PTT 頁面";
    els.statusText.classList.add("saved");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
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

  function saveSettings() {
    const settings = {
      autoImage: els.autoImage.checked,
      imageMode: els.imageMode.value,
      imageMaxWidthPct: Number(els.imageMaxWidthPct.value),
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
    chrome.storage.sync.set(settings, showSavedStatus);
  }

  // 載入已儲存設定
  chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
    els.autoImage.checked = Boolean(items.autoImage);
    els.imageMode.value = items.imageMode || "percent";
    els.imageMaxWidthPct.value = items.imageMaxWidthPct || 80;
    els.percentValue.textContent = `${els.imageMaxWidthPct.value}%`;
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
    saveSettings();
  });

  els.fontFamily.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.customFont.addEventListener("input", () => {
    saveSettings();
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
    saveSettings();
  });

  els.sameUserOpacity.addEventListener("input", () => {
    updateVisibility();
    saveSettings();
  });

  els.pushHoverHighlight.addEventListener("change", () => {
    updateVisibility();
    saveSettings();
  });

  els.pushHoverColor.addEventListener("input", () => {
    updateVisibility();
    saveSettings();
  });

  els.pushHoverOpacity.addEventListener("input", () => {
    updateVisibility();
    saveSettings();
  });
})();
