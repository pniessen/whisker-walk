// =============================================================================
// THE OLD HOUSE: BEAUTY PASS 4 (2026-11-28), STORIES IN THE DETAILS, SEASONS AND SURPRISES. Still no new mesh, triangle, light or texture: the family who lived here is painted
// onto the surfaces the house already has, in the house material's fragment shader (houseglow.js adds `STORY_FUNCS` to its patch), by world position:
//   * a family's marks: height marks pencilled on two doorframes, a half-finished jigsaw on the kitchen table, a knitting basket by the library's armchair, the parlour cushion's
//     fur and paw dents, muddy boots and a trail of prints by the front door, a child's crayon drawings on the pantry, a lighthouse travel poster in the attic, an open book and a
//     cup ring on the library desk, a music box on the parlour's side table and a little cuckoo-clock gable over the kitchen clock;
//   * the SEASON by the date (seasonOf): spring flowers, sunflowers, autumn leaves and a pumpkin in the hall's vase spot, leaves at the door in autumn, a straw hat or a scarf on
//     the hall bench, a plaid blanket on the library chair in the cold months, a garland with twinkling lights on the parlour mantel and frost on the panes in winter, a seasonal
//     tone on the whole house, and the curtains breathing a little more in the warm months;
//   * RARE SURPRISES (createSurprises): about one every few minutes, where she happens to be: the music box plays a few soft notes by itself and glows; the kitchen's cuckoo peeks
//     out and calls; a warm, translucent cat of the old house sits on the big stair a while and fades (a pooled sprite, added to the scene only while it shows).
// Reduced motion holds the shader's clock (uTime 0) and the sprite still; LITE leaves the ghost out. Surprises are seeded by the date (no random draws); audio calls are all
// optional-safe (audio?.tick?.() style). Pure helpers so tests read them without a renderer.
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './builder.js';

export const SEASONS = Object.freeze(['winter', 'spring', 'summer', 'autumn']);
// seasonOf(date) -> 0 winter (Dec-Feb), 1 spring (Mar-May), 2 summer (Jun-Aug), 3 autumn (Sep-Nov). Pure.
export function seasonOf(/** @type {Date} */ date) {
  const m = date.getMonth();
  return m === 11 || m < 2 ? 0 : m < 5 ? 1 : m < 8 ? 2 : 3;
}
// The house's tone by season (a multiply on the day's tone) and how much its curtains breathe (windows open in the warm months).
export const SEASON_TONE = Object.freeze([[0.95, 1.0, 1.07], [0.99, 1.04, 1.0], [1.06, 1.04, 0.96], [1.04, 0.99, 0.9]]);
// The sun's colour through the window by the season (a multiply on the day's): cool and white in winter, fresh and green-gold in spring, bright in summer, amber and red in autumn.
export const SEASON_SUN = Object.freeze([[0.93, 0.98, 1.08], [0.98, 1.04, 0.93], [1.06, 1.03, 0.88], [1.1, 0.9, 0.72]]);
export const SEASON_BREEZE = Object.freeze([0.8, 1.5, 1.9, 1.0]);

// Where the surprises happen: the parlour's side table (the music box), the kitchen's wall clock (the cuckoo), the big stair (the ghost cat).
export const SURPRISE_AT = Object.freeze({
  box: Object.freeze({ x: 10.5, y: 0.66, z: 7.0 }),
  cuckoo: Object.freeze({ x: 9.0, y: 2.62, z: -7.9 }),
  stair: Object.freeze({ x: 0.9, z: -0.3 }),
});
export const SURPRISE_S = Object.freeze({ box: 10, cuckoo: 6, ghost: 11 });
export const SURPRISE_FIRST = 40; // s into the visit before the first roll
export const SURPRISE_EVERY = 70; // s between rolls
export const SURPRISE_P = 0.35; // the chance each roll
// the music box's lullaby: freq (Hz), seconds from the start
export const BOX_TUNE = Object.freeze([[523.25, 0.2], [659.25, 0.9], [783.99, 1.6], [659.25, 2.3], [587.33, 3.1], [698.46, 3.8], [880, 4.5], [783.99, 5.4]].map(([freq, at]) => Object.freeze({ freq, at })));

