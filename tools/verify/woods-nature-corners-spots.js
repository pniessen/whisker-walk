// [x, z, view yaw degrees (0 looks north, -z; 90 looks west), look up radians]
// Round two: the log stands at (41, 6.76) and the stump at (37.63, 12), about 2.9 and 3.0 m from the path's centre line.
export const SPOTS = {
  arrival: [44, 12, 71],
  'path-west': [34, 8.5, 72],
  'path-south': [40, 42, 92],
  'path-north': [46, 0, 2],
  'cat-in-view': [38, 10.5, 71, -0.05],
  'path-back': [31, 7, -78],
  'close-log': [40.6, 9.3, 0, -0.12],
  'close-stump': [37.6, 9.4, 180, -0.1],
  // explicit camera [x, y, z] and look-at [x, y, z]: a cat's-eye close view of each corner
  'near-log': [44, 12, 71, 0, [40.2, 0.55, 9.7], [41.0, 0.4, 6.8]],
  'near-stump': [44, 12, 71, 0, [36.6, 0.55, 9.8], [37.63, 0.4, 12]],
  'near-toadstool': [44, 12, 71, 0, [37.0, 0.7, 10.6], [37.5, 0.3, 12]],
  'near-log-end': [44, 12, 71, 0, [43.5, 0.5, 8.9], [42.8, 0.4, 6.9]],
};
