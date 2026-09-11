import { describe, expect, it } from "vitest";
import {
  ACTIONS,
  advanceBreath,
  BREATH_CYCLES,
  freshBreath,
  nextBreathPhase,
  READY_COUNT,
  SITUATIONS,
} from "./relief";

const BOX = { inhale: 4, hold: 4, exhale: 4 };
const EVEN = { inhale: 2, hold: 0, exhale: 2 };

/** Run the timer forward one second at a time. */
function tick(times: number, pattern: typeof BOX) {
  let state = freshBreath();
  for (let i = 0; i < times; i++) state = advanceBreath(state, pattern);
  return state;
}

describe("quick relief", () => {
  it("offers at least one exercise for every feeling", () => {
    for (const situation of SITUATIONS) {
      expect(ACTIONS[situation.id].length).toBeGreaterThan(0);
    }
  });

  it("gives every exercise exactly one way to run", () => {
    for (const situation of SITUATIONS) {
      for (const action of ACTIONS[situation.id]) {
        const ways = [action.breathPattern, action.steps, action.journalPrompts].filter(Boolean);
        expect(ways).toHaveLength(1);
      }
    }
  });
});

describe("breathing timer", () => {
  it("skips the hold phase when the pattern has none", () => {
    expect(nextBreathPhase("inhale", BOX)).toBe("hold");
    expect(nextBreathPhase("inhale", EVEN)).toBe("exhale");
    expect(nextBreathPhase("exhale", BOX)).toBe("inhale");
  });

  it("counts down the lead-in before the first inhale", () => {
    expect(tick(1, BOX)).toMatchObject({ phase: "ready", remaining: READY_COUNT - 1 });
    expect(tick(READY_COUNT, BOX)).toMatchObject({ phase: "inhale", remaining: BOX.inhale });
  });

  it("moves through inhale, hold, and exhale in order", () => {
    expect(tick(READY_COUNT + BOX.inhale, BOX)).toMatchObject({
      phase: "hold",
      remaining: BOX.hold,
    });
    expect(tick(READY_COUNT + BOX.inhale + BOX.hold, BOX)).toMatchObject({
      phase: "exhale",
      remaining: BOX.exhale,
    });
  });

  it("counts a cycle on each exhale and stops after the last one", () => {
    const cycle = BOX.inhale + BOX.hold + BOX.exhale;
    expect(tick(READY_COUNT + cycle, BOX)).toMatchObject({
      cycle: 1,
      phase: "inhale",
      done: false,
    });

    const finished = tick(READY_COUNT + cycle * BREATH_CYCLES, BOX);
    expect(finished).toMatchObject({ cycle: BREATH_CYCLES, done: true });
    expect(advanceBreath(finished, BOX)).toBe(finished);
  });
});