const R = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1) => (/** @type {number} */ x, /** @type {number} */ z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const inParlour = R(4, 14, 2, 12);
const inKitchen = R(4, 14, -8, 2);

// Which surprise can happen where she is (cat { x, y, z }): music box in the parlour, cuckoo in the kitchen, the ghost on or near the big stair. Pure.
export function surpriseFor(/** @type {{ x: number, y: number, z: number }} */ cat) {
  if (cat.y < 1.2 && inParlour(cat.x, cat.z)) return 'box';
  if (cat.y < 1.2 && inKitchen(cat.x, cat.z)) return 'cuckoo';
  if (cat.y < 3.5 && cat.y > -0.5 && Math.hypot(cat.x - SURPRISE_AT.stair.x, cat.z - SURPRISE_AT.stair.z) < 8) return 'ghost';
  return null;
}
// Whether the roll at `slot` (0, 1, ...) of the day (an integer key) comes up. Pure.
export function surpriseRoll(/** @type {number} */ dayKey, /** @type {number} */ slot) { return hash01(dayKey, slot, 0x5e1f) < SURPRISE_P; }

// The sitting cat of the old house, drawn once on a canvas: a warm gold glow in the shape of a cat with two soft eyes.
function ghostTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 160;
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  g.fillStyle = 'rgba(255,214,140,0.8)';
  g.shadowColor = 'rgba(255,210,140,1)';
  g.shadowBlur = 14;
  g.beginPath();
  g.ellipse(64, 116, 34, 36, 0, 0, 6.3);
  g.ellipse(64, 66, 22, 20, 0, 0, 6.3);
  g.moveTo(45, 58); g.lineTo(48, 34); g.lineTo(62, 49);
  g.moveTo(83, 58); g.lineTo(80, 34); g.lineTo(66, 49);
  g.fill();
  g.fillStyle = '#fffbe8';
  g.fillRect(52, 62, 6, 8);
  g.fillRect(70, 62, 6, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// createSurprises({ scene, audio, reducedMotion, low, dayKey, floorY }) -> { out { box, cuckoo }, start(name, age), update(dt, cat, full), dispose }
// `out.box` and `out.cuckoo` are 0..1 (the shader's uBox and uCuckoo); the ghost is a sprite in the scene only while it shows. Nothing is allocated per frame.
export function createSurprises({ scene, audio = null, reducedMotion = false, low = false, dayKey = 0, floorY = null } = /** @type {any} */ ({})) {
  let t = 0, slot = 0, nextRoll = SURPRISE_FIRST, want = false, name = /** @type {'box' | 'cuckoo' | 'ghost' | null} */ (null), age = 0, call = 0, sprite = /** @type {THREE.Sprite | null} */ (null);
  const out = { box: 0, cuckoo: 0 };
  const sy = () => (floorY ? floorY(SURPRISE_AT.stair.x, SURPRISE_AT.stair.z) : 0) + 0.7;
  const fin = (/** @type {number} */ a, /** @type {number} */ d, /** @type {number} */ i, /** @type {number} */ o) => Math.max(0, Math.min(1, a / i, (d - a) / o));
  const calls = [{ freq: 783.99, at: 0, dur: 0.22 }, { freq: 622.25, at: 0.3, dur: 0.3 }];
  const end = () => { if (sprite) scene.remove(sprite); name = null; out.box = out.cuckoo = 0; };

  function start(/** @type {'box' | 'cuckoo' | 'ghost' | null} */ which, a0 = 0) {
    if (name || !which || (which === 'ghost' && low)) return false; // one at a time; LITE draws no ghost
    if (which === 'ghost' && !sprite) {
      try {
        sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ghostTexture(), color: 0xffe6b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        sprite.scale.set(2.1, 2.6, 1); // pass 6: bigger again, so she sees it at play distance
        sprite.userData.noCast = sprite.userData.noMerge = true;
      } catch (e) { sprite = null; return false; }
    }
    name = which; age = a0; call = 0;
    if (which === 'box') audio?.playTune?.(BOX_TUNE.filter((n) => n.at >= a0).map((n) => ({ ...n, at: n.at - a0, dur: 0.9 })), 0.5);
    if (which === 'ghost') { const sp = /** @type {THREE.Sprite} */ (sprite); sp.position.set(SURPRISE_AT.stair.x, sy(), SURPRISE_AT.stair.z); sp.material.opacity = 0; scene.add(sp); }
    return true;
  }

  return {
    out,
    start,
    get active() { return name; },
    update(/** @type {number} */ dt, /** @type {{ x: number, y: number, z: number } | null} */ cat, full = /** @type {Set<string> | null} */ (null)) {
      if (!(dt > 0)) return out;
      t += dt;
      if (!name) {
        if (t >= nextRoll) { nextRoll += SURPRISE_EVERY; if (surpriseRoll(dayKey, slot++)) want = true; }
        if (want) { const which = cat ? surpriseFor(cat) : null; if (which && start(which)) want = false; } // a rolled surprise waits until she is somewhere it can happen
        return out;
      }
      age += dt;
      const dur = SURPRISE_S[name];
      if (age >= dur) { end(); return out; }
      if (name === 'box') out.box = fin(age, dur, 1.2, 2.5);
      else if (name === 'cuckoo') {
        out.cuckoo = fin(age, dur, 0.35, 0.5);
        if (call === 0 && age > 0.4) { call = 1; audio?.chime?.(); }
        if (call === 1 && age > 0.9) { call = 2; audio?.playTune?.(calls, 0.45); }
        if (call === 2 && age > 2.4) { call = 3; audio?.playTune?.(calls, 0.35); }
      } else if (sprite) {
        // she shies kindly: near it, it fades sooner
        const shy = cat && Math.hypot(cat.x - SURPRISE_AT.stair.x, cat.z - SURPRISE_AT.stair.z) < 1.1 ? 0.35 : 1;
        sprite.visible = !full || (full.has('ground') && full.has('upstairs'));
        sprite.material.opacity = fin(age, dur, 2.4, 3) * shy * (reducedMotion ? 1 : 0.88 + 0.12 * Math.sin(age * 2.1));
        sprite.position.y = sy() + (reducedMotion ? 0 : 0.03 * Math.sin(age * 1.3));
      }
      return out;
    },
    dispose() { end(); if (sprite) { sprite.material.map?.dispose?.(); sprite.material.dispose(); sprite = null; } },
  };
}

// -----------------------------------------------------------------------------------------------------------------------------------------------------------------------
// The shader: shapes in world metres. uSeason 0..3 (winter..autumn), uBox / uCuckoo 0..1 (the surprises). Each story tests its own box first, so a fragment far from all of them
// costs a handful of compares. Written compactly on purpose (the shader text ships in the house chunk): B box, D disc, L line, E ellipse, H hash, M mix-in; p is the world point.
export const STORY_FUNCS = `
float B(vec2 q,vec2 c,vec2 h){vec2 d=abs(q-c)-h;return 1.-smoothstep(-.003,.007,max(d.x,d.y));}
float D(vec2 q,vec2 c,float r){return 1.-smoothstep(r-.01,r+.004,length(q-c));}
float L(vec2 q,vec2 a,vec2 b,float w){vec2 p=q-a,d=b-a;return 1.-smoothstep(w*.5,w,length(p-d*clamp(dot(p,d)/dot(d,d),0.,1.)));}
float E(vec2 q,vec2 c,vec2 r,float t){vec2 d=q-c;float s=sin(t),k=cos(t);return 1.-smoothstep(.82,1.,length(vec2(d.x*k+d.y*s,-d.x*s+d.y*k)/r));}
float H(float n){return fract(sin(n*91.7+13.1)*43758.5);}
vec3 M(vec3 c,vec3 k,float a){return mix(c,k,clamp(a,0.,1.));}
vec3 stories(vec3 c,vec3 p,vec3 n,float S,float bx,float ck,float tm){
bool up=n.y>.7;
vec2 q=p.xz;
vec2 hm=vec2(-1.);
if(abs(n.z)>.7&&abs(p.z-2.)<.3&&p.x>10.1&&p.x<10.7)hm=vec2(p.x-10.17,p.y);
else if(abs(n.x)>.7&&abs(p.x-4.)<.3&&p.z>8.1&&p.z<8.7)hm=vec2(p.z-8.17,p.y);
if(hm.x>-.02&&hm.x<.4&&hm.y>.3&&hm.y<1.5)for(int i=0;i<7;i++){float f=float(i),l=.2+.07*H(f+4.);c=M(c,mod(f,2.)<.5?vec3(.8,.16,.14):vec3(.14,.3,.75),B(hm,vec2(l*.5,.44+.135*f+.012*H(f)),vec2(l*.5,.013))*.9);}
if(up&&abs(p.y-.76)<.03&&p.x>8.18&&p.x<9.7&&q.y>-3.76&&q.y<-2.7){
c=M(c,vec3(.2,.12,.07),B(q,vec2(8.82,-3.24),vec2(.57,.46))*.55);c=M(c,vec3(.98,.94,.8),B(q,vec2(8.8,-3.24),vec2(.55,.44)));
vec2 g=(q-vec2(8.3,-3.62))/vec2(.2,.19),i=floor(g),f=fract(g);
if(i.x>=0.&&i.x<5.&&i.y>=0.&&i.y<4.){float h=H(i.x*7.+i.y*3.+2.),e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
float gap=(i.y>1.5&&h>.5)||(i.x>3.5&&i.y>.5&&h>.2)?1.:0.,nw=0.;
if(gap>.5){float rk=0.;for(int j=0;j<20;j++){float jx=mod(float(j),5.),jy=floor(float(j)/5.),jh=H(jx*7.+jy*3.+2.);if(((jy>1.5&&jh>.5)||(jx>3.5&&jy>.5&&jh>.2))&&float(j)<i.y*5.+i.x)rk+=1.;}
if(rk<uPz-.5){gap=0.;nw=step(uPz-1.5,rk)*(.6+.4*sin(tm*3.));}}
vec3 k=i.y<.5?vec3(.3,.7,1.):i.y<1.5?vec3(.25,.82,.3):i.y<2.5?mix(vec3(1.,.28,.22),vec3(1.,.85,.2),step(.5,h)):vec3(.85,.3,.62);
c=M(c,k*(1.12-.62*(1.-smoothstep(.03,.1,e)))+nw*.7,(1.-gap)*.97);c=M(c,vec3(.97,.93,.82),(1.-gap)*(1.-smoothstep(.02,.045,e))*.35);}
c=M(c,vec3(.12,.08,.06),B(q,vec2(9.5,-3.45),vec2(.1,.085))*.5+B(q,vec2(9.58,-3.2),vec2(.1,.085))*.5+B(q,vec2(9.45,-2.98),vec2(.1,.085))*.5);c=M(c,vec3(1.,.28,.22),B(q,vec2(9.5,-3.45),vec2(.09,.075)));c=M(c,vec3(.3,.7,1.),B(q,vec2(9.58,-3.2),vec2(.09,.075)));c=M(c,vec3(1.,.85,.2),B(q,vec2(9.45,-2.98),vec2(.09,.075)));}
if(up&&p.y<.06&&p.z>8.4&&p.z<11.9&&abs(p.x)<1.4){
c=M(c,vec3(.16,.3,.2),clamp(E(q,vec2(-.95,11.4),vec2(.2,.095),.25)+E(q,vec2(-.7,11.48),vec2(.2,.095),-.1)+D(q,vec2(-1.06,11.37),.06)+D(q,vec2(-.81,11.48),.06),0.,1.));
for(int i=0;i<6;i++){float f=float(i),s=mod(f,2.)<.5?-1.:1.;vec2 e=vec2(.17*s+.05*sin(f),11.1-.42*f);c=M(c,vec3(.3,.19,.1),clamp(E(q,e,vec2(.07,.125),.15*s)+E(q,e-vec2(0.,.16),vec2(.058),0.),0.,1.)*.95*(1.-f/6.5));}}
if(n.x<-.7&&p.x>13.3&&p.x<13.5&&q.y>-2.15&&q.y<-1.05&&p.y>.95&&p.y<1.75){vec2 u=vec2(p.z,p.y);
float a=B(u,vec2(-1.85,1.5),vec2(.115,.14)),b=B(u,vec2(-1.55,1.25),vec2(.13,.11)),d=B(u,vec2(-1.28,1.48),vec2(.1,.13));
c=M(c,vec3(.97,.95,.88),a);c=M(c,vec3(.85,.3,.25),B(u,vec2(-1.85,1.47),vec2(.06,.045))*a);c=M(c,vec3(.98,.8,.2),D(u,vec2(-1.78,1.62),.03)*a);
c=M(c,vec3(1.,.93,.6),b);c=M(c,vec3(.9,.5,.15),D(u,vec2(-1.55,1.24),.05)*b);
c=M(c,vec3(.74,.86,.97),d);c=M(c,vec3(.9,.3,.3),(1.-smoothstep(.01,.02,abs(length(u-vec2(-1.28,1.41))-.055)))*step(1.41,u.y)*d);}
if(n.z>.7&&p.z<-15.5&&p.x>-17.5&&p.x<-16.3&&p.y>5.5&&p.y<6.35){vec2 u=p.xy,d=abs(u-vec2(-16.9,5.92))-vec2(.5,.38);float m=max(d.x,d.y),y=u.y;
vec3 k=mix(vec3(.98,.72,.5),vec3(.4,.62,.88),clamp((y-5.8)/.5,0.,1.));
k=mix(k,vec3(.16,.46,.58),step(y,5.72));
k=M(k,mod(floor((y-5.72)/.045),2.)<.5?vec3(.9,.2,.18):vec3(.97,.96,.92),step(abs(u.x+16.9),.045-(y-5.72)*.03)*step(5.72,y)*step(y,6.05));
k=M(k,vec3(1.,.92,.5),L(u,vec2(-16.9,6.08),vec2(-16.5,6.12),.05)*.8);
c=M(c,vec3(.96,.93,.84),step(-.035,m)*step(m,0.));c=M(c,k,step(m,-.035));}
if(up&&abs(p.y-.62)<.04&&abs(p.x-10.5)<.26&&abs(p.z-7.)<.26){vec2 d=q-vec2(10.5,7.);
c=M(c,vec3(.85,.65,.25),B(d,vec2(0.),vec2(.15,.105)));c=M(c,mix(vec3(.5,.22,.16),vec3(1.,.85,.5),bx*.95),B(d,vec2(0.),vec2(.13,.085)));
c=M(c,vec3(.95,.5,.65),D(d,vec2(0.,.016),.012)*bx);}
if(n.z>.7&&p.z<-7.5&&abs(p.x-9.)<.2&&p.y>2.5&&p.y<2.85){vec2 d=vec2(p.x-9.,p.y-2.62);
c=M(c,vec3(.42,.26,.14),step(abs(d.x),.16-(d.y-.02)*.55)*step(.02,d.y)*step(d.y,.22));c=M(c,vec3(.62,.42,.22),B(d,vec2(0.,-.065),vec2(.15,.085)));
float o=B(d,vec2(0.,-.045),vec2(.045,.05));c=M(c,vec3(.16,.1,.07),o);vec2 b=d-vec2(0.,-.035+.035*ck);
c=M(c,vec3(.97,.82,.25),(D(b,vec2(0.),.035)+D(b,vec2(0.,.04),.026))*ck*o);c=M(c,vec3(.95,.5,.15),B(b,vec2(.045,.038),vec2(.02,.007))*ck*o);}
if(n.z<-.7&&p.z>11.6&&abs(p.x)<.4&&p.y>1.2&&p.y<2.1){vec2 d=vec2(p.x,p.y-1.62);float r=length(d),a=atan(d.y,d.x)*1.9099,k=floor(a+6.),rg=1.-smoothstep(.04,.07,abs(r-.23));vec2 f=vec2(fract(a)-.5,(r-.23)*7.);
c=M(c,vec3(.2,.45,.2)*(.75+.25*sin(a*12.)),rg*.95);
c=M(c,S<.5?vec3(.82,.12,.14):S<1.5?mix(vec3(.97,.6,.72),vec3(.98,.97,.9),step(.5,H(k))):S<2.5?vec3(.98,.78,.1):mix(vec3(.88,.4,.08),vec3(.72,.15,.1),step(.5,H(k+3.))),
(1.-smoothstep(.2,.45,length(f)))*rg);
if(S<.5)c=M(c,vec3(.8,.1,.12),(B(d,vec2(0.,-.23),vec2(.07,.04))+L(d,vec2(0.,-.23),vec2(-.08,-.34),.03)+L(d,vec2(0.,-.23),vec2(.08,-.34),.03)));}
if(S>2.5&&up&&p.y<.06){if(abs(p.x-1.7)<.3&&abs(p.z-11.45)<.3){vec2 d=q-vec2(1.7,11.45);c=M(c,vec3(.92,.45,.08)*(.86+.14*sin(d.x*52.)),E(d,vec2(0.),vec2(.14,.11),0.));c=M(c,vec3(.25,.4,.15),B(d,vec2(0.,-.01),vec2(.015,.02)));}
if(p.z>9.9&&p.z<12.&&abs(p.x)<1.9){vec2 cl=floor(q*5.);float a=H(cl.x*3.1+cl.y*7.7),b=H(cl.x*5.3-cl.y*2.9+1.);
if(a+b*.4<(smoothstep(9.9,11.9,p.z)*.8+.1)*1.15)c=M(c,b<.5?vec3(.78,.25,.1):vec3(.92,.6,.1),E(q,(cl+vec2(.25+.5*a,.25+.5*b))/5.,vec2(.065,.032),a*6.28)*.95);}}
if(S<.5&&n.x<-.7&&abs(p.x-13.46)<.1&&q.y>6.05&&q.y<7.95&&p.y>1.&&p.y<1.31){float sw=1.22-.05*(1.-cos(mod(p.z-6.05,.95)/.95*6.2832)),bd=1.-smoothstep(.03,.055,abs(p.y-sw));
c=M(c,vec3(.14,.42,.18)*(.7+.3*sin(p.z*70.+p.y*40.)),bd*.97);c=M(c,vec3(.84,.12,.14),D(vec2(fract(p.z*7.)-.5,(p.y-sw)*7.),vec2(0.),.3)*step(.4,H(floor(p.z*7.)+5.))*bd);}
if(uFest.x>.5&&n.x<-.7&&abs(p.x-13.46)<.1&&p.z>6.05&&p.z<7.95&&p.y>.82&&p.y<1.3){vec2 u=p.zy;
for(int i=0;i<4;i++){float f=float(i),zc=i<2?6.3+.3*f:7.4+.3*(f-2.);vec2 d=(u-vec2(zc+.012*sin(tm*1.3+f*2.)*(1.3-u.y),1.28))/1.5;vec3 cc=mod(f,2.)<.5?vec3(.82,.1,.14):vec3(.14,.5,.24);
float leg=B(d,vec2(0.,-.1),vec2(.045,.1)),st=clamp(leg+E(d,vec2(.035,-.2),vec2(.085,.05),0.),0.,1.);
c=M(c,vec3(.2,.1,.08),(B(d,vec2(0.,-.1),vec2(.054,.108))+E(d,vec2(.035,-.2),vec2(.095,.058),0.))*.7);c=M(c,cc,st);c=M(c,vec3(.97,.95,.9),B(d,vec2(0.,-.015),vec2(.058,.032)));c=M(c,vec3(1.,.85,.3),D(d,vec2(0.,-.1),.014)*leg);}}
if(uFest.y>.5&&n.z<-.7&&p.z>11.7&&abs(p.x)<.45&&p.y>1.15&&p.y<2.1){vec2 d=vec2(p.x,p.y-1.62);
c=M(c,vec3(.95,.62,.1),D(d,vec2(-.2,.12),.045)+D(d,vec2(.19,.1),.04)+D(d,vec2(.02,.24),.04));c=M(c,vec3(.78,.1,.1),D(d,vec2(.16,-.14),.032)+D(d,vec2(-.12,-.19),.03)+D(d,vec2(-.22,-.05),.03));
c=M(c,vec3(.9,.7,.25),B(d,vec2(0.,-.24),vec2(.07,.03))+L(d,vec2(-.04,-.24),vec2(-.1,-.34),.03)+L(d,vec2(.04,-.24),vec2(.1,-.34),.03));}
if(up&&abs(p.y-3.2)<.04&&abs(p.x-40.4)<.42&&abs(q.y-11.5)<.42){vec2 d=(q-vec2(40.4,11.5))*.6;c=M(c,vec3(1.,.9,.62),(1.-smoothstep(.1,.24,length(d)))*.45);
c=M(c,vec3(.24,.1,.12),B(d,vec2(0.),vec2(.095,.13)));c=M(c,vec3(.97,.92,.8),B(d,vec2(.09,0.),vec2(.008,.12)));c=M(c,vec3(.88,.72,.3),D(d,vec2(-.04,.02),.022)+B(d,vec2(-.04,-.07),vec2(.03,.006)));
c=M(c,vec3(.82,.18,.28),L(d,vec2(.03,.125),vec2(.075+.012*sin(tm*.9),.218),.017));c=M(c,vec3(1.,.86,.3),L(d,vec2(-.09,.13),vec2(-.09,.2),.014)+B(d,vec2(-.04,.05),vec2(.004,.07)));
float lf=clamp((uBreeze-.95)*2.2,0.,1.)*(.5+.5*sin(tm*2.1))*step(.001,tm);c=M(c,vec3(.99,.96,.86),E(d,vec2(.05*lf,.0),vec2(.075-.04*lf,.1),0.)*step(.02,lf));c=M(c,vec3(.7,.6,.45),L(d,vec2(.05*lf,-.09),vec2(.05*lf,.09),.012)*step(.02,lf));}
if(up&&abs(p.y-1.08)<.05&&abs(p.x-8.7)<.76&&p.z>11.3&&p.z<11.95){vec2 d=q-vec2(8.7,11.62);vec3 c0=c;
vec2 ca=vec2(-.46,0.),cb=vec2(-.02,0.),ce=vec2(.45,0.),ha=vec2(.17,.16),hb=vec2(.13,.19),he=vec2(.17,.16);
float a=B(d,ca,ha),b=B(d,cb,hb),e=B(d,ce,he);
c=M(c,vec3(1.,.55,0.),a+b+e);
float ia=B(d,ca,ha-.05),ib=B(d,cb,hb-.05),ie=B(d,ce,he-.05);vec2 u=d-ca;
c=M(c,mix(vec3(1.,.25,0.),vec3(1.,.75,.1),clamp((u.y+.1)*4.,0.,1.)),ia);c=M(c,vec3(.1,.6,0.),ia*step(u.y,-.05+.03*sin(u.x*30.)));c=M(c,vec3(1.,1.,.7),D(d,ca+vec2(.05,.05),.035)*ia);
u=d-cb;c=M(c,vec3(1.,.1,.3),ib);c=M(c,vec3(.25,.12,.05),D(u,vec2(0.,.04),.075)*ib);c=M(c,vec3(1.,.82,.62),D(u,vec2(0.,.02),.058)*ib);
c=M(c,vec3(.1,.05,.05),(D(u,vec2(-.02,.03),.009)+D(u,vec2(.02,.03),.009))*ib);c=M(c,vec3(.2,.4,.95),B(u,vec2(0.,-.1),vec2(.09,.04))*ib);
u=d-ce;c=M(c,vec3(0.,.75,1.),ie);c=M(c,vec3(0.,.2,1.),ie*step(u.y,-.01));c=M(c,vec3(1.,.15,.15),B(u,vec2(0.,-.01),vec2(.06,.02))*ie);
c=M(c,vec3(1.),step(abs(u.x+.005),.04-(u.y-.015)*.5)*step(.01,u.y)*step(u.y,.09)*ie);
float sg=1.-smoothstep(0.,.05,abs(d.x+d.y*.5-(tm>0.?fract(tm*.09)*1.7-.85:-.2))),fm=clamp(a+b+e,0.,1.);
c=mix(c0,c*.42,fm);c=M(c,vec3(1.,.95,.8),sg*.6*fm);}
if(n.z<-.7&&p.z>11.7&&p.x>44.25&&p.x<46.65&&p.y>3.3&&p.y<4.3){vec2 u=p.xy-vec2(4.95,0.);
float a=B(u,vec2(39.85,3.78),vec2(.2,.15)),b=B(u,vec2(40.52,3.92),vec2(.16,.2)),r=B(u,vec2(41.18,3.76),vec2(.18,.14));
c=M(c,vec3(.97,.95,.88),a+b+r);
c=M(c,vec3(.9,.75,.35),D(u,vec2(39.99,3.88),.04)*a);c=M(c,vec3(.85,.35,.3),(B(u,vec2(39.8,3.74),vec2(.07,.05))+step(abs(u.x-39.8),.09-(u.y-3.8)*1.4)*step(3.79,u.y)*step(u.y,3.87))*a);
c=M(c,vec3(.9,.5,.15),(E(u,vec2(40.5,3.86),vec2(.065,.05),0.)+D(u,vec2(40.5,3.97),.04)+B(u,vec2(40.47,4.0),vec2(.012,.03))+B(u,vec2(40.53,4.0),vec2(.012,.03)))*b);
vec2 g=u-vec2(41.18,3.68);float rr=length(g);
c=M(c,rr<.057?vec3(.9,.25,.25):rr<.084?vec3(.95,.8,.2):vec3(.3,.5,.9),r*step(g.y,.02)*step(.03,rr)*step(rr,.11));
c=M(c,vec3(.8,.15,.15),D(u,vec2(39.7,3.92),.012)+D(u,vec2(40.52,4.1),.012)+D(u,vec2(41.18,3.88),.012));}
if(up&&abs(p.y-2.42)<.05&&abs(p.x-43.)<1.5&&abs(p.z-7.)<1.1){vec2 d=q-vec2(43.,7.);float dd=abs(length(d/vec2(1.22,.92))-1.)*.9,ag=atan(d.y,d.x);
c=M(c,vec3(.62,.38,.18),(1.-smoothstep(.09,.105,dd))*step(fract(ag*6.),.5));c=M(c,vec3(.9,.92,.97),1.-smoothstep(.014,.026,abs(dd-.055)));}
if(uNight>0.&&up&&abs(p.y-.55)<.07&&abs(p.x-18.6)<.85&&abs(p.z-3.)<.5){vec2 d=(q-vec2(18.55,3.05))/1.5;float k=smoothstep(.2,.7,uNight),bd=E(d,vec2(0.),vec2(.34,.23)*(1.+.035*sin(tm*1.7)),.25),bl=B(d,vec2(0.,-.01),vec2(.43,.26));
c=M(c,vec3(.96,.88,.7),bl*k*.92);c=M(c,vec3(.78,.3,.28),(B(d,vec2(0.,-.2),vec2(.43,.025))+B(d,vec2(0.,.17),vec2(.43,.025)))*bl*k);
c=M(c,vec3(.9,.5,.2),bd*k);c=M(c,vec3(1.,.74,.4),E(d,vec2(-.03,.02),vec2(.22,.12),.25)*bd*k);c=M(c,vec3(.5,.24,.1),(L(d,vec2(-.2,-.1),vec2(.1,.12),.03)+L(d,vec2(-.12,-.15),vec2(.17,.06),.03))*bd*k*.8);
c=M(c,vec3(.95,.55,.24),D(d,vec2(-.3,.14),.115)*k);c=M(c,vec3(.72,.36,.14),(B(d,vec2(-.37,.235),vec2(.03,.035))+B(d,vec2(-.23,.255),vec2(.03,.035))+L(d,vec2(.28,-.12),vec2(.12,-.22),.07)+L(d,vec2(.12,-.22),vec2(-.1,-.2),.07))*k);}
if(uNight>0.&&n.z>.7&&p.z<2.4&&abs(p.x-43.3)<.25&&abs(p.y-2.85)<.25){vec2 d=p.xy-vec2(43.3,2.85);c=M(c,vec3(.95,.93,.88),B(d,vec2(0.),vec2(.1,.13)));c=M(c,vec3(1.,.8,.5),D(d,vec2(0.,.01),.065)*smoothstep(.2,.6,uNight));}
return c;}
vec3 storiesGlow(vec3 b,vec3 p,vec3 n,float S,float bx,float tm){vec3 a=vec3(0.);
if(bx>0.){vec3 d=p-vec3(10.5,.7,7.);float f=clamp(1.-dot(d,d),0.,1.);a+=(b+vec3(.12,.08,.02))*vec3(1.,.82,.5)*f*f*bx*1.6;vec2 s=floor((p.xz-vec2(10.5,7.))*14.);a+=vec3(1.,.9,.55)*step(.93,H(s.x*3.+s.y*7.+floor(tm*1.7+s.x)))*f*bx*step(.7,n.y);}
if(S<.5&&n.x<-.7&&abs(p.x-13.46)<.1&&p.z>6.05&&p.z<7.95&&p.y>1.&&p.y<1.31){float sw=1.22-.05*(1.-cos(mod(p.z-6.05,.95)/.95*6.2832)),li=floor(p.z*7.);
a+=mix(vec3(1.,.75,.3),vec3(1.,.45,.35),step(.5,H(li+2.)))*(1.-smoothstep(.12,.34,length(vec2(fract(p.z*7.)-.5,(p.y-sw)*7.+.2))))*step(.45,H(li*1.3))*(.55+.45*sin(tm*(2.+4.*uSnow)+li*1.7))*(1.+1.2*uSnow);}
if(uFest.z>0.&&p.x>12.2&&p.x<14.&&p.z>5.6&&p.z<8.4&&p.y<1.){float f=1.-smoothstep(0.,2.2,length(p-vec3(13.6,.3,7.)));a+=(b+vec3(.2,.08,.02))*vec3(1.,.48,.16)*f*f*uFest.z*3.*(.8+.2*sin(tm*7.+p.z*9.));}
if(uNight>0.&&p.x>38.4&&p.x<48.&&p.z>2.&&p.z<12.&&p.y>2.3&&p.y<5.2){vec3 d=p-vec3(43.3,2.95,2.6);float f=clamp(1.-dot(d,d)/16.,0.,1.);a+=(b+vec3(.05,.02,.03))*vec3(1.,.55,.42)*f*f*uNight*1.5;
if(n.y>.7&&p.y<2.6){vec2 r=p.xz-vec2(43.3,6.);float an=tm*.04;r=vec2(r.x*cos(an)-r.y*sin(an),r.x*sin(an)+r.y*cos(an));vec2 cl=floor(r*3.4),fr=fract(r*3.4)-.5;float h=H(cl.x*7.+cl.y*13.+3.);
float sd=(1.-smoothstep(.1,.26,length(fr+.3*vec2(H(h*9.)-.5,H(h*5.)-.5))))*step(.72,h)*(.65+.35*sin(tm*2.+h*30.))*(1.-smoothstep(2.6,4.4,length(r)));a+=vec3(1.,.88,.5)*sd*uNight*2.1;}
if(abs(n.y)<.3&&p.y>3.5&&p.y<5.1){vec2 w=vec2(p.x+p.z,p.y)*3.3,cl=floor(w),fr=fract(w)-.5;float h=H(cl.x*5.+cl.y*17.+1.);a+=vec3(1.,.9,.55)*(1.-smoothstep(.14,.3,length(fr)))*step(.74,h)*(.65+.35*sin(tm*1.6+h*40.))*uNight*2.1;}}
if(uNight>0.&&n.y>.7&&abs(p.y-.55)<.07&&abs(p.x-18.6)<.85&&abs(p.z-3.)<.5)a+=(b+vec3(.05,.02,0.))*(E(p.xz-vec2(18.55,3.05),vec2(0.),vec2(.5,.35),.25)*.9+(1.-smoothstep(.1,.85,length(p.xz-vec2(18.55,3.05))))*.4)*uNight;
return a;}
`;
