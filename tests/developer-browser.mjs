import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const server=createServer(async(req,res)=>{
 try{if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body></body>');}
 if(req.url!=='/panel.js'){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../dist/marketplace/custom_components/living_ui_publish/panel.js',import.meta.url)));
 }catch(err){res.statusCode=500;res.end(String(err));}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:960}});
 await page.goto('http://127.0.0.1:'+server.address().port);
 await page.evaluate(async()=>{
  await import('/panel.js');
  const entity=(state,unit,name)=>({state,attributes:{friendly_name:name,...(unit?{unit_of_measurement:unit}:{})},last_updated:'2026-01-01T00:00:00Z'});
  const states={
   'sensor.house_battery_soc':entity('61','%','House battery reserve'),
   'sensor.house_battery_power':entity('-30','W','Net battery power'),
   'sensor.house_battery_voltage':entity('12.96','V','Battery voltage'),
   'sensor.vehicle_solar_charging_power':entity('120','W','Solar input'),
   'sensor.solar1_charge_stage':entity('bulk',null,'Solar stage'),
   'binary_sensor.vehicle_starlink_connected':entity('on',null,'Starlink connection'),
   'sensor.starlink_ping':entity('30.4','ms','Latency'),
   'sensor.demo_obd_engine_speed':entity('0','rpm','Engine speed'),
   'sensor.demo_obd_engine_coolant_temp':entity('unavailable','°F','Engine coolant'),
   'button.demo_obd_diagnostic_reset':entity('unknown',null,'Diagnostic reset'),
   'climate.outequip_ac':entity('off',null,'Cabin climate'),
   'sensor.iphone_battery_level':entity('80','%','Personal phone'),
  };
  const panel=document.createElement('living-ui-developer-panel');window.requests=[];window.nativeDetails=[];
  panel.addEventListener('hass-more-info',e=>window.nativeDetails.push(e.detail.entityId));
  panel.hass={states,callService:async()=>{throw Error('Unexpected equipment command');},callWS:async msg=>{
   window.requests.push(structuredClone(msg));
   if(msg.type==='living_ui_publish/get_beta')return {release:{design:{theme:{}}}};
   if(msg.type==='config/entity_registry/list')return Object.keys(states).filter(id=>id.includes('demo_obd')).map(entity_id=>({entity_id,device_id:'demo-obd',platform:'elm327_obd_ii_ble'}));
   if(msg.type==='config/device_registry/list')return [{id:'demo-obd',name:'Demo OBD-II'}];
   if(msg.type==='history/history_during_period')return {'sensor.demo_obd_engine_speed':[{s:'0',lu:Date.now()/1000-1800},{s:'unavailable',lu:Date.now()/1000-900},{s:'500',lu:Date.now()/1000-300}]};
   throw Error('Unexpected request: '+msg.type);
  }};
  document.body.append(panel);window.consolePanel=panel;
 });
 await page.waitForFunction(()=>window.consolePanel._loaded);
 const consoleRoot=page.locator('living-ui-developer-panel');
 assert.equal(await consoleRoot.locator('.system-card.lu-material').count(),9);
 assert.equal(await consoleRoot.locator('table').count(),0);
 const electrical=consoleRoot.locator('.system-card[data-system=energy]');
 assert.ok((await electrical.innerText()).includes('61 %'));
 assert.ok((await electrical.innerText()).includes('120 W'));
 const communications=consoleRoot.locator('.system-card[data-system=connectivity]');
 assert.ok((await communications.innerText()).includes('Online'));
 assert.ok((await communications.innerText()).includes('Service plan'));
 assert.equal(await communications.locator('button.equipment').count(),1);
 await consoleRoot.getByRole('button',{name:'Open House battery details',exact:true}).click();
 const sheet=consoleRoot.locator('dialog.equipment-sheet');
 assert.ok(await sheet.evaluate(e=>e.open));
 assert.ok((await sheet.innerText()).includes('12.96 V'));
 assert.ok((await sheet.innerText()).includes('Energy reserve'));
 assert.equal(await sheet.locator('table').count(),0);
 await sheet.getByRole('button',{name:'Close equipment details'}).click();
 await consoleRoot.getByRole('button',{name:'Open Solar details',exact:true}).click();
 assert.ok((await sheet.innerText()).includes('Production'));
 assert.ok((await sheet.innerText()).includes('120 W'));
 await sheet.getByRole('button',{name:'Engineering diagnostics'}).click();
 assert.ok((await consoleRoot.locator('table').innerText()).includes('Solar input'));
 assert.ok(!(await consoleRoot.locator('table').innerText()).includes('House battery reserve'));
 await consoleRoot.getByRole('button',{name:'Overview',exact:true}).click();
 await consoleRoot.getByRole('button',{name:'Open Starlink details',exact:true}).click();
 assert.ok((await sheet.innerText()).includes('30 ms'));
 await sheet.getByRole('button',{name:'Close equipment details'}).click();
 assert.equal(await consoleRoot.getByRole('button',{name:'Desktop layout',exact:true}).count(),0);
 await consoleRoot.getByRole('button',{name:'Diagnostics: Engine & drivetrain'}).click();
 assert.ok((await consoleRoot.locator('.detail-summary').innerText()).includes('0 rpm'));
 assert.ok((await consoleRoot.locator('.detail-summary').innerText()).includes('Unavailable'));
 await consoleRoot.getByRole('searchbox',{name:'Filter entities'}).fill('coolant');
 assert.equal(await consoleRoot.locator('tbody tr:not(.device-heading)').count(),1);
 assert.ok((await consoleRoot.locator('tbody').innerText()).includes('Unavailable'));
 await consoleRoot.getByRole('searchbox',{name:'Filter entities'}).fill('');
 await consoleRoot.getByRole('combobox',{name:'Entity filter'}).selectOption('engineering');
 assert.equal(await consoleRoot.locator('tbody tr:not(.device-heading)').count(),1);
 await page.evaluate(()=>window.confirm=()=>false);
 await consoleRoot.getByRole('button',{name:'Engineering / native'}).click();
 assert.equal(await page.evaluate(()=>window.nativeDetails.length),0);
 await page.evaluate(()=>window.confirm=()=>true);
 await consoleRoot.getByRole('button',{name:'Engineering / native'}).click();
 assert.deepEqual(await page.evaluate(()=>window.nativeDetails),['button.demo_obd_diagnostic_reset']);
 await consoleRoot.getByRole('combobox',{name:'Entity filter'}).selectOption('all');
 await consoleRoot.getByLabel('History sensors',{exact:true}).selectOption('sensor.demo_obd_engine_speed');
 await consoleRoot.getByRole('button',{name:'Load history'}).click();
 await page.waitForFunction(()=>window.consolePanel._historyResult.querySelector('svg path'));
 assert.ok((await consoleRoot.locator('.history').innerText()).includes('2 recorded values'));
 const d=await consoleRoot.locator('.history svg path').getAttribute('d');assert.equal((d.match(/ M|^ M/g)||[]).length,2);
 await page.evaluate(()=>{
  const p=window.consolePanel;
  p.hass={...p._hass,states:{...p.states,'sensor.demo_obd_engine_speed':{...p.states['sensor.demo_obd_engine_speed'],state:'800'}}};
 });
 await page.waitForFunction(()=>window.consolePanel._detailSummary.textContent.includes('800 rpm'));
 await consoleRoot.getByRole('button',{name:'Overview',exact:true}).click();
 await consoleRoot.getByRole('button',{name:'Diagnostics: System health'}).click();
 assert.ok(!(await consoleRoot.locator('main').innerText()).includes('Personal phone'));
 assert.equal(await page.evaluate(()=>window.requests.filter(r=>r.type==='call_service').length),0);
 await page.setViewportSize({width:750,height:850});
 await consoleRoot.getByRole('button',{name:'Overview',exact:true}).click();
 assert.equal(await consoleRoot.locator('.system-card.lu-material').count(),9);
 await page.evaluate(()=>window.consolePanel.remove());
 console.log('Equipment-first system cards, shared dialogs, scoped diagnostics, OBD grouping, native history, live updates and read-only transport passed.');

 const roles=await page.evaluate(async()=>{
  const {demoDesign,demoStates,VERSION}=await import('/panel.js');
  const requests=[],panel=document.createElement('living-ui-beta-panel');
  const design=structuredClone(demoDesign);
  design.cards.push({id:'seat-climate',label:'Cabin',kind:'seats',seats:{driver:{heat:'sensor.demo_heat',vent:'sensor.demo_vent',source:'request'}}});
  const response={status:{revision:'mobile-test',renderer_version:VERSION},release:{renderer_version:VERSION,design},power_brief:null};
  let preference={other:'preserved'};
  const callWS=async msg=>{
   requests.push(msg.type==='call_service'?msg.service:msg.type);
   if(msg.type==='living_ui_publish/get_mobile')return structuredClone(response);
   if(msg.type==='frontend/get_user_data')return {value:structuredClone(preference)};
   if(msg.type==='frontend/set_user_data'){preference=structuredClone(msg.value);return {};}
   if(msg.type==='call_service'&&msg.service==='set_mobile_default')return {response:{system_default:'living-ui-beta',regular_users_confirmed:2}};
   throw Error('Unexpected request');
  };
  const hass={user:{is_admin:false},states:{...demoStates('idle'),'binary_sensor.vehicle_engine_running':{state:'off',attributes:{}}},callWS};
  panel.hass=hass;document.body.append(panel);await panel.refresh();
  for(let i=0;i<20&&!panel._floorplan;i++)await new Promise(r=>setTimeout(r,20));
  const oldCard=panel._floorplan;
  if(!oldCard)throw Error('Missing floorplan');
  const oldButton=oldCard.shadowRoot.querySelector('.engine-control');
  const original=oldButton.dataset.slot;
  design.theme.spatialControls={engine:{slot:'console-1',width:16,iconStroke:2.5}};
  response.status.revision='mobile-test-2';
  await panel.refresh();
  const newButton=panel._floorplan.shadowRoot.querySelector('.engine-control');
  const editApplied=original==='dashboard'&&newButton.dataset.slot==='console-1'&&newButton.style.getPropertyValue('--lu-spatial-icon-stroke')==='2.5'&&panel._installed==='mobile-test-2';
  const regularHidden=panel._vehicleDefault.hidden&&panel._settingsRefresh.hidden;
  const settingsLabel=panel._settingsTrigger.getAttribute('aria-label');
  await panel._setVehicleDefault();
  await panel._loadStartPage();await panel._saveStartPage();
  const regularCalls=requests.slice();
  panel.hass={...hass,user:{is_admin:true}};
  const adminVisible=!panel._vehicleDefault.hidden&&!panel._settingsRefresh.hidden;
  await panel._setVehicleDefault();
  const result={editApplied,regularHidden,settingsLabel,regularCalls,preference,adminVisible,adminNote:panel._vehicleDefaultNote.textContent,requests};
  panel.remove();return result;
 });
 assert.equal(roles.editApplied,true,'new published appearance revision applied without restart');
 assert.equal(roles.regularHidden,true);
 assert.equal(roles.settingsLabel,'Mobile Dashboard settings');
 assert.ok(roles.regularCalls.includes('living_ui_publish/get_mobile'));
 assert.ok(!roles.regularCalls.includes('living_ui_publish/get_beta'));
 assert.ok(!roles.regularCalls.includes('set_mobile_default'));
 assert.equal(roles.preference.default_panel,'living-ui-beta');
 assert.equal(roles.preference.other,'preserved');
 assert.equal(roles.adminVisible,true);
 assert.ok(roles.adminNote.includes('2 regular user account(s) confirmed'));
 assert.ok(roles.requests.includes('set_mobile_default'));
 console.log('Mobile regular-user settings and separate admin-only default control passed.');

}finally{await browser?.close();await new Promise(r=>server.close(r));}
