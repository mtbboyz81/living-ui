import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const server=createServer(async(req,res)=>{
 try{
  if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body></body>');}
  if(req.url!=='/panel.js'){res.statusCode=404;return res.end();}
  res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../dist/marketplace/custom_components/living_ui_publish/panel.js',import.meta.url)));
 }catch(err){res.statusCode=500;res.end(String(err));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await page.goto('http://127.0.0.1:'+server.address().port);
 const result=await page.evaluate(async()=>{
  const {mergeTheme,demoDesign,demoStates,themeVars}=await import('/panel.js');
  const theme=mergeTheme({depth:'inset',shadow:.76,highlight:.2,detailTextureStrength:.42,popupHighlightStrength:.65,popupShadowStrength:.72,popupEdgeWidth:1.6,popupEdgeContrast:.4,segmentEdgeWidth:1.6,segmentEdgeContrast:.4,segmentPadding:12,segmentGap:8,buttonEdgeWidth:1.6,buttonRadius:11,buttonMinHeight:54,buttonIdleTint:.18,buttonSelectedTint:.30,selectedEdgeWidth:2,preconditionFaceShadow:.83});
  const panel=document.createElement('living-ui-beta-panel');document.body.append(panel);
  themeVars(panel,theme);themeVars(panel._power,theme);
  panel._powerBrief={bindings:{soc:'sensor.house_battery_soc',net:'sensor.house_battery_power',solar:'sensor.solar'}};
  const states=demoStates('idle');states['sensor.house_battery_soc'].attributes.unit_of_measurement='%';states['sensor.house_battery_power'].attributes.unit_of_measurement='W';states['sensor.solar']={state:'0',attributes:{unit_of_measurement:'W'}};
  states['weather.home']={state:'sunny',attributes:{temperature:42,temperature_unit:'°F'}};
  states['climate.cabin'].attributes.hvac_modes=['heat','cool','off'];states['climate.cabin'].attributes.state_fresh=true;
  states['sensor.heat']={state:'2',attributes:{}};states['sensor.vent']={state:'0',attributes:{}};
  panel._hass={states};panel._renderPowerBrief();
  const climate=document.createElement('living-ui-beta-card');climate.setAttribute('data-cabin-compact','');const {tap,...climateDesign}=demoDesign.cards[1];climate.setConfig({design:climateDesign,theme});climate.states=states;document.body.append(climate);
  const seat=document.createElement('living-ui-beta-card');seat.setAttribute('data-cabin-floorplan','');seat.setConfig({design:{id:'seats',label:'Seats',kind:'seats',seats:{driver:{heat:'sensor.heat',vent:'sensor.vent',source:'request',step:1}}},theme});seat.states=states;document.body.append(seat);
  const dialogs=[panel._power,climate.shadowRoot.querySelector('.climate-sheet'),seat.shadowRoot.querySelector('.seat-sheet'),panel._admin];
  if(dialogs.some(d=>!d))throw Error('Expected all four popup DOMs');
  const read=(el,pseudo)=>{const s=getComputedStyle(el,pseudo);return {border:s.borderTopColor,width:s.borderTopWidth,radius:s.borderTopLeftRadius,shadow:s.boxShadow,background:s.backgroundImage,base:s.backgroundColor,opacity:s.opacity,font:s.fontSize,weight:s.fontWeight};};
  const frames=[],faces=[],buttons=[],selected=[];
  for(const [i,dialog] of dialogs.entries()){
   if(i===2)seat.shadowRoot.querySelector('button.hotspot').click();else dialog.showModal();
   if(i===1){
    climate.renderClimateSheet(true);
    const tiles=[...dialog.querySelectorAll('.ambient .popup-segment')];
    if(tiles.length!==2||tiles.some(t=>t.hidden)||tiles.map(t=>t.querySelector('small')?.textContent).join(',')!=='Inside,Outside'||tiles.some(t=>t.children.length!==2)||!tiles[1].querySelector('strong').textContent.includes('42'))throw Error('Ambient temperatures must have matching value-and-label layouts');
    if(Math.abs(tiles[0].getBoundingClientRect().height-tiles[1].getBoundingClientRect().height)>1)throw Error('Ambient tiles must have matching height');
   }
   frames.push({frame:read(dialog),bevel:read(dialog,'::after'),texture:read(dialog,'::before'),width:dialog.getBoundingClientRect().width,header:read(dialog.querySelector('header'))});
   const face=dialog.querySelector('.lu-segment[data-variant=hero]');if(face)faces.push({face:read(face),bevel:read(face,'::after'),texture:read(face,'::before')});
   const b=i===1?dialog.querySelector('.mode-strip button[data-tone=heating]'):i===2?dialog.querySelector('.seat-controls button[data-level="1"]'):i===3?dialog.querySelector('.action'):null;
   if(b){b.disabled=false;b.setAttribute('aria-pressed','false');buttons.push({face:read(b),bevel:read(b,'::after'),texture:read(b,'::before'),minHeight:getComputedStyle(b).minHeight});if(i!==3){b.setAttribute('aria-pressed','true');selected.push({face:read(b),bevel:read(b,'::after')});}}
   dialog.close();
  }
  return {frames,faces,buttons,selected};
 });
 for(const frame of result.frames.slice(1))assert.deepEqual(frame,result.frames[0],'all dialog frame material and typography must match');
 assert.deepEqual(result.faces[0],result.faces[1],'power and climate summary surfaces must match');
 // Administration is neutral; the warm seat and climate mode buttons should match each other.
 assert.deepEqual(result.buttons[0],result.buttons[1],'seat and climate idle warm controls must match');
 assert.equal(result.buttons[0].minHeight,'54px','both control families honor shared minimum size');
 assert.deepEqual(result.selected[0],result.selected[1],'selected warm control material must match');
 console.log('Computed popup appearance parity verified in Chromium at 390px.');
 const engine=await page.evaluate(async()=>{
  const {mergeTheme}=await import('/panel.js');
  document.body.replaceChildren();
  const card=document.createElement('living-ui-beta-card');card.setAttribute('data-cabin-floorplan','');
  const config={design:{id:'seats',label:'Seats',kind:'seats',seats:{driver:{heat:'sensor.heat',vent:'sensor.vent',source:'request',step:1}}},theme:mergeTheme()};
  card.setConfig(config);document.body.append(card);
  const prefix='sensor.demo_adapter_',now=Date.now(),time=new Date(now-1000).toISOString();
  const entity=(state,unit)=>({state:String(state),attributes:unit?{unit_of_measurement:unit}:{},last_changed:time,last_updated:time});
  const states={'binary_sensor.vehicle_engine_running':entity('off'),[prefix+'adapter_state']:{...entity('car_off'),attributes:{options:['car_on','car_off','grace_period','out_of_range']}},[prefix+'vehicle_speed']:entity(65,'mph'),[prefix+'engine_speed']:entity(2100,'rpm'),[prefix+'fuel_level']:entity(85,'%'),[prefix+'battery_voltage']:entity(12.7,'V'),[prefix+'engine_coolant_temp']:entity(190,'°F')};
  const apply=(connected=true)=>card.hass={states:{...states},connected,callService:()=>{throw Error('Engine control must never call a service');}};
  apply();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const root=card.shadowRoot,button=root.querySelector('.engine-control'),speed=button.querySelector('.engine-speed'),sheet=root.querySelector('.engine-sheet');
  const floorRect=root.querySelector('.overlay').getBoundingClientRect(),buttonRect=button.getBoundingClientRect();
  const off={centerY:(buttonRect.top+buttonRect.height/2-floorRect.top)/floorRect.height,mode:button.dataset.mode,hidden:speed.hidden,visible:!button.hidden,placement:button.dataset.placement,width:button.getBoundingClientRect().width,height:button.getBoundingClientRect().height,voltage:button.querySelector('.engine-side small').textContent,fuel:button.querySelectorAll('.engine-side small')[1].textContent,slash:getComputedStyle(button.querySelector('.engine-slash')).display};
  button.click();const parked={open:sheet.open,metrics:[...sheet.querySelectorAll('[data-metric]')].map(e=>e.dataset.metric),text:sheet.innerText};
  const previousVoltage=states[prefix+'battery_voltage'];states[prefix+'battery_voltage']={...previousVoltage,last_changed:new Date(now-360001).toISOString(),last_reported:new Date(now).toISOString()};apply();const expiredVoltage=sheet.querySelector('[data-metric=voltage]')===null;states[prefix+'battery_voltage']=previousVoltage;sheet.close();
  states['binary_sensor.vehicle_engine_running']=entity('off');states[prefix+'adapter_state']={...states[prefix+'adapter_state'],state:'car_on'};apply();button.click();
  const running={mode:button.dataset.mode,hidden:speed.hidden,text:speed.textContent,width:button.getBoundingClientRect().width,metrics:[...sheet.querySelectorAll('[data-metric]')].map(e=>e.dataset.metric)};
  states[prefix+'vehicle_speed']=entity(0,'mph');apply();const idle=speed.textContent;
  states['binary_sensor.vehicle_engine_running']=entity('on');states[prefix+'adapter_state']={...states[prefix+'adapter_state'],state:'out_of_range'};apply();const lost={speed:speed.textContent,metrics:[...sheet.querySelectorAll('[data-metric]')].map(e=>e.dataset.metric)};
  apply(false);const disconnected={mode:button.dataset.mode,hidden:speed.hidden};sheet.close();
  const css=getComputedStyle(button.querySelector('.engine-face'));
  const conflict=document.createElement('living-ui-beta-card');conflict.setAttribute('data-cabin-floorplan','');conflict.setConfig({...config,theme:mergeTheme({preconditionSlot:'dashboard'})});document.body.append(conflict);conflict.states=states;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const fallback=conflict.shadowRoot.querySelector('.engine-control').dataset.placement;
  const historyCalls=[];
  const missing={...states,'binary_sensor.vehicle_engine_running':entity('off'),[prefix+'adapter_state']:{...states[prefix+'adapter_state'],state:'car_off'},[prefix+'fuel_level']:entity('unknown','%')};
  const restored=document.createElement('living-ui-beta-card');restored.setAttribute('data-cabin-floorplan','');restored.setConfig(config);document.body.append(restored);
  const restoredHass={states:missing,connected:true,callService:()=>{throw Error('History must be read only');},callWS:async msg=>{historyCalls.push(msg);return {[prefix+'fuel_level']:[{state:'83.9',last_updated:new Date(now-3600000).toISOString()},{s:'unknown',lu:(now-10000)/1000}]};}};
  restored.hass=restoredHass;
  const rr=restored.shadowRoot,rs=rr.querySelector('.engine-sheet');rr.querySelector('.engine-control').click();
  await new Promise(r=>setTimeout(r,30));
  const retained=rs.querySelector('[data-metric=fuel]')?.innerText;
  restored.hass=restoredHass;await new Promise(r=>setTimeout(r,10));
  const calls=historyCalls.length;rs.close();restored.remove();
  card.remove();conflict.remove();return {off,parked,running,idle,lost,disconnected,fallback,radius:css.borderRadius,retained,calls,historyRequest:historyCalls[0],expiredVoltage};
 });
 assert.equal(engine.off.voltage,'12.7 V');assert.equal(engine.off.fuel,'85%');assert.equal(engine.off.slash,'block');assert.equal(engine.off.mode,'stopped');assert.equal(engine.off.hidden,true);assert.equal(engine.off.visible,true);assert.equal(engine.off.placement,'dashboard');assert.ok(engine.off.height>=44);assert.ok(engine.off.centerY>=.045&&engine.off.centerY<=.06,'engine button sits forward in dashboard');
 assert.equal(engine.parked.open,true);assert.deepEqual(engine.parked.metrics,['fuel','voltage']);assert.ok(engine.parked.text.includes('Last known'));assert.ok(!engine.parked.text.includes('OBD parked'));assert.ok(engine.parked.text.includes('Time parked'));assert.ok(!engine.parked.text.includes('Coolant'));
 assert.equal(engine.running.mode,'running');assert.equal(engine.running.hidden,false);assert.equal(engine.running.text,'65 mph');assert.equal(engine.running.width,engine.off.width);
 assert.ok(engine.running.metrics.includes('rpm'));assert.ok(engine.running.metrics.includes('coolant'));assert.equal(engine.idle,'0 mph');
 assert.equal(engine.lost.speed,'— mph');assert.deepEqual(engine.lost.metrics,['fuel']);assert.ok(engine.expiredVoltage);assert.ok(!engine.parked.text.includes('Changed'));assert.equal(engine.disconnected.mode,'unknown');assert.equal(engine.disconnected.hidden,true);
 assert.equal(engine.fallback,'tray');assert.ok(engine.retained.includes('84 %'));assert.ok(engine.retained.includes('Last known'));assert.equal(engine.calls,1);assert.equal(engine.historyRequest.type,'history/history_during_period');assert.deepEqual(engine.historyRequest.entity_ids,['sensor.demo_adapter_fuel_level']);
 console.log('Engine floorplan placement, parked icon, live telemetry, stale/disconnected states and slot collision passed.');

}finally{await browser?.close();await new Promise(r=>server.close(r));}
