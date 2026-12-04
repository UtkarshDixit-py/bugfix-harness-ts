/** Simple counters so operators can see how often clients are limited. */
export class Metrics {
  allowed = 0;
  denied = 0;

  record(allowed: boolean): void {
    if (allowed) this.allowed += 1;
    else this.denied += 1;
  }

  denyRatio(): number {
    const total = this.allowed + this.denied;
    return total === 0 ? 0 : this.denied / total;
  }
}
