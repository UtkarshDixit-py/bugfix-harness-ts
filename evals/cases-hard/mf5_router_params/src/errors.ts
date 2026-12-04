export class NotFoundError extends Error {
  constructor(method: string, path: string) {
    super(`No route for ${method} ${path}`);
    this.name = "NotFoundError";
  }
}
