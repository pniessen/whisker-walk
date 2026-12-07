import { describe, it, expect } from 'vitest';
import { buildCat } from '../src/cat/model.js';
import { DEFAULT_LOOK, sanitizeLook, lookKey, lookToStyle, lookScars, wireLook, catProfileFields, SCARS_MAX, CUSTOM_BASE } from '../src/customcats.js';
import { newBuilder, editBuilder, reduceBuilder, buildBuilderModel, renderBuilderHtml, isDirty } from '../src/ui/catbuilder.js';
import { sanitizeSave } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';

const L = (scar, moreScars) => ({ ...DEFAULT_LOOK, ...(scar !== undefined && { scar }), ...(moreScars !== undefined && { moreScars }) });
const more = (scar, m) => sanitizeLook(L(scar, m)).moreScars;

describe('multi-scars: the look sanitizer', () => {
  it('keeps order, up to three in all', () => {
    expect(sanitizeLook(L('nose', ['brow', 'nick']))).toEqual(L('nose', ['brow', 'nick']));
    expect(more('cheek', ['nose'])).toEqual(['nose']);
    expect(lookScars(sanitizeLook(L('nose', ['brow', 'cheek'])))).toEqual(['nose', 'brow', 'cheek']);
    expect(SCARS_MAX).toBe(3);
  });
  it('drops a repeat, a clash, a stranger and anything past three', () => {
    expect(more('nose', ['nose', 'brow'])).toEqual(['brow']);
    expect(more('nose', ['brow', 'brow', 'cheek'])).toEqual(['brow', 'cheek']);
    expect(more('nick', ['tip', 'brow'])).toEqual(['brow']);
    expect(more('tip', ['brow', 'nick'])).toEqual(['brow']);
    expect(more('nose', ['zzz', 'none', 7, null, {}, 'brow'])).toEqual(['brow']);
    expect(more('nose', ['brow', 'cheek', 'nick', 'tip'])).toEqual(['brow', 'cheek']);
    expect(more('nose', ['brow', 'cheek', 'nick'])).toEqual(['brow', 'cheek']);
  });
  it('a bad moreScars is dropped and scar is kept', () => {
    for (const bad of ['brow', 7, {}, null, [], ['zzz'], ['nose'], true]) {
      const l = sanitizeLook(L('nose', bad));
      expect(l, JSON.stringify(bad)).toEqual(L('nose'));
      expect(Object.hasOwn(l, 'moreScars')).toBe(false);
    }
  });
  it('moreScars without a (good) scar is dropped', () => {
    expect(sanitizeLook(L(undefined, ['brow']))).toEqual(DEFAULT_LOOK);
    expect(sanitizeLook(L('none', ['brow']))).toEqual(DEFAULT_LOOK);
    expect(sanitizeLook(L('bogus', ['brow']))).toEqual(DEFAULT_LOOK);
  });
  it('older looks stay byte-identical (no moreScars key, same key order)', () => {
    expect(JSON.stringify(sanitizeLook(DEFAULT_LOOK))).toBe(JSON.stringify({ coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 }));
    expect(JSON.stringify(sanitizeLook(L('cheek')))).toBe(JSON.stringify({ coat: 'ginger', marks: 'chocolate', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1, scar: 'cheek' }));
    expect(lookKey(L('cheek', []))).toBe(lookKey(L('cheek')));
    expect(lookKey(L('cheek', ['nose']))).not.toBe(lookKey(L('cheek')));
  });
  it('rides the style (scarMark stays the first) and survives the save sanitiser', () => {
    const st = lookToStyle(L('nose', ['brow']));
    expect(st.scarMark).toBe('nose');
    expect(st.scarMarks).toEqual(['nose', 'brow']);
    expect(lookToStyle(L('nose')).scarMarks).toBeUndefined();
    const cats = [{ id: 'mine1', name: 'Pip', personality: 'keenNose', look: L('nose', ['brow', 'zzz', 'nick', 'tip']) }];
    expect(sanitizeSave({ version: 4, customCats: cats }).customCats[0].look.moreScars).toEqual(['brow', 'nick']);
  });
});

