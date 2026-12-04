import { describe, expect, it } from "bun:test";
import $ from "../src";

// Talers fork: see the `equals` of `for` (src/methods/for.ts)
describe("for", () => {
	it("drops the results of an array emptied in place", () => {
		const values = [1, 2];
		const changed = $(0);
		const results = $.for(
			() => (changed(), values),
			(value) => value,
		);

		expect([...results()]).toEqual([1, 2]);

		values.length = 0;
		changed(1);

		expect(results()).toEqual([]);
	});
});
