# ms() does not parse negative decimals below -10

`ms` converts duration strings to milliseconds. Negative decimals work for
small values but not for larger ones:

```js
ms('-1.5h');   // -5400000   (correct)
ms('-10.5h');  // undefined  (expected -37800000)
```

It looks like negative decimals with two or more digits before the decimal
point (such as `-10.5h` or `-25.75m`) are not recognised as valid input.
