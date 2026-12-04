# Back-to-back bookings are rejected, and slots look one minute short

Two things we've noticed in the room booking tool:

1. If a room is booked from 09:00 to 10:00, nobody can book it from 10:00 to
   11:00. The second booking is rejected as a conflict, even though the first
   one is over at 10:00.
2. The list of free slots we show people looks wrong: a one-hour slot is
   displayed as "09:00–09:59" rather than "09:00–10:00".

Times in the tool are minutes since midnight. Please fix both so that bookings
and slots behave the way people expect.
