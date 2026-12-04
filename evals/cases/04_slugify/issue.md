# slugify only replaces spaces and leaves everything else alone

`slugify(text)` should return a lowercase slug: strip leading/trailing
whitespace, replace any run of non-alphanumeric characters with a single
hyphen, and strip leading/trailing hyphens.

Examples:
- `slugify("Hello World")` -> `"hello-world"`
- `slugify("  Foo   Bar!! ")` -> `"foo-bar"`
- `slugify("Already-slugged")` -> `"already-slugged"`

The current implementation only does `text.replaceAll(" ", "-")`.
