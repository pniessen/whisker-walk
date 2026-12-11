// The shots of snowville-people.html (included by it, after the shared harness).
export function peopleShots({ THREE, ST, F, N, life, ground, camera, put, cat, frame, until, wait, settle, hourAt, WX, setLock, time }) {
  const post = () => { const p = F.postmanAt(time()); return { x: p.x, z: p.z, hx: p.hx, hz: p.hz }; };
  // each person: the hour they are out, what to wait for, and where they are now
  const PEOPLE = {
    post: { hour: 13, until: () => F.postmanAt(time()).walking && F.postmanAt(time()).z > 9, at: post },
    shov: { hour: 9, at: () => ({ x: 5.5, z: 18 + 4 * Math.sin(time() * 0.045), hx: -0.25, hz: 1 }) },
    kid: { hour: 13, until: () => { const k = F.kidAt(0, time()); return !k.sliding && k.u < 0.6 && k.u > 0.3; }, at: () => { const p = F.trackAt(F.kidAt(0, time()).u); return { x: p.x, z: p.z, hx: -p.hx, hz: -p.hz }; } },
    sled: { hour: 13, until: () => { const k = F.kidAt(0, time()); return k.sliding && k.u > 0.3 && k.u < 0.4; }, at: () => { const p = F.trackAt(F.kidAt(0, time()).u); return { x: p.x, z: p.z, hx: p.hx, hz: p.hz }; } },
    lighter: { hour: 17.5, until: () => ST.state.lighter.pose === 1 && ST.state.lighter.a > 0.9, at: () => ST.state.lighter },
    lighterwalk: { hour: 17.5, until: () => ST.state.lighter.pose === 0 && ST.state.lighter.a > 0.9 && ST.state.lighter.z < 26, at: () => ST.state.lighter },
    skater: { hour: 17.5, until: () => ST.state.skate > 0.9, at: () => N.skaterAt(0, time(), { x: 0, z: 0, hx: 0, hz: 0 }) },
    angel: { hour: 13, until: () => ST.small24.state.phase === 2, at: () => ({ x: ST.small24.state.pos.x, z: ST.small24.state.pos.z, hx: 0, hz: 1 }) },
    lying: { hour: 13, until: () => ST.small24.state.phase === 1, at: () => ({ x: ST.small24.state.pos.x, z: ST.small24.state.pos.z, hx: 0, hz: 1 }) },
    roller: { hour: 13, until: () => ST.small26.state.p > 0.35 && ST.small26.state.p < 0.6, at: () => ({ x: ST.small26.state.pos.x - 0.8, z: ST.small26.state.pos.z, hx: 1, hz: 0 }) },
    lamp2: { hour: 13, until: () => ST.small25.state.go > 0, at: () => ({ x: ST.small25.state.pos.x, z: ST.small25.state.pos.z, hx: ST.small25.state.face, hz: 0 }) },
  };
  const VIEWS = { front: 0, side: Math.PI / 2, back: Math.PI };
  const CLOSE = { 'post-back': 1.5, 'shov-back': 1.1 };
  window.__person = (name, view, dist = CLOSE[`${name}-${view}`] ?? 3.2) => {
    const q = PEOPLE[name]; window.__tilt = 0;
    put(0, 30, 0, -1); setLock(null); hourAt(q.hour); frame(); hourAt(q.hour);
    if (q.until) until(q.until, 400);
    const aim = () => { const p = q.at(); const l = Math.hypot(p.hx, p.hz) || 1; const a = Math.atan2(p.hx / l, p.hz / l) + VIEWS[view]; const gy = ground.y(p.x, p.z);
      setLock([[p.x + Math.sin(a) * dist, gy + (name === 'shov' && view === 'back' ? 3.1 : 1.45), p.z + Math.cos(a) * dist], [p.x, gy + 0.85, p.z], 55]); };
    for (let i = 0; i < 20; i++) { aim(); frame(); }
    const p = q.at();
    return JSON.stringify({ person: [p.x, p.z, p.hx, p.hz], t: time() });
  };
  window.__play = (name) => {
    window.__tilt = 0.1; setLock(null);
    hourAt(13); put(0, 28, 0, -1); frame();
    if (name === 'tilly') {
      const T = life.tilly.tilly; put(T.x, T.z - 1.3, 0, -1);
      for (let i = 0; i < 4; i++) { T.x = cat.position.x - 0.7; T.z = cat.position.z + 2.4; frame(); }
    } else {
      if (name === 'snowfall') { WX().trigger('snowfall'); wait(130); } else wait(8);
      const p = F.postmanAt(time()); put(p.x + 0.3, p.z + 3.2, 0, -1); settle(20);
    }
    return name;
  };
}
