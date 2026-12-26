import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolution } from '../src/resolution.js';

test('Sustained slow rendering cuts supersampling. Stalls, a pause and modest frame rates do not cause churn', () => {
  const sample = resolution();
  const play = (frames, step) => {
    for (let n = 0; n < frames; n++) sample(step);
    return sample(0);
  };
  assert.equal(play(1, 0.1), 2);
  assert.equal(play(180, 1 / 60), 2);
  assert.equal(play(14, 0.1), 1.5);
  assert.equal(play(120, 0.06), 1);
  assert.equal(play(1200, 0), 1);
  assert.equal(play(1200, 1 / 33), 1);
  assert.equal(play(120, 1 / 60), 1);
  assert.equal(play(750, 1 / 60), 2);
});
