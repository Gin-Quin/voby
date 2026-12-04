# Voby & Oby, the Gin-Quin fork

Forks of [Voby](https://github.com/vobyjs/voby) `0.58.1` and [Oby](https://github.com/vobyjs/oby) `15.1.2`, by Fabio Spampinato, maintained for [Talers](https://talers.io):

| Package                                                          | Fork of        |
| ---------------------------------------------------------------- | -------------- |
| [`@gin-quin/voby`](https://www.npmjs.com/package/@gin-quin/voby) | `voby@0.58.1`  |
| [`@gin-quin/oby`](https://www.npmjs.com/package/@gin-quin/oby)   | `oby@15.1.2`   |

Their API is the one of upstream, documented in the [readme of Voby](https://github.com/vobyjs/voby#readme) and the [readme of Oby](https://github.com/vobyjs/oby#readme). What changed is listed below.

```sh
bun add @gin-quin/voby
```

```jsonc
// tsconfig.json
{
	"compilerOptions": {
		"jsx": "react-jsx",
		"jsxImportSource": "@gin-quin/voby"
	}
}
```

## Changes from upstream

### Both

- Published as `@gin-quin/voby` and `@gin-quin/oby`; Voby depends on `@gin-quin/oby` instead of `oby`.
- Type checked with `strict` and `noUncheckedIndexedAccess`, without exception: the casts upstream wrote as `//TSC` or left to `noImplicitAny: false` are typed (`Marked<T>` for the symbols oby marks values with, `Object.assign` to mark a function, `!` where an index is known to be in bounds).
- Relative imports instead of the `~/` alias, and explicit `/index` imports.
- Built with plain `tsc` (ES2022 modules and declarations) instead of tsex. Oby's build no longer mangles its properties.

### Oby

- **Fix, `for`**: an array mutated in place (the same array, emptied) was seen as unchanged, so the rows of the values it lost stayed rendered. An empty array now only equals another empty array, never itself.
- `for` types its fallback as `never` when there is none, rather than `unknown`.
- Fields redeclared by a subclass (`sync` of `Effect` and `Memo`, `parent` of `SuperRoot`) are `declare`d, as ES2022 class fields require.
- New type exports: `Marked<T>` and `Resolvable` (Voby's declarations name it).
- Tests ported from fava to `bun test` (`oby/test`).
- Formatted with tabs.

### Voby

- **Transitions**, in the manner of Svelte. `in`, `out` and `transition` (both ways) take a function that plays the entrance of an element with the Web Animations API and returns the animation:

  ```tsx
  const fade = (element: Element) => element.animate([{ opacity: 0 }, {}], 200);

  <If when={open}>
  	<div transition={fade}>…</div>
  </If>;
  ```

  `in` plays when an update adds the element itself (not with the tree it is first rendered in). `out` plays the same animation backwards when an update removes it: the element stays in the document, `inert`, until the animation ends. Coming back while it leaves reverses it from where it is. Nothing plays when the user prefers reduced motion. On the primitives of an SVG filter (`fe*`), `in` keeps its meaning of an attribute.
- **ARIA**: the JSX types accept the attributes as written in HTML (`aria-labelledby`) beside the properties (`ariaLabelledBy`), and `aria-expanded={true}` writes `"true"` instead of an empty value.
- **Boolean attributes** written in camel case are removed when `false`: `autoFocus={false}` removes `autofocus` rather than setting it to `"false"`.
- JSX types for `popover`, and for the `onCancel` and `onClose` events of `<dialog>`.
- No cyclic import through the index of `hooks`, which broke the HMR runtime of Bun.
- A test suite on `bun test` and linkedom (`voby/src/index.test.ts`).

## Development

```sh
bun install
bun run check # builds, then checks the types
bun run test # builds, then tests (Voby imports the dist of Oby)
bun run build # dist of both packages
```

## Releases

Every push to `main` (a merged pull request included) runs the checks and the tests, then publishes to npm each package whose `version` is not on npm yet: bump the version in `oby/package.json` or `voby/package.json` to release it. Publishing goes through npm's trusted publishing (OIDC), without a token.

## License

MIT, as upstream: see `oby/license` and `voby/license`.
