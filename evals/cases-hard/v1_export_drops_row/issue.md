# Nightly export is missing some rows

Our nightly export sometimes comes out short. Last night's file had 8 rows
instead of the 11 we expected, and the missing ones were all from the end of
the day, so I'm guessing it's something to do with how dates are handled
(maybe a timezone cutoff?).

Other nights the file is complete, and I can't see a pattern. Can someone
take a look?
