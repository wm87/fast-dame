import { AdditiveBlending, Color, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { BoardViewState } from '../ui/board-view';
import type { BoardModel } from './board-model';
import { PIECE_HEIGHT, PIECE_RADIUS, squareCentre, TILE_TOP } from './layout';

const HALO = new RingGeometry(PIECE_RADIUS + 0.02, PIECE_RADIUS + 0.1, 64).rotateX(-Math.PI / 2);
const TARGET_COLOR = new Color(0xff9a3c);
const TRAIL_COLOR = new Color(0x2b9fd6);

function createHaloMaterial(color: number, brightness: number): MeshBasicMaterial {
  const material = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  material.color.set(color).multiplyScalar(brightness);
  return material;
}

/** Shows movable pieces, possible targets, threatened pieces and the last turn. */
export class Highlights {
  readonly group = new Group();
  readonly #model: BoardModel;
  readonly #sourceMaterial = createHaloMaterial(0xffb75e, 1.3);
  readonly #targetMaterial = createHaloMaterial(0xffd08a, 2);
  readonly #threatMaterial = createHaloMaterial(0xff4a1c, 2.6);
  readonly #hover = new Mesh(HALO, createHaloMaterial(0xe8f6ff, 2.4));
  readonly #halos: Mesh[] = [];
  #state: BoardViewState | null = null;
  #hovered: number | null = null;

  constructor(model: BoardModel) {
    this.#model = model;
    this.#hover.visible = false;
    this.#hover.scale.setScalar(1.06);
    this.group.add(this.#hover);
  }

  update(state: BoardViewState): void {
    this.#state = state;
    let used = 0;
    const show = (squares: Iterable<number>, material: MeshBasicMaterial): void => {
      for (const square of squares) {
        let halo = this.#halos[used];
        if (!halo) {
          halo = new Mesh(HALO, material);
          this.#halos.push(halo);
          this.group.add(halo);
        }
        used += 1;
        halo.material = material;
        halo.visible = square !== state.selected;
        this.#moveTo(halo, state, square);
      }
    };

    show(state.sources, this.#sourceMaterial);
    show(state.threats, this.#threatMaterial);
    show(state.targets, this.#targetMaterial);
    for (const halo of this.#halos.slice(used)) halo.visible = false;
    this.hover(this.#hovered);
  }

  /** Marks a square and returns whether it can be chosen. */
  hover(square: number | null): boolean {
    this.#hovered = square;
    this.#hover.visible = false;
    const state = this.#state;
    if (!state || square === null) return false;
    if (!state.sources.has(square) && !state.targets.has(square)) return false;
    this.#moveTo(this.#hover, state, square);
    this.#hover.visible = true;
    return true;
  }

  advance(seconds: number, delta: number): void {
    const pulse = 0.5 + 0.5 * Math.sin(seconds * 3.2);
    this.#sourceMaterial.opacity = 0.35 + 0.35 * pulse;
    this.#targetMaterial.opacity = 0.55 + 0.45 * pulse;
    this.#threatMaterial.opacity = 0.6 + 0.4 * pulse;

    const state = this.#state;
    this.#model.squares.forEach((glow, square) => {
      let goal = 0;
      if (state?.targets.has(square)) {
        glow.emissive.copy(TARGET_COLOR);
        goal = 0.22 + 0.16 * pulse;
      } else if (state?.trail.has(square)) {
        glow.emissive.copy(TRAIL_COLOR);
        goal = 0.16;
      }
      glow.emissiveIntensity += (goal - glow.emissiveIntensity) * Math.min(1, delta * 9);
    });
  }

  /** Lays a halo on the piece on a square, or on the square if it is empty. */
  #moveTo(halo: Mesh, { board }: BoardViewState, square: number): void {
    const [x, z] = squareCentre(square);
    halo.position.set(x, TILE_TOP + 0.015 + (board[square] ? PIECE_HEIGHT : 0), z);
  }
}
