import test from 'node:test';
import assert from 'node:assert/strict';
import { screenController } from '../src/settings.js';

test('Fullscreen targets the HTML element and follows browser exits', async () => {
  const doc = {
    documentElement: {
      async requestFullscreen(options) {
        assert.equal(this, doc.documentElement);
        assert.equal(options.navigationUI, 'hide');
        doc.fullscreenElement = this;
      },
    },
    async exitFullscreen() {
      this.fullscreenElement = null;
    },
  };
  const screen = screenController(doc);
  assert.equal(screen.supported, true);
  assert.equal(screen.active, false);
  await screen.toggle();
  assert.equal(screen.active, true);
  await screen.toggle();
  assert.equal(screen.active, false);
  await screen.toggle();
  doc.fullscreenElement = null;
  assert.equal(screen.active, false);
});
test('Use the WebKit API when the standard method is absent', async () => {
  const doc = {
    webkitFullscreenEnabled: true,
    documentElement: {
      webkitRequestFullscreen() {
        doc.webkitFullscreenElement = this;
      },
    },
    webkitExitFullscreen() {
      this.webkitFullscreenElement = null;
    },
  };
  const screen = screenController(doc);
  assert.equal(screen.supported, true);
  await screen.toggle();
  assert.equal(screen.active, true);
  await screen.toggle();
  assert.equal(screen.active, false);
});
test('Lack of support, embed policies and denied requests leave the switch off', async () => {
  assert.equal(screenController({ documentElement: {} }).supported, false);
  const doc = {
    fullscreenEnabled: false,
    documentElement: {
      requestFullscreen() {
        return Promise.reject(new Error('Denied'));
      },
    },
    exitFullscreen() {},
  };
  const screen = screenController(doc);
  assert.equal(screen.supported, false);
  doc.fullscreenEnabled = true;
  assert.equal(screen.supported, true);
  await assert.rejects(screen.toggle(), /Denied/);
  assert.equal(screen.active, false);
});
