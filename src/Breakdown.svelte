<script lang="ts">
  import { tick } from 'svelte';
  import Icon from './Icon.svelte';
  import { breakdown, fromPercent, neededFor, type Grade, type Module } from './lib/gpa.ts';

  let { m = $bindable(), grades, name }: { m: Module; grades: Grade[]; name: string } = $props();

  const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
  const pct = (n: number) => `${+n.toFixed(1)}%`;

  const parts = $derived(m.parts ?? []);
  const b = $derived(breakdown(parts));
  const cutoffs = $derived(grades.filter((g) => num(g.min) !== null).sort((x, y) => num(y.min)! - num(x.min)!));
  const earnedGrade = $derived(b.complete ? fromPercent(b.earned, grades) : undefined);

  // Grades sorted best-first: out of reach on top, reachable with the % needed, then the best one already locked in.
  const needs = $derived.by(() => {
    if (!b.full || b.left <= 0 || !cutoffs.length) return null;
    const rows = cutoffs.map((g) => ({ label: g.label, need: neededFor(num(g.min)!, b)! }));
    const beyond = rows.filter((r) => r.need > 100);
    return {
      beyond: beyond.length ? beyond.at(-1)!.label + (beyond.length > 1 ? ' and up' : '') : '',
      reach: rows.filter((r) => r.need > 0 && r.need <= 100),
      secured: rows.find((r) => r.need <= 0)?.label,
    };
  });

  const focus = async (id: string) => { await tick(); document.getElementById(id)?.focus(); };

  function addPart() {
    const p = { id: crypto.randomUUID(), name: '', weight: null, score: null };
    (m.parts ??= []).push(p);
    focus(`part-${p.id}`);
  }

  function removePart(i: number) {
    m.parts!.splice(i, 1);
    const next = m.parts![Math.min(i, m.parts!.length - 1)];
    focus(next ? `part-${next.id}` : `add-part-${m.id}`);
  }

  function onKey(e: KeyboardEvent, i: number) {
    if (e.key !== 'Enter' || e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    const next = parts[i + 1];
    if (next) focus(`part-${next.id}`);
    else addPart();
  }
</script>

<div class="bd" role="group" aria-label={`${name} assessments`}>
  {#if parts.length}
    <table class="grid parts">
      <thead>
        <tr>
          <th scope="col">Assessment</th>
          <th scope="col">Weight %</th>
          <th scope="col">Score %</th>
          <th><span class="sr">Remove</span></th>
        </tr>
      </thead>
      <tbody>
        {#each parts as p, i (p.id)}
          {@const sc = num(p.score)}
          <tr class="row" onkeydown={(e) => onKey(e, i)}>
            <td><input id={`part-${p.id}`} bind:value={p.name} placeholder="Assessment" aria-label={`Assessment ${i + 1} name`} /></td>
            <td>
              <input type="number" class="num" min="0" max="100" step="any" inputmode="decimal" bind:value={p.weight}
                placeholder="Weight %" aria-label={`${p.name || `Assessment ${i + 1}`} weight, percent`} />
            </td>
            <td>
              <input type="number" class="num" min="0" max="100" step="any" inputmode="decimal" bind:value={p.score}
                placeholder="Score %" aria-invalid={sc !== null && (sc < 0 || sc > 100)} aria-label={`${p.name || `Assessment ${i + 1}`} score, percent`} />
            </td>
            <td>
              <button class="btn ghost icon-btn" onclick={() => removePart(i)} aria-label={`Remove ${p.name || `assessment ${i + 1}`}`}>
                <Icon name="x" size={12} />
              </button>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}

  <div class="bd-foot">
    <button id={`add-part-${m.id}`} class="btn" onclick={addPart}><Icon name="plus" size={12} /> Add assessment</button>
    <span class={b.weight > 100.000001 ? 'err' : 'hint'}>Weights total {pct(b.weight)}{b.full ? '' : ' of 100%'}</span>
  </div>

  <div class="bd-out" aria-live="polite">
    {#if b.done === 0}
      <p class="hint">Enter scores as you get them. Leave the ones still to come blank.</p>
    {:else if b.complete}
      <p class="bd-sum"><b>{pct(b.earned)}</b> final{earnedGrade ? `, which is ${earnedGrade.label}.` : '.'}</p>
    {:else}
      <p class="bd-sum"><b>{pct(b.earned)}</b> banked from {pct(b.done)} of the module, averaging {pct(b.average ?? 0)}.</p>
    {/if}

    {#if needs}
      <h4>Average needed on the remaining {pct(b.left)}</h4>
      <ul class="needs">
        {#if needs.beyond}<li class="bad"><span>{needs.beyond}</span><b>out of reach</b></li>{/if}
        {#each needs.reach as r}<li><span>{r.label}</span><b>{pct(r.need)}</b></li>{/each}
        {#if needs.secured}<li class="done"><span>{needs.secured}</span><b>secured</b></li>{/if}
      </ul>
    {:else if b.weight > 0 && !b.full}
      <p class="hint">Make the weights total 100% to see what you need for each grade.</p>
    {/if}
    {#if !cutoffs.length}
      <p class="hint">Add Min % cutoffs in the grade table to turn percentages into grades.</p>
    {/if}
  </div>

  <label class="check">
    <input type="checkbox" checked={m.autoGrade !== false} onchange={(e) => (m.autoGrade = e.currentTarget.checked)} />
    Set the grade from this breakdown once every score is in
  </label>
</div>
