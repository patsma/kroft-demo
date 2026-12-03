// Scene facts shared by the Blender scripts, the camera path and the tests. Metres, Y up.
// The origin is where the ring ends up: the centre of the wordmark's O.
export const FOV = 35;
export const RING_DIAMETER = 2;
export const GROUND_Y = -12;
// The container lies along Z on the ground, behind the wordmark plane.
export const CONTAINER = {
  centre: [0, GROUND_Y + 1.3, -26],
  size: [2.44, 2.6, 12.2],
};
