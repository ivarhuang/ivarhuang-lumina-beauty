/* TERRAIN A1 WEB V1.0.7: Goodix DFU port from A1 BLEManager.swift V17.22.
 * Chrome can reconnect without a chooser only when the DFU device was previously granted; otherwise manual authorization is required.
 */
'use strict';
const LuminaOTA = (() => {
const S='a6ed0401-d344-460a-8075-b9e8ec90d71b', N='a6ed0402-d344-460a-8075-b9e8ec90d71b', W='a6ed0403-d344-460a-8075-b9e8ec90d71b', C='a6ed0404-d344-460a-8075-b9e8ec90d71b';
let diagnostics=[],lastAck='—',blockNumber=0,fragmentNumber=0,blockCount=0;
let stage='idle',image=null,version='',offset=0,remaining=0,rx=[],device=null,server=null,notify=null,write=null,control=null,waiter=null,timer=null,retries=0,writing=false,autoDfuToken=0,manualConnecting=false,localFirmwareFile=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
const uint16=(arr,i)=>arr[i]|(arr[i+1]<<8);
const stageLabel={idle:'IDLE',loading:'VERIFYING LOCAL FIRMWARE', 'waiting-dfu':'WAITING FOR DFU','retry-dfu':'WAITING TO RECONNECT', 'connect-dfu':'CONNECTING TO BOOTLOADER',prepare:'PREPARING FLASH (0x23)',transfer:'TRANSFERRING PACKETS (0x24)','verify-command':'WRITING CHECKSUM (0x25)',verify:'READING DEVICE VERSION (0x61)',complete:'UPDATE COMPLETE',failed:'UPDATE FAILED'};
function trace(message){const line=`[${new Date().toLocaleTimeString('zh-TW',{hour12:false})}] ${message}`;diagnostics.push(line);if(diagnostics.length>1500)diagnostics.shift();const el=document.getElementById('otaLiveLog');if(el){el.textContent=diagnostics.join('\n');el.scrollTop=el.scrollHeight}log('OTA '+message)}
function status(message,percent){const st=document.getElementById('otaStage');if(st)st.textContent=stageLabel[stage]||stage;document.getElementById('otaStatus').textContent=message;if(percent!==undefined){document.getElementById('otaProgress').value=percent;document.getElementById('otaPercent').textContent=percent+'%'}const bytes=document.getElementById('otaBytes');if(bytes)bytes.textContent=`${offset.toLocaleString()} / ${image?.data.length?.toLocaleString()||'0'} bytes`;const ack=document.getElementById('otaLastAck');if(ack)ack.textContent=lastAck;trace(`[${stageLabel[stage]||stage}] ${message}`)}
function ackLabel(v){lastAck=v;const el=document.getElementById('otaLastAck');if(el)el.textContent=v}
function exportDiagnostics(){const header=[`TERRAIN A1 WEB V1.0.7 OTA DIAGNOSTICS`, `Time: ${new Date().toISOString()}`,`Chrome UA: ${navigator.userAgent}`,`Firmware: ${version||'Not selected'}`,`Stage: ${stage}`,`Confirmed bytes: ${offset}`,`Latest ACK: ${lastAck}`,''];const blob=new Blob([[...header,...diagnostics].join('\r\n')],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`TERRAIN_OTA_${new Date().toISOString().replace(/[:.]/g,'-')}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
const btn=(id,enabled)=>{document.getElementById(id).disabled=!enabled};
const setBtns=()=>{btn('otaStart',stage==='idle'||stage==='failed'||stage==='complete');btn('otaConnectDFU',['waiting-dfu','retry-dfu','failed'].includes(stage));btn('otaRetry',['waiting-dfu','retry-dfu','failed'].includes(stage)&&!!image);btn('otaVerify',stage==='verify')};
function rejectWait(error){if(waiter){let a=waiter;waiter=null;clearTimeout(timer);a.reject(error)}}
function fail(err){if(stage==='complete')return;trace('ERROR '+String(err));stage='failed';rejectWait(Error(String(err)));status('Update failed: '+String(err)+'. If the device remains in DFU, select Retry / Reselect DFU and restart from byte 0.');setBtns();}
function awaitOpcode(op,timeout=10000){if(waiter)throw Error('The previous DFU command is still pending');return new Promise((resolve,reject)=>{waiter={op,resolve,reject};timer=setTimeout(()=>{waiter=null;reject(Error('DFU 0x'+op.toString(16)+' ACK timed out'))},timeout)})}
function receive(e){const view=e.target.value;const b=Array.from(new Uint8Array(view.buffer,view.byteOffset,view.byteLength));rx.push(...b);if(rx.length>10000){fail('DFU response is too large');return}while(rx.length>=8){if(uint16(rx,0)!==0x4744){rx.shift();continue}const op=uint16(rx,2),len=uint16(rx,4);if(len>4096){fail('Invalid DFU response length');return}if(rx.length<len+8)break;const frame=rx.splice(0,len+8),payload=frame.slice(6,6+len);const check=frame.slice(2,6+len).reduce((sum,v)=>(sum+v)&65535,0);if(check!==uint16(frame,6+len)){trace('RX checksum mismatch opcode 0x'+op.toString(16));continue}trace('RX ACK 0x'+op.toString(16)+' payload='+hex(payload.slice(0,24)));ackLabel('0x'+op.toString(16)+' / '+(payload[0]===1?'ACK':'NACK'));if(payload[0]!==1){fail('DFU 0x'+op.toString(16)+' NACK '+hex(payload));return}if(waiter&&waiter.op===op){let w=waiter;waiter=null;clearTimeout(timer);w.resolve(payload)}else trace('Unexpected ACK 0x'+op.toString(16))}}
function onDisconnect(){if(stage==='verify-command'){stage='verify';rejectWait(Error('Reboot after DFU 0x25'));status('DFU rebooted. Connect A1 to read the version.',99);setBtns()}else if(['transfer','prepare','connect-dfu'].includes(stage)){trace('BLE disconnected. Confirmed '+offset+' bytes');stage='retry-dfu';rejectWait(Error('DFU connection interrupted'));status('DFU disconnected. Attempting automatic reconnection and restarting from byte 0.');setBtns();void autoConnectDFU()}else if(stage==='waiting-dfu')status('A1 rebooted. Looking for an authorized DFU device…');else if(stage==='verify')status('Waiting for A1 to reboot. Connect A1 to verify the version.')}
function parseImage(data){if(data.length<=48)throw Error('Invalid firmware size');const info=data.slice(data.length-48,data.length-8);if(uint16(info,0)!==0x4744||new DataView(info.buffer,info.byteOffset).getUint32(12,true)!==0x00240000)throw Error('This is not A1 Goodix firmware');const name=new TextDecoder('ascii').decode(info.slice(28,40)).replace(/\0.*$/,'');if(name!=='ble_app_temp')throw Error('The firmware product ID does not match A1');return {data,info,checksum:data.reduce((s,b)=>(s+b)>>>0,0)}}
async function verifyReleaseData(a,release){if(a.length!==release.size)throw Error('Firmware file size mismatch');if(typeof crypto!=='undefined'&&crypto.subtle){try{const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a))).map(b=>b.toString(16).padStart(2,'0')).join('');if(digest.toLowerCase()!==release.sha256.toLowerCase())throw Error('SHA256 verification failed')}catch(e){if(e.message==='SHA256 verification failed')throw e;log('SHA256 browser unavailable; package header/size still validated')}}return parseImage(a)}
async function loadFirmware(v){const release=firmwareRelease(v);if(!release)throw Error('Firmware version not found');const response=await fetch(`/api/firmware?version=${encodeURIComponent(v)}`,{cache:'no-store'});if(!response.ok)throw Error(`Firmware download failed (HTTP ${response.status})`);return verifyReleaseData(new Uint8Array(await response.arrayBuffer()),release)}
async function loadLocalFirmware(file,v){const a=new Uint8Array(await file.arrayBuffer()),release=firmwareRelease(v);return release?verifyReleaseData(a,release):parseImage(a)}
function localVersion(file){return file.name.match(/(?:^|[^0-9])(\d+\.\d+\.\d+)(?:[^0-9]|$)/)?.[1]||''}
function clearLocalFirmware(){localFirmwareFile=null;const input=document.getElementById('localFirmwareFile');if(input)input.value=''}
function chooseLocalFirmware(event){const file=event.target.files?.[0];if(!file){clearLocalFirmware();return}const v=localVersion(file);if(!v){clearLocalFirmware();toast('The local firmware filename must include a version such as 1.0.18');return}localFirmwareFile=file;document.querySelectorAll('#firmwareList input:checked').forEach(r=>r.checked=false);const selected=document.getElementById('selectedFirmwareDisplay'),startButton=document.getElementById('otaStart');selected.textContent=`SELECTED LOCAL FW: ${file.name} · ${(file.size/1024).toFixed(1)} KB`;startButton.textContent=`UPDATE TO LOCAL FW ${v}`;startButton.disabled=false;trace(`Selected local firmware ${file.name} (${file.size} bytes)`)}
async function start(){if(!state.write||!state.server?.connected){toast('Connect A1 first');return}if(stage!=='idle'&&stage!=='failed'&&stage!=='complete')return;const local=localFirmwareFile,v=local?localVersion(local):document.querySelector('#firmwareList input:checked')?.value;if(!v){toast('Select an online version or a local firmware file first');return}if(!confirm(`Update A1 firmware to ${v}?\n\nKeep the device powered during the update. Chrome will first reconnect to an authorized DFU device; first-time use may require manual selection.`))return;
try{diagnostics=[];lastAck='—';stage='loading';setBtns();version=v;status(local?`Verifying selected local FW ${v} file…`:`Downloading and verifying online FW ${v}…`,0);image=local?await loadLocalFirmware(local,v):await loadFirmware(v);offset=0;remaining=0;retries=0;status(`FW ${v} verified (${image.data.length} bytes). Requesting A1 bootloader mode…`,0);trace('UART TX 0x62 (switch to bootloader)');await queueWrite([0x62]);stage='waiting-dfu';setBtns();status('UART 0x62 sent. Looking for an authorized DFU device…');void autoConnectDFU()}catch(e){fail(e.message)}}
async function writeRaw(data){
if(!write||!server?.connected)throw Error('DFU device is not connected');
const limit=Number(document.getElementById('otaFragmentSize').value)||20;
const noResponse=!!write.properties.writeWithoutResponse&&typeof write.writeValueWithoutResponse==='function';
if(!noResponse&&!write.properties.write)throw Error('The DFU characteristic does not allow writes');
const fragments=Math.ceil(data.length/limit);
trace(`DFU TX 0x${uint16(data,2).toString(16)} frame=${data.length}B，${fragments} fragments × ≤${limit}B，write=${noResponse?'withoutResponse':'withResponse'}`);
for(let i=0;i<data.length;i+=limit){
 if(!server?.connected)throw Error('DFU connection interrupted');
 const fragment=data.slice(i,i+limit),number=Math.floor(i/limit)+1;
 try{
   if(noResponse)await write.writeValueWithoutResponse(fragment);
   else if(typeof write.writeValueWithResponse==='function')await write.writeValueWithResponse(fragment);
   else await write.writeValue(fragment);
 }catch(e){throw Error(`BLE Fragment ${number}/${fragments} (${fragment.length} bytes) write failed: ${e.message}. Set the fragment size back to 20 bytes and retry.`)}
 if(uint16(data,2)===0x24&&(number===1||number===fragments||number%10===0)){
   document.getElementById('otaStatus').textContent=`Sending Block ${blockNumber}/${blockCount} · BLE Fragment ${number}/${fragments} (progress updates after 0x24 ACK)`;
 }
 if(i+limit<data.length)await sleep(10);
}
}
async function cmd(op,params,timeout){const frame=Uint8Array.from([0x44,0x47,...u16(op),...u16(params.length),...params]);const check=frame.slice(2).reduce((s,b)=>(s+b)&65535,0);const packet=Uint8Array.from([...frame,...u16(check)]);ackLabel('Waiting for 0x'+op.toString(16)+' ACK');const pending=awaitOpcode(op,timeout);try{await writeRaw(packet)}catch(e){rejectWait(e);throw e}return pending}
// Web Bluetooth does not expose unrestricted scanning or auto-authorize a new identity.
// getDevices() is restricted to devices the user previously permitted for this origin.
async function autoConnectDFU(){
 const token=++autoDfuToken;
 if(!navigator.bluetooth?.getDevices){trace('Chrome does not provide getDevices(); manual DFU authorization is required');status('This browser cannot reconnect to DFU automatically. Select DFU manually.');return}
 trace('Checking authorized DFU devices automatically for up to 15 seconds');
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
         trace('Trying authorized Bluetooth device '+(candidate.name||candidate.id));
         stage='connect-dfu';setBtns();status(`Connecting automatically to ${candidate.name||'authorized device'} and verifying the Goodix DFU service…`);
         await attachDFU(candidate);
         if(token!==autoDfuToken)return;
         return;
       }catch(e){trace('Could not connect to this device as DFU: '+e.message);try{candidate.gatt?.disconnect()}catch{};stage='waiting-dfu';setBtns()}
     }
   }catch(e){trace('getDevices failed: '+e.message);break}
   if(i<14){status(`Waiting for DFU advertising / reboot (${i+1}/15 sec). For first-time use, select DFU manually.`);await sleep(1000)}
 }
 if(token===autoDfuToken&&['waiting-dfu','retry-dfu'].includes(stage))status('No authorized DFU device was found for automatic connection. Select DFU manually once; a fixed UUID does not bypass Chrome Bluetooth authorization.');
}
async function attachDFU(chosen){
 if(device&&device!==chosen)try{device.gatt.disconnect()}catch{}
 device=chosen;device.removeEventListener('gattserverdisconnected',onDisconnect);device.addEventListener('gattserverdisconnected',onDisconnect);
 server=await device.gatt.connect();const service=await server.getPrimaryService(S);
 notify=await service.getCharacteristic(N);write=await service.getCharacteristic(W);control=await service.getCharacteristic(C);
 await notify.startNotifications();notify.removeEventListener('characteristicvaluechanged',receive);notify.addEventListener('characteristicvaluechanged',receive);rx=[];
 trace('Found DFU service / notify / write / control');status('DFU device connected. Preparing the control-point write…');
 const bytes=Uint8Array.from([0x44,0x4f,0x4f,0x47]);
 if(control.properties.write&&typeof control.writeValueWithResponse==='function')await control.writeValueWithResponse(bytes);
 else if(typeof control.writeValueWithoutResponse==='function')await control.writeValueWithoutResponse(bytes);
 else await control.writeValue(bytes);
 trace('Control-point GOOD write succeeded. Waiting 1 second.');await sleep(1000);await program();
}
async function connectDFU(){
 if(!image){toast('Select a version and start the update first');return}
 if(!['waiting-dfu','retry-dfu','failed'].includes(stage))return;
 // requestDevice must be called directly from the user's click (before any await).
 manualConnecting=true;autoDfuToken++;
 stage='connect-dfu';setBtns();status('Select the Goodix DFU device from the Chrome Bluetooth list…');
 try{
   const chosen=await navigator.bluetooth.requestDevice({filters:[{services:[S]}],optionalServices:[S]});
   trace('Chrome manually authorized DFU device '+(chosen.name||'(unnamed)'));
   await attachDFU(chosen);
 }catch(e){
   if(e.name==='NotFoundError'){stage='waiting-dfu';status('No DFU device selected. Confirm the bootloader is active, then select it again.');setBtns()}
   else fail(e.message)
 }finally{manualConnecting=false}
}
async function program(){try{stage='prepare';setBtns();offset=0;remaining=0;blockNumber=0;blockCount=Math.ceil(image.data.length/1024);status('DFU 0x23: Preparing flash…',0);await cmd(0x23,Uint8Array.from([0,...image.info]),8000);stage='transfer';setBtns();status('Flash is ready. Starting 1024-byte transfer…',0);while(offset<image.data.length){if(stage!=='transfer')throw Error('Transfer interrupted');const size=Math.min(1024,image.data.length-offset);remaining=size;blockNumber++;status(`Block ${blockNumber}/${blockCount}: Preparing ${size} bytes (confirmed ${offset} bytes）`);const params=Uint8Array.from([1,...u32(0x00240000+offset),...u16(size),...image.data.slice(offset,offset+size)]);await cmd(0x24,params,12000);offset+=size;remaining=0;trace(`Block ${blockNumber}/${blockCount} ACK 0x24, confirmed ${offset}/${image.data.length} bytes`);const percent=Math.min(99,Math.floor(offset*100/image.data.length));status(`Transferred ${offset}/${image.data.length} bytes · ACK 0x24`,percent);await sleep(5)}stage='verify-command';setBtns();status('Data transfer complete. DFU 0x25 is verifying and rebooting…',99);try{await cmd(0x25,Uint8Array.from([1,...u32(image.checksum)]),15000)}catch(e){if(stage==='verify'||!server?.connected){trace('Bootloader disconnected after 0x25. Proceeding to version verification.')}else throw e}stage='verify';setBtns();status('Bootloader verification complete. Select Connect A1 to Verify to confirm the installed version.',99)}catch(e){if(stage==='retry-dfu'){trace('Transfer interrupted: '+e.message);return}fail(e.message)}}
async function connectVerify(){if(stage!=='verify')return;status('Select the rebooted A1 device in Chrome…');try{const chosen=await navigator.bluetooth.requestDevice({filters:[{services:[UART_SERVICE]}],optionalServices:[UART_SERVICE]});if(device)try{device.gatt.disconnect()}catch{};state.device=chosen;chosen.addEventListener('gattserverdisconnected',onDisconnect);state.server=await chosen.gatt.connect();const s=await state.server.getPrimaryService(UART_SERVICE);state.write=await s.getCharacteristic(UART_WRITE);state.notify=await s.getCharacteristic(UART_NOTIFY);await state.notify.startNotifications();state.notify.addEventListener('characteristicvaluechanged',onNotification);connectionUI();status('A1 reconnected. Reading version with 0x61…',99);await queueWrite([0x60]);setTimeout(()=>{if(stage==='verify')status('No 0x61 firmware version received. Refresh it on the Device page or verify again.',99)},9000)}catch(e){status('A1 did not reconnect: '+e.message+'. Try Connect A1 to Verify again.',99)}}
function onVersion(v,build){if(stage!=='verify')return;if(v!==version){fail(`Firmware version mismatch: expected ${version}, received ${v}`);return}stage='complete';status(`Update successful. A1 reported firmware version ${v} (Build ${build})`,100);setBtns()}
function retry(){if(!image){toast('No firmware selected');return}if(retries>=3){toast('Three retries failed. Check the device or use the iOS app to update.');return}retries++;stage='retry-dfu';offset=0;remaining=0;setBtns();status(`Retry ${retries}/3: Reconnecting to DFU automatically and restarting from byte 0.`,0);void autoConnectDFU()}
document.getElementById('otaExportLog').addEventListener('click',exportDiagnostics);document.getElementById('otaStart').addEventListener('click',start);document.getElementById('otaConnectDFU').addEventListener('click',connectDFU);document.getElementById('otaVerify').addEventListener('click',connectVerify);document.getElementById('otaRetry').addEventListener('click',retry);document.getElementById('localFirmwareFile').addEventListener('change',chooseLocalFirmware);setBtns();trace('Diagnostics ready. No transfer started.');
return {onVersion,clearLocalFirmware};
})();
window.LuminaOTA=LuminaOTA;
