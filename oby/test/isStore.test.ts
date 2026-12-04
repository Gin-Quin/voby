import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("isStore", () => {
	it("checks if a value is a store", () => {
		expect($.isStore($.store({}))).toBe(true);
		expect($.isStore($.store([]))).toBe(true);

		// @ts-expect-error Without a value, on purpose
		expect($.isStore()).toBe(false);
		expect($.isStore(null)).toBe(false);
		expect($.isStore({})).toBe(false);
		expect($.isStore([])).toBe(false);
	});
});
