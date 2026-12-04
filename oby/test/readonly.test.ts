import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable } from "./helpers";

describe("readonly", () => {
	it("returns the same readonly observable if it gets passed a frozen one", () => {
		const o = $.memo(() => 123);
		const ro = $.readonly(o);

		expect(o === ro).toBe(true);
	});

	it("returns the same readonly observable if it gets passed one", () => {
		const o = $(1);
		const ro = $.readonly(o);

		isReadable(ro);

		expect(o()).toBe(1);
		expect(ro()).toBe(1);

		o(2);

		expect(o()).toBe(2);
		expect(ro()).toBe(2);

		const ro2 = $.readonly(o);
		const rro = $.readonly(ro);

		expect(ro2()).toBe(2);
		expect(rro()).toBe(2);

		expect(ro !== ro2).toBe(true); //TODO: Maybe cache read-only Observables and make this ===
		expect(ro === rro).toBe(true);
	});

	it("throws when attempting to set", () => {
		const ro = $.readonly($());

		// @ts-expect-error Writes to a readonly observable, on purpose
		expect(() => ro(1)).toThrow("A readonly Observable can not be updated");
	});
});
