import test from 'node:test';
import assert from 'node:assert/strict';
import {demoDesign, designErrors, mergeTheme, toDashboard} from '../src/model.mjs';

test('texture placement is validated and exported per card', () => {
  assert.equal(mergeTheme({}).texturePlacement, 'fill');
  for (const placement of ['fill', 'background', 'both']) {
    const design = structuredClone(demoDesign);
    design.cards[0].theme = {texture: 'topographic', texturePlacement: placement};
    assert.deepEqual(designErrors(design), []);
    assert.equal(toDashboard(design).views[0].sections[0].cards[0].design.theme.texturePlacement, placement);
  }
  const invalid = structuredClone(demoDesign);
  invalid.theme.texturePlacement = 'elsewhere';
  assert.ok(designErrors(invalid).length);
});
