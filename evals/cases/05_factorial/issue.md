# factorial(0) is wrong, and that breaks every larger input

`factorial(n)` should return n! for n >= 0 and throw a RangeError for
negative n. By definition, 0! is 1 (and 1! is 1).

Right now `factorial(0)` returns 0, so `factorial(1)`, `factorial(5)`, and
so on also come back as 0. Please fix the base case.
