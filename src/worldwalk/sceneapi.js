// The contract between the world map's picture and what is added on top of it (wave 2: motion, day and night, the marks a map
// remembers, invitations, the gate reveal, the Board's table). A feature talks to the picture ONLY through WorldSceneApi, which
// scene.js builds; it never reaches into scene.js. Types only: nothing here runs.
//
// A map style (board.js MapStyle: today's ?mapstyle=board) sits UNDER this contract: createWorldScene hands the same api out
// whether or not a style is on. Under a style: `style` is set, `coast` is null (the board prints its own sea), `parts` is empty
// and `glowMat` lights nothing (the style draws one geometry of its own), the sea is hidden, and `lights.sky` is the style's
// background. A feature that does not fit a style switches itself off by looking at these; it does not special-case a style's name.

/** @typedef {{ x: number, z: number, h: number, r: number }} Anchor where a place is: its plaza's middle, height and radius */
/** @typedef {{ x: number, z: number, h: number, dx?: number, dz?: number }} GateNode a road graph node a gate can stand on */
/**
 * @typedef {{
 *   readonly hemi: import('three').HemisphereLight,
 *   readonly sun: import('three').DirectionalLight,
 *   readonly sky: import('three').Color,
 *   readonly seaMat: import('three').MeshLambertMaterial }} SceneLights
 */
/**
 * @typedef {{
 *   readonly style: import('./board.js').MapStyle | null,
 *   add(o: import('three').Object3D): void,
 *   remove(o: import('three').Object3D): void,
 *   readonly lights: SceneLights,
 *   readonly glowMat: import('three').MeshLambertMaterial,
 *   readonly gateMat: import('three').MeshLambertMaterial,
 *   readonly parts: Map<string, import('three').Mesh>,
 *   partRest(id: string): { x: number, y: number, z: number } | null,
 *   setCue(on: boolean): void,
 *   anchorOf(stopId: string): Anchor | null,
 *   readonly coast: number[][] | null,
 *   playGate(node: GateNode): void,
 *   refit(): void,
 *   readonly cam: ReturnType<typeof import('./camera.js').createCameraRig> }} WorldSceneApi
 *
 * style     the map style under the picture, or null (today's look)
 * add       put an object into the picture (remove takes it out; its geometry and material stay the feature's to dispose)
 * lights    change colours and intensities only (uniforms), never add lights
 * glowMat   the one material of the windows and lamp bulbs: black emissive by day
 * gateMat   the gates' one material: black emissive by day
 * parts     the landmarks' moving parts by `<place>:<name>`; partRest is where one stands when it is still
 * setCue    false hides the gold "where next" gem
 * anchorOf  a place's spot, or null for a place the map does not show
 * coast     the land's outline ([x, z] pairs), or null where there is no coast to draw foam along
 * playGate  a gate swings open at this node and fades (the same one a newly opened place plays)
 * refit     frame the whole map again (after a held tilt changed: a style frames its picture along the tilt)
 * cam       camera.js's rig: zoomT, lookAtPoint, lockTilt, backToCat
 */

export {};
