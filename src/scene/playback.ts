/** Use a monotonic wall clock. Time spent paused or hidden is excluded. */
export class PlaybackClock {
  private origin = 0;
  private start = 0;

  reset(time: number, now: number) {
    this.origin = time;
    this.start = now;
  }

  sample(now: number, duration: number, loop: boolean, rate = 1) {
    const elapsed = Math.max(0, now - this.start) * rate / 1000;
    const time = this.origin + elapsed;
    return {
      time: loop ? time % duration : Math.min(time, duration),
      playing: loop || time < duration,
    };
  }
}
