import { ExtrudeGeometry, type BufferGeometry, type Path, type Shape } from 'three';

export type Rectangle = readonly [left: number, right: number, bottom: number, top: number];

/** Draws a rectangle with rounded corners, optionally enlarged on all sides. */
export function trace<T extends Path>(path: T, rectangle: Rectangle, radius: number, grow = 0): T {
  const [left, right, bottom, top] = [
    rectangle[0] - grow,
    rectangle[1] + grow,
    rectangle[2] - grow,
    rectangle[3] + grow,
  ];
  path.moveTo(left + radius, bottom);
  path.lineTo(right - radius, bottom);
  path.quadraticCurveTo(right, bottom, right, bottom + radius);
  path.lineTo(right, top - radius);
  path.quadraticCurveTo(right, top, right - radius, top);
  path.lineTo(left + radius, top);
  path.quadraticCurveTo(left, top, left, top - radius);
  path.lineTo(left, bottom + radius);
  path.quadraticCurveTo(left, bottom, left + radius, bottom);
  return path;
}

/** Extrudes a shape upwards and places its lower side at `bottom`. */
export function extrude(shape: Shape, height: number, bottom: number, bevel = 0): BufferGeometry {
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bottom + bevel, 0);
  return geometry;
}
