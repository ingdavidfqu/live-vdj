export function createBeatDetector() {
  let average = 0.15;
  let previous = 0;
  let lastHit = -1;
  let envelope = 0;

  return {
    get envelope() {
      return envelope;
    },
    update(bass, time) {
      average = average * 0.96 + bass * 0.04;
      const threshold = Math.max(0.16, average * 1.3 + 0.05);
      const rising = bass > previous + 0.035;
      const cooled = lastHit < 0 || time - lastHit > 0.18;
      let hit = false;
      if (bass > threshold && rising && cooled) {
        hit = true;
        lastHit = time;
        envelope = 1;
      } else {
        envelope *= 0.88;
      }
      previous = bass;
      return hit;
    },
  };
}
