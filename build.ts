// Builds the package of the current folder into dist: tsc emits JS and declarations, then relative imports get the
// `.js` extension Node requires (the sources import without one, for bundlers).
import { $, Glob } from "bun";

await $`rm -rf dist && bun x tsc -p tsconfig.build.json`;
for await (const file of new Glob("dist/**/*.{js,d.ts}").scan()) {
	const code = await Bun.file(file).text();
	await Bun.write(file, code.replace(/((?:from|import)\s*\(?\s*)(['"])(\.\.?\/[^'"]+?)(?<!\.js)\2/g, "$1$2$3.js$2"));
}
await $`cp ../README.md .`;
