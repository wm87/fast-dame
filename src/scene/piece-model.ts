import {
  ConeGeometry,
  LatheGeometry,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Player } from '../core/types';

/** Radius and height of the outline, from the bottom to the dished top. */
const PROFILE = [
  [0, -0.15],
  [0.48, -0.15],
  [0.532, -0.118],
  [0.55, -0.06],
  [0.55, 0.06],
  [0.532, 0.118],
  [0.48, 0.15],
  [0.415, 0.15],
  [0.365, 0.105],
  [0.195, 0.075],
  [0, 0.068],
] as const;

const CROWN_POINTS = 6;

export const BODY = new LatheGeometry(
  PROFILE.map(([radius, height]) => new Vector2(radius, height)),
  64,
);
export const RING = new TorusGeometry(0.41, 0.024, 10, 64)
  .rotateX(Math.PI / 2)
  .translate(0, 0.147, 0);
export const CORE = new SphereGeometry(0.14, 24, 16).scale(1, 0.45, 1).translate(0, 0.086, 0);

/** Closed outline of the crown's band, which is open at the top. */
const BAND = [
  [0.25, 0.1],
  [0.3, 0.27],
  [0.26, 0.27],
  [0.21, 0.1],
  [0.25, 0.1],
] as const;

/** Crown of a king: an open band with flared spikes that carry small beads. */
export function createCrown(): BufferGeometry {
  const spikes = Array.from({ length: CROWN_POINTS }, (_, index) => {
    const angle = (index / CROWN_POINTS) * Math.PI * 2;
    return [
      new ConeGeometry(0.08, 0.2, 16).rotateZ(-0.35).translate(0.31, 0.34, 0).rotateY(angle),
      new SphereGeometry(0.05, 12, 8).translate(0.35, 0.44, 0).rotateY(angle),
    ];
  }).flat();
  const band = new LatheGeometry(
    BAND.map(([radius, height]) => new Vector2(radius, height)),
    48,
  );
  return mergeGeometries([band, ...spikes]);
}

export function createMaterials(
  player: Player,
): Record<'body' | 'ring' | 'core' | 'crown', Material> {
  const crown = new MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xffa63c,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.5,
  });
  if (player === 'red') {
    return {
      body: new MeshPhysicalMaterial({
        color: 0xb01222,
        emissive: 0x5a0410,
        emissiveIntensity: 0.35,
        roughness: 0.16,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
      }),
      ring: new MeshStandardMaterial({ color: 0xe0a94f, roughness: 0.2, metalness: 1 }),
      core: new MeshStandardMaterial({ color: 0xe8b35a, roughness: 0.15, metalness: 1 }),
      crown,
    };
  }
  return {
    body: new MeshPhysicalMaterial({
      color: 0x12161c,
      roughness: 0.1,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    ring: new MeshStandardMaterial({
      color: 0x2c86b4,
      emissive: 0x1c9ee0,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.9,
    }),
    core: new MeshStandardMaterial({
      color: 0x04222f,
      emissive: 0x22b4ff,
      emissiveIntensity: 2.2,
      roughness: 0.3,
    }),
    crown,
  };
}
