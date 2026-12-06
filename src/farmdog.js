// Appletree Farm's sheepdog (split out of farmsim.js, review F).
import { DOG, clamp, dist, turnToward, pushOut, inWater, stepToward, heading } from './farmsimcore.js';

export function createDog({ A, colliders, waters, events }) {
  const dogHome = { x: A.kennelFront.x, z: A.kennelFront.z };
  const dog = {
    id: 'sheepdog', type: 'sheepdog', x: dogHome.x, z: dogHome.z, y: 0, yaw: Math.PI / 2,
    mode: 'lie', timer: 0, restT: 0, wag: false, walked: 0, moving: false, side: 1, met: false,
  };
  function stepDog(dt, cat) {
    dog.moving = false;
    const d = dist(cat, dog);
    const catOnGround = !cat.perched && !cat.inWater;
    dog.wag = d < DOG.WAG;
    if (dog.mode === 'lie') {
      if (dog.restT > 0) dog.restT -= dt;
      if (dog.restT <= 0 && catOnGround && d < DOG.NOTICE && dist(cat, dogHome) < DOG.LEASH - 4) {
        dog.mode = 'come';
        if (!dog.met) { dog.met = true; events.push({ type: 'dog-hello' }); }
      }
      return;
    }
    const goTo = (tx, tz, speed) => {
      const before = { x: dog.x, z: dog.z };
      const next = { x: dog.x, z: dog.z };
      const left = stepToward(next, tx, tz, speed * dt);
      pushOut(next, colliders, 0.4);
      // sliding round something never makes the step longer
      const made = dist(next, before);
      if (made > speed * dt) { next.x = before.x + ((next.x - before.x) * speed * dt) / made; next.z = before.z + ((next.z - before.z) * speed * dt) / made; }
      if (inWater(waters, next.x, next.z, 0.3)) return left; // he stays on the bank
      dog.x = next.x; dog.z = next.z;
      const moved = dist(before, dog);
      if (moved > 1e-4) { dog.yaw = turnToward(dog.yaw, heading(dog.x - before.x, dog.z - before.z), 7 * dt); dog.moving = true; dog.walked += moved; }
      return left;
    };
    if (dog.mode === 'home') {
      if (goTo(dogHome.x, dogHome.z, DOG.TROT) < 0.15) { dog.mode = 'lie'; dog.restT = DOG.REST; dog.yaw = Math.PI / 2; }
      return;
    }
    // come, beside: to a spot at her side, never in front of her
    const fx = cat.fx ?? 0;
    const fz = cat.fz ?? 1;
    if (dog.mode === 'come') dog.side = (dog.x - cat.x) * fz - (dog.z - cat.z) * fx >= 0 ? 1 : -1;
    const heel = { x: cat.x + fz * DOG.SIDE * dog.side - fx * 0.15, z: cat.z - fx * DOG.SIDE * dog.side - fz * 0.15 };
    const gone = !catOnGround || d > DOG.LOST || dist(cat, dogHome) > DOG.LEASH;
    if (dog.mode === 'come') {
      if (gone && (d > DOG.LOST || dist(cat, dogHome) > DOG.LEASH)) { dog.mode = 'home'; return; }
      if (!catOnGround) return; // she is up on something: he waits below
      if (goTo(heel.x, heel.z, DOG.TROT) < 0.5) { dog.mode = 'beside'; dog.timer = DOG.WALK_TIME; }
      return;
    }
    // beside her: her pace when she is near, his own trot to catch up
    dog.timer -= dt;
    if (dog.timer <= 0 || gone) { dog.mode = 'home'; dog.restT = DOG.REST; return; }
    const pace = d < DOG.HEEL_RANGE ? clamp(cat.speed ?? 0, DOG.TROT, DOG.HEEL_MAX) : DOG.TROT;
    if (dist(heel, dog) > 0.25) goTo(heel.x, heel.z, pace);
    else if ((cat.speed ?? 0) < 0.3) dog.yaw = turnToward(dog.yaw, heading(fx, fz), 3 * dt);
  }
  return { dog, stepDog };
}
