export type Middleware<T> = (value: T) => T;

/** Run middleware functions in order, feeding each one the previous result. */
export function compose<T>(...fns: Middleware<T>[]): Middleware<T> {
  return (value) => fns.reduce((acc, fn) => fn(acc), value);
}
