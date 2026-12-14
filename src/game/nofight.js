// The inert stand-in: away from home, in Legacy, the den and the old areas.
export const NO_CLAN_FIGHT = Object.freeze({
  uiShowing: null,
  update() {},
  afterCamera() {},
  key: () => false,
  startFight() {},
  backOff() {},
  hideChallengeFor: () => false,
  wouldChallenge: () => false,
  engagedVisit: null,
  chasedOffTogether: () => false,
  answer() {},
  abort() {},
  cameraSubject: null,
});
