import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, type ResolvedTwice } from "./helpers";

describe("if", () => {
	it("does not resolve values again when the condition changes but the reuslt branch is the same", () => {
		let sequence = "";

		const condition = $<number | boolean>(1); // Also set to false below

		const valueTrue = () => {
			sequence += "t";
		};

		const valueFalse = () => {
			sequence += "f";
		};

		const memo = $.if(condition, valueTrue, valueFalse);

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

	it("resolves the fallback value before returning it", () => {
		const result = $.if(false, 123, () => () => 123) as ResolvedTwice<number>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(123);
	});

	it("resolves the fallback once value before returning it, even if needed multiple times in a sequence", () => {
		const o = $<number | boolean>(0); // Also set to false below

		let calls = 0;

		const memo = $.if(
			o,
			() => () => 123,
			() => () => {
				calls += 1;
				return 321;
			},
		);

		expect(calls).toBe(0);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);

		o(false);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);

		o(NaN);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);
	});

	it("resolves the value before returning it", () => {
		const result = $.if(true, () => () => 123) as ResolvedTwice<number>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(123);
	});

	it("returns a memo to the value or undefined with a functional condition", () => {
		const o = $(false);

		const result = $.if(o, 123);

		expect(result()).toBe(undefined);

		o(true);

		expect(result()).toBe(123);

		o(false);

		expect(result()).toBe(undefined);
	});

	it("returns a memo to the value with a truthy condition", () => {
		expect($.if(true, 123)()).toBe(123);
		expect($.if("true", 123)()).toBe(123);
	});

	it("returns a memo to the value with a falsy condition", () => {
		expect($.if(false, 123)()).toBe(undefined);
		expect($.if(0, 123)()).toBe(undefined);
	});

	it("returns a memo to undefined for a falsy condition and missing fallback", () => {
		expect($.if(false, 123)()).toBe(undefined);
	});

	it("returns a memo to fallback for a falsy condition and a provided fallback", () => {
		expect($.if(false, 123, 321)()).toBe(321);
	});
});
