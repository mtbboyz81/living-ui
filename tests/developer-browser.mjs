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
  const {demoDesign,demoStates,editAppearanceDraft,VERSION}=await import('/panel.js');
  const design=structuredClone(demoDesign);delete design.cards[1].tap;design.cards[1].layout={columns:6};
  design.cards[0].layout={columns:6};
  const states=demoStates('idle');states['sensor.house_battery_soc'].attributes.unit_of_measurement='%';states['sensor.house_battery_power'].attributes.unit_of_measurement='W';
  states['climate.cabin'].attributes.hvac_modes=['off','heat','cool'];states['climate.cabin'].attributes.state_fresh=true;
  let response={status:{revision:'original-revision',previous_source_revision:null},release:{design,renderer_version:VERSION},power_brief:{card_id:'battery',bindings:{soc:'sensor.house_battery_soc',net:'sensor.house_battery_power'}}};
  let previous=null;let desktop={revision:'empty',current:null,previous:null,can_restore:false};window.requests=[];
  const clone=x=>structuredClone(x);
  const panel=document.createElement('living-ui-developer-panel');document.body.append(panel);
  panel.hass={states,callService:async()=>{throw Error('Real HA equipment action attempted');},callWS:async msg=>{
    window.requests.push(clone(msg));
    if(msg.type==='living_ui_publish/get_beta')return clone({...response,desktop});
    if(msg.type!=='call_service'||msg.domain!=='living_ui_publish')throw Error('Unexpected request');
    if(['save_desktop_profile','rollback_desktop_profile'].includes(msg.service)){
      if(msg.service_data.expected_revision!==desktop.revision)throw Error('Desktop revision conflict');
      const before=desktop.current;
      const next=msg.service==='save_desktop_profile'?JSON.parse(msg.service_data.profile_json):desktop.previous;
      desktop={revision:msg.service==='save_desktop_profile'?'desktop-saved':'desktop-restored',current:next,previous:before,can_restore:true};
      return {response:clone(desktop)};
    }
    if(msg.service_data.expected_revision!==response.status.revision)throw Error('Revision conflict');
    const old=clone(response);
    if(msg.service==='patch_beta_appearance'){
      const p=JSON.parse(msg.service_data.patch_json);response.release.design=editAppearanceDraft(response.release.design,p.card_id,p.patch,p.clear);
      response.status.revision='applied-revision';response.status.previous_source_revision='original-source';
    }else if(msg.service==='rollback_beta'&&previous){response=clone(previous);response.status.revision='restored-revision';}else throw Error('Unexpected service');
    previous=old;return {response:{revision:response.status.revision}};
  }};
  window.consolePanel=panel;
 });
 await page.waitForFunction(()=>window.consolePanel._design);
 await page.getByRole('button',{name:'System diagnostics',exact:true}).click();
 await page.getByRole('searchbox',{name:'Filter diagnostics'}).fill('house_battery_soc');
 assert.equal(await page.locator('living-ui-developer-panel tbody tr').count(),1);
 await page.getByRole('button',{name:'Interface design',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._preview?._children?.length>0);
 const count=await page.evaluate(()=>window.requests.length);
 await page.evaluate(async()=>{
  const transport=window.consolePanel._previewTransport;
  let blocked=false;try{await transport.callWS({type:'living_ui_publish/get_beta'});}catch{blocked=true;}
  if(!blocked)throw Error('Preview permitted engineering endpoint');
 });
 await page.evaluate(async()=>{
   const panel=window.consolePanel._preview,card=panel._children.find(c=>c._c.kind==='climate');
   if(!card?.hasAttribute('data-read-only-preview'))throw Error('Preview guard absent');
   await card.requestClimateMode('off');card.adjustClimate(1);
   let blocked=false;try{await panel._hass.callService('climate','set_temperature',{});}catch{blocked=true;}
   if(!blocked)throw Error('Preview transport permitted a write');
 });
 assert.equal(await page.evaluate(()=>window.requests.length),count);
 const radius=page.getByRole('spinbutton',{name:'Radius',exact:true});await radius.fill('23');await radius.dispatchEvent('change');
 await page.waitForFunction(()=>window.consolePanel.dirty);
 assert.equal(await page.evaluate(()=>window.consolePanel._design.theme.radius===23),false);
 await page.getByRole('button',{name:'Apply appearance',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._response.status.revision==='applied-revision');
 assert.equal(await page.evaluate(()=>window.consolePanel._design.theme.radius),23);
 await page.evaluate(()=>window.confirm=()=>true);
 await page.getByRole('button',{name:'Restore previous revision',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._response.status.revision==='restored-revision');
 assert.notEqual(await page.evaluate(()=>window.consolePanel._design.theme.radius),23);
 await page.getByRole('combobox',{name:'Preview scenario'}).selectOption('low');
 await page.waitForFunction(()=>window.consolePanel._previewTransport.states['sensor.house_battery_soc'].state==='15');
 assert.equal(await page.evaluate(()=>window.requests.filter(r=>r.type==='call_service').length),2);

 await page.getByRole('button',{name:'Desktop layout',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._desktopEditor);
 const initial=await page.evaluate(()=>JSON.stringify(window.consolePanel._desktopProfile));
 const mobileBefore=await page.evaluate(()=>JSON.stringify(window.consolePanel._design));
 await page.getByRole('combobox',{name:'Desktop appearance scope'}).selectOption('card');
 await page.getByRole('textbox',{name:'Desktop card label',exact:true}).fill('Desktop test battery');
 await page.getByRole('textbox',{name:'Desktop card label',exact:true}).dispatchEvent('change');
 await page.getByRole('combobox',{name:'Desktop card width'}).selectOption('8');
 await page.getByRole('button',{name:'Move Desktop test battery later',exact:true}).click();
 await page.getByRole('combobox',{name:'Desktop appearance scope'}).selectOption('desktop');
 const desktopRadius=page.getByRole('spinbutton',{name:'Desktop Radius',exact:true});await desktopRadius.fill('25');await desktopRadius.dispatchEvent('change');
 await page.getByLabel('Read-only entity ID',{exact:true}).fill('sensor.house_battery_soc');
 await page.getByRole('button',{name:'Add entity card',exact:true}).click();
 await page.getByRole('button',{name:'Save desktop layout',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._desktopState.revision==='desktop-saved');
 const saved=await page.evaluate(()=>window.consolePanel._desktopProfile);
 assert.equal(saved.design.theme.radius,25);assert.equal(saved.design.cards[1].label,'Desktop test battery');assert.equal(saved.spans[saved.design.cards[1].id],8);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.consolePanel._design)),mobileBefore);
 await page.getByLabel('Developer workspaces').getByRole('button',{name:'Vehicle overview',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._desktopCards?.some(c=>c._c.label==='Desktop test battery'));
 await page.getByRole('button',{name:'Edit desktop layout',exact:true}).click();
 await page.getByRole('button',{name:'Restore desktop revision',exact:true}).click();
 await page.waitForFunction(()=>window.consolePanel._desktopState.revision==='desktop-restored');
 assert.equal(await page.evaluate(()=>JSON.stringify(window.consolePanel._desktopProfile)),initial);
 assert.equal(await page.evaluate(()=>JSON.stringify(window.consolePanel._design)),mobileBefore);
 assert.equal(await page.evaluate(()=>window.requests.filter(r=>r.type==='call_service').length),4);
 console.log('Desktop layout editing, independent theme, add/reorder/resize, persisted save/restore and mobile isolation passed.');
 const roles=await page.evaluate(async()=>{
  const {demoDesign,demoStates,VERSION}=await import('/panel.js');
  const requests=[],panel=document.createElement('living-ui-beta-panel');
  const design=structuredClone(demoDesign);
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
  const hass={user:{is_admin:false},states:demoStates('idle'),callWS};
  panel.hass=hass;document.body.append(panel);await panel.refresh();
  const regularHidden=panel._vehicleDefault.hidden&&panel._settingsRefresh.hidden;
  const settingsLabel=panel._settingsTrigger.getAttribute('aria-label');
  await panel._setVehicleDefault();
  await panel._loadStartPage();await panel._saveStartPage();
  const regularCalls=requests.slice();
  panel.hass={...hass,user:{is_admin:true}};
  const adminVisible=!panel._vehicleDefault.hidden&&!panel._settingsRefresh.hidden;
  await panel._setVehicleDefault();
  const result={regularHidden,settingsLabel,regularCalls,preference,adminVisible,adminNote:panel._vehicleDefaultNote.textContent,requests};
  panel.remove();return result;
 });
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
