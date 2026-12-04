# ms() accepts Infinity and returns nonsense

`ms(NaN)` correctly throws an error, because it is not a valid number, but
infinite numbers slip through and produce garbage strings:

```js
ms(2 / 0);   // 'Infinityd'
ms(-2 / 0);  // '-Infinityd'
```

Expected: both should throw an error, the same as `ms(NaN)` does.
