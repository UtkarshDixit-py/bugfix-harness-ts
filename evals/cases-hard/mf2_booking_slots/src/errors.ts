export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConflictError";
  }
}

export class UnknownResourceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnknownResourceError";
  }
}
