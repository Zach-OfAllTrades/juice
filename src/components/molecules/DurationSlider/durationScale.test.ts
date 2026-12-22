import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STEPS,
  formatMinutes,
  minutesToPosition,
  positionToMinutes,
  snapMinutes,
  speakMinutes,
  stepMinutes,
} from './durationScale';

describe('durationScale', () => {
  it('gives the first hour about 40% of an eased 12h track', () => {
    expect(minutesToPosition(60, 720, 'eased')).toBeCloseTo(0.4, 3);
    expect(minutesToPosition(0, 720, 'eased')).toBe(0);
    expect(minutesToPosition(720, 720, 'eased')).toBeCloseTo(1, 6);
  });

  it('is linear when asked, or when the range is short enough already', () => {
    expect(minutesToPosition(60, 720, 'linear')).toBeCloseTo(60 / 720);
    expect(minutesToPosition(30, 120, 'eased')).toBeCloseTo(0.25);
  });

  it('round-trips minutes through a position', () => {
    for (const m of [0, 5, 25, 60, 135, 480, 720]) {
      expect(positionToMinutes(minutesToPosition(m, 720, 'eased'), 720, 'eased')).toBeCloseTo(m, 6);
    }
  });

  it('snaps to the step of the tier a value falls in', () => {
    expect(snapMinutes(23, 720, DEFAULT_STEPS)).toBe(25);
    expect(snapMinutes(98, 720, DEFAULT_STEPS)).toBe(105);
    expect(snapMinutes(500, 720, DEFAULT_STEPS)).toBe(510);
    expect(snapMinutes(900, 720, DEFAULT_STEPS)).toBe(720);
  });

  it('steps across tier boundaries using the finer step on the way down', () => {
    expect(stepMinutes(55, 1, 720, DEFAULT_STEPS)).toBe(60);
    expect(stepMinutes(60, 1, 720, DEFAULT_STEPS)).toBe(75);
    expect(stepMinutes(60, -1, 720, DEFAULT_STEPS)).toBe(55);
    expect(stepMinutes(0, -1, 720, DEFAULT_STEPS)).toBe(0);
    expect(stepMinutes(720, 1, 720, DEFAULT_STEPS)).toBe(720);
  });

  it('formats and speaks durations', () => {
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(90)).toBe('1h 30m');
    expect(formatMinutes(120)).toBe('2h');
    expect(speakMinutes(90)).toBe('1 hour 30 minutes');
    expect(speakMinutes(1)).toBe('1 minute');
    expect(speakMinutes(0)).toBe('0 minutes');
  });
});
