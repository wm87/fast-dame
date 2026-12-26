import { Euler, Group, Mesh, Quaternion, Vector3 } from 'three';
import { createInitialBoard, SQUARE_COUNT } from '../core/board';
import type { Player } from '../core/types';
import type { BoardViewState } from '../ui/board-view';
import { easeInOut, easeOut, type Animator, type Cancel } from './animator';
import { placesOf, poseOf, reassign } from './layout';
import { BODY, CORE, createCrown, createMaterials, RING } from './piece-model';
import type { Sparks } from './sparks';

interface Figure {
  readonly object: Group;
  readonly crown: Mesh;
  /** Square or slot in the tray, see `poseOf`. */
  place: number;
  isLifted: boolean;
  isKing: boolean;
  cancel: Cancel;
}

const FLIGHT = 0.6;
/** Time after which a captured piece is hit by the one jumping over it. */
const HIT = 0.25;
/** Taking back a turn moves only a few pieces per player, dealing moves more. */
const MAX_PLAYED = 3;
const FLAT = new Quaternion();
const UPRIGHT = new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0));

/** All 24 pieces. They fly to their new places whenever the board changes. */
export class Pieces {
  readonly group = new Group();
  readonly #animator: Animator;
  readonly #sparks: Sparks | null;
  readonly #figures: Readonly<Record<Player, readonly Figure[]>>;

  constructor(animator: Animator, sparks: Sparks | null) {
    this.#animator = animator;
    this.#sparks = sparks;
    this.#figures = { red: this.#createFigures('red'), black: this.#createFigures('black') };
  }

  update(state: BoardViewState): void {
    for (const player of ['red', 'black'] as const) this.#updatePlayer(player, state);
  }

  #createFigures(player: Player): Figure[] {
    const materials = createMaterials(player);
    const crownGeometry = createCrown();
    return placesOf(createInitialBoard(), player).map((place) => {
      const object = new Group();
      const body = new Mesh(BODY, materials.body);
      const crown = new Mesh(crownGeometry, materials.crown);
      for (const mesh of [body, crown]) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
      crown.visible = false;
      object.add(body, new Mesh(RING, materials.ring), new Mesh(CORE, materials.core), crown);

      const { x, y, z } = poseOf(player, place);
      object.position.set(x, y, z);
      this.group.add(object);
      return { object, crown, place, isLifted: false, isKing: false, cancel: () => undefined };
    });
  }

  #updatePlayer(player: Player, { board, selected }: BoardViewState): void {
    const figures = this.#figures[player];
    const places = reassign(
      figures.map((figure) => figure.place),
      player,
      board,
    );
    const moved = figures.filter((figure, index) => figure.place !== places[index]).length;
    const isDealing = moved > MAX_PLAYED;
    let dealt = 0;

    figures.forEach((figure, index) => {
      const place = places[index] ?? figure.place;
      const hasMoved = place !== figure.place;
      const isLifted = place === selected;
      if (hasMoved || isLifted !== figure.isLifted) {
        const isCaptured = hasMoved && place >= SQUARE_COUNT && !isDealing;
        if (isCaptured) this.#burst(figure, HIT, 90, 0xff7a2a);
        figure.place = place;
        figure.isLifted = isLifted;
        const delay = hasMoved && isDealing ? dealt++ * 0.04 : 0;
        this.#fly(player, figure, hasMoved, isCaptured ? HIT : delay);
      }
      this.#crown(figure, board[place]?.isKing === true);
    });
  }

  #burst(figure: Figure, delay: number, amount: number, color: number): void {
    this.#animator.after(delay, () => {
      this.#sparks?.burst(figure.object.position, amount, 5, color);
    });
  }

  #fly(player: Player, figure: Figure, hasMoved: boolean, delay: number): void {
    const { object, place, isLifted } = figure;
    const pose = poseOf(player, place);
    const from = object.position.clone();
    const to = new Vector3(pose.x, pose.y + (isLifted ? 0.45 : 0), pose.z);
    const fromRotation = object.quaternion.clone();
    const toRotation = pose.upright ? UPRIGHT : FLAT;
    // Long enough to clear a crowned piece when jumping over it.
    const arc = hasMoved ? 0.15 + from.distanceTo(to) * 0.25 : 0;

    figure.cancel();
    figure.cancel = this.#animator.run(
      hasMoved ? FLIGHT : 0.2,
      (progress) => {
        const eased = easeInOut(progress);
        object.position.lerpVectors(from, to, eased);
        object.position.y += arc * 4 * eased * (1 - eased);
        object.quaternion.slerpQuaternions(fromRotation, toRotation, eased);
      },
      delay,
    );
  }

  /** Puts on the crown after landing, or takes it off at once. */
  #crown(figure: Figure, isKing: boolean): void {
    if (isKing === figure.isKing) return;
    figure.isKing = isKing;
    figure.crown.visible = false;
    if (!isKing) return;
    this.#burst(figure, FLIGHT, 70, 0xffc45a);
    this.#animator.run(
      0.4,
      (progress) => {
        // The turn may have been taken back in the meantime.
        figure.crown.visible = figure.isKing;
        figure.crown.scale.setScalar(Math.max(0.01, easeOut(progress)));
      },
      FLIGHT,
    );
  }
}
