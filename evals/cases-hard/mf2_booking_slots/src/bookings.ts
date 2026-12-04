import { ConflictError } from "./errors.ts";
import { ResourceRegistry } from "./resources.ts";
import { overlaps, type TimeRange } from "./timeRange.ts";

export interface Booking extends TimeRange {
  resource: string;
  who: string;
}

/** Keeps track of who has booked which room, and refuses double-bookings. */
export class BookingBook {
  private bookings: Booking[] = [];
  private resources: ResourceRegistry;

  constructor(resources: ResourceRegistry) {
    this.resources = resources;
  }

  add(booking: Booking): void {
    this.resources.assertKnown(booking.resource);
    if (booking.end <= booking.start) throw new Error("booking must end after it starts");
    const clash = this.bookings.find((b) => b.resource === booking.resource && overlaps(b, booking));
    if (clash) {
      throw new ConflictError(`${booking.resource} is already booked by ${clash.who}`);
    }
    this.bookings.push({ ...booking });
  }

  forResource(resource: string): Booking[] {
    return this.bookings
      .filter((b) => b.resource === resource)
      .sort((a, b) => a.start - b.start);
  }
}
