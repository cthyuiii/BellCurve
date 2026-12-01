<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import Breakdown from './Breakdown.svelte';
  import { preset, tally, gpa, required, add, empty, breakdown, autoGrade, gradeOf, PASS, FAIL, type Grade, type Module, type Semester, type Totals } from './lib/gpa.ts';

  const KEY = 'gpa-calc:v1';
  type Kind = '4' | '5' | 'custom';
  type State = {
    kind: Kind;
    customMax: number | null;
    grades: Grade[];
    prior: { gpa: number | null; credits: number | null };
    semesters: Semester[];
    target: number | null;
    gradCredits: number | null;
    theme: 'dark' | 'light';
  };

  const uid = () => crypto.randomUUID();
  const blankModule = (): Module => ({ id: uid(), name: '', credits: null, grade: '' });
  const newSemester = (n: number): Semester => ({ id: uid(), name: `Semester ${n}`, modules: [blankModule(), blankModule(), blankModule()] });
  const fresh = (): State => ({
    kind: '4', customMax: 10, grades: preset(4), prior: { gpa: null, credits: null },
    semesters: [newSemester(1)], target: null, gradCredits: null, theme: 'dark',
  });

  function load(): State {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (saved && Array.isArray(saved.semesters)) {
        const st: State = { ...fresh(), ...saved };
        const ref = preset(st.kind === 'custom' ? Number(st.customMax) || 4 : Number(st.kind));
        for (const g of st.grades) if (!('min' in g)) g.min = ref.find((r) => r.label === g.label)?.min ?? null;
        return st;
      }
    } catch {}
    return fresh();
  }

  let s = $state(load());
  $effect(() => {
    const json = JSON.stringify(s);
    try { localStorage.setItem(KEY, json); } catch {} // private mode / quota: keep working unsaved
  });
  $effect(() => { document.documentElement.dataset.theme = s.theme; });

  const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
  const fmt = (n: number | null) => (n === null ? '-.--' : n.toFixed(2));
  const short = (n: number) => String(+n.toFixed(2));

  const max = $derived(s.kind === 'custom' ? num(s.customMax) ?? 0 : Number(s.kind));
  const perSem = $derived(s.semesters.map((sem) => tally(sem.modules, s.grades)));
  const priorT = $derived.by<Totals>(() => {
    const g = num(s.prior.gpa), c = num(s.prior.credits);
    return g !== null && c !== null && c > 0 ? { credits: c, points: g * c, earned: c, pending: 0 } : empty();
  });
  const total = $derived(perSem.reduce(add, priorT));
  const cum = $derived(gpa(total));
  const lit = $derived(cum === null || max <= 0 ? 0 : Math.max(0, Math.min(20, Math.round((cum / max) * 20))));

  const target = $derived(num(s.target));
  const left = $derived(num(s.gradCredits) === null ? null : num(s.gradCredits)! - total.earned);
  const termNeed = $derived(target === null ? null : required(target, total, total.pending));
  const gradNeed = $derived(target === null || left === null ? null : required(target, total, left));

  function verdict(req: number) {
    if (req <= 0) return { tone: 'done', head: 'Secured.', text: `Even zero grade points keeps you at ${fmt(target)} or above.` };
    if (req > max) return { tone: 'bad', head: 'Out of reach.', text: `It would take ${req.toFixed(2)} on a ${max.toFixed(2)} scale.` };
    const g = [...s.grades].sort((a, b) => a.points - b.points).find((g) => g.points >= req - 1e-9);
    return { tone: 'ok', head: req.toFixed(2), text: g ? `average needed, about ${g.label} or better.` : 'average needed.' };
  }

  const maxIssue = $derived(s.kind === 'custom' && !(max > 0) ? 'Enter a maximum above 0.' : '');
  const gradeIssues = $derived(
    s.grades.flatMap((g, i) => {
      const at = `Row ${i + 1}`;
      if (!g.label.trim()) return [`${at}: give the grade a label.`];
      if (g.label === PASS || g.label === FAIL) return [`${at}: S and U are reserved for pass/fail.`];
      if (s.grades.findIndex((o) => o.label === g.label) < i) return [`${at}: "${g.label}" is already in the table.`];
      const p = num(g.points);
      if (p === null || p < 0 || p > max) return [`${at}: points must be between 0 and ${short(max)}.`];
      const mn = num(g.min);
      if (mn !== null && (mn < 0 || mn > 100)) return [`${at}: Min % must be between 0 and 100.`];
      return [];
    }),
  );
  const targetIssue = $derived(target !== null && (target < 0 || target > max) ? `Pick a target between 0 and ${short(max)}.` : '');
  const priorIssue = $derived.by(() => {
    const g = num(s.prior.gpa);
    return g !== null && (g < 0 || g > max) ? `GPA must be between 0 and ${short(max)}.` : '';
  });

  function setKind(k: Kind) {
    s.kind = k;
    s.grades = preset(k === 'custom' ? num(s.customMax) || 10 : Number(k));
  }

  function renameGrade(g: Grade, next: string) {
    const old = g.label;
    g.label = next.trim();
    for (const sem of s.semesters) for (const m of sem.modules) if (m.grade === old) m.grade = g.label;
  }

  const focus = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };

  // Which module breakdowns are expanded (view state, not saved).
  let open = $state<Record<string, boolean>>({});

  function toggleBreakdown(m: Module) {
    open[m.id] = !open[m.id];
    if (!open[m.id]) return;
    if (!m.parts?.length) m.parts = ['Quiz', 'CA', 'Exam'].map((name) => ({ id: uid(), name, weight: null, score: null }));
    focus(`part-${m.parts[0].id}`);
  }

  /** The module % shown on its breakdown button: final when complete, else the running average. */
  function modulePct(m: Module) {
    const b = breakdown(m.parts);
    if (!b.done) return null;
    return Math.round(b.complete ? b.earned : b.average!);
  }

  function pickGrade(m: Module, value: string) {
    if (autoGrade(m, s.grades) !== undefined) m.autoGrade = false; // picking by hand overrides the breakdown
    m.grade = value;
  }

  function addModule(sem: Semester) {
    const m = blankModule();
    sem.modules.push(m);
    focus(`name-${m.id}`);
  }

  function removeModule(sem: Semester, i: number) {
    sem.modules.splice(i, 1);
    const next = sem.modules[Math.min(i, sem.modules.length - 1)];
    focus(next ? `name-${next.id}` : `add-${sem.id}`);
  }

  function onRowKey(e: KeyboardEvent, sem: Semester, i: number) {
    if (e.key !== 'Enter' || e.target instanceof HTMLSelectElement || e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    const next = sem.modules[i + 1];
    if (next) focus(`name-${next.id}`);
    else addModule(sem);
  }

  function addSemester() {
    const sem = newSemester(s.semesters.length + 1);
    s.semesters.push(sem);
    focus(`sem-${sem.id}`);
  }

  function removeSemester(i: number) {
    const sem = s.semesters[i];
    const used = sem.modules.filter((m) => m.name || m.credits || m.grade).length;
    if (used && !confirm(`Remove ${sem.name} and its ${used} module${used > 1 ? 's' : ''}?`)) return;
    s.semesters.splice(i, 1);
  }

  function resetAll() {
    if (!confirm('Clear every semester, module and setting? This cannot be undone.')) return;
    Object.assign(s, fresh(), { theme: s.theme });
  }
</script>

<header class="top">
  <div class="brand">
    <h1>BellCurve<span class="cursor" aria-hidden="true"></span></h1>
    <p class="tag">GPA calculator</p>
  </div>
  <button
    class="btn icon-btn"
    onclick={() => (s.theme = s.theme === 'dark' ? 'light' : 'dark')}
    aria-label={`Switch to ${s.theme === 'dark' ? 'light' : 'dark'} mode`}
  >
    <Icon name={s.theme === 'dark' ? 'sun' : 'moon'} size={18} />
  </button>
</header>

<main class="layout">
  <div class="work">
    <section class="frame" aria-labelledby="scale-h">
      <h2 id="scale-h">Scale</h2>
      <fieldset class="scale-row">
        <legend>GPA out of</legend>
        <div class="seg">
          {#each [['4', '4.0'], ['5', '5.0'], ['custom', 'Custom']] as [k, label]}
            <label class="seg-opt">
              <input type="radio" name="kind" value={k} checked={s.kind === k} onchange={() => setKind(k as Kind)} />
              <span>{label}</span>
            </label>
          {/each}
        </div>
        {#if s.kind === 'custom'}
          <label class="inline">
            Max
            <input type="number" class="num" min="0" step="any" inputmode="decimal" bind:value={s.customMax} aria-invalid={!!maxIssue} />
          </label>
        {/if}
      </fieldset>
      {#if maxIssue}<p class="err" role="alert">{maxIssue}</p>{/if}

      <ul class="chips" aria-label="Grade points">
        {#each s.grades as g}
          <li class="chip">{g.label || '?'} <b>{short(num(g.points) ?? 0)}</b>{#if num(g.min) !== null}<small>{short(num(g.min)!)}%+</small>{/if}</li>
        {/each}
        <li class="chip pf">S/U <b>pass/fail</b></li>
      </ul>
      <p class="hint">A typical table, not any particular school's policy. Edit it to match yours.</p>

      <details class="drawer">
        <summary><Icon name="down" size={10} /> Edit grade table</summary>
        <p class="hint">Match your school's table. Min % is the lowest module score for that grade, used by assessment breakdowns. Pass/fail grades (S, U) count credits but never GPA.</p>
        <table class="grid grades">
          <thead><tr><th scope="col">Grade</th><th scope="col">Points</th><th scope="col">Min %</th><th><span class="sr">Remove</span></th></tr></thead>
          <tbody>
            {#each s.grades as g, i}
              <tr>
                <td><input value={g.label} onchange={(e) => renameGrade(g, e.currentTarget.value)} aria-label={`Grade ${i + 1} label`} /></td>
                <td><input type="number" class="num" min="0" max={max} step="any" inputmode="decimal" bind:value={g.points} aria-label={`Grade ${i + 1} points`} /></td>
                <td><input type="number" class="num" min="0" max="100" step="any" inputmode="decimal" bind:value={g.min} placeholder="--" aria-label={`Grade ${i + 1} minimum percent`} /></td>
                <td>
                  <button class="btn ghost icon-btn" onclick={() => s.grades.splice(i, 1)} aria-label={`Remove grade ${g.label || i + 1}`}>
                    <Icon name="x" size={12} />
                  </button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
        {#if gradeIssues.length}
          <ul class="err" role="alert">{#each gradeIssues as msg}<li>{msg}</li>{/each}</ul>
        {/if}
        <div class="actions">
          <button class="btn" onclick={() => s.grades.push({ label: '', points: 0, min: null })}><Icon name="plus" size={12} /> Add grade</button>
          <button class="btn ghost" onclick={() => (s.grades = preset(max > 0 ? max : 4))}>Reset to {max > 0 ? short(max) : '4'} preset</button>
        </div>
      </details>

      <details class="drawer">
        <summary><Icon name="down" size={10} /> Earlier results</summary>
        <p class="hint">Already have a GPA from terms you don't want to enter module by module? Add it here.</p>
        <div class="pair">
          <label class="field">
            GPA so far
            <input type="number" class="num" min="0" max={max} step="0.01" inputmode="decimal" bind:value={s.prior.gpa} aria-invalid={!!priorIssue} />
          </label>
          <label class="field">
            Credits it covers
            <input type="number" class="num" min="0" step="any" inputmode="decimal" bind:value={s.prior.credits} />
          </label>
        </div>
        {#if priorIssue}<p class="err" role="alert">{priorIssue}</p>{/if}
      </details>
    </section>

    {#each s.semesters as sem, si (sem.id)}
      {@const t = perSem[si]}
      {@const missing = sem.modules.filter((m) => gradeOf(m, s.grades) && !(Number(m.credits) > 0)).length}
      <section class="frame sem" aria-label={sem.name || `Semester ${si + 1}`}>
        <div class="sem-head">
          <input id={`sem-${sem.id}`} class="sem-name" bind:value={sem.name} aria-label="Semester name" />
          <span class="sem-gpa">GPA <b>{fmt(gpa(t))}</b></span>
          <button class="btn ghost icon-btn" onclick={() => removeSemester(si)} aria-label={`Remove ${sem.name || 'semester'}`}>
            <Icon name="x" size={12} />
          </button>
        </div>

        {#if sem.modules.length}
          <table class="grid mods">
            <thead>
              <tr>
                <th scope="col">Module</th>
                <th scope="col">Credits</th>
                <th scope="col">Grade</th>
                <th><span class="sr">Assessment breakdown</span></th>
                <th><span class="sr">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {#each sem.modules as m, mi (m.id)}
                {@const label = m.name || `Module ${mi + 1}`}
                {@const auto = autoGrade(m, s.grades)}
                {@const p = modulePct(m)}
                <tr class="row" onkeydown={(e) => onRowKey(e, sem, mi)}>
                  <td>
                    <input id={`name-${m.id}`} bind:value={m.name} placeholder="Module name" aria-label={`Module ${mi + 1} name`} />
                  </td>
                  <td>
                    <input type="number" class="num" min="0" step="any" inputmode="decimal" bind:value={m.credits} placeholder="Credits" aria-invalid={!!gradeOf(m, s.grades) && !(Number(m.credits) > 0)} aria-label={`${label} credits`} />
                  </td>
                  <td>
                    <span class="select" class:auto={auto !== undefined} title={auto !== undefined ? 'Set from the assessment breakdown' : undefined}>
                      <select value={auto ?? m.grade} onchange={(e) => pickGrade(m, e.currentTarget.value)}
                        aria-label={`${label} grade${auto !== undefined ? ', set from breakdown' : ''}`}>
                        <option value="">--</option>
                        {#each s.grades as g}<option value={g.label}>{g.label}</option>{/each}
                        <optgroup label="Pass/fail">
                          <option value={PASS}>S (pass)</option>
                          <option value={FAIL}>U (fail)</option>
                        </optgroup>
                      </select>
                      <Icon name="down" size={10} />
                    </span>
                  </td>
                  <td>
                    <button class="btn ghost bd-btn" class:on={open[m.id]} onclick={() => toggleBreakdown(m)}
                      aria-expanded={!!open[m.id]} aria-controls={`bd-${m.id}`} aria-label={`${label} assessment breakdown${p !== null ? `, ${p}%` : ''}`}>
                      {#if p !== null}{p}%{:else}<Icon name="bars" size={14} />{/if}
                    </button>
                  </td>
                  <td>
                    <button class="btn ghost icon-btn" onclick={() => removeModule(sem, mi)} aria-label={`Remove ${label}`}>
                      <Icon name="x" size={12} />
                    </button>
                  </td>
                </tr>
                {#if open[m.id]}
                  <tr class="bd-row" id={`bd-${m.id}`}>
                    <td colspan="5"><Breakdown bind:m={sem.modules[mi]} grades={s.grades} name={label} /></td>
                  </tr>
                {/if}
              {/each}
            </tbody>
          </table>
        {:else}
          <p class="hint">No modules in this semester yet.</p>
        {/if}

        {#if missing}<p class="err" role="alert">{missing === 1 ? 'A graded module has' : `${missing} graded modules have`} no credits, so it won't count. Add its credits.</p>{/if}
        <div class="sem-foot">
          <button id={`add-${sem.id}`} class="btn" onclick={() => addModule(sem)}><Icon name="plus" size={12} /> Add module</button>
          <span class="hint">{short(t.credits)} in GPA · {short(t.earned)} earned{t.pending ? ` · ${short(t.pending)} in progress` : ''}</span>
        </div>
      </section>
    {/each}

    <button class="btn add-sem" onclick={addSemester}><Icon name="plus" size={12} /> Add semester</button>
    <p class="hint tip">Press Enter in a row to jump to the next module. Leave the grade as -- for modules you're taking now; the planner uses them. The bars button opens a module's assessments (quiz, CA, exam).</p>
  </div>

  <aside class="side">
    <section class="frame readout" aria-labelledby="cum-h">
      <h2 id="cum-h">Cumulative GPA</h2>
      <div class="score" aria-live="polite" aria-atomic="true">
        {#if cum === null}
          <span class="gpa none" aria-hidden="true">0.00</span><span class="sr">No GPA yet</span>
        {:else}
          {#key fmt(cum)}<span class="gpa">{fmt(cum)}</span>{/key}
        {/if}
        <span class="of">/ {max > 0 ? max.toFixed(2) : '-.--'}</span>
      </div>
      <div class="meter" aria-hidden="true">
        {#each { length: 20 }, i}<i class:lit={i < lit} style:--i={i}></i>{/each}
      </div>
      {#if cum === null}
        <p class="hint">Give a module credits and a grade to see your GPA.</p>
      {/if}
      <dl class="stats">
        <div><dt>In GPA</dt><dd>{short(total.credits)}</dd></div>
        <div><dt>Earned</dt><dd>{short(total.earned)}</dd></div>
        <div><dt>In progress</dt><dd>{short(total.pending)}</dd></div>
      </dl>
      {#if s.semesters.length > 1 || priorT.credits}
        <ul class="terms">
          {#if priorT.credits}<li><span>Earlier results</span><b>{fmt(gpa(priorT))}</b></li>{/if}
          {#each s.semesters as sem, i}<li><span>{sem.name || `Semester ${i + 1}`}</span><b>{fmt(gpa(perSem[i]))}</b></li>{/each}
        </ul>
      {/if}
    </section>

    <section class="frame planner" aria-labelledby="plan-h">
      <h2 id="plan-h">Planner</h2>
      <label class="field">
        Target GPA
        <input type="number" class="num" min="0" max={max} step="0.01" inputmode="decimal" bind:value={s.target} aria-invalid={!!targetIssue} />
      </label>
      {#if targetIssue}<p class="err" role="alert">{targetIssue}</p>{/if}

      <div class="plan">
        <h3>This term</h3>
        {#if target === null}
          <p class="hint">Set a target GPA to see what you need.</p>
        {:else if termNeed === null}
          <p class="hint">Add the modules you're taking now with grade -- and their credits.</p>
        {:else}
          {@const v = verdict(termNeed)}
          <p class="verdict {v.tone}"><b>{v.head}</b> {v.text}</p>
          <p class="hint">Across {short(total.pending)} credits in progress.</p>
        {/if}
      </div>

      <label class="field">
        Credits to graduate
        <input type="number" class="num" min="0" step="any" inputmode="decimal" bind:value={s.gradCredits} />
      </label>
      <div class="plan">
        <h3>To graduate</h3>
        {#if target === null || left === null}
          <p class="hint">Set a target and your degree's total credits.</p>
        {:else if gradNeed === null}
          <p class="verdict done"><b>Requirement met.</b> You'd graduate at {fmt(cum)}.</p>
        {:else}
          {@const v = verdict(gradNeed)}
          <p class="verdict {v.tone}"><b>{v.head}</b> {v.text}</p>
          <p class="hint">Across your remaining {short(left)} credits, assuming all are graded.</p>
        {/if}
      </div>
    </section>

    <button class="btn ghost danger" onclick={resetAll}>Clear everything</button>
  </aside>
</main>

<div class="dock" aria-hidden="true">
  <span>GPA</span>
  {#if cum === null}<b class="gpa none">0.00</b>{:else}{#key fmt(cum)}<b class="gpa">{fmt(cum)}</b>{/key}{/if}
  <span>/ {max > 0 ? max.toFixed(2) : '-.--'}</span>
</div>
