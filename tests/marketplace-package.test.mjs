import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

test('Marketplace distribution is self-contained and isolates its element names',()=>{
  const root=new URL('../',import.meta.url);
  const read=p=>fs.readFileSync(new URL(p,root),'utf8');
  execFileSync(process.execPath,['src/build.mjs'],{cwd:root});
  execFileSync(process.execPath,['src/build-marketplace.mjs'],{cwd:root});
  const base='dist/marketplace/';
  const dir=base+'custom_components/living_ui_publish/';
  const manifest=JSON.parse(read(dir+'manifest.json'));
  assert.equal(manifest.domain,'living_ui_publish');
  assert.equal(manifest.config_flow,true);
  assert.equal(manifest.version,'0.1.1');
  assert.equal(JSON.parse(read(base+'hacs.json')).homeassistant,'2026.12.0');
  assert.deepEqual(JSON.parse(read(dir+'strings.json')),JSON.parse(read(dir+'translations/en.json')));
  assert.ok(JSON.parse(read(dir+'design.schema.json')).properties.cards);
  const js=read(dir+'panel.js');
  assert.ok(js.includes("customElements.define('living-ui-beta-card'"));
  assert.ok(js.includes("customElements.define('living-ui-beta-panel'"));
  assert.ok(!js.includes("customElements.define('living-ui',"));
  assert.ok(js.includes("living_ui_publish/get_beta"));
  assert.ok(js.includes('hass-toggle-menu'));
  assert.ok(read(dir+'__init__.py').includes('async_register_panel'));
  assert.ok(read(dir+'__init__.py').includes('require_admin=True'));
  execFileSync(process.execPath,['--check',dir+'panel.js'],{cwd:root});
});
