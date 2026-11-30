// Skills (handstand walk, pistol squat, …): which step of the ladder you're on.
// Worked out from your workouts, so it moves up by itself; set it yourself on the Skills page.

import { skills } from '../data/skills.js';

export { skills };

// Two sets at the top of the range (or better) in one session, and the step is done.
export const NEED = 2;

const range = (spec) => {
  const [a, b] = String(spec).split('-').map(Number);
  return [a || 1, b || a || 1];
};

// The skills you work on that your equipment allows, in the order you picked them.
export function chosen(s) {
  const gear = new Set(s?.lift?.gear || []);
  return (s?.lift?.skills || []).filter((k) => skills[k] && (!skills[k].needs || gear.has(skills[k].needs)));
}

// Step n of a skill: { key, n, total, id, sets, range }. Past the last step, the last step.
export function step(key, n) {
  const sk = skills[key];
  if (!sk) return null;
  const j = Math.max(0, Math.min(sk.steps.length - 1, Number(n) || 0));
  const [id, sets, spec] = sk.steps[j];
  return { key, n: j, total: sk.steps.length, id, sets, range: range(spec) };
}

const value = (set) => Number(set.s ?? set.r) || 0;
export const passes = (st, sets) => (sets || []).filter((x) => value(x) >= st.range[1]).length >= NEED;

// Where you start: the step you set yourself (and when), else the first.
export function base(s, key) {
  const b = s?.lift?.skillLevels?.[key];
  return { n: Math.max(0, Number(b?.step) || 0), at: Number(b?.at) || 0 };
}

// The step you're on now: from where you started, one up for every session in which you passed
// the step you were on. total (one past the last step) means you can do it.
// workouts: your workout rows ({ day, data: { at, items: [{ id, sets }] } }).
export function level(s, key, workouts) {
  const sk = skills[key];
  if (!sk) return 0;
  const from = base(s, key);
  let n = Math.min(from.n, sk.steps.length);
  const list = workouts.filter((w) => (w.data.at || 0) > from.at).sort((a, b) => (a.data.at || 0) - (b.data.at || 0));
  for (const w of list) {
    if (n >= sk.steps.length) break;
    const st = step(key, n);
    const item = (w.data.items || []).find((i) => i.id === st.id);
    if (item && passes(st, item.sets)) n += 1;
  }
  return n;
}

export const levels = (s, workouts) => Object.fromEntries(Object.keys(skills).map((k) => [k, level(s, k, workouts)]));

// Your best set of an exercise (seconds, reps or steps), and when.
export function best(exId, workouts) {
  let top = null;
  for (const w of workouts) {
    const item = (w.data.items || []).find((i) => i.id === exId);
    for (const set of item?.sets || []) {
      const v = value(set);
      if (v && (!top || v > top.value)) top = { value: v, day: w.day };
    }
  }
  return top;
}
