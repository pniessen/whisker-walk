// The walk's teardown and its birthday photo, lifted out of walk.js's
// createWalkLifecycle. They read only what the lifecycle was handed (no closure
// `let`), so the factory takes those and returns the two functions; the text of
// each is moved as it was. freeWalk reads the session it is given and clears
// the store through sessionStore, as it always did.

import { phrase } from '../clanphrases.js';
import { disposeHenRig } from '../cat/henfight.js';
import { note, noteMemory } from '../diagnostics.js';
import { saveBirthdayPhoto, BDAY_PHOTO_KEY } from '../birthday.js';
import { freeMaterialMaps } from '../render/freemaps.js';

export function createWalkTeardown(/** @type {import('../types/gamewalkparts.js').TeardownDeps} */ { renderer, camera, composerRig, player, hud, touchUI, audio, music, album, denShop, sessionStore, clearPendingRoom }) {
  // freeWalk(session, { keepRoom }): the whole teardown, in this order. Every
  // way a walk ends comes through here. Without keepRoom the room is left too;
  // a walk-on in a room keeps it for the next walk.
  function freeWalk(/** @type {import('../types/gamewalkparts.js').TeardownSession} */ session, { keepRoom = false } = {}) {
    // co-walk rooms are per-walk: leaving here means the footer's "Host a
    // walk"/"Join" flow is available again next time everyone's back on the
    // home base screen. Fire-and-forget: endWalk must finish tearing down
    // the scene synchronously regardless of how the network leave resolves.
    // Patrol together: a walk-along still going at walk end just stops and pays
    // nothing (it never reached its end); the co-walker's screen lets the cat go.
    if (session.clanBuddy && session.net) {
      session.net.sendEvent({ v: 1, id: session.playerId, type: 'clan-buddy', catId: session.clanBuddy.id, on: false });
    }
    session.clanBuddy = null;
    // A fight still on ends here, while the room is still joined, so its
    // intruder-done reaches the co-walker (whose intruder would otherwise
    // stand held). Idempotent; solo it sends nothing.
    session.clanFight.abort();
    session.fightCam?.dispose();
    // Puts every tree's own material back before the traversal below frees them.
    // Before the tree fade goes: a strip tree leaving takes its fade entry out.
    session.stripTiles?.dispose();
    session.treeFade?.dispose();

    // This walk's net handlers come off (session.netOffs). A walk-on in a room
    // keeps the room (keepRoom) for the next walk, which wires its own.
    for (const off of session.netOffs ?? []) off();
    session.netOffs = [];
    if (session.net && !keepRoom) {
      const net = session.net;
      clearPendingRoom();
      Promise.resolve(net.leave()).catch(() => {});
    }

    // v18 Night Eyes: hand the renderer its calibrated base exposure back.
    // startWalk sets it every walk anyway, so this is belt-and-braces against
    // anything that renders between walks inheriting a dusk boost.
    composerRig.resetLighting();
    session.fx.dispose();
    session.skyLife.dispose();
    // A rainy walk ending mid-rain: the ground and the fill go back as found.
    session.weather.dispose?.();
    session.duskLawn.dispose();
    // Hands the sun and fill back and takes the area's birds out, before the
    // traversal below. Every way a walk ends comes through here.
    session.story?.dispose(); session.job?.dispose(); session.areaLife.dispose(); // (the story and the job first: their things are scene children)
    // Water frees the normal and roughness maps the traversal below cannot
    // reach (it only looks at `m.map`); wind puts every swayed object back on
    // the rotation — and under the parent — it had before it was registered.
    // Both are idempotent, and the water material would free its own textures
    // off the traversal's dispose() anyway; wiring them explicitly means
    // neither depends on a subtlety of that sweep.
    session.water.dispose();
    session.waterDress.dispose();
    session.wind.dispose();
    // Before the traversal: it takes its mesh out of the scene and frees its
    // geometry and material once.
    session.grass.dispose();
    session.paws.dispose();
    session.balloons.dispose();
    session.splash.dispose();
    session.fish.dispose();
    session.clouds.dispose();
    session.ambient.dispose();
    // A no-op today (the rig holds no GPU resource of its own — the shadow map
    // belongs to the light and goes with the scene), called anyway so the rig
    // is torn down through the same door as every other session rig rather
    // than being the one exception someone has to remember.
    session.shadows.dispose();
    // Unlike the shadow-fit rig, this one DOES own GPU resources — two
    // InstancedMeshes' geometry, materials and instance-matrix buffers — so
    // this call is load-bearing rather than ceremonial. It runs BEFORE the
    // traversal below because it removes both meshes from the scene, which is
    // what keeps the traversal from disposing them a second time. The shared
    // gradient texture is deliberately kept (app-lifetime, memoised).
    session.decals.dispose();
    // Before the traversal too: it takes its meshes out of the scene and frees
    // each geometry and material exactly once.
    session.carry.items.dispose();
    session.knockables.dispose();
    session.pushThroughs.dispose();
    session.rests.dispose();
    session.rest = null; // and a nap ends with the walk: no tick, no purr
    session.greetCue?.dispose(); session.greetCue = null; // the one-goal walks' cat cue: its ring comes off its cat
    session.dog.dispose();
    session.playerMarks?.dispose();
    disposeHenRig(session.cat); // Hagrid's spare body geometry, if he fought
    session.scene.traverse((/** @type {{ isLight?: boolean, shadow?: { dispose?(): void }, geometry?: { dispose(): void }, material?: import('three').Material | import('three').Material[] }} */ obj) => {
      // A shadow-casting light owns its shadow map (a 2048 px depth texture on the full rung), and three frees it only
      // from the light's own dispose(): leaving the scene does not. Without this each walk left one behind until the
      // browser got round to collecting it (about 16 MB a walk on the soak's software GL).
      if (obj.isLight) obj.shadow?.dispose?.();
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
          // Material.dispose() doesn't cascade to textures, so per-walk maps
          // (nametags, the billboard canvas, a water ramp, the Market's lit
          // windows in emissiveMap) are freed here, in every texture slot.
          // The surface tiles from render/textures.js are NOT: they are
          // memoised for the app's lifetime and shared by every walk after
          // this one, and that module's header is explicit that this
          // traversal must leave them alone. They are named 'surface:<name>'
          // by the painter, and freeMaterialMaps (render/freemaps.js) skips
          // that name, which THREE.Texture.copy carries onto the clones.
          freeMaterialMaps(m);
          m.dispose();
        }
      }
    });
    session.critters.dispose();
    session.farm?.dispose();
    session.fair?.dispose();
    session.market?.dispose();
    session.traversal?.dispose();
    session.goldMice.dispose();
    session.find.dispose();
    session.holidayFinds?.dispose(); session.cueTakes?.dispose();
    session.storyCard?.dispose();
    session.wants?.dispose(); session.trial?.dispose(); // the keyed spots' wants, and the skill trial's hoops, props, hazards and clock (game/trialhook.js); the offer stays ready
    session.rival.dispose();
    session.chasing = false;
    session.kittenEnc.dispose();
    session.errands?.dispose();
    session.race.dispose();
    session.strayCats.dispose();
    session.clanCats.dispose();
    session.birthday?.dispose();
    session.birthday = null;
    session.intruders.dispose();
    session.remotes.dispose();
    session.ghosts.dispose();
    session.denCats.dispose();
    session.gifts.dispose();
    session.chatBubbles?.clear();
    session.chatWheel?.destroy();
    session.minimap?.dispose();
    sessionStore.set(null);
    player.disable();
    denShop?.setActive(false);
    hud.hide();
    touchUI.setVisible(false);
    hud.setPrompt(null);
    hud.setObjective(null);
    hud.setCamera(false);
    hud.setGoals(null);
    hud.setLesson?.(false);
    hud.setRoster(null);

    audio.stopAmbient();
    music.stop();
    // Last, after the teardown: what the GPU still holds once the walk is
    // gone, so the perf readout shows a count that creeps up between walks.
    if (renderer) noteMemory(renderer.info);
  }

  // (An Event passed by a stray onclick destructures to all-null: harmless.)
  // Her birthday photo (once per save, birthday.js saveBirthdayPhoto): one
  // frame drawn from a spot looking over the cake at the Watch Rock, so her
  // cat, the cake, the leader and the ring are in it, set in a cream frame
  // and put in her Album. The camera is put back at once; the walk's own
  // frame follows. Skipped headless, with no Album, or once she has it.
  function takeBirthdayPhoto(/** @type {import('../types/session.js').WalkSession | null} */ s) {
    if (!album || album.has?.(BDAY_PHOTO_KEY) || !s?.birthday || !renderer?.domElement || typeof document === 'undefined') return;
    const keepPos = camera.position.clone();
    const keepRot = camera.quaternion.clone();
    try {
      const v = /** @type {ReturnType<typeof import('../world/birthdaygathering.js').createBirthdayGathering>} */ (/** @type {unknown} */ (s.birthday)).photoView(s.cat.position);
      camera.position.set(v.from.x, v.from.y, v.from.z);
      camera.lookAt(v.at.x, v.at.y, v.at.z);
      camera.updateMatrixWorld();
      composerRig?.renderFrame?.(s);
      const W = 320, H = 240, PAD = 10, FOOT = 30;
      const out = document.createElement('canvas');
      out.width = W;
      out.height = H;
      const ctx = /** @type {CanvasRenderingContext2D} */ (out.getContext('2d'));
      const src = renderer.domElement;
      const iw = W - PAD * 2, ih = H - PAD - FOOT;
      // the middle of the view, at the frame's shape
      const sw = Math.min(src.width, src.height * (iw / ih));
      const sh = sw * (ih / iw);
      ctx.fillStyle = '#fff6e6';
      ctx.fillRect(0, 0, W, H);
      ctx.drawImage(src, (src.width - sw) / 2, (src.height - sh) / 2, sw, sh, PAD, PAD, iw, ih);
      ctx.fillStyle = '#7a4b2a';
      ctx.font = 'bold 17px Avenir, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${phrase('bday.photo')} 🎂`, W / 2, H - FOOT / 2 - 1);
      if (saveBirthdayPhoto(album, { thumb: out.toDataURL('image/jpeg', 0.72), area: /** @type {{ name?: string } | undefined} */ (/** @type {unknown} */ (s.areaData))?.name ?? '' })) {
        hud.toast(phrase('bday.photoSaved'));
      }
    } catch (err) {
      console.warn('Whisker Walk: the birthday photo failed', err);
      note('ui', err);
    } finally {
      camera.position.copy(keepPos);
      camera.quaternion.copy(keepRot);
      camera.updateMatrixWorld();
    }
  }

  return { freeWalk, takeBirthdayPhoto };
}
