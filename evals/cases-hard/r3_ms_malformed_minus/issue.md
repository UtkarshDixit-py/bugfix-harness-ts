# ms('10-.5') is accepted as if it were 10

A string with a stray minus sign in the middle is treated as valid input and
silently gives a wrong answer:

```js
ms('10-.5');  // 10 (expected: not a valid duration, like ms('☃'))
```

Invalid strings such as `ms('☃')` return a value that is `NaN` when checked
with `isNaN`. `'10-.5'` is not a number either, so it should be handled the
same way instead of being read as `10`.
