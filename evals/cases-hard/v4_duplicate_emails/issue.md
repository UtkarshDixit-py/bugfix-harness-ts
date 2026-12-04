# Some customers get our announcement email twice

After this week's announcement went out, a handful of customers wrote in to
say they received it two times. It isn't everyone, and the duplicates arrive
at almost the same moment, so it doesn't look like a scheduled resend.

My guess is the retry logic: if the mail server is slow, maybe we retry a
send that actually went through. Please investigate and make sure nobody gets
the same announcement twice.
