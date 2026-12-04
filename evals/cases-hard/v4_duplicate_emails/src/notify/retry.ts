export interface RetryOptions {
  attempts: number;
  /** Called between attempts; tests pass a no-op so they run instantly. */
  wait?: (attempt: number) => Promise<void>;
}

/**
 * Run `task`, retrying if it throws. Stops at the first success, so a task
 * that succeeded is never run again. Throws the last error if every attempt fails.
 */
export async function withRetry<T>(task: () => Promise<T>, options: RetryOptions): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt++) {
    try {
      return await task();
    } catch (err) {
      lastError = err;
      if (attempt < options.attempts && options.wait) await options.wait(attempt);
    }
  }
  throw lastError;
}
