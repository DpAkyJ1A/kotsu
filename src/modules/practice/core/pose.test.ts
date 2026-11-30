import { describe, expect, test } from 'vitest';

import type { DeckSlot, Flight } from './deck-slots';
import { cssOf, flightPoseOf, poseOf, type Scene } from './pose';
import { AT_REST, type Drag, leanOf } from './swipe';
import { deckCard } from './testing';

const TOP: DeckSlot = { role: 'top', card: deckCard(0) };
const NEXT: DeckSlot = { role: 'next', card: deckCard(1) };
const BLANK: DeckSlot = { role: 'blank', card: deckCard(2) };
const STILL: Scene = {
  drag: null,
  lean: null,
  flights: [],
  returning: null,
  isReduced: false,
};
const HALF_RIGHT: Drag = {
  x: 60,
  y: 10,
  size: { width: 400, height: 500 },
  grabbedRight: true,
};

function flight(result: Flight['result'], from = AT_REST): Flight {
  return { position: 0, result, from };
}

function dragged(drag: Drag, isReduced = false): Scene {
  return { ...STILL, drag, lean: leanOf(drag), isReduced };
}

describe('poseOf', () => {
  test('at rest the next card peeks a step lower and narrower and shaded, the third two steps down and faded', () => {
    expect(poseOf(TOP, STILL)).toEqual({
      x: '0px',
      y: '0rem',
      rotate: 0,
      scaleX: 1,
      opacity: 1,
      shade: 0,
    });
    expect(poseOf(NEXT, STILL)).toEqual({
      x: '0px',
      y: '0.75rem',
      rotate: 0,
      scaleX: 0.94,
      opacity: 1,
      shade: 1,
    });
    expect(poseOf(BLANK, STILL)).toMatchObject({
      y: '1.5rem',
      scaleX: 0.88,
      opacity: 0.6,
    });
  });

  test('the dragged card follows the pointer, tilted, while the cards behind rise and lean a quarter as much', () => {
    const scene = dragged(HALF_RIGHT);

    expect(poseOf(TOP, scene)).toMatchObject({
      x: '60px',
      y: '10px',
      rotate: 4,
    });
    expect(poseOf(NEXT, scene)).toEqual({
      x: '0px',
      y: '0.375rem',
      rotate: 1,
      scaleX: 0.97,
      opacity: 1,
      shade: 0.5,
    });
    expect(poseOf(BLANK, scene)).toMatchObject({
      y: '1.125rem',
      rotate: 0.5,
      scaleX: 0.91,
      opacity: 0.8,
    });
  });

  test('with reduced motion the dragged card follows without a tilt and the cards behind stay put', () => {
    const scene = dragged(HALF_RIGHT, true);

    expect(poseOf(TOP, scene)).toMatchObject({ x: '60px', rotate: 0 });
    expect(poseOf(NEXT, scene)).toEqual(poseOf(NEXT, STILL));
  });

  test('while a card flies off, the stack behind leans its way by a third of the flight’s tilt, shared out', () => {
    const scene = { ...STILL, flights: [flight('got_it')] };

    expect(poseOf(TOP, scene).rotate).toBe(2);
    expect(poseOf(NEXT, scene).rotate).toBe(2);
    expect(poseOf(BLANK, scene).rotate).toBe(1);
  });

  test('a card called back starts where it flew to, then slides back to rest', () => {
    const returning = flight('review');

    expect(poseOf(TOP, { ...STILL, returning })).toEqual(
      flightPoseOf(returning, false),
    );
    expect(
      poseOf(TOP, { ...STILL, returning: { ...returning, position: 5 } }),
    ).toEqual(poseOf(TOP, STILL));
  });

  test('a card in the air takes its flight’s pose', () => {
    const slot: DeckSlot = {
      role: 'flying',
      card: deckCard(0, 'review'),
      flight: flight('review'),
    };

    expect(poseOf(slot, STILL)).toEqual(flightPoseOf(flight('review'), false));
  });
});

describe('flightPoseOf', () => {
  test('flies a card off the way it was decided, from where it was let go, fading out', () => {
    const letGo = { x: 120, y: -10, rotate: 9 };

    expect(flightPoseOf(flight('got_it', letGo), false)).toEqual({
      x: '150%',
      y: '-10px',
      rotate: 24,
      scaleX: 1,
      opacity: 0,
      shade: 0,
    });
    expect(flightPoseOf(flight('review', letGo), false)).toMatchObject({
      x: '-150%',
      y: '-10px',
      rotate: -24,
    });
  });

  test('a skipped card flies up, tilted the way it leaned, or right when sent by a key', () => {
    const letGo = { x: -5, y: -110, rotate: -3 };

    expect(flightPoseOf(flight('skip', letGo), false)).toMatchObject({
      x: '-5px',
      y: '-150%',
      rotate: -6,
    });
    expect(flightPoseOf(flight('skip'), false).rotate).toBe(6);
  });

  test('with reduced motion a decided card fades where it was let go', () => {
    const letGo = { x: 120, y: -10, rotate: 9 };

    expect(flightPoseOf(flight('got_it', letGo), true)).toEqual({
      x: '120px',
      y: '-10px',
      rotate: 0,
      scaleX: 1,
      opacity: 0,
      shade: 0,
    });
  });
});

describe('cssOf', () => {
  test('writes a pose as the separate translate, rotate and scale properties', () => {
    expect(
      cssOf({
        x: '150%',
        y: '-10px',
        rotate: 24,
        scaleX: 0.94,
        opacity: 0,
        shade: 1,
      }),
    ).toEqual({
      translate: '150% -10px',
      rotate: '24deg',
      scale: '0.94 1',
      opacity: 0,
    });
  });
});
