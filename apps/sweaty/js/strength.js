// Strength sessions: which exercises, how many sets and reps, and what to do next time.

import { exercises, REST, WEIGHTED } from '../data/exercises.js';
import { sessions, routines } from '../data/sessions.js';
import * as skills from './skills.js';
import { fmtKg } from './util.js';

// The library: the exercises from data/exercises.js with your own changes on top
// (Exercises → Edit: explanation, notes, video, picture, hidden), plus your own exercises.
const libraries = new WeakMap();
const builtIn = { list: exercises, byId: new Map(exercises.map((e) => [e.id, e])) };
function lib(s) {
  if (!s) return builtIn;
  let l = libraries.get(s);
  if (!l) {
    const edits = s.exerciseEdits || {};
    const list = [...exercises, ...(s.myExercises || []).map((e) => ({ ...e, mine: true }))]
      .map((e) => (edits[e.id] ? { ...e, ...edits[e.id], original: e } : e));
    l = { list, byId: new Map(list.map((e) => [e.id, e])) };
    libraries.set(s, l);
  }
  return l;
}
export const library = (s) => lib(s).list;
export const find = (s, id) => (id ? lib(s).byId.get(id) || null : null);
export const owned = (s) => new Set(s?.lift?.gear || []);
export const canDo = (ex, gear) => ex.gear.every((g) => gear.has(g));
// Can it be put in a workout: you have the gear, and you didn't hide it.
export const usable = (ex, gear) => !ex.hidden && canDo(ex, gear);
export const isWeighted = (ex) => Boolean(ex) && ex.gear.some((g) => WEIGHTED.includes(g));
export const template = (key) => sessions[key] || routines[key] || null;
export const isRoutine = (key) => Boolean(routines[key]);

// Every exercise of a pattern you have the gear for (and didn't hide), in the order of the library.
// `gear`: the equipment to count on (normally what you ticked on the Me page).
export function options(s, pattern, gear = owned(s)) {
  return library(s).filter((e) => e.pattern === pattern && usable(e, gear));
}

// Your favourite exercises (★): sessions pick them first.
export const favourites = (s) => new Set(s?.favourites || []);

// Your style (Me → Strength) decides what comes first for each kind of movement:
// 'weights', 'mix' (push-ups and dips with your bodyweight, the rest with weights) or 'body'.
export const STYLES = [['weights', 'Weights'], ['mix', 'Mix'], ['body', 'Bodyweight']];
const LOADABLE = new Set(['squat', 'lunge', 'hinge', 'bridge', 'push', 'press', 'row', 'lats', 'rear', 'raise', 'curl', 'triceps', 'fly', 'carry']);
const MIX_BODY = new Set(['push', 'triceps']);
export function byStyle(s, pattern, pool) {
  const style = s?.lift?.style || 'mix';
  const bodyFirst = style === 'body' || (style === 'mix' && MIX_BODY.has(pattern));
  if (!bodyFirst && !LOADABLE.has(pattern)) return pool;
  const weighted = pool.filter(isWeighted);
  const body = pool.filter((e) => !isWeighted(e));
  return bodyFirst ? [...body, ...weighted] : [...weighted, ...body];
}

// When no exercise of a kind fits your gear (or you hid them all), Sweaty takes one of these
// related kinds instead, so the session keeps training that part of you.
export const FALLBACK = {
  squat: ['lunge', 'plyo'], lunge: ['squat'], hinge: ['bridge', 'legcurl'], bridge: ['hinge', 'hips'],
  legcurl: ['bridge', 'hinge'], calves: ['plyo'], push: ['press', 'fly', 'triceps'], press: ['push', 'raise'],
  row: ['lats', 'rear'], lats: ['row', 'rear'], rear: ['row', 'lats'], raise: ['press', 'rear'],
  curl: ['row', 'lats'], triceps: ['push', 'press'], fly: ['push'], core: ['side'], side: ['core'],
  hips: ['bridge', 'side'], carry: ['side', 'core'], balance: ['press', 'core'], plyo: ['squat', 'lunge'],
  drills: ['plyo'], mobility: [],
};

const range = (spec) => {
  const [a, b] = String(spec).split('-').map(Number);
  return [a || 8, b || a || 12];
};

// How many exercises fit in a session of 30, 45 or 60 minutes.
const LIMIT = { 30: 4, 45: 6, 60: 8 };

const extras = (ex) => ({ time: Boolean(ex.time), side: Boolean(ex.side), ...(ex.unit ? { unit: ex.unit } : {}), rest: REST[ex.pattern] ?? 60 });

