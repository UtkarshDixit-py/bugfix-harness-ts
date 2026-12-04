import type { User } from "./types.ts";

/** An in-memory stand-in for the user database. */
export class UserRepo {
  private users: User[];

  constructor(users: User[]) {
    this.users = users.map((u) => ({ ...u }));
  }

  all(): User[] {
    return this.users.map((u) => ({ ...u }));
  }

  setStatus(id: number, status: User["status"]): void {
    const user = this.users.find((u) => u.id === id);
    if (!user) throw new Error(`no user ${id}`);
    user.status = status;
  }
}
