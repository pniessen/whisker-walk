// Split screen (?split=1): what keeps the rest of the walk's HUD clear of the two half HUDs (splithud.js), and the story
// step each half shows. Only splithud.js imports this.
//
// The job box (src/jobs/jobbox.js, "the story card": title, next step, step circles) is one per walk, and either player
// may do any step, so both halves show it. It takes the place of the next-goal lines, so the top does not get crowded.
// The centred pieces would lie across the divider and over the half HUDs: the paw points go to the gap between the two
// halves; the arrival card, captions and tips go to the middle band, under the halves' heads; lines anchored at the
// bottom go above the halves' toasts and prompts. In TV mode #hud is inset by the safe margin, hence the subtraction.

export const LAYOUT_CSS = `
:root.coop-split-slide #hud .hud-job{opacity:calc(1 - var(--sp-t,0))}
:root.coop-split-full #hud .hud-job{display:none !important}
.sp-job{background:rgba(20,26,38,.55);border-radius:12px;padding:calc(6px * var(--sp-s)) calc(12px * var(--sp-s));font-size:calc(24px * var(--sp-s));line-height:1.25;text-align:left;max-width:100%;text-shadow:0 1px 1px rgba(0,0,0,.6)}
.sp-job.hidden{display:none}
.sp-job .job-head{font-weight:700;margin-bottom:calc(4px * var(--sp-s));overflow-wrap:anywhere}
.sp-job .job-say{font-size:calc(22px * var(--sp-s));color:#ffe9b8;margin-bottom:calc(6px * var(--sp-s))}
.sp-job .job-finish{font-size:calc(24px * var(--sp-s))}
.sp-job ol{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:calc(6px * var(--sp-s))}
.sp-job li{min-width:calc(38px * var(--sp-s));height:calc(38px * var(--sp-s));line-height:calc(38px * var(--sp-s));text-align:center;border-radius:8px;background:rgba(255,255,255,.1)}
.sp-job li.now{background:rgba(255,246,226,.35)}
:root.coop-split #hud .hud-top{left:50% !important;right:auto !important;transform:translateX(-50%);width:max-content}
:root.coop-split .coop-chip{top:calc(max(5vh,24px) + 70px * var(--sp-s))}
:root.coop-split #hud #hud-job-caption,:root.coop-split #hud #hud-story-cue{top:calc(30vh - var(--tv-safe-y,0px)) !important}
:root.coop-split #hud .hud-hint,:root.coop-split #hud [data-story-card]{top:calc(43vh - var(--tv-safe-y,0px)) !important;bottom:auto !important}
:root.coop-split #hud .hud-toasts{bottom:calc(24vh - var(--tv-safe-y,0px)) !important;max-width:38vw}
:root.coop-split-full #hud .hud-toasts,:root.coop-split-full #cloud-toasts{left:25vw !important;max-width:46vw}
:root.coop-split-full #hud .hud-hint,:root.coop-split-full body.touch-mode #hud .hud-hint{left:25vw !important;right:auto !important;transform:translateX(-50%) !important;margin:0 !important;width:max-content;max-width:46vw !important}
:root.coop-split #hud #hud-job-follow{bottom:18vh}
:root.coop-split #hud-answer-line{bottom:38vh}
@media (max-height:650px){:root.coop-split .sp-badges,:root.coop-split .sp-map .hud-area{display:none !important}}
:root.coop-split:has(#hud-prompt:not(.hidden)) #sp-hud-0 .sp-low{bottom:calc(148px * var(--sp-s))}
:root.coop-split:has(#hud.fighting) .sp-low{bottom:40vh}
:root.coop-split:has(#hud-preview-frame,#hud-story-frame) .sp-head{visibility:hidden}
`;

/** The walk's job box, if one is up: { running, shown, html }. `running`: a story is on; `shown` is its lines (none while its opening caption says the
 *  words instead), to be copied as nodes, so no text is ever read back as HTML; `html` only tells a change. */
export function storyStep(/** @type {Element | null | undefined} */ hud) {
  const job = /** @type {HTMLElement | undefined} */ (Array.from(hud?.children ?? []).find((c) => c.classList?.contains('hud-job')));
  const running = !!job && !job.classList.contains('hidden');
  const shown = running && !hud?.classList?.contains('job-glimpse') ? Array.from(/** @type {HTMLElement} */ (job).children) : [];
  return { running, shown, html: shown.length ? /** @type {HTMLElement} */ (job).innerHTML : '' };
}
