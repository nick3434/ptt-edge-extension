# PTT 增強工具 (Edge / Chrome 擴充功能)

專為 PTT 網頁版（`https://www.ptt.cc/bbs/*`）設計的 Chromium（Manifest V3）瀏覽器擴充功能，支援 **Microsoft Edge** 與 **Google Chrome**（及其他 Chromium 核心瀏覽器），提供自動開圖、推文樓層、推文懸停高亮、字型切換與看板「爆文」快捷搜尋等功能。

## 專案功能

1. **僅於 PTT 網頁版生效**
   - 僅在 `https://www.ptt.cc/bbs/*`（包含首頁、各看板列表、文章與搜尋頁面）啟用，不影響其他網站。

2. **常見圖床自動開圖與顯示模式**
   - 針對文章與推文中的圖片連結自動展開，並自動加上 `referrerPolicy="no-referrer"` 解決部分圖床（如 Imgur）因擋 Referer 無法顯示的問題。
   - **支援圖床與格式**：
     - Imgur：`i.imgur.com` 直連、`imgur.com/<id>` 無副檔名連結、`.gifv` 自動轉 `<video>` 播放
     - meee.com.tw：`i.meee.com.tw` 與無副檔名 `meee.com.tw/<id>`
     - 其他常見圖床：`i.mopix.cc`、`i.ibb.co`、`i.postimg.cc`、`pbs.twimg.com/media/...`、`i.redd.it`、`files.catbox.moe`、`cdn.discordapp.com`、`media.discordapp.net`、`duk.tw`、`upload.cc`、`gyazo.com`、`drive.google.com` 及所有常見直連圖片副檔名（`.jpg` / `.jpeg` / `.png` / `.gif` / `.webp` / `.avif` / `.bmp` / `.svg`）
   - 自動偵測 PTT 原生 `.richcontent` 圖片，避免重複開圖，並統一套用尺寸模式。
   - **可自訂圖片顯示模式（所有模式皆保留原始圖片長寬比）**：
     - 最大寬度為目前視窗寬度的百分比（預設 `80%`，可調 `10%`～`100%`）
     - 符合螢幕寬度
     - 原始大小
   - **圖片顯示切換熱鍵**：支援一鍵開啟／隱藏頁面上所有圖片（含 PTT 原生與擴充功能展開的圖片），預設熱鍵為 `Alt+Q`，可於設定中自由開關與錄製自訂熱鍵。

3. **推文樓層顯示**
   - 在每則下方推文左側自動顯示樓層編號（`1F`、`2F`、`3F`…），可於設定中自由開關。

4. **預設開啟推文自動更新**
   - 進入文章頁面時可預設自動啟用頁面最下方的「推文自動更新」，並可在擴充功能設定中自由開關此預設值；自動更新載入的新推文也會自動補上樓層、作者標色與自動開圖。

5. **推文作者 ID 標色**
   - 在下方推文列表中自動辨識文章作者（原 PO），將其 ID 預設套用藍色（`#4DA6FF`），可自由開關並自訂顏色。

6. **點擊推文凸顯同 ID 所有推文**
   - 點擊任意一則推文列，即會凸顯該 ID 在整篇文章中的所有推文，並在右下角顯示該 ID 的推文總數；再次點擊同 ID、按 `Esc` 或點擊右下角 `✕` 即可取消。點擊連結或反白選取文字時不會誤觸。
   - 可於設定自由開關，並自訂**凸顯樣式**（底色 + 左側標記線／僅底色／僅外框線）、**顏色**與**底色透明度**。

7. **推文滑鼠懸停高亮**
   - 滑鼠移至下方推文列時自動高亮背景，方便閱讀長推文串。
   - 可自由開關此功能，並自訂**高亮顏色**與**透明度（不透明度 `5%`～`100%`）**，設定介面提供即時黑底預覽。

8. **網頁字型切換**
   - 預設採用 **微軟正黑體**，可切換新細明體、標楷體、思源黑體（Noto Sans TC）、蘋方體（PingFang TC）、等寬字型、PTT 原始字型，或自行輸入本機已安裝的字型名稱。

9. **看板文章列表「爆文」按鈕**
   - 在各看板文章列表左上角「看板」「精華區」右側新增 **爆文** 按鈕，點擊後會自動在「搜尋文章」欄位輸入 `recommend:100` 並送出搜尋。

10. **設定即時套用與匯出／匯入**
    - 所有設定透過 `chrome.storage.local` 自動儲存，變更後無需重新整理頁面即會即時反映在已開啟的 PTT 分頁上。
    - 支援將所有設定匯出為 JSON 檔或複製到剪貼簿，並可透過選擇檔案或貼上 JSON 在其他電腦一鍵還原。

---

## 安裝方式

先下載或 clone 本專案至本機資料夾：

```bash
git clone git@github.com:nick3434/ptt-edge-extension.git
```

### Microsoft Edge
1. 在網址列輸入並前往：`edge://extensions/`
2. 開啟頁面中的 **開發人員模式**（Developer mode）。
3. 點擊 **載入解壓縮**（Load unpacked），選擇本專案資料夾（內含 `manifest.json` 的目錄）。

### Google Chrome
1. 在網址列輸入並前往：`chrome://extensions/`
2. 開啟右上角的 **開發人員模式**（Developer mode）。
3. 點擊左上角 **載入未封裝項目**（Load unpacked），選擇本專案資料夾（內含 `manifest.json` 的目錄）。

### 開始使用
- 安裝完成後開啟任意 PTT 看板頁面（例如 `https://www.ptt.cc/bbs/MobileComm/index.html`）即可使用；點擊瀏覽器右上角擴充功能圖示可隨時調整設定。
- 若之後拉取更新，回到 `edge://extensions/` 或 `chrome://extensions/` 點擊此擴充功能的「重新載入」按鈕即可套用最新版。

---

## 專案結構

```text
ptt-edge-extension/
├── manifest.json   # Manifest V3 擴充功能設定
├── content.js      # PTT 頁面增強核心腳本
├── content.css     # 圖片尺寸、樓層、懸停高亮與爆文按鈕樣式
├── popup.html      # 擴充功能設定視窗結構
├── popup.css       # 設定視窗樣式
├── popup.js        # 設定讀寫與即時預覽邏輯
└── icons/          # 擴充功能圖示 (16 / 48 / 128 px)
```
