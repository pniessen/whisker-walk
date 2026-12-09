// Shapes the Fairground rides (src/world/fairrides.js) pass between their helpers.

export type V3 = number[];

/** One control point of the coaster's track. */
export interface TrackPoint { x: number; y: number; z: number }

/** The coaster's track as coasterTrackPoints returns it. */
export interface Track { readonly points: readonly TrackPoint[]; readonly length: number; readonly step: number }

/** The ground a ride's station stands on. */
export interface StationRect { minX: number; maxX: number; minZ: number; maxZ: number }

/** The point and heading trackPose gives back. */
export interface TrackPose { x: number; y: number; z: number; tx: number; ty: number; tz: number }

/** Loft keys: one ring of the carved shape, as farmshapes.js's loft reads them. */
export type LoftKeys = Parameters<typeof import('../farmshapes.js').loft>[0];
