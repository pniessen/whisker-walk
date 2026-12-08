// The home screen's news and the visit greeting, lifted out of init() in main.js (review F). Pure move, same order:
// the farewell and "While you were out" card, the boot pull, and the greeting that waits for the boot splash.

import { colonyNews } from '../colony.js';
import { renderNewsHtml } from '../ui/colonypanel.js';
import { CATALOG } from '../progression.js';
import { whenSplashGone, startVisitGreeting } from '../visitboot.js';

/** @param {import('../types/bootdeps.js').ColonyNewsDeps} d */
export function startColonyNews(d) {
  const { progression, homebase, colonySync, pid, resuming, visit, getSession } = d;
  // Rosa's one-time farewell goes up before the news (showNews yields while it is up).
  const showFarewell = () => {
    if (resuming) return; // kept for a launch that opens at home
    const farewell = progression.takeFarewell();
    if (farewell) homebase.showNotice(farewell);
  };
  let visitHolding = () => false; // true while a milestone greeting is pending or up

  // "While you were out" (Task 10): the first thing a kid sees on open is what
  // their sibling did. Runs after the boot pull and after each walk's
  // summary-continue pull. Never over a walk in progress (`session`): the pull
  // is async and a walk can start before it lands. Nothing is lost then, since
  // the news is derived from the save and stays unread until dismissed, and the
  // rewards that pull granted wait in pendingRewards for the next card.
  let pendingRewards = new Set(); // a Set: two callers can share one in-flight pull and both hand over its rewards
  /** @param {Iterable<string> | null} [rewards] */
  function showColonyNews(rewards) {
    for (const r of rewards || []) pendingRewards.add(r);
    if (getSession() || visitHolding()) return; // the celebration's close shows it
    const colony = progression.state.colony;
    const news = colonyNews(colony, {
      me: pid, ymd: new Date().toISOString().slice(0, 10),
      rewards: [...pendingRewards], accessories: CATALOG.accessories,
    });
    if (!news.any) { pendingRewards.clear(); return; }
    const partner = colony.partner && colony.partner.petName ? colony.partner.petName : '';
    if (homebase.showNews(renderNewsHtml(news, partner), news.seen)) pendingRewards.clear();
  }
  const pullThenNews = () => colonySync.pull().then((r) => showColonyNews(r && r.rewards), () => {});
  pullThenNews(); // fire-and-forget; never rejects, and makes no network call when solo
  // The greeting waits for the boot splash (src/visitboot.js). A plain visit
  // puts the farewell up now and leaves the news to the pull, as before. A
  // milestone holds the farewell and the news until its celebration closes
  // ('done'); if the pull lands first, pendingRewards keeps its rewards. Closed
  // by a walk, the walk's own summary pull shows the news later.
  const greeting = startVisitGreeting({
    visit, homebase, showFarewell,
    showNews: () => showColonyNews([]), // whatever the boot pull left in pendingRewards
    splashGone: whenSplashGone(),
    walkActive: () => !!getSession(),
  });
  visitHolding = greeting.holding;
  return { showColonyNews, pullThenNews };
}
