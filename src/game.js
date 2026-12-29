import { lessonHint, islandHint } from './rookery.js';
import { MARKET, landingHint } from './shore.js';
import { answerBark } from './reactions.js';
import { waiting } from './waiting.js';
import { BAKER, tickBakery, bakerPose } from './market.js';
import { neighbours, neighboursTick, help, neighbourHint } from './neighbours.js';
import { createPort, isPort, portHint, portTick, portBark, portTarget, hears } from './port.js';
import { locked, stepStory, storyHint, callStation, highWater } from './story.js';
import { STATION, confine, exploreBark, townHint, tickPhoto, isWest, leaveTracks } from './town.js';
import { clamp, mix } from './math.js';
import { beat, smooth as ease } from './motion.js';
// The ground plane is X/Z in metres. -Z points towards the lighthouse.
// Simulation uses fixed 60 Hz ticks; no rendering, audio or DOM dependencies.
export const DT = 1 / 60;
export const RANGE = 3.3;
export const LINE = -1.55;
export const STRIDE = 2.2;
export const WINDUP = 0.39;
export { clamp, mix } from './math.js';
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const footprints = { bakery: 1.17, kiosk: 0.87, bath: 1.06 };

function house(id, x, mode) {
  return { id, x, z: 0, home: x, mode, age: 0, height: 0, gait: 0, jump: false, squash: 0 };
}

function change(h, mode) {
  h.mode = mode;
  h.age = 0;
  h.ox = h.x;
  h.oz = h.z;
  h.squash = 0;
  h.height = 0;
  h.jump = false;
}

export class Harbour {
  constructor(start = 'story') {
    this.phase = start === 'story' ? 'wake' : 'call';
    this.water = 0;
    this.port = createPort();
    this.folk = neighbours();
    this.age = 0;
    this.time = 0;
    this.dog = {
      x: start === 'quay' ? -3.36 : STATION,
      z: start === 'story' ? 0.93 : 2.55,
      yaw: start === 'quay' ? 2.18 : start === 'story' ? -0.924 : 1.06,
      gait: 0,
      speed: 0,
    };
    this.timer = null;
    this.card = null;
    this.photo = null;
    this.delivered = false;
    this.viewed = false;
    this.tracks = [];
    this.flour = 0;
    this.baker = { ...BAKER };
    this.bakery = waiting();
    this.houses = [house('bakery', -1.6, 'waiting'), house('kiosk', 1.6, 'waiting')];
    this.events = [];
    this.lastBark = -10;
    this.hint = '';
    this.hintTime = 0;
    this.bumps = 0;
    this.keyboard = false;
  }

  stroll() {
    if (this.phase !== 'win') return;
    this.enter('walk');
    if (this.folk.cat < 4) {
      this.folk.cat = 0;
      this.folk.kit = neighbours().kit;
    }
    this.port.east = false;
    this.viewed = false;
    this.water = 0.36;
    this.trail = null;
    Object.assign(this.dog, { x: STATION, z: 1.55, yaw: 3.1, speed: 0 });
    this.lastBark = -10;
    this.hintTime = 0;
  }
  emit(type, at, detail) {
    if (type === 'bark') answerBark(this, detail, RANGE);
    this.events.push({ type, x: at.x, z: at.z, ...(at.id && { id: at.id }), ...detail });
  }
  enter(phase) {
    if (phase === 'signal') {
      this.dog.x += MARKET;
      for (const q of this.tracks) q.x += MARKET;
    }
    this.phase = phase;
    this.age = 0;
    this.hintTime = 0;
  }
  say(hint, seconds = 2.5) {
    this.hint = hint;
    this.hintTime = seconds;
  }

  // Two paw prints appear after a pause. They mark a useful place to stand,
  // never a target to tap. Keep them clear of the second house's hearing radius.
  get guide() {
    if (
      isWest(this.dog) ||
      !['herd', 'bath'].includes(this.phase) ||
      this.hintTime > 0 ||
      this.age < 4 ||
      this.time - this.lastBark < 3.6
    )
      return null;
    const available = this.houses.filter((h) => h.mode === 'idle');
    if (!available.length) return null;
    const h = available.sort((a, b) => distance(a, this.dog) - distance(b, this.dog))[0];
    const other = available[1];
    const offset = other && Math.abs(h.x - other.x) < 2.53 ? Math.sign(h.x - other.x) * 0.69 : 0;
    return { x: clamp(h.x + offset, -5.36, 5.36), z: h.z + 2.39 };
  }

