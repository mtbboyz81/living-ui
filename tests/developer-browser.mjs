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
  let previous=null;window.requests=[];
  const clone=x=>structuredClone(x);
  const panel=document.createElement('living-ui-developer-panel');document.body.append(panel);
  panel.hass={states,callService:async()=>{throw Error('Real HA equipment action attempted');},callWS:async msg=>{
    window.requests.push(clone(msg));
    if(msg.type==='living_ui_publish/get_beta')return clone(response);
    if(msg.type!=='call_service'||msg.domain!=='living_ui_publish')throw Error('Unexpected request');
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
 console.log('Developer Console: packaged desktop UI, diagnostics filter, guarded preview, apply/rollback readback and scenario simulation passed.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