describe('multi-scars: merge and the cloud profile', () => {
  it('the extra scars travel through a merge with the look', async () => {
    const { CATALOG } = await import('../src/progression.js');
    const { mergeColony } = await import('../src/colony.js');
    const { mergeUsage } = await import('../src/usage.js');
    const { sanitizeMarks, MARK_AREAS } = await import('../src/marks.js');
    const { CUSTOM_IDS, CUSTOM_MAX } = await import('../src/customcats.js');
    const { OUTFIT_IDS, sameWear } = await import('../src/outfits.js');
    const { mergeJobs } = await import('../src/jobs/jobsave.js');
    useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
    const cat = (look) => ({ id: 'mine1', name: 'Pip', personality: 'keenNose', look });
    const local = sanitizeSave({ version: 4, customCats: [cat(L('nose', ['brow', 'nick']))] });
    const cloud = sanitizeSave({ version: 4 });
    const r = mergeSaves({ local, cloud });
    expect(r.save.customCats[0].look).toEqual(L('nose', ['brow', 'nick']));
    const r2 = mergeSaves({ local: cloud, cloud: local });
    expect(r2.save.customCats[0].look.moreScars).toEqual(['brow', 'nick']);
  });
  it('the profile carries the look with moreScars; an older reader (sanitizeLook of the old shape) keeps scar only', () => {
    const st = { equipped: { custom: 'mine1' }, customCats: [{ id: 'mine1', name: 'Pip', personality: 'keenNose', look: L('nose', ['brow', 'tip']) }] };
    const acc = catProfileFields(st).accessories;
    expect(acc.look.moreScars).toEqual(['brow', 'tip']);
    expect(wireLook(acc).moreScars).toEqual(['brow', 'tip']);
    expect(wireLook({ look: { ...acc.look, moreScars: 'garbage' } })).toEqual(L('nose'));
    expect(JSON.stringify(acc).length).toBeLessThan(1024); // the server limit is 4 kB
    expect(Object.hasOwn(catProfileFields({ equipped: { custom: 'mine1' }, customCats: [{ id: 'mine1', name: 'Pip', personality: 'keenNose', look: L('nose') }] }).accessories.look, 'moreScars')).toBe(false);
  });
});

describe('multi-scars: the drawing', () => {
  const build = async (scar, moreScars, simple = false) => { const c = buildCat('tabby', undefined, { simple, look: sanitizeLook(L(scar, moreScars)) }); await c.userData.markReady; return c; };
  const marks = (c) => c.children.filter((x) => x.name === 'marks');
  it('three scars are ONE marks mesh holding all three, small', async () => {
    const one = await build('nose');
    const three = await build('nose', ['brow', 'nick']);
    expect(marks(three)).toHaveLength(1);
    const m = three.userData.parts.marks;
    expect(m).toBe(marks(three)[0]);
    expect(m.geometry.index.count / 3).toBeGreaterThan(one.userData.parts.marks.geometry.index.count / 3);
    expect(m.geometry.index.count / 3).toBeLessThanOrEqual(24);
    expect(m.userData.earKey).toBe('earR'); // the nick rides the ear
    expect(m.userData.split).toBeGreaterThan(0);
    expect(m.userData.earSplit).toBe(m.geometry.attributes.position.count);
  });
  it('cheek and tip; head only; ear only', async () => {
    const a = await build('cheek', ['tip']);
    expect(marks(a)).toHaveLength(1);
    expect(a.userData.parts.marks.userData.earKey).toBe('earR');
    const b = await build('nose', ['brow', 'cheek']);
    expect(b.userData.parts.marks.userData.earKey).toBeNull();
    expect(b.userData.parts.marks.userData.earSplit).toBe(b.userData.parts.marks.userData.split);
    expect(b.userData.parts.marks.geometry.index.count / 3).toBeLessThanOrEqual(24);
  });
  it('a simple build shows them too', async () => {
    expect(marks(await build('nose', ['brow', 'tip'], true))).toHaveLength(1);
  });
});