  get canCallBaker() {
    return (
      this.phase === 'call' &&
      (distance(this.dog, this.baker) <= RANGE ||
        (this.bakery.chase != null && distance(this.dog, bakerPose(this)) <= 2.46))
    );
  }

  get message() {
    const town =
      neighbourHint(this) ??
      lessonHint(this) ??
      islandHint(this) ??
      landingHint(this) ??
      portHint(this) ??
      storyHint(this) ??
      townHint(this);
    if (town !== null) return town;
    if (this.hintTime > 0 && !this.canCallBaker) return this.hint;
    if (this.phase === 'call') {
      if (!this.canCallBaker) return this.keyboard ? 'Стрелками подбеги к пекарю' : 'Веди пальцем к пекарю';
      return this.keyboard ? 'Нажми пробел, чтобы позвать пекаря' : 'Коснись экрана, чтобы позвать пекаря';
    }
    const spot = this.guide;
    if (spot && distance(spot, this.dog) > 0.96)
      return this.keyboard ? 'Стрелками беги к следам лап' : 'Веди пальцем к следам лап';
    if (this.phase === 'herd') {
      if (spot) return this.keyboard ? 'Теперь нажми пробел' : 'Коснись экрана, чтобы гавкнуть';
      if (this.houses.every((h) => h.mode !== 'idle')) return '';
      if (this.houses.some((h) => h.mode !== 'idle'))
        return this.keyboard ? 'Стрелками подбеги ко второму дому' : 'Веди пальцем ко второму дому';
      if (this.age < 4)
        return this.keyboard
          ? 'Стрелки для бега, пробел для лая'
          : 'Веди пальцем для бега. Коснись, чтобы гавкнуть';
      return 'Подбеги к дому снизу и гавкни';
    }
    if (this.phase === 'bath') {
      if (this.houses[2].mode === 'idle' && distance(this.houses[2], this.dog) > RANGE)
        return 'Подбеги к бане со стороны моря';
      if (['idle', 'wind'].includes(this.houses[2].mode))
        return this.keyboard ? 'Дважды нажми пробел для прыжка' : 'Два быстрых касания — прыжок через канат';
    }
    return '';
  }

  bark() {
    if (this.trail || this.time - this.lastBark < 0.09 || locked(this) || this.phase === 'arrival') return;
    if ((!isPort(this) || !hears(this, portTarget(this))) && help(this)) return;
    if (isPort(this)) return portBark(this);
    if (callStation(this)) return;
    if (this.phase === 'threshold') {
      this.lastBark = this.time;
      this.emit('bark', this.dog);
      return;
    }
    if (exploreBark(this)) return;
    this.lastBark = this.time;
    this.emit('bark', this.dog);
    const targets =
      this.phase === 'call' ? [this.baker] : this.houses.filter((h) => ['idle', 'wind'].includes(h.mode));
    const near = targets.sort((a, b) => distance(a, this.dog) - distance(b, this.dog))[0];
    this.face = near ? Math.atan2(near.x - this.dog.x, near.z - this.dog.z) : this.dog.yaw;
    if (this.phase === 'call') {
      if (this.canCallBaker) this.enter('return');
      else this.say('Подбеги к пекарю поближе');
      return;
    }
    if (!['herd', 'bath'].includes(this.phase)) return;
    let hit = false;
    for (const h of this.houses) {
      const d = distance(h, this.dog);
      if (h.mode === 'wind' && d <= RANGE + 0.15) {
        h.jump = true;
        // The second bark commits this trajectory. A missed jump must
        // never swing the camera away from a player still choosing a side.
        if (h.id === 'bath' && h.z + h.dz * STRIDE * 1.35 <= LINE && this.leapAt == null)
          this.leapAt = this.time;
        hit = true;
      } else if (h.mode === 'idle' && d <= RANGE && d > 0.01) {
        change(h, 'wind');
        h.dx = (h.x - this.dog.x) / d;
        h.dz = (h.z - this.dog.z) / d;
        hit = true;
      }
    }
    if (!hit && this.houses.some((h) => h.mode === 'idle')) this.say('Подбеги поближе к дому', 1.4);
    if (hit) this.hintTime = 0;
  }

