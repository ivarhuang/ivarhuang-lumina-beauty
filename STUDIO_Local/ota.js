/* LUMINA A1 WEB V1.0.7: Goodix DFU port from A1 BLEManager.swift V17.22.
 * Chrome can reconnect without a chooser only when the DFU device was previously granted; otherwise manual authorization is required.
 */
'use strict';
const LuminaOTA = (() => {
const S='a6ed0401-d344-460a-8075-b9e8ec90d71b', N='a6ed0402-d344-460a-8075-b9e8ec90d71b', W='a6ed0403-d344-460a-8075-b9e8ec90d71b', C='a6ed0404-d344-460a-8075-b9e8ec90d71b';
let diagnostics=[],lastAck='—',blockNumber=0,fragmentNumber=0,blockCount=0;
let stage='idle',image=null,version='',offset=0,remaining=0,rx=[],device=null,server=null,notify=null,write=null,control=null,waiter=null,timer=null,retries=0,writing=false,autoDfuToken=0,manualConnecting=false;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
const uint16=(arr,i)=>arr[i]|(arr[i+1]<<8);
const stageLabel={idle:'待命',loading:'驗證本地韌體', 'waiting-dfu':'等待進入 DFU','retry-dfu':'等待重新連線', 'connect-dfu':'連線 Bootloader',prepare:'準備 Flash (0x23)',transfer:'傳送封包 (0x24)','verify-command':'寫入校驗 (0x25)',verify:'讀取裝置版本 (0x61)',complete:'更新完成',failed:'更新失敗'};
function trace(message){const line=`[${new Date().toLocaleTimeString('zh-TW',{hour12:false})}] ${message}`;diagnostics.push(line);if(diagnostics.length>1500)diagnostics.shift();const el=document.getElementById('otaLiveLog');if(el){el.textContent=diagnostics.join('\n');el.scrollTop=el.scrollHeight}log('OTA '+message)}
function status(message,percent){const st=document.getElementById('otaStage');if(st)st.textContent=stageLabel[stage]||stage;document.getElementById('otaStatus').textContent=message;if(percent!==undefined){document.getElementById('otaProgress').value=percent;document.getElementById('otaPercent').textContent=percent+'%'}const bytes=document.getElementById('otaBytes');if(bytes)bytes.textContent=`${offset.toLocaleString()} / ${image?.data.length?.toLocaleString()||'0'} bytes`;const ack=document.getElementById('otaLastAck');if(ack)ack.textContent=lastAck;trace(`[${stageLabel[stage]||stage}] ${message}`)}
function ackLabel(v){lastAck=v;const el=document.getElementById('otaLastAck');if(el)el.textContent=v}
function exportDiagnostics(){const header=[`LUMINA A1 WEB V1.0.7 OTA 診斷`, `時間: ${new Date().toISOString()}`,`Chrome UA: ${navigator.userAgent}`,`韌體: ${version||'未選'}`,`狀態: ${stage}`,`已確認位元組: ${offset}`,`最新 ACK: ${lastAck}`,''];const blob=new Blob([[...header,...diagnostics].join('\r\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`LUMINA_OTA_${new Date().toISOString().replace(/[:.]/g,'-')}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const btn=(id,enabled)=>{document.getElementById(id).disabled=!enabled};
const setBtns=()=>{btn('otaStart',stage==='idle'||stage==='failed'||stage==='complete');btn('otaConnectDFU',['waiting-dfu','retry-dfu','failed'].includes(stage));btn('otaRetry',['waiting-dfu','retry-dfu','failed'].includes(stage)&&!!image);btn('otaVerify',stage==='verify')};
function rejectWait(error){if(waiter){let a=waiter;waiter=null;clearTimeout(timer);a.reject(error)}}
function fail(err){if(stage==='complete')return;trace('ERROR '+String(err));stage='failed';rejectWait(Error(String(err)));status('更新失敗：'+String(err)+'。若裝置仍在 DFU，請按「重新連接 DFU／重試」，並從頭傳送。');setBtns();}
function awaitOpcode(op,timeout=10000){if(waiter)throw Error('上一個 DFU 命令尚未完成');return new Promise((resolve,reject)=>{waiter={op,resolve,reject};timer=setTimeout(()=>{waiter=null;reject(Error('DFU 0x'+op.toString(16)+' 等待 ACK 逾時'))},timeout)})}
function receive(e){const view=e.target.value;const b=Array.from(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));rx.push(...b);if(rx.length>10000){fail('DFU 回傳資料過大');return}while(rx.length>=8){if(uint16(rx,0)!==0x4744){rx.shift();continue}const op=uint16(rx,2),len=uint16(rx,4);if(len>4096){fail('DFU 回傳長度錯誤');return}if(rx.length<len+8)break;const frame=rx.splice(0,len+8),payload=frame.slice(6,6+len);const check=frame.slice(2,6+len).reduce((sum,v)=>(sum+v)&65535,0);if(check!==uint16(frame,6+len)){trace('RX checksum mismatch opcode 0x'+op.toString(16));continue}trace('RX ACK 0x'+op.toString(16)+' payload='+hex(payload.slice(0,24)));ackLabel('0x'+op.toString(16)+' / '+(payload[0]===1?'ACK':'NACK'));if(payload[0]!==1){fail('DFU 0x'+op.toString(16)+' NACK '+hex(payload));return}if(waiter&&waiter.op===op){let w=waiter;waiter=null;clearTimeout(timer);w.resolve(payload)}else trace('未預期 ACK 0x'+op.toString(16))}}
function onDisconnect(){if(stage==='verify-command'){stage='verify';rejectWait(Error('DFU 0x25 後重新開機'));status('DFU 已重新啟動，請連接 A1 讀取版本。',99);setBtns()}else if(['transfer','prepare','connect-dfu'].includes(stage)){trace('BLE 斷線，已確認 '+offset+' bytes');stage='retry-dfu';rejectWait(Error('DFU 連線中斷'));status('DFU 已斷線，正在嘗試自動重新連線並從 byte 0 重傳。');setBtns();void autoConnectDFU()}else if(stage==='waiting-dfu')status('A1 已重新啟動，正在尋找已授權 DFU 裝置…');else if(stage==='verify')status('等待 A1 重新啟動，請連接 A1 驗證版本。')}
function parseImage(data){if(data.length<=48)throw Error('韌體大小無效');const info=data.slice(data.length-48,data.length-8);if(uint16(info,0)!==0x4744||new DataView(info.buffer,info.byteOffset).getUint32(12,true)!==0x00240000)throw Error('不是 A1 Goodix 韌體');const name=new TextDecoder('ascii').decode(info.slice(28,40)).replace(/\0.*$/,'');if(name!=='ble_app_temp')throw Error('韌體產品識別不符合 A1');return {data,info,checksum:data.reduce((s,b)=>(s+b)>>>0,0)}}
async function loadFirmware(v){const release=EMBEDDED_FIRMWARE_MANIFEST.releases.find(x=>x.version===v);if(!release)throw Error('找不到版本');const b64=LUMINA_FIRMWARE_DATA[v];if(!b64)throw Error('缺少離線韌體');const raw=atob(b64),a=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)a[i]=raw.charCodeAt(i);if(a.length!==release.size)throw Error('韌體檔案長度不符');if(typeof crypto!=='undefined'&&crypto.subtle){try{const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(b=>b.toString(16).padStart(2,'0')).join('');if(digest.toLowerCase()!==release.sha256.toLowerCase())throw Error('SHA256 校驗失敗')}catch(e){if(e.message==='SHA256 校驗失敗')throw e;log('SHA256 browser unavailable; package header/size still validated')}}return parseImage(a)}
async function start(){if(!state.write||!state.server?.connected){toast('請先連線 A1');return}if(stage!=='idle'&&stage!=='failed'&&stage!=='complete')return;const v=document.querySelector('#firmwareList input:checked')?.value;if(!v){toast('請先選擇韌體版本');return}if(!confirm(`確定更新 A1 韌體至 ${v}？\n\n更新過程請保持電源。Chrome 會先自動連線已授權的 DFU，首次使用可能需要手動重選。`))return;
try{diagnostics=[];lastAck='—';stage='loading';setBtns();version=v;status('正在驗證本地 FW '+v+' 檔案…',0);image=await loadFirmware(v);offset=0;remaining=0;retries=0;status(`FW ${v} 已驗證 (${image.data.length} bytes)，要求 A1 進入 Bootloader…`,0);trace('UART TX 0x62 (切換 Bootloader)');await queueWrite([0x62]);stage='waiting-dfu';setBtns();status('已送出 UART 0x62，正在自動尋找已授權的 DFU 裝置…');void autoConnectDFU()}catch(e){fail(e.message)}}
async function writeRaw(data){
if(!write||!server?.connected)throw Error('DFU 裝置未連線');
const limit=Number(document.getElementById('otaFragmentSize').value)||20;
const noResponse=!!write.properties.writeWithoutResponse&&typeof write.writeValueWithoutResponse==='function';
if(!noResponse&&!write.properties.write)throw Error('DFU 特徵值不允許寫入');
const fragments=Math.ceil(data.length/limit);
trace(`DFU TX 0x${uint16(data,2).toString(16)} frame=${data.length}B，${fragments} fragments × ≤${limit}B，write=${noResponse?'withoutResponse':'withResponse'}`);
for(let i=0;i<data.length;i+=limit){
 if(!server?.connected)throw Error('DFU 連線中斷');
 const fragment=data.slice(i,i+limit),number=Math.floor(i/limit)+1;
 try{
   if(noResponse)await write.writeValueWithoutResponse(fragment);
   else if(typeof write.writeValueWithResponse==='function')await write.writeValueWithResponse(fragment);
   else await write.writeValue(fragment);
 }catch(e){throw Error(`BLE Fragment ${number}/${fragments} (${fragment.length} bytes) 寫入失敗: ${e.message}。請將分段大小調回 20 bytes 再重試`)}
 if(uint16(data,2)===0x24&&(number===1||number===fragments||number%10===0)){
   document.getElementById('otaStatus').textContent=`傳送 Block ${blockNumber}/${blockCount} · BLE Fragment ${number}/${fragments}（等待 0x24 ACK 才計入進度）`;
 }
 if(i+limit<data.length)await sleep(10);
}
}
async function cmd(op,params,timeout){const frame=Uint8Array.from([0x44,0x47,...u16(op),...u16(params.length),...params]);const check=frame.slice(2).reduce((s,b)=>(s+b)&65535,0);const packet=Uint8Array.from([...frame,...u16(check)]);ackLabel('等待 0x'+op.toString(16)+' ACK');const pending=awaitOpcode(op,timeout);try{await writeRaw(packet)}catch(e){rejectWait(e);throw e}return pending}
// Web Bluetooth does not expose unrestricted scanning or auto-authorize a new identity.
// getDevices() is restricted to devices the user previously permitted for this origin.
async function autoConnectDFU(){
 const token=++autoDfuToken;
 if(!navigator.bluetooth?.getDevices){trace('此 Chrome 沒有 getDevices()，需要手動授權 DFU');status('此瀏覽器無法自動重連 DFU，請按「重選 DFU（手動備援）」。');return}
 trace('開始自動檢查已授權 DFU 裝置（最多 15 秒）');
 for(let i=0;i<15;i++){
   if(token!==autoDfuToken||!['waiting-dfu','retry-dfu'].includes(stage)||manualConnecting)return;
   try{
     const known=await navigator.bluetooth.getDevices();
     // A known device can be attempted without another permission prompt; verify UUID through GATT.
     // Prefer a previously connected DFU identity; otherwise try permitted devices.
     const candidates=[...known].filter(d=>!(d.id===state.device?.id&&state.server?.connected)).sort((a,b)=>(a.id===device?.id?-1:0)-(b.id===device?.id?-1:0));
     for(const candidate of candidates){
       if(token!==autoDfuToken||manualConnecting||!['waiting-dfu','retry-dfu'].includes(stage))return;
       try{
         trace('自動嘗試已授權藍牙裝置 '+(candidate.name||candidate.id));
         stage='connect-dfu';setBtns();status(`自動連接 ${candidate.name||'已授權裝置'}，驗證 Goodix DFU Service…`);
         await attachDFU(candidate);
         if(token!==autoDfuToken)return;
         return;
       }catch(e){trace('該裝置無法以 DFU 連線：'+e.message);try{candidate.gatt?.disconnect()}catch{};stage='waiting-dfu';setBtns()}
     }
   }catch(e){trace('getDevices 讀取失敗：'+e.message);break}
   if(i<14){status(`等待 DFU 廣播／重啟中（${i+1}/15 秒）。若首次使用，請按「重選 DFU」。`);await sleep(1000)}
 }
 if(token===autoDfuToken&&['waiting-dfu','retry-dfu'].includes(stage))status('尚未找到可自動連線的已授權 DFU。請按「重選 DFU（手動備援）」授權一次；固定 UUID 不等於可略過 Chrome 的藍牙授權。');
}
async function attachDFU(chosen){
 if(device&&device!==chosen)try{device.gatt.disconnect()}catch{}
 device=chosen;device.removeEventListener('gattserverdisconnected',onDisconnect);device.addEventListener('gattserverdisconnected',onDisconnect);
 server=await device.gatt.connect();const service=await server.getPrimaryService(S);
 notify=await service.getCharacteristic(N);write=await service.getCharacteristic(W);control=await service.getCharacteristic(C);
 await notify.startNotifications();notify.removeEventListener('characteristicvaluechanged',receive);notify.addEventListener('characteristicvaluechanged',receive);rx=[];
 trace('已找到 DFU service / notify / write / control');status('DFU 裝置已連線，準備寫入控制點…');
 const bytes=Uint8Array.from([0x44,0x4f,0x4f,0x47]);
 if(control.properties.write&&typeof control.writeValueWithResponse==='function')await control.writeValueWithResponse(bytes);
 else if(typeof control.writeValueWithoutResponse==='function')await control.writeValueWithoutResponse(bytes);
 else await control.writeValue(bytes);
 trace('控制點 GOOD 寫入成功，等待 1 秒');await sleep(1000);await program();
}
async function connectDFU(){
 if(!image){toast('請先選擇版本並按開始更新');return}
 if(!['waiting-dfu','retry-dfu','failed'].includes(stage))return;
 // requestDevice must be called directly from the user's click (before any await).
 manualConnecting=true;autoDfuToken++;
 stage='connect-dfu';setBtns();status('請從 Chrome 藍牙清單選擇 Goodix DFU 裝置…');
 try{
   const chosen=await navigator.bluetooth.requestDevice({filters:[{services:[S]}],optionalServices:[S]});
   trace('Chrome 已手動授權 DFU 裝置 '+(chosen.name||'(無名稱)'));
   await attachDFU(chosen);
 }catch(e){
   if(e.name==='NotFoundError'){stage='waiting-dfu';status('未選擇 DFU 裝置，請確認 Bootloader 已啟動後重選。');setBtns()}
   else fail(e.message)
 }finally{manualConnecting=false}
}
async function program(){try{stage='prepare';setBtns();offset=0;remaining=0;blockNumber=0;blockCount=Math.ceil(image.data.length/1024);status('DFU 0x23：準備 Flash…',0);await cmd(0x23,Uint8Array.from([0,...image.info]),8000);stage='transfer';setBtns();status('Flash 已準備完成，開始 1024-byte 資料傳輸…',0);while(offset<image.data.length){if(stage!=='transfer')throw Error('傳輸已中斷');const size=Math.min(1024,image.data.length-offset);remaining=size;blockNumber++;status(`Block ${blockNumber}/${blockCount}：準備 ${size} bytes（已確認 ${offset} bytes）`);const params=Uint8Array.from([1,...u32(0x00240000+offset),...u16(size),...image.data.slice(offset,offset+size)]);await cmd(0x24,params,12000);offset+=size;remaining=0;trace(`Block ${blockNumber}/${blockCount} ACK 0x24，已確認 ${offset}/${image.data.length} bytes`);const percent=Math.min(99,Math.floor(offset*100/image.data.length));status(`傳輸 ${offset}/${image.data.length} bytes · ACK 0x24`,percent);await sleep(5)}stage='verify-command';setBtns();status('資料傳輸完成，DFU 0x25 校驗並重新啟動…',99);try{await cmd(0x25,Uint8Array.from([1,...u32(image.checksum)]),15000)}catch(e){if(stage==='verify'||!server?.connected){trace('0x25 後 Bootloader 斷線，進行版本驗證')}else throw e}stage='verify';setBtns();status('Bootloader 校驗階段完成。請按「連接 A1 驗證版本」，以實機版本確認更新。',99)}catch(e){if(stage==='retry-dfu'){trace('傳輸中斷: '+e.message);return}fail(e.message)}}
async function connectVerify(){if(stage!=='verify')return;status('請從 Chrome 選擇重新開機後的 A1 裝置…');try{const chosen=await navigator.bluetooth.requestDevice({filters:[{services:[UART_SERVICE]}],optionalServices:[UART_SERVICE]});if(device)try{device.gatt.disconnect()}catch{};state.device=chosen;chosen.addEventListener('gattserverdisconnected',onDisconnect);state.server=await chosen.gatt.connect();const s=await state.server.getPrimaryService(UART_SERVICE);state.write=await s.getCharacteristic(UART_WRITE);state.notify=await s.getCharacteristic(UART_NOTIFY);await state.notify.startNotifications();state.notify.addEventListener('characteristicvaluechanged',onNotification);connectionUI();status('A1 已重新連接，正在讀取 0x61 版本…',99);await queueWrite([0x60]);setTimeout(()=>{if(stage==='verify')status('尚未收到 0x61 韌體版本。請在裝置頁重新讀取，或再點一次驗證。',99)},9000)}catch(e){status('A1 尚未重新連線：'+e.message+'。可再試「連接 A1 驗證版本」。',99)}}
function onVersion(v,build){if(stage!=='verify')return;if(v!==version){fail(`韌體版本不符合：預期 ${version}，實際 ${v}`);return}stage='complete';status(`更新成功，已讀回 A1 韌體版本 ${v} (Build ${build})`,100);setBtns()}
function retry(){if(!image){toast('尚無選定韌體');return}if(retries>=3){toast('已重試 3 次，請檢查裝置或回到 iOS App 更新');return}retries++;stage='retry-dfu';offset=0;remaining=0;setBtns();status(`第 ${retries}/3 次重新傳輸：優先自動連線 DFU（從 byte 0 開始）`,0);void autoConnectDFU()}
document.getElementById('otaExportLog').addEventListener('click',exportDiagnostics);document.getElementById('otaStart').addEventListener('click',start);document.getElementById('otaConnectDFU').addEventListener('click',connectDFU);document.getElementById('otaVerify').addEventListener('click',connectVerify);document.getElementById('otaRetry').addEventListener('click',retry);setBtns();trace('診斷工具已啟動，尚未傳送');
return {onVersion};
})();
window.LuminaOTA=LuminaOTA;
