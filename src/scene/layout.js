// Scene facts shared by the Blender scripts, the camera path and the tests. Metres, Y up.
// The origin is where the ring ends up: the centre of the wordmark's O.
export const FOV = 35;
export const RING_DIAMETER = 2;
export const GROUND_Y = -12;
// Where the crane's mast stands. Also in assets-src/build_crane.py.
export const MAST_X = -6.2;
// The container lies along Z on the ground, behind the wordmark plane.
export const CONTAINER = {
  centre: [0, GROUND_Y + 1.3, -26],
  size: [2.44, 2.6, 12.2],
};
// The top of the jib's truss: the highest thing the hero has to show.
export const JIB_TOP_Y = 5.1;