// The step you're on of a skill, as a workout item. When that step needs gear that isn't here
// (or you hid it), the nearest easier step that fits, else the nearest harder one.
export function skillItem(s, key, n, gear, { used = new Set(), sets = null } = {}) {
  const sk = skills.skills[key];
  if (!sk) return null;
  const at = skills.step(key, n);
  const fits = (j) => {
    const e = find(s, sk.steps[j][0]);
    return e && usable(e, gear) && !used.has(e.id) ? e : null;
  };
  const order = [at.n, ...Array.from({ length: at.n }, (_, k) => at.n - 1 - k), ...Array.from({ length: sk.steps.length - at.n - 1 }, (_, k) => at.n + 1 + k)];
  const j = order.find((k) => fits(k));
  if (j === undefined) return null;
  const ex = fits(j);
  const st = skills.step(key, j);
  return {
    slot: `skill.${key}`, id: ex.id, sets: sets ? Math.min(sets, st.sets) : st.sets, reps: st.range, target: st.range.slice(),
    ...extras(ex), skill: key, step: st.n, steps: st.total, ...(j !== at.n ? { otherStep: true } : {}),
  };
}

// A session ready to do: { key, name, routine, minutes, items: [{ slot, id, sets, target, … }] }.
// mod.early (first two weeks): at most 2 sets. mod.deload (easy weeks): one set less.
// mod.gear: the equipment at hand ([] = none, e.g. away from home). mod.week: the plan's week.
// mod.skill: the skill to practise first. mod.levels: the step you're on of each skill.
//
// Which exercise fills a slot: the one you swapped in for good; else a favourite of that kind
// (with several, they take turns every 4 weeks — long enough to get stronger at each);
// else the first of that kind for your style; else a stand-in of a related kind.
export function build(s, key, mod = {}) {
  const tpl = template(key);
  if (!tpl) return null;
  const routine = isRoutine(key);
  const limit = routine ? Infinity : LIMIT[s.lift?.minutes] || 6;
  const gear = mod.gear ? new Set(mod.gear) : owned(s);
  const levelOf = (k) => mod.levels?.[k] ?? skills.base(s, k).n;
  const favs = favourites(s);
  const block = Math.floor((mod.week || 0) / 4);
  const choose = (pool, pick) => {
    const fav = pool.filter((e) => favs.has(e.id));
    return fav.length ? fav[(pick + block) % fav.length] : pool[pick % pool.length];
  };
  const used = new Set();
  const items = [];
  const add = (it) => { if (it) { items.push(it); used.add(it.id); } };
  if (key === 'skills') {
    // Skill practice: a wrist warm-up for hand balancing, then each of your skills.
    const list = skills.chosen(s);
    const wrists = find(s, 'wrist-prep');
    if (wrists && list.some((k) => skills.skills[k].wrists)) add({ slot: 'skills.wrists', id: wrists.id, sets: 1, reps: wrists.time, target: wrists.time.slice(), ...extras(wrists) });
    for (const k of list) add(skillItem(s, k, levelOf(k), gear, { used, sets: 3 }));
  } else if (!routine && mod.skill) {
    add(skillItem(s, mod.skill, levelOf(mod.skill), gear, { used }));
  }
  tpl.slots.forEach(([spec, sets, reps], n) => {
    if (items.length >= limit) return;
    const slot = `${key}.${n}`;
    let ex = find(s, s.swaps?.[slot]);
    if (ex && (!usable(ex, gear) || used.has(ex.id))) ex = null;
    let standIn = false;
    if (!ex) {
      let pattern = null;
      let pick = 0;
      if (routine) {
        const planned = find(s, spec);
        if (planned && usable(planned, gear) && !used.has(planned.id)) ex = planned;
        else pattern = planned?.pattern;
      } else {
        const [p, v] = spec.split(':');
        pattern = p;
        pick = Number(v) || 0;
      }
      if (!ex && pattern) {
        let pool = byStyle(s, pattern, options(s, pattern, gear).filter((e) => !used.has(e.id)));
        for (const other of pool.length ? [] : FALLBACK[pattern] || []) {
          pool = byStyle(s, other, options(s, other, gear).filter((e) => !used.has(e.id)));
          if (pool.length) { standIn = true; break; }
        }
        if (pool.length) ex = choose(pool, pick);
      }
    }
    if (!ex) return;
    used.add(ex.id);
    let count = sets;
    if (mod.early) count = Math.min(count, 2);
    if (mod.deload) count = Math.max(1, count - 1);
    const repRange = range(reps || '8-12');
    items.push({
      slot, id: ex.id, sets: count, reps: repRange,
      target: ex.time ? ex.time.slice() : repRange,
      ...extras(ex),
      ...(standIn ? { standIn: true } : {}),
    });
  });
  return { key, name: tpl.name, routine, items, minutes: estimate(items, routine) };
}

