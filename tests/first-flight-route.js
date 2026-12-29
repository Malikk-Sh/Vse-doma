import assert from 'node:assert/strict';
import { northPath, southPath } from '../src/rookery.js';
import { run, wait, bark } from './port-route.js';

export function drawFlight(g, path = northPath) {
  run(g, 41.3, 18.55);
  wait(g, 0.5);
  bark(g);
  assert.equal(g.port.flight.phase, 'drawing');
  for (const [x, z] of path) run(g, x, z);
  wait(g, 0.25);
}
export function firstFlight(g, path = northPath) {
  drawFlight(g, path);
  bark(g);
  wait(g, 10.3);
  assert.ok(g.port.flight.won);
  for (const [x, z] of southPath.slice(0, -1).reverse()) run(g, x, z);
  run(g, 38, 19.55);
}
