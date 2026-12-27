(() => {
  "use strict";

  const DEFAULT_SETTINGS = {
    autoImage: true,
    imageMode: "fit",
    imageMaxWidthPct: 80,
    showFloor: true,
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

  function updateVisibility() {
    els.imageOptions.classList.toggle("disabled-block", !els.autoImage.checked);
    els.percentControl.classList.toggle("hidden", els.imageMode.value !== "percent");
    els.customFontGroup.classList.toggle("hidden", els.fontFamily.value !== "custom");
  }

  function saveSettings() {
    const settings = {
      autoImage: els.autoImage.checked,
      imageMode: els.imageMode.value,
      imageMaxWidthPct: Number(els.imageMaxWidthPct.value),
      showFloor: els.showFloor.checked,
      fontFamily: els.fontFamily.value,
      customFont: els.customFont.value.trim(),
    };
    chrome.storage.sync.set(settings, showSavedStatus);
  }

  // 載入已儲存設定
  chrome.storage.sync.get(DEFAULT_SETTINGS, (items) => {
    els.autoImage.checked = Boolean(items.autoImage);
    els.imageMode.value = items.imageMode || "fit";
    els.imageMaxWidthPct.value = items.imageMaxWidthPct || 80;
    els.percentValue.textContent = `${els.imageMaxWidthPct.value}%`;
    els.fontFamily.value = items.fontFamily || "Microsoft JhengHei";
    els.customFont.value = items.customFont || "";
    els.showFloor.checked = Boolean(items.showFloor);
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
})();
