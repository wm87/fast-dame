import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { gridPosition, SIZE, SQUARE_COUNT, squareAt } from '../core/board';
import { centreOf, FIELD_SIZE, FRAME_TOP, SPACING, TILE_TOP, TRAY_X } from './layout';
import { extrude, trace, type Rectangle } from './shapes';
import { createLabelTexture, createStoneTexture } from './textures';

/** Surface that can light up from within. */
export type Glow = MeshStandardMaterial;

export interface BoardModel {
  readonly group: Group;
  /** One surface for each dark square. */
  readonly squares: readonly Glow[];
}

const OUTLINE: Rectangle = [-8.6, 8.6, -6.85, 6.85];
const OPENINGS: readonly Rectangle[] = [
  [-FIELD_SIZE, FIELD_SIZE, -FIELD_SIZE, FIELD_SIZE],
  [-TRAY_X - 0.6, -TRAY_X + 0.6, -FIELD_SIZE, FIELD_SIZE],
  [TRAY_X - 0.6, TRAY_X + 0.6, -FIELD_SIZE, FIELD_SIZE],
];
/** Width of the gold lines between the squares. */
const GAP = 0.035;
const LABEL_DISTANCE = 6.4;

function addBody(group: Group): void {
  const obsidian = new MeshPhysicalMaterial({
    color: 0x0a0d11,
    roughness: 0.16,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const gold = new MeshStandardMaterial({ color: 0xd9a55a, roughness: 0.24, metalness: 1 });

  const frame = trace(new Shape(), OUTLINE, 0.7);
  frame.holes.push(...OPENINGS.map((opening) => trace(new Path(), opening, 0.12)));
  const body = new Mesh(extrude(frame, 1.2, FRAME_TOP - 1.2, 0.05), obsidian);

  const floor = new Mesh(new BoxGeometry(16.8, 0.4, 13.3), obsidian);
  floor.position.y = -0.2;
  // Shines through the gaps between the squares.
  const inlay = new Mesh(new BoxGeometry(FIELD_SIZE * 2, 0.04, FIELD_SIZE * 2), gold);
  inlay.position.y = 0.02;

  const band = new Mesh(extrude(trace(new Shape(), OUTLINE, 0.7, 0.075), 0.05, -0.12), gold);
  for (const mesh of [body, floor, inlay, band]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  for (const opening of OPENINGS) {
    const line = trace(new Shape(), opening, 0.12, 0.13);
    line.holes.push(trace(new Path(), opening, 0.12, 0.09));
    group.add(new Mesh(extrude(line, 0.012, FRAME_TOP), gold));
  }
}

function addLabel(group: Group, text: string, x: number, z: number): void {
  const material = new MeshBasicMaterial({
    map: createLabelTexture(text),
    color: 0xd9b47a,
    transparent: true,
    depthWrite: false,
  });
  const label = new Mesh(new PlaneGeometry(0.46, 0.46), material);
  label.rotation.x = -Math.PI / 2;
  label.position.set(x, FRAME_TOP + 0.015, z);
  group.add(label);
}

/** Tile that shows its own part of a texture covering the whole board. */
function createTile(column: number, row: number): BufferGeometry {
  const tile = new BoxGeometry(SPACING - GAP, TILE_TOP, SPACING - GAP);
  const uv = tile.getAttribute('uv');
  for (let index = 0; index < uv.count; index++) {
    const u = (column + uv.getX(index)) / SIZE;
    const v = (SIZE - 1 - row + uv.getY(index)) / SIZE;
    uv.setXY(index, u, v);
  }
  return tile.translate(centreOf(column), TILE_TOP / 2, centreOf(row));
}

function addLightSquares(group: Group): void {
  const tiles = Array.from({ length: SIZE * SIZE }, (_, index) => index)
    .map((index) => [index % SIZE, Math.floor(index / SIZE)] as const)
    .filter(([column, row]) => squareAt(column, row) === null)
    .map(([column, row]) => createTile(column, row));
  const marble = new MeshPhysicalMaterial({
    map: createStoneTexture({
      base: '#8b9ba3',
      clouds: ['rgb(205 220 226 / 24%)', 'rgb(60 78 90 / 24%)'],
      veins: ['rgb(40 56 66 / 30%)', 'rgb(214 160 84 / 45%)'],
    }),
    roughness: 0.34,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
  });
  const mesh = new Mesh(mergeGeometries(tiles), marble);
  mesh.receiveShadow = true;
  group.add(mesh);
}

function addDarkSquares(group: Group): Glow[] {
  const map = createStoneTexture({
    base: '#18222b',
    clouds: ['rgb(48 70 84 / 20%)', 'rgb(4 7 10 / 28%)'],
    veins: ['rgb(122 160 178 / 22%)', 'rgb(226 176 98 / 38%)'],
  });
  return Array.from({ length: SQUARE_COUNT }, (_, square) => {
    const material = new MeshPhysicalMaterial({
      map,
      emissiveIntensity: 0,
      roughness: 0.38,
      clearcoat: 0.5,
      clearcoatRoughness: 0.2,
    });
    const mesh = new Mesh(createTile(...gridPosition(square)), material);
    mesh.receiveShadow = true;
    group.add(mesh);
    return material;
  });
}

export function createBoardModel(): BoardModel {
  const group = new Group();
  addBody(group);
  addLightSquares(group);
  [...'abcdefgh'].forEach((letter, index) => {
    addLabel(group, letter, centreOf(index), LABEL_DISTANCE);
    addLabel(group, String(SIZE - index), -LABEL_DISTANCE, centreOf(index));
  });
  return { group, squares: addDarkSquares(group) };
}
