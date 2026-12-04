import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isFrozen, tick } from "./helpers";

describe("suspended", () => {
	it("returns an observable that tells if the parent got suspended or not", async () => {
		const a = $(1);
		const values: boolean[] = [];
		const branch = $(false);

		$.suspense(branch, () => {
			const suspended = $.suspended();

			$.effect(
				() => {
					values.push(suspended());
				},
				{ suspense: false },
			);
		});

		await tick();

		branch(true);

		await tick();

		branch(false);

		await tick();

		expect(values).toEqual([false, true, false]);
	});

	it("returns a readable observable", () => {
		const o = $.suspended();

		isFrozen(o);
	});
});
