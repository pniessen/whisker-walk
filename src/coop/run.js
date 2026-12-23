// What the couch chunk's parts change as a walk goes on (one object, so start() and the files it was split into see the same values),
// and the few numbers two of those files share.
export const SIT_AT = 10; // the walk's own idle ladder (game/avatar.js), cat two's share of it
export const GROOM_AT = 6;
export const NAP_AT = 16;
export const nowSec = () => performance.now() / 1000;

export function createRun() {
  return {
    cur: /** @type {import('../types/coop.js').CoopSession | null} */ (null), // the session this chunk is working in
    mover: /** @type {ReturnType<typeof import('./second.js').createMover> | null} */ (null), // { player, body }
    markers: /** @type {ReturnType<typeof import('./markers.js').createMarkers> | null} */ (null),
    tag: /** @type {ReturnType<typeof import('../nametag.js').makeNameTag> | null} */ (null), // the name tag this chunk gave cat one (null: it had its own)
    pick: /** @type {ReturnType<typeof import('./second.js').pickSecond> | null} */ (null),
    finds: /** @type {ReturnType<typeof import('./finds.js').createFinds> | null} */ (null), // cat two's finds (src/coop/finds.js), while it is in the walk
    offBus: /** @type {(() => void) | null} */ (null),
    seat: /** @type {Awaited<ReturnType<typeof import('./seats.js').loadSeat>> | null} */ (null), // cat two's way onto the place's own rides (src/coop/seats.js, lazy per place): { promptAt, interact, carry, release } or null
    areaOffer: false, // that seat's offer (hop in Dot, ride a seal) is on cat two's button now: its Square press goes to it
    carried: false, // an area (a seal, Dot's passenger seat) carries cat two this frame: its stick does not walk it
    fightSaid: false, // the line for the fight on screen was said
    tallyLeft: 0,
    clock: 0,
    idle: 0, // seconds cat two has stood still
    hopAt: -Infinity,
    hopT: 0, // seconds left of cat two's hop: its paws can catch while it is up
    level: 0, // the camera's eased zoom level while framing both
    pull: 1,
    tight: false, // the camera could not frame both cats last frame
    menuOwner: 0, // the slot whose pad opened the menu: its pad moves the focus and answers every card
    carry: false, // cat two came along when the walk changed place: it is brought into the next ready place
    acts: /** @type {ReturnType<typeof import('./acts.js').createActs> | null} */ (null), // cat two does what cat one can (src/coop/acts.js, lazy): null until it has come
    pressTwo: -Infinity, // when cat two last pressed on something (the clock above)
    cardTwo: false, // the card on screen came of cat two's press: its pad answers it
    dismissed: false, // "Wait for it" was chosen for the card on screen
    heldOne: false, heldTwo: false, // a stick held through a turn keeps its world direction
    padKindNow: 'ps',
  };
}
