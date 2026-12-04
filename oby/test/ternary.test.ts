import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, type ResolvedTwice } from "./helpers";

describe("ternary", () => {
	it("does not resolve values again when the condition changes but the reuslt branch is the same", () => {
		let sequence = "";

		const condition = $<number | boolean>(1); // Also set to false below

		const valueTrue = () => {
			sequence += "t";
		};

		const valueFalse = () => {
			sequence += "f";
		};

		const memo = $.ternary(condition, valueTrue, valueFalse);

		condition(2);

		expect(memo()()).toBe(undefined);

		condition(3);

		expect(memo()()).toBe(undefined);

		expect(sequence).toBe("t");

		condition(0);

		expect(memo()()).toBe(undefined);

		condition(false);

		expect(memo()()).toBe(undefined);

		expect(sequence).toBe("tf");

		condition(4);

		expect(memo()()).toBe(undefined);

		condition(5);

		expect(memo()()).toBe(undefined);

		expect(sequence).toBe("tft");
	});

	it("resolves the first value before returning it", () => {
		const result = $.ternary(true, () => () => 123, 321) as ResolvedTwice<number>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(123);
	});

	it("resolves the second value before returning it", () => {
		const result = $.ternary(false, 123, () => () => 321) as ResolvedTwice<number>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(321);
	});

	it("returns a memo to the first or second value with a functional condition", () => {
		const o = $(false);

		const result = $.ternary(o, 123, 321);

		expect(result()).toBe(321);

		o(true);

		expect(result()).toBe(123);

		o(false);

		expect(result()).toBe(321);
	});

	it("returns a memo to the first value with a truthy condition", () => {
		expect($.ternary(true, 123, 321)()).toBe(123);
		expect($.ternary("true", 123, 321)()).toBe(123);
	});

	it("returns a memo to the value with a falsy condition", () => {
		expect($.ternary(false, 123, 321)()).toBe(321);
		expect($.ternary(0, 123, 321)()).toBe(321);
	});
});