  plan(h) {
    const length = h.jump ? STRIDE * 1.35 : STRIDE;
    const dx = h.dx * length,
      dz = h.dz * length;
    h.tx = clamp(h.x + dx, -4.22, 4.22);
    h.tz = clamp(h.z + dz, -2.62, 1.58);
    // A house leaves a full running lane on every edge, even after a wrong bark.
    h.blocked = h.id === 'bath' && h.tz <= LINE && !h.jump;
    if (h.blocked) h.tz = -0.98;
    for (const other of this.houses) {
      if (h === other || !['idle', 'wind', 'step'].includes(other.mode)) continue;
      const vx = h.tx - h.x,
        vz = h.tz - h.z;
      const t = clamp(((other.x - h.x) * vx + (other.z - h.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      const near = Math.hypot(h.x + vx * t - other.x, h.z + vz * t - other.z);
      if (near < footprints[h.id] + footprints[other.id] - 0.05) {
        h.tx = h.x;
        h.tz = h.z;
        this.say('Забеги между домами', 1.8);
      }
    }
    h.mode = 'step';
    h.age = 0;
  }

  land(h) {
    h.x = h.tx;
    h.z = h.tz;
    h.landed = 0;
    this.emit('land', h);
    if (h.blocked) this.say('Гавкни дважды, пока баня приседает');
    else if (h.tz > h.oz + 0.1) this.say('Зайди с другой стороны дома');
    if (h.z > LINE) {
      change(h, 'idle');
      return;
    }
    // A pair sent on the same beat bumps shoulders. A late arrival waits.
    const rival = this.houses.find((o) => o !== h && ['approach', 'queue'].includes(o.mode) && o.age < 0.38);
    if (rival) {
      this.bumps++;
      change(rival, 'bump');
      change(h, 'bump');
      this.hintTime = 0;
    } else change(h, 'queue');
  }

  updateHouse(h) {
    h.age += DT;
    if (Number.isFinite(h.landed)) h.landed += DT;
    const a = h.age;
    switch (h.mode) {
      case 'wind':
        h.squash = Math.sin((a / WINDUP) * 1.68) * 0.22;
        if (a >= WINDUP) this.plan(h);
        break;
      case 'step': {
        const t = Math.min(a / (h.jump ? 0.62 : 0.5), 1);
        h.squash = 0.22 * Math.max(0, 1 - t * 6);
        h.height = h.jump ? 1.18 * 4 * t * (1 - t) : Math.sin(t * Math.PI) * 0.25;
        h.gait += DT * 11;
        h.x = mix(h.ox, h.tx, ease(t));
        h.z = mix(h.oz, h.tz, ease(t));
        if (t === 1) this.land(h);
        break;
      }
      case 'queue':
        if (!this.houses.some((o) => o.mode === 'approach' || (o.mode === 'cross' && o.z > -6.7)))
          change(h, 'approach');
        break;
      case 'approach': {
        const t = Math.min(a / 1.1, 1);
        h.gait += DT * 12;
        h.x = mix(h.ox, 0, ease(t));
        h.z = mix(h.oz, -3.9, t);
        if (t === 1) change(h, 'cross');
        break;
      }
      case 'cross': {
        const t = Math.min(1, a / 2.5);
        h.gait += DT * 13;
        h.z = mix(-3.9, -10.65, t);
        const dest = { bakery: -2.95, kiosk: -0.7, bath: 1.48 }[h.id];
        h.x = mix(0, dest, ease(clamp((t - 0.52) / 0.48, 0, 1)));
        if (t === 1) {
          h.landed = 0;
          change(h, 'safe');
          this.emit('safe', h);
        }
        break;
      }
      case 'bump': {
        const to = Math.sign(h.home);
        const t = ease(Math.min(1, a / 0.5));
        const yieldStep = h.id === 'kiosk' ? ease((a - 1.03) / 0.33) : 0;
        const u = ease((a - 1.38) / 0.66);
        h.x = mix(mix(h.ox, to * 1.11, t) + 0.48 * yieldStep, h.home, u);
        h.z = mix(mix(h.oz, -2.8, t) + 0.55 * yieldStep, 0, u);
        h.height = 0.19 * Math.sin(yieldStep * Math.PI) + 0.3 * Math.sin(u * Math.PI);
        if (a >= 2.04) {
          change(h, 'idle');
          h.landed = 0;
          if (h.id === 'kiosk') this.say('Отправь их по очереди', 1.68);
        }
        break;
      }
      case 'arrival':
        h.z = mix(4.5, 0.4, ease(Math.min(1, a / 1.35)));
        h.gait += DT * 13;
        if (a >= 1.35) {
          change(h, 'idle');
          h.landed = 0;
          this.enter('bath');
        }
        break;
    }
  }

  move(x, z) {
    const d = this.dog;
    const prevX = d.x,
      prevZ = d.z;
    const len = Math.hypot(x, z);
    const speed = Math.min(len, 1);
    d.speed += (speed - d.speed) * 0.27;
    if (len > 0.01 || this.time - this.lastBark < 0.25) {
      const yaw = len > 0.01 ? Math.atan2(x, z) : this.face;
      d.yaw += Math.atan2(Math.sin(yaw - d.yaw), Math.cos(yaw - d.yaw)) * 0.32;
    }
    if (len > 0.01) {
      d.x += (x / len) * speed * DT * 4.75;
      d.z += (z / len) * speed * DT * 4.75;
    }
    d.gait += DT * 15 * d.speed;
    for (const h of this.houses) {
      if (h.mode === 'safe') continue;
      const r = footprints[h.id] + 0.22;
      const delta = distance(h, d);
      if (delta < r) {
        if (delta < 0.001) d.z = h.z + r;
        else {
          d.x = h.x + ((d.x - h.x) * r) / delta;
          d.z = h.z + ((d.z - h.z) * r) / delta;
        }
      }
    }
    confine(this, prevX, prevZ);
  }

  // The last house frees the bridge. Run to its entrance first, so that
  // even a bark from the far corner of the quay doesn't take the dog over water.
  followHome() {
    const d = this.dog;
    const run = (this.trail ??= { x: d.x, z: d.z, time: 0 });
    const t = (run.time += DT);
    const progress = ease(Math.min(1, t / 1.76));
    const across = ease(clamp((t - 1.42) / 1.86, 0, 1));
    const x = mix(run.x, 0, progress),
      z = mix(run.z, -3.66, progress) - across * 5.31;
    const distance = Math.hypot(x - d.x, z - d.z);
    const heading = t > 3.18 ? 0.35 : distance > 0.0001 ? Math.atan2(x - d.x, z - d.z) : Math.PI;
    d.yaw += Math.atan2(Math.sin(heading - d.yaw), Math.cos(heading - d.yaw)) * 0.17;
    d.speed += (Math.min(distance / DT / 3.5, 1) - d.speed) * 0.23;
    d.gait += distance * 3.23;
    d.x = x;
    d.z = z;
  }

  bringBath() {
    if (this.phase === 'signal') this.dog.x -= MARKET;
    this.enter('arrival');
    this.houses.push({ ...house('bath', 0, 'arrival'), z: 4.5 });
  }

  tick(x = 0, z = 0) {
    this.time += DT;
    this.age += DT;
    this.hintTime -= DT;
    neighboursTick(this, DT);
    this.water += clamp(highWater(this) - this.water, -DT * 0.24, DT * 0.24);
    if (stepStory(this, x, z, DT)) return;
    if (portTick(this, x, z, DT)) {
      leaveTracks(this);
      return;
    }
    if ((this.phase === 'call' || this.phase === 'return') && tickBakery(this, DT)) {
      this.enter('herd');
      for (const h of this.houses) change(h, 'idle');
    }
    for (const h of this.houses) {
      // Only a grounded heel strike makes a footfall. A jump has one separate landing.
      const lastHeel = Math.floor(beat(h) / Math.PI);
      this.updateHouse(h);
      if (['approach', 'cross', 'arrival'].includes(h.mode) && Math.floor(beat(h) / Math.PI) !== lastHeel)
        this.events.push({ type: 'foot', id: h.id, x: h.x, z: h.z });
    }
    if (this.card && this.card.age > 0.58 && Math.hypot(x, z) > 0.12) this.card = null;
    if (this.trail || this.houses[2]?.mode === 'cross') this.followHome();
    else if (!this.card) this.move(x, z);
    else this.move(0, 0);
    tickPhoto(this, DT);
    leaveTracks(this);
    if (this.houses.every((h) => h.mode === 'safe')) {
      if (this.phase === 'herd') {
        if (!isWest(this.dog) && !this.card) this.enter('signal');
      } else if (this.phase === 'bath') this.enter('lookout');
    }
  }
}
