import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { BoardViewState } from '../ui/board-view';
import type { Stage } from '../ui/stage';
import { Animator } from './animator';
import { createBoardModel } from './board-model';
import { createEnvironment } from './environment';
import { Highlights } from './highlights';
import { squareNear } from './layout';
import { Pieces } from './pieces';
import { Sparks } from './sparks';
import { View } from './view';

const MAX_DELTA = 0.1;
/** Pointer movement in pixels from which a click counts as a camera drag. */
const DRAG_DISTANCE = 6;
const PICK_PLANE = new Plane(new Vector3(0, 1, 0), -0.25);

/** The game as a 3D scene. */
export class SceneStage implements Stage {
  readonly #isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly #animator = new Animator(this.#isCalm);
  readonly #view: View;
  readonly #sparks = new Sparks();
  readonly #pieces = new Pieces(this.#animator, this.#isCalm ? null : this.#sparks);
  readonly #highlights: Highlights;
  readonly #advanceEnvironment: (seconds: number) => void;
  #listener: (square: number) => void = () => undefined;
  #seconds = 0;
  #lastTime: number | null = null;

  constructor(container: HTMLElement, area: HTMLElement) {
    this.#view = new View(container, area, this.#animator);
    const { scene, renderer, camera } = this.#view;
    const model = createBoardModel();
    this.#highlights = new Highlights(model);
    this.#advanceEnvironment = createEnvironment(scene, renderer, camera);
    scene.add(model.group, this.#pieces.group, this.#highlights.group, this.#sparks.object);
    this.#bindPointer(renderer.domElement);
    renderer.setAnimationLoop((time) => {
      this.#frame(time);
    });
    this.#view.playIntro();
  }

  onChoose(listener: (square: number) => void): void {
    this.#listener = listener;
  }

  render(state: BoardViewState): void {
    this.#pieces.update(state);
    this.#highlights.update(state);
  }

  focus(square: number | null): void {
    this.#highlights.hover(square);
  }

  returnHome(): void {
    this.#view.returnHome();
  }

  celebrate(): void {
    if (this.#isCalm) return;
    this.#view.controls.autoRotate = true;
    for (let index = 0; index < 14; index++) {
      const origin = new Vector3((Math.random() - 0.5) * 13, 0.6, (Math.random() - 0.5) * 11);
      const color = index % 2 ? 0xffb14a : 0x63ffd0;
      this.#animator.after(index * 0.22, () => {
        this.#sparks.burst(origin, 60, 9, color);
      });
    }
  }

  #frame(time: number): void {
    const delta = Math.min((time - (this.#lastTime ?? time)) / 1000, MAX_DELTA);
    this.#lastTime = time;
    this.#seconds += delta;
    this.#animator.advance(delta);
    this.#sparks.advance(delta);
    this.#highlights.advance(this.#isCalm ? 0 : this.#seconds, delta);
    this.#advanceEnvironment(this.#isCalm ? 0 : this.#seconds);
    this.#view.render(delta);
  }

  #bindPointer(canvas: HTMLCanvasElement): void {
    const raycaster = new Raycaster();
    const pointer = new Vector2();
    const hit = new Vector3();
    const press = new Vector2();
    let pressed: number | null = null;

    const pick = (event: PointerEvent): number | null => {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      pointer.set(
        ((event.clientX - left) / width) * 2 - 1,
        1 - ((event.clientY - top) / height) * 2,
      );
      raycaster.setFromCamera(pointer, this.#view.camera);
      return raycaster.ray.intersectPlane(PICK_PLANE, hit) ? squareNear(hit.x, hit.z) : null;
    };

    // Captured to pick before the press ends a camera flight and moves the view.
    canvas.addEventListener(
      'pointerdown',
      (event) => {
        press.set(event.clientX, event.clientY);
        pressed = pick(event);
      },
      { capture: true },
    );
    canvas.addEventListener('pointerup', (event) => {
      const distance = Math.hypot(event.clientX - press.x, event.clientY - press.y);
      if (event.button === 0 && distance < DRAG_DISTANCE && pressed !== null) {
        this.#listener(pressed);
      }
    });
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      canvas.style.cursor = this.#highlights.hover(pick(event)) ? 'pointer' : 'grab';
    });
    canvas.addEventListener('pointerleave', () => {
      this.#highlights.hover(null);
    });
  }
}
