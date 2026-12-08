# Fonts

`css/app.css` asks for two custom faces that are not in this repo:

- `--f-head: "DkHead"` (falls back to Impact, then Arial Narrow)
- `--f-mono: "DkMono"` (falls back to Inter, then the system sans)

There is no `@font-face` rule anywhere, so today the site renders the fallbacks. If you want
the intended faces, drop the `.woff2` files in this folder and add to `css/app.css`:

```css
@font-face {
  font-family: "DkHead";
  src: url("../assets/fonts/dkhead.woff2") format("woff2");
  font-display: swap;
  font-weight: 400;
}
@font-face {
  font-family: "DkMono";
  src: url("../assets/fonts/dkmono.woff2") format("woff2");
  font-display: swap;
  font-weight: 400 700;
}
```
