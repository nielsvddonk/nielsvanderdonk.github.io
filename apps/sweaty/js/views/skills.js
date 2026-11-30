// Skills: something to work towards, one step at a time (the ladders are in data/skills.js).
// Your step moves up by itself when you pass it in a workout. Too hard or too easy? Pick
// another step here: from then on it counts from there.

import * as store from '../store.js';
import * as model from '../model.js';
import * as strength from '../strength.js';
import * as nav from '../nav.js';
import { GEAR } from '../../data/exercises.js';
import { skills } from '../../data/skills.js';
import { NEED, step } from '../skills.js';
import { esc, fmtShort } from '../util.js';
import { ICON, toast } from './parts.js';

const gearName = (g) => GEAR.find(([k]) => k === g)?.[1].toLowerCase() || g;
const unitOf = (ex) => (ex?.time ? ' s' : ex?.unit === 'steps' ? ' steps' : ' reps');
const range = (spec) => spec.replace('-', '–');

export default function skillsView(el) {
  function card(s, key, n, open) {
    const sk = skills[key];
    const on = (s.lift.skills || []).includes(key);
    const gearOk = !sk.needs || (s.lift.gear || []).includes(sk.needs);
    const total = sk.steps.length;
    const cur = step(key, n);
    const ex = strength.find(s, cur.id);
    const u = unitOf(ex);
    const each = ex?.side ? ' each side' : '';
    const best = n < total ? model.skillBest(cur.id) : null;
    return `
      <section class="card skill${on ? ' is-on' : ''}">
        <div class="card-top">
          <h2>${esc(sk.name)}</h2>
          <button type="button" class="chip${on ? ' is-on' : ''}" data-toggle="${key}" aria-pressed="${on}"${gearOk || on ? '' : ' disabled'}>${on ? 'Working on it' : 'Work on this'}</button>
        </div>
        <p class="muted small">${esc(sk.about)}</p>
        ${gearOk ? '' : `<p class="hint">Needs a ${esc(gearName(sk.needs))}: tick it on the Me page under Equipment.</p>`}
        <div class="ladder" role="img" aria-label="${n >= total ? 'All steps done' : `Step ${n + 1} of ${total}`}">${sk.steps.map((_, j) => `<i class="${j < n ? 'is-done' : j === n ? 'is-now' : ''}"></i>`).join('')}</div>
        ${n >= total ? `<p><strong>You can do it!</strong> Keep practising the last step to get better at it.</p>` : `
          <p class="skill-now"><span class="muted small">Step ${n + 1} of ${total}</span>
            <a href="#/exercises/${encodeURIComponent(cur.id)}">${esc(ex?.name || cur.id)}</a>
            <span>${cur.sets} × ${cur.range[0]}–${cur.range[1]}${u}${each}</span></p>
          <p class="muted small">${NEED} sets of ${cur.range[1]}${u}${each} in one session and you move up.${best ? ` Your best so far: ${best.value}${u} (${esc(fmtShort(best.day))}).` : ''}</p>`}
        <details class="steps" data-skill="${key}"${open ? ' open' : ''}>
          <summary>All ${total} steps</summary>
          <ol>${sk.steps.map(([id, sets, spec], j) => {
            const e = strength.find(s, id);
            return `<li class="${j < n ? 'is-done' : j === n ? 'is-now' : ''}">
              <span class="step-n">${j < n ? ICON.check : j + 1}</span>
              <span class="row-text"><a href="#/exercises/${encodeURIComponent(id)}">${esc(e?.name || id)}</a>
                <span class="row-meta">${sets} × ${range(spec)}${unitOf(e)}${e?.side ? ' each side' : ''}${e?.gear.length ? ` · ${esc(e.gear.map(gearName).join(', '))}` : ''}</span></span>
              ${j === n ? '<span class="tag">now</span>' : `<button type="button" class="link small" data-skill="${key}" data-step="${j}">Start here</button>`}
            </li>`;
          }).join('')}</ol>
        </details>
      </section>`;
  }

  function draw() {
    const open = new Set([...el.querySelectorAll('details[open]')].map((d) => d.dataset.skill));
    const s = model.settings();
    const levels = model.skillLevels();
    const mine = s.lift.skills || [];
    const order = [...mine.filter((k) => skills[k]), ...Object.keys(skills).filter((k) => !mine.includes(k))];
    el.innerHTML = `
      ${nav.backLink('#/exercises')}
      <h1>Skills</h1>
      <p class="muted">Something to work towards, one step at a time. The step you’re on comes first in your strength sessions, while you’re fresh${s.lift.focus === 'run' ? '' : ', and in your skill practice after easy runs'}. Working on more than one? They take turns.</p>
      ${order.map((k) => card(s, k, levels[k] ?? 0, open.has(k))).join('')}`;
  }

  el.addEventListener('click', (e) => {
    const s = model.settings();
    const tog = e.target.closest('[data-toggle]');
    if (tog) {
      const k = tog.dataset.toggle;
      const set = new Set(s.lift.skills || []);
      const on = !set.has(k);
      if (on) set.add(k); else set.delete(k);
      store.saveSettings({ ...s, lift: { ...s.lift, skills: Object.keys(skills).filter((x) => set.has(x)) } });
      toast(on ? `${skills[k].name}: it’s in your workouts from now on` : `${skills[k].name}: not in your workouts any more`);
      draw();
      return;
    }
    const pick = e.target.closest('[data-step]');
    if (pick) {
      const k = pick.dataset.skill;
      const j = Number(pick.dataset.step);
      store.saveSettings({ ...s, lift: { ...s.lift, skillLevels: { ...s.lift.skillLevels, [k]: { step: j, at: Date.now() } } } });
      toast(`${skills[k].name}: you’re on step ${j + 1} now`);
      draw();
    }
  });

  draw();
  return { refresh: draw };
}
