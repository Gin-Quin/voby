import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("boolean", () => {
	it("returns a boolean for static values", () => {
		expect($.boolean("true")).toBe(true);
		expect($.boolean("")).toBe(false);
	});

	it("returns a function for dynamic values", () => {
		const o = $("true");
		const bool = $.boolean(o) as () => boolean; // A dynamic value gives a function

		expect(bool()).toBe(true);

		o("");

		expect(bool()).toBe(false);
	});
});
