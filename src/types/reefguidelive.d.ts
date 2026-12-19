// Shapes the Reef's written guide on a walk reads (src/world/reefguidelive.js): only the fields it touches.
/** A goal as Marlo or the Sealab names it (goalNow()): where it stands and what it is. */
export interface ReefGoal { x: number; y: number; z: number; g?: { kind?: string } }

/** Marlo's speech bubble picture: the chip stands beside it while it shows. */
export interface ReefGuideSprite { visible: boolean; position: { x: number; y: number; z: number }; material?: { opacity: number } }

/** What world/reef.js hands the guide once a walk. */
export interface ReefGuideCtx {
  doc: Document;
  win?: Window;
  marlo: { goalNow(): ReefGoal | null; marlo: { x: number; z: number }; bubble?: { sprite?: ReefGuideSprite } };
  errand?: { quiet?: boolean; state?: { eligible?: boolean; done?: boolean } } | null;
  progression?: { state?: { reef?: { step?: number } } } | null;
  lab?: { goalNow?: () => ReefGoal | null; state: { inside?: boolean }; carrying: unknown } | null;
}
