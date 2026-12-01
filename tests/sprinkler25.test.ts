import { test } from 'node:test'; import assert from 'node:assert/strict';
import { MALER, KOMP } from '../src/lib/catalog.ts';
test('sprinkler: 25-årsvurdering (NS-EN 12845 tillegg K) er en anbefaling, ikke et lovkrav', () => {
  const m = MALER.sprinkler_25; assert.ok(m, 'malen finnes');
  assert.equal(m.t, 'Anbefalt'); assert.deepEqual(m.i, [25, 'år']); assert.match(m.h, /tillegg K/); assert.match(m.h, /ikke lovkrav/);
  assert.ok(KOMP.sprinkler.m!.includes('sprinkler_25'), 'foreslås på sprinkleranlegg');
  assert.ok(KOMP.sprinkler.m!.every(k => MALER[k]), 'alle maler finnes');
});
