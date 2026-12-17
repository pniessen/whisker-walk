// The end of snowville-people.html: hands the harness's closures to the shots.
import { peopleShots } from './snowville-people.tail.js';
import * as F from '/src/world/snowvillefolk.js';
import * as N from '/src/world/snowvillenight.js';

export async function boot(h) {
  const { life } = h;
  h.frame(); await life.light.villagers?.ready; // (the people code is fetched on the first frame)
  peopleShots({ ...h, ST: life.light.night, F, N });
  window.__info = () => ({ calls: h.renderer.info.render.calls, drawn: h.renderer.info.render.triangles, people: (life.light.villagers?.people ?? []).filter((p) => p.figure.parent?.visible).map((p) => [p.detail, p.stats.nearTris, p.stats.farTris]) });
  if (life.light.weather) life.light.weather.state.next = 1e9;
  life.light.wonder.state.next = 1e9;
  window.__ready = true;
}
