LUMINA A1 Chrome 本地版 WEB V1.0.2 (2026-11-08)

直接雙擊 index.html，Chrome 開啟即可。不需要 Python / GitHub / 網路伺服器。

OTA 更新：
1. 首頁點「連線 A1」，選擇正常模式下的 A1。
2. 韌體頁選 1.0.9 / 1.0.10 / 1.0.11，按「開始更新韌體」。
3. App 向 A1 送 UART 0x62，裝置重新啟動進 Bootloader。
4. 按「連接 DFU 裝置」，在 Chrome 藍牙視窗選擇 DFU 廣播的裝置。
5. 系統自動做 DFU control (DOOG)、0x23 準備、0x24 傳輸、0x25 驗證。
6. 更新後按「連接 A1 驗證版本」，選擇重新啟動的 A1，確認裝置回報版本。

注意：Chrome 的 Web Bluetooth 無法像 iOS CoreBluetooth 在背景自動掃描未授權的新 DFU 裝置，
因此第 4 和第 6 步需要使用者手動選擇裝置。
0x62 後若裝置關機，請依原裝置操作程序讓其進入 DFU 開機狀態。
請勿在寫入中關機；裝置或電腦請確保充足電量。
OTA 已完成協定移植與離線韌體校驗，但尚未在 GR5525 實機上驗證。

版本改動：Web V1.0.2：加入 Goodix DFU OTA，三個內建 FW 檔案，進度、重連、ACK、超時、驗證。

WEB V1.0.3：修正已刪除 firmwareFile 元素造成初始化中斷、版本列表無法顯示；增加版本選擇與更新按鈕聯動。


WEB V1.0.4 OTA 診斷更新
- 韌體頁可查看目前階段、已確認位元組、最後 ACK，以及 BLE 分段紀錄。
- 下載 OTA 診斷 TXT 可直接提供錯誤及卡住位置，無須開開發者工具。
- Chrome 預設 20-byte BLE fragment 保守相容模式；如已確認 MTU 支援再選 100/180/240。
- 進度百分比以收到 Goodix 0x24 ACK 的位元組計算，傳送不代表已燒錄。
- 仍需 GR5525 實機驗證，切勿在唯一可用且無 J-Link 救援設備上首次測試。

WEB V1.0.6：僅調整「裝置」頁面為「裝置療程查詢」；移除該頁連線、讀取韌體版本、連線狀態元件；保留 Slot 查詢、清單與刪除操作。首頁連線、OTA 及其他頁面不變。

V1.0.6 變更：OTA 傳送 UART 0x62 後，先透過 navigator.bluetooth.getDevices() 自動嘗試連線已授權 Goodix DFU；未授權或無法找到時，以「重選 DFU」手動備援。版本選擇卡片內顯示完整檔案大小和實際 CHANGELOG 版本 NOTE。固定 Service UUID 不代表 Chrome 可以略過首次 Bluetooth 權限。其他功能不變。

WEB V1.0.7：修正韌體版本卡片單選按鈕受全域 input 100% 寬度影響，造成卡片空白撐大、版本內容溢出右側。保留原 OTA/DFU 程式。