describe('multi-scars: the builder chips', () => {
  const pick = (b, value) => reduceBuilder(b, { type: 'pick', field: 'scar', value });
  const scars = (b) => lookScars(b.draft.look);
  it('ticks on in order and off again; first scar becomes the next', () => {
    let b = newBuilder();
    b = pick(b, 'nose'); b = pick(b, 'brow'); b = pick(b, 'cheek');
    expect(scars(b)).toEqual(['nose', 'brow', 'cheek']);
    expect(b.draft.look.scar).toBe('nose');
    b = pick(b, 'nose');
    expect(scars(b)).toEqual(['brow', 'cheek']);
    expect(b.draft.look).toEqual(L('brow', ['cheek']));
    b = pick(b, 'brow'); b = pick(b, 'cheek');
    expect(b.draft.look).toEqual(DEFAULT_LOOK);
    expect(Object.hasOwn(b.draft.look, 'moreScars')).toBe(false);
  });
  it('"No scar" clears all', () => {
    let b = pick(pick(pick(newBuilder(), 'nose'), 'brow'), 'tip');
    b = pick(b, 'none');
    expect(b.draft.look).toEqual(DEFAULT_LOOK);
    expect(pick(b, 'none')).toBe(b);
  });
  it('a fourth is refused gently, nothing vanishes; the note clears on the next change', () => {
    let b = pick(pick(pick(newBuilder(), 'nose'), 'brow'), 'cheek');
    const full = pick(b, 'nick');
    expect(scars(full)).toEqual(['nose', 'brow', 'cheek']);
    expect(full.draft).toBe(b.draft);
    expect(buildBuilderModel(full).rows.find((r) => r.key === 'scar').note).toMatch(/Three scars/);
    expect(renderBuilderHtml(buildBuilderModel(full))).toContain('Three scars is plenty');
    expect(pick(full, 'tip')).toBe(full);
    expect(buildBuilderModel(b).rows.find((r) => r.key === 'scar').note).toBe('');
    expect(scars(pick(full, 'cheek'))).toEqual(['nose', 'brow']);
    expect(buildBuilderModel(pick(full, 'cheek')).rows.find((r) => r.key === 'scar').note).toBe('');
  });
  it('nick and tip swap in place, even when full', () => {
    let b = pick(pick(newBuilder(), 'nick'), 'nose');
    expect(scars(pick(b, 'tip'))).toEqual(['tip', 'nose']);
    b = pick(b, 'brow');
    expect(scars(pick(b, 'tip'))).toEqual(['tip', 'nose', 'brow']);
    b = pick(pick(pick(newBuilder(), 'nose'), 'tip'), 'brow');
    expect(scars(pick(b, 'nick'))).toEqual(['nose', 'nick', 'brow']);
  });
  it('unknown values are ignored; ticked chips show aria-pressed; edit loads and dirties', () => {
    const b = pick(pick(newBuilder(), 'nose'), 'tip');
    expect(pick(b, 'nope')).toBe(b);
    const html = renderBuilderHtml(buildBuilderModel(b));
    expect(html).toMatch(/data-cb-value="nose" aria-pressed="true"/);
    expect(html).toMatch(/data-cb-value="tip" aria-pressed="true"/);
    expect(html).toMatch(/data-cb-value="brow" aria-pressed="false"/);
    expect(html).toMatch(/data-cb-value="none" aria-pressed="false"/);
    expect(renderBuilderHtml(buildBuilderModel(newBuilder()))).toMatch(/data-cb-value="none" aria-pressed="true"/);
    const e = editBuilder({ id: 'mine1', name: 'Pip', personality: 'keenNose', look: L('nose', ['brow']) });
    expect(scars(e)).toEqual(['nose', 'brow']);
    expect(isDirty(e)).toBe(false);
    expect(isDirty(pick(e, 'brow'))).toBe(true);
  });
});
