// Zinc as a real cat in the story: the game's own cat model at full detail (src/cat/model.js), driven by the shared animator (src/cat/animator.js), in his own coat: a sturdy, gentle, middle-aged blue-grey, a dense plush coat
// a little paler on the chest and muzzle, faint darker rings on the tail, copper eyes, a dark grey nose, one slightly nicked ear, and a worn dark-green neckerchief (the colour of the boxes) with a tiny cream postcard tucked in it.
// No logo, no lettering, no flag. The life's sleeping Zinc (parislife.js) wears the same colours. Built once when the story starts; `dispose()` frees everything when the walk ends.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { withLocalUuids } from '../../world/localuuids.js';

export const ZINC_COAT = Object.freeze({ base: 0x6f7f92, belly: 0x9aa8b8, accent: 0x5c6c80, scarf: 0x3f6636, card: 0xf3ead4, nose: 0x4a5058, eyes: 0xc47a2c });
/** The coat row: plush (fluffy, no plume so the tail keeps its rings), a little larger than the walker, copper eyes, a dark grey nose. */
const STYLE = Object.freeze({ base: ZINC_COAT.base, belly: ZINC_COAT.belly, accent: ZINC_COAT.accent, scale: 1.1, stripes: true, fluffy: true, tailPlume: 0, bib: true, nose: ZINC_COAT.nose, eyeColor: ZINC_COAT.eyes, body: [1.08, 1.04, 1.04] });
const NOTHING = Object.freeze({ collar: null, head: null, face: null, neck: 'bandana', body: null, back: null, feet: null });

/** @returns {{ group: THREE.Group, cat: THREE.Group, dispose: () => void }} the figure (faces -z at yaw 0, like every cat), the cat inside it for `animateCat`, and the freeing. */
export function zincCat() {
  return withLocalUuids('paris-story:zinc', () => {
    const g = new THREE.Group();
    g.name = 'paris-story:zinc';
    const cat = buildCat('black', { ...NOTHING }, { style: STYLE });
    const extra = /** @type {THREE.BufferGeometry[]} */ ([]), mats = /** @type {THREE.Material[]} */ ([]);
    cat.traverse((o) => {
      const m = /** @type {THREE.Mesh} */ (o);
      if (!m.isMesh) return;
      m.castShadow = false; m.userData.noCast = true;
      const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
      if (mat?.color?.getHex?.() === 0x3a6ea5) { // the shop's blue bandana: his is worn dark green, with a tiny cream postcard tucked in its fold
        const green = mat.clone(); green.color.setHex(ZINC_COAT.scarf); m.material = green; mats.push(green);
        const cg = new THREE.BoxGeometry(0.05, 0.036, 0.004), cm = new THREE.MeshStandardMaterial({ color: ZINC_COAT.card, roughness: 0.9 });
        const card = new THREE.Mesh(cg, cm);
        card.position.set(0.035, 0.03, 0.062); card.rotation.z = -0.35; card.castShadow = false; card.userData.noCast = true;
        m.add(card); extra.push(cg); mats.push(cm);
      }
    });
    // one slightly nicked ear: a small dark notch bitten out of the right ear's outer edge, near its tip
    const ear = /** @type {THREE.Mesh | undefined} */ (cat.userData.parts?.earR);
    if (ear) {
      const ng = new THREE.ConeGeometry(0.014, 0.034, 3), nm = new THREE.MeshStandardMaterial({ color: 0x3e4756, roughness: 1 });
      const nick = new THREE.Mesh(ng, nm);
      nick.position.set(0.034, 0.05, 0.004); nick.rotation.z = -1.5; nick.castShadow = false; nick.userData.noCast = true;
      ear.add(nick); extra.push(ng); mats.push(nm);
    }
    g.add(cat);
    g.userData.noMerge = true; g.userData.noContactShadow = true;
    return {
      group: g, cat,
      dispose() {
        g.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { m.geometry?.dispose(); const mt = /** @type {THREE.Material | THREE.Material[]} */ (m.material); for (const x of Array.isArray(mt) ? mt : [mt]) x?.dispose?.(); } });
        for (const x of extra) x.dispose();
        for (const x of mats) x.dispose();
        g.removeFromParent();
      },
    };
  });
}
