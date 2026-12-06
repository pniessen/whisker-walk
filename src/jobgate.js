// One job at a time, as a job's OWN code sees it (the farm, market, lighthouse and greenhouse jobs, an errand of the day): the walk's job set (src/jobs/notice.js)
// is session.job. Where there is no set (jobs off, ?jobdev=) every question is answered yes, so nothing changes. A leaf: no imports, so any place chunk may use it.

/** @typedef {{ job?: { claim?: (id: string) => boolean, canClaim?: (id: string) => boolean, release?: (id: string) => void } | null }} GateSession */

export const claimOwn = (/** @type {GateSession | null | undefined} */ session, /** @type {string} */ id) => (session?.job?.claim ? session.job.claim(id) : true);
export const canOwn = (/** @type {GateSession | null | undefined} */ session, /** @type {string} */ id) => (session?.job?.canClaim ? session.job.canClaim(id) : true);
export const releaseOwn = (/** @type {GateSession | null | undefined} */ session, /** @type {string} */ id) => { session?.job?.release?.(id); };

// One job's handle on the gate. see(session) once a frame (the session is not at hand where the job offers or acts);
// free(): may she start or go on with it; take(): she did (claims, or keeps the claim fresh); drop(): done or given up.
export function jobGate(/** @type {string} */ id) {
  let session = /** @type {GateSession | null} */ (null);
  return {
    see(/** @type {unknown} */ s) { if (s) session = /** @type {GateSession} */ (s); },
    free: () => canOwn(session, id),
    take: () => claimOwn(session, id),
    drop: () => releaseOwn(session, id),
  };
}