// Roughly how long it takes, in minutes (rounded to 5).
export function estimate(items, routine = false) {
  let sec = routine ? 0 : 300; // warm-up
  for (const it of items) {
    const work = it.time ? it.target[1] : 40;
    sec += it.sets * (work * (it.side ? 2 : 1) + (routine ? 15 : it.rest));
  }
  return Math.max(5, Math.round(sec / 300) * 5);
}

export function stepFor(s, ex) {
  const step = s.lift?.step || {};
  if (ex.gear.includes('barbell')) return Number(step.barbell) || 2.5;
  if (ex.gear.includes('kettlebell')) return Number(step.kettlebell) || 4;
  return Number(step.dumbbell) || 2;
}

// What to do this time, from last time ("double progression"): when every set reached the top of
// the rep range, go heavier (or to the harder version); otherwise the same, and beat it by a rep.
export function advice(s, ex, item, last) {
  if (item.skill) return skillAdvice(s, ex, item, last);
  const weighted = isWeighted(ex);
  if (!last || !last.sets?.length) {
    if (weighted) return { text: 'First time: pick a weight you could lift 2–3 more times than the top of the range.' };
    if (item.time) return { text: 'First time: hold it with good form, and stop when it gets shaky.' };
    return { text: 'First time: stop each set when you have 1–2 good reps left.' };
  }
  const [lo, hi] = item.target;
  const val = (st) => Number(item.time ? st.s : st.r) || 0;
  const done = last.sets.map(val);
  const allTop = last.sets.length >= item.sets && done.every((v) => v >= hi);
  const missed = done.filter((v) => v < lo).length;
  const said = `Last time: ${done.join(', ')}${item.time ? ' s' : ''}`;
  if (weighted) {
    const w = Math.max(0, ...last.sets.map((st) => Number(st.w) || 0));
    const step = stepFor(s, ex);
    if (!w) return { text: `${said}.` };
    if (allTop) return { text: `${said} at ${fmtKg(w)} kg, all at the top. Go up to ${fmtKg(w + step)} kg.`, weight: w + step, up: true };
    if (missed >= 2 && w > step) return { text: `${said} at ${fmtKg(w)} kg: too heavy. Try ${fmtKg(w - step)} kg.`, weight: w - step };
    return { text: `${said} at ${fmtKg(w)} kg. Same weight, try to beat it by a rep.`, weight: w };
  }
  if (allTop) {
    const harder = find(s, ex.harder);
    if (harder && usable(harder, owned(s))) return { text: `${said}, all at the top. Ready for the harder version?`, harder: harder.id };
    return { text: `${said}, all at the top. ${item.time ? 'Hold a bit longer' : 'Lower more slowly (3 seconds)'} to make it harder.` };
  }
  return { text: `${said}. Try to beat it.` };
}

// For the step of a skill: how far you are, and what moves you up.
function skillAdvice(s, ex, item, last) {
  const sk = skills.skills[item.skill];
  const unit = item.time ? ' s' : item.unit === 'steps' ? ' steps' : '';
  const top = `${item.target[1]}${unit}${item.side ? ' each side' : ''}`;
  const next = item.step + 1 < item.steps ? find(s, sk.steps[item.step + 1][0]) : null;
  const goal = next ? `${skills.NEED} sets of ${top} and you move up to ${next.name}.` : `The last step of ${sk.name.toLowerCase()}: ${skills.NEED} sets of ${top} and you’ve got it. Then keep going for more.`;
  if (!last?.sets?.length) return { text: `New step! Take your time to find the position. ${goal}` };
  const done = last.sets.map((st) => Number(item.time ? st.s : st.r) || 0);
  return { text: `Last time: ${done.join(', ')}${unit}. ${goal}` };
}

// The sets of an exercise, filled in from last time so you only have to tick them off.
export function prefill(item, ex, last, adv) {
  const weighted = isWeighted(ex);
  return Array.from({ length: item.sets }, (_, j) => {
    const prev = last?.sets?.[j] || last?.sets?.[last.sets.length - 1] || null;
    const set = { done: false };
    if (item.time) set.s = prev?.s || item.target[0];
    else if (!prev || adv?.up) set.r = item.target[0];
    else set.r = Math.min(item.target[1], Math.max(item.target[0], Number(prev.r) || item.target[0]));
    if (weighted) set.w = adv?.weight ?? prev?.w ?? '';
    return set;
  });
}

// "3 × 8–12" or "2 × 30–45 s each side". long: "3 × 8–12 reps".
export function dose(item, { long = false } = {}) {
  const [lo, hi] = item.target;
  const what = lo === hi ? `${lo}` : `${lo}–${hi}`;
  const unit = item.time ? ' s' : item.unit === 'steps' ? ' steps' : long ? ' reps' : '';
  return `${item.sets} × ${what}${unit}${item.side ? ' each side' : ''}`;
}
