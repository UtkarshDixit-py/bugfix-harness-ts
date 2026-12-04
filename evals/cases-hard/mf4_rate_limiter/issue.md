# Clients get more requests through than their limit allows

We configure the API limiter as "5 requests per second per client" with a
burst of 5. In production, clients are getting noticeably more than that
through: bursts after a quiet spell are far bigger than 5, and even a steady
trickle seems to be let through more often than it should.

The limiter is tested against a fake clock, so the tests should be able to
show this. Please find and fix the problem(s).
