# A1 Firmware Change Log

## 1.0.25 — 2026-12-30

- 開機燈板通電後送「燈全關」指令（開機閃燈對策）。
- 開機動畫途中關機時，燈板保持供電到整機斷電。
- 充電畫面改為直立電池動畫；充電時藍牙保持開啟。
- EP、RF、EMS 參數沿用 1.0.22。

## 1.0.24 — 充電鎖定測試版 / Preview

充電鎖定測試版。請先拔除充電線再用手機更新。實機插拔與螢幕顯示待驗證。

- 開機動畫、藍牙等待、模式選擇、療程及換邊暫停期間均偵測充電訊號。
- 偵測到充電時停止療程、關閉升壓及燈光，切換到充電圖示。滿電後顯示滿電圖示。
- 充電期間中斷藍牙並鎖定按鍵，包含工程模式快捷鍵。拔線後回到關機待機，不自動續作。若按住按鍵，需先放開再重新開機。
- 沿用 1.0.22 的 EP、RF、EMS 參數。1.0.22 仍可選取。

Charging lock preview. Disconnect the charger before updating. Physical display and plug/unplug behavior still need device testing.

- Detect charging during startup, pairing, mode selection, treatment and the halfway pause.
- Stop treatment, boost and lighting. Show charging and full battery icons.
- Disconnect BLE and lock keys including the engineering shortcut. Unplugging returns to idle without resuming treatment. Release any held key before powering on.
- EP, RF and EMS settings are unchanged from 1.0.22, which remains available.

## 1.0.22 — 2026-12-24

本次正式版取代同號測試版。已安裝舊 1.0.22 的使用者請重新讀取 GitHub 清單，手動選取 1.0.22 重新安裝。僅看版本號無法區分兩版。

- App 自訂 EP、EP + EMS 的 EP 占空比由低 5%、中 10%、高 25% 改為低 25%、中 35%、高 50%。已儲存的步驟也適用，請先確認所選等級。App 無需更新。
- 內建 M1 的 EP 為 50%（1.0.21 為 25%，舊 1.0.22 已為 50%）。M4 由 5% 改為 25%。M2、M3 維持關閉 EP。
- EP 頻率維持 75 kHz。升壓、RF、EMS、燈光與計時設定不變。無效的 EP 等級會關閉 EP 輸出。
- 百分比為 PWM 占空比，無法直接換算為電極輸出功率。

This release replaces the 1.0.22 preview. Refresh the GitHub list and manually reinstall 1.0.22 if you used the preview. The displayed version is unchanged.

- Custom EP and EP + EMS steps, including saved steps, now use 25%, 35% and 50% EP duty instead of 5%, 10% and 25%. Review your selected levels. No app update is required.
- M1 uses 50% (25% in 1.0.21, 50% in the preview). M4 changes from 5% to 25%. EP stays off in M2 and M3.
- EP remains at 75 kHz. Boost, RF, EMS, lighting and timing settings are unchanged. Invalid EP levels disable EP output. PWM duty does not directly indicate electrode power.

OTA SHA-256  f2ec8eac7d26282f6503485e67596d1c6b4433b8246b57eff551f7cc32ec9a5d

## 1.0.21 — 2026-12-18

- MODE1–4 及 CUSTOM MODE 改為手動雙擊啟動，精華液造成的阻抗讀值變動不再自動啟動療程。
- 選擇模式停留 3 秒，顯示「按兩下啟動模式」。待選時單按可切換模式。
- 療程過半發出 BB 兩聲提示，暫停輸出與倒數，顯示「按兩下換邊」，再次雙擊後繼續剩餘療程。
- 韌體版本與 Build Number 更新為 1.0.21 / 21。
- 此為測試版，編譯、主機流程與畫面測試已通過，實機輸出與按鍵操作待驗證。

## 1.0.20 — 2026-12-18

- MODE1–MODE4 下方八個中文字統一放大至 16 px，重新製作抗鋸齒字模，改善小螢幕筆畫辨識度。
- 延續 TERRAIN 首頁、四種療程獨立動畫、CUSTOM MODE 莫比烏斯環及開機顯示時序修正。
- 韌體版本與 Build Number 更新為 1.0.20 / 20。

## 1.0.19 測試版

- MODE2 改用玫瑰紅「撫平細紋」版面與九瓣花慢速旋轉、展開及收合，倒數與電池延用原規格。

- MODE1「01 — TREATMENT」由 10 px 放大至 12 px，左緣以「膠原／水光」大字的左邊界為準。
- MODE1「水潤透亮／光采煥新」往右 5 px，由 10 px 放大至 11 px，電池與倒數位置維持原有布局。
- MODE1 絲綢可從文字後方流過，邊緣與底部柔和淡出。
- 延續新版開機、連線狀態、關機動畫與 MODE1–4 的更新，包含快速長按關機修正和舊光球移除。

