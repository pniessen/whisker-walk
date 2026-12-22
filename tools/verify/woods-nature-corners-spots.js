// [x, z, view yaw degrees (0 looks north, -z; 90 looks west), look up radians]
export const SPOTS = {
  arrival: [44, 12, 71],
  'path-west': [34, 8.5, 72],
  'path-south': [40, 42, 92],
  'path-north': [46, 0, 2],
  'cat-in-view': [38, 10.5, 71, -0.05],
  'path-back': [31, 7, -78],
  'close-log': [38.5, 9.2, 0, -0.12],
  'close-stump': [35.5, 9.5, 180, -0.1],
  // explicit camera [x, y, z] and look-at [x, y, z]: a cat's-eye close view of each corner
  'near-log': [44, 12, 71, 0, [39.6, 0.55, 9.6], [40.9, 0.35, 7.1]],
  'near-stump': [44, 12, 71, 0, [37.0, 0.55, 13.2], [37.75, 0.3, 11.5]],
  'near-snail': [44, 12, 71, 0, [37.0, 1.15, 12.6], [37.75, 0.62, 11.5]],
  'near-log-end': [44, 12, 71, 0, [43.0, 0.5, 8.0], [41.8, 0.35, 7.0]],
};
