// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeGame } from '../helpers';
import { element, labelOf, press, setUpPage, square, startApp } from './page';

beforeEach(setUpPage);

describe('App', () => {
  it('shows the initial position', () => {
    startApp();
    expect(document.querySelectorAll('.cell .piece')).toHaveLength(24);
    expect(document.querySelectorAll('.tray .piece')).toHaveLength(0);
    expect(labelOf('c3')).toBe('c3: roter Stein, ziehbar');
    expect(square('b2').getAttribute('aria-disabled')).toBe('true');
    expect(element('#red-pieces').textContent).toBe('12');
    expect(element('#clock').textContent).toBe('');
    expect(element('#new-game')).toHaveProperty('disabled', true);
  });

  it('captures several pieces by clicking', () => {
    startApp(makeGame({ red: 'a1 c3', black: 'd4 f6 h8' }));
    expect(element('#status').textContent).toBe('Rot: Schlagzwang! Wähle einen Stein.');
    square('a1').click();
    expect(document.querySelector('.is-selected')).toBeNull();

    square('c3').click();
    expect(labelOf('d4')).toContain('kann geschlagen werden');
    square('e5').click();
    expect(element('#status').textContent).toBe('Rot: Schlage weiter!');
    expect(square('e5').classList).toContain('is-selected');
    square('g7').click();
    expect(element('#log').lastElementChild?.textContent).toBe('Rot: c3xe5xg7');
    expect(element('#black-pieces').textContent).toBe('1');
    expect(document.querySelectorAll('#red-tray .piece')).toHaveLength(11);
  });

  it('selects a piece, releases it and moves it', () => {
    startApp();
    square('c3').click();
    expect(square('d4').classList).toContain('is-target');
    press('Escape');
    expect(document.querySelector('.is-selected, .is-target')).toBeNull();

    square('c3').click();
    square('d4').click();
    expect(labelOf('d4')).toBe('d4: roter Stein');
    expect(document.querySelectorAll('.is-trail')).toHaveLength(2);
    expect(element('#log').textContent).toBe('Rot: c3-d4');
  });

  it('crowns a man on the last row', () => {
    startApp(makeGame({ red: 'c7', black: 'h6' }));
    square('c7').click();
    square('d8').click();
    expect(labelOf('d8')).toBe('d8: rote Dame');
    expect(element('#red-kings').textContent).toBe('1');
  });

  it('takes back and repeats turns with the keyboard', () => {
    startApp();
    square('c3').click();
    square('d4').click();
    press('u');
    expect(labelOf('d4')).toContain('leer');
    press('r');
    expect(labelOf('d4')).toContain('roter Stein');
    press('z', { ctrlKey: true });
    expect(labelOf('d4')).toContain('leer');
    press('y', { ctrlKey: true });
    expect(labelOf('d4')).toContain('roter Stein');
  });

  it('counts down and passes the turn when the time is up', () => {
    startApp();
    square('c3').click();
    square('d4').click();
    expect(element('#clock').textContent).toBe('0:30');
    vi.advanceTimersByTime(21_000);
    expect(element('#clock').textContent).toBe('0:09');
    expect(element('#clock').classList).toContain('is-urgent');
    vi.advanceTimersByTime(9000);
    expect(element('#status').textContent).toBe('Zeit abgelaufen. Rot: Wähle einen Stein.');
    expect(element('#log').lastElementChild?.textContent).toBe('Schwarz: Zeit abgelaufen');
  });

  it('stops the clock while a dialog is open', () => {
    startApp();
    square('c3').click();
    square('d4').click();
    element('#rules').click();
    vi.advanceTimersByTime(60_000);
    expect(element('#clock').textContent).toBe('0:30');

    const dialog = element('#rules-dialog');
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new Event('close'));
    vi.advanceTimersByTime(1000);
    expect(element('#clock').textContent).toBe('0:29');
  });

  it('announces the winner', () => {
    startApp(makeGame({ red: 'c3', black: 'd4' }));
    for (const name of ['c3', 'e5']) square(name).click();
    expect(element('#result-title').textContent).toBe('Rot hat gewonnen!');
    expect(element('#result-text').textContent).toBe('Schwarz hat keine Steine mehr.');
    expect(element('#red-score').textContent).toBe('1');
  });
});