## 1.0.18 — 2026-11-20

- Stops the five startup connection dots after BLE connects and displays all
  five dots continuously with the CONNECTED state.
- Restores audible notifications for BLE connection and disconnection events.
- Uses the supplied matched CONNECTING and CONNECTED artwork with identical
  font styling and height, while removing the old status assets from firmware.
- Narrows CONNECTING by five percent and matches both status labels to the
  LUMINA silver-white palette.
- Suppresses the connection tone when BLE was already connected during boot;
  later connection and disconnection transitions remain audible.

## 1.0.17 — 2026-11-20

- Introduces the new LUMINA user interface for the startup and treatment screens.
- Adds the revised startup transition and connection presentation.
- Updates all four treatment-mode layouts while preserving their established
  treatment behavior, countdown display, battery status, and BLE operation.

## 1.0.16 — 2026-11-16

- Latches the handpiece power supply before displaying the first startup light,
  so releasing the power button after the light appears no longer removes power.
- Preserves the existing startup-light timing and all established mode artwork.
- Plays one confirmation beep when switching modes and removes the duplicate
  beep that previously sounded after the new mode screen finished drawing.

## 1.0.15 — 2026-11-16

- Keeps the removed GPIO28 status LED off during startup.
- Displays the LCD startup light immediately after LCD initialization while
  the power-button hold continues to be confirmed.
- Cancels the startup display and powers it down if the button is released
  before the long-press confirmation.

## 1.0.14 — 2026-11-16

- Derives a stable BLE static address from each GR5525 chip's unique eFuse UID.
- Avoids relying on an unprogrammed factory Bluetooth-address field.
- Replaces the legacy shared address stored in NVDS after the first boot.

## 1.0.13 — 2026-11-16

- Uses each GR5525 chip's factory-programmed Bluetooth address.
- Replaces the legacy fixed address previously stored in NVDS on the next boot.
- Keeps the product ID and advertised device name unchanged.

## 1.0.12 — 2026-11-16

- Corrects the built-in main-page artwork mapping for all four modes.
- Swaps the Mode 1 and Mode 3 artwork, and swaps the Mode 2 and Mode 4 artwork.
- Keeps the shared Bluetooth, battery, and countdown graphics unchanged.
- Keeps all treatment timing and hardware-output behavior unchanged.

## 1.0.11 — 2026-11-08

- Restores the stable startup transition image between the horizontal line and Press Button screen.
- Removes the experimental direct Press Button reveal that caused a full-screen or lower-half white flash.
- Keeps the shortened transition timing without the old 0.5-second image hold.

## 1.0.10 — 2026-11-08

- Expands the Press Button startup screen upward and downward from the center horizontal line.
- Removes the direct screen swap that could appear as a brief white flash below the line.

## 1.0.9 — 2026-11-08

- Removes the transition photo shown before the Press Button startup screen.
- Keeps the center light-dot and horizontal-line animation, then enters Press Button immediately.

## 1.0.8 — 2026-11-08

- Removes the 0.5-second hold after the startup image reveal.
- Enters the Press Button startup screen immediately after the reveal animation completes.

## 1.0.7 — 2026-11-08

- Clears a stale DFU request when the normal application is already running.
- Allows normal startup to recover cleanly after an interrupted DFU or initial Bootloader installation test.
- Retains the existing A1 treatment, IMU, BLE UART, and firmware-version protocol behavior.

## 1.0.6 — 2026-11-07

- Validates source-controlled firmware versioning and the automatic GitHub release workflow.
- Keeps the existing A1 runtime behavior unchanged for release-pipeline testing.

## 1.0.5 — 2026-11-07

- Establishes the automatic GitHub firmware release workflow.
- Publishes a versioned Goodix DFU image with SHA-256 and file-size metadata.
- Retains the DFU handoff changes introduced in 1.0.3.

## 1.0.4 — 2026-11-07

- Adds the first GitHub-hosted A1 firmware release and `latest.json` manifest.

## 1.0.3 — 2026-11-07

- Writes the single-bank DFU request to Flash before waiting for BLE disconnection.
- Adds an APP timeout for the DFU flash-preparation stage.

## 1.0.2 — 2026-11-07

- Adds UART-over-BLE command `0x62` for entering the Goodix Bootloader.

## 1.0.1 — 2026-11-07

- Initializes the Goodix DFU parser and command handlers.

## 1.0.0

- Initial versioned A1 handpiece firmware.
