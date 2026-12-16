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
   if(i===1)climate.renderClimateSheet(true);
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
}finally{await browser?.close();await new Promise(r=>server.close(r));}
