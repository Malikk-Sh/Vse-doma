import { mixer } from './audio/mixer.js';
import steam from './audio/steam.mp3';
import bark from './audio/bark.mp3';
import answer from './audio/answer.mp3';
import boot from './audio/boot.mp3';
import deck from './audio/deck.mp3';
import board from './audio/board.mp3';
import horn from './audio/horn.mp3';
import creak from './audio/creak.mp3';
import latch from './audio/latch.mp3';
import click from './audio/click.mp3';
import shutter from './audio/shutter.mp3';
import knock from './audio/knock.mp3';
import bell from './audio/bell.mp3';
import rope from './audio/rope.mp3';
import splash from './audio/splash.mp3';
import gull from './audio/gull.mp3';

const files = {
  bark,
  answer,
  boot,
  deck,
  board,
  horn,
  creak,
  latch,
  click,
  shutter,
  knock,
  bell,
  rope,
  splash,
  steam,
  gull,
};

export function audioBank() {
  return mixer(files, window);
}
