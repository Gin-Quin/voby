import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, type ResolvedTwice } from "./helpers";

describe("switch", () => {
	it("does not resolve values again when the condition changes but the reuslt case is the same", () => {
		let sequence = "";

		const condition = $(0);

		const value0 = () => {
			sequence += "0";
		};

		const value1 = () => {
			sequence += "1";
		};

		const valueDefault = () => {
			sequence += "d";
		};

		const memo = $.switch(condition, [[0, value0], [1, value1], [valueDefault]]);

		expect(memo()()).toBe(undefined);

		condition(0);

		expect(sequence).toBe("0");

		condition(1);

		expect(memo()()).toBe(undefined);

		condition(1);

		expect(memo()()).toBe(undefined);

		expect(sequence).toBe("01");

		condition(2);

		expect(memo()()).toBe(undefined);

		condition(3);

		expect(memo()()).toBe(undefined);

		expect(sequence).toBe("01d");
	});

	it("resolves the value of a case before returning it", () => {
		const result = $.switch<number, unknown>(1, [
			[1, () => () => "1"],
			[2, "2"],
			[1, "1.1"],
		]) as ResolvedTwice<string>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe("1");
	});

	it("resolves the value of the default case before returning it", () => {
		const result = $.switch(2, [
			[1, "1"],
			// @ts-expect-error On purpose: a default case before other cases works, the types only allow it last
			[() => () => "default"],
			[2, "2"],
			[1, "1.1"],
		]) as unknown as ResolvedTwice<string>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe("default");
	});

	it("resolves the fallback value before returning it", () => {
		const result = $.switch(2, [[1, "1"]], () => () => "fallback") as ResolvedTwice<string>;

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe("fallback");
	});

	it("resolves the fallback once value before returning it, even if needed multiple times in a sequence", () => {
		const o = $(2);

		let calls = 0;

		const memo = $.switch(o, [[1, "1"]], () => () => {
			calls += 1;
			return 321;
		}) as ResolvedTwice<number>;

		expect(calls).toBe(0);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);

		o(3);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);

		o(4);

		expect(memo()()()).toBe(321);

		expect(calls).toBe(1);
	});

	it("returns a memo to matching case or the default case with a functional condition", () => {
		const o = $(1);

		const result = $.switch(o, [[1, "1"], [2, "2"], [1, "1.1"], ["default"]]);

		expect(result()).toBe("1");

		o(2);

		expect(result()).toBe("2");

		o(3);

		expect(result()).toBe("default");
	});

	it("returns a memo to the value of the default case if no case before it matches", () => {
		// @ts-expect-error On purpose: a default case before other cases works, the types only allow it last
		const result = $.switch(2, [[1, "1"], ["default"], [2, "2"], [1, "1.1"]]);

		expect(result()).toBe("default");
	});

	it("returns a memo to the value of the first matching case", () => {
		const result1 = $.switch(1, [
			[1, "1"],
			[2, "2"],
			[1, "1.1"],
		]);

		expect(result1()).toBe("1");

		const result2 = $.switch(2, [
			[1, "1"],
			[2, "2"],
			[1, "1.1"],
		]);

		expect(result2()).toBe("2");
	});

	it("returns a memo to undefined if no condition matches and there is no default case", () => {
		const result = $.switch(1, [
			[2, "2"],
			[3, "3"],
		]);

		expect(result()).toBe(undefined);
	});

	it("returns a memo to fallback if no condition matches and there is no default case", () => {
		const result = $.switch(
			1,
			[
				[2, "2"],
				[3, "3"],
			],
			123,
		);

		expect(result()).toBe(123);
	});

	it("treats 0 and -0 as different values", () => {
		const condition = $(0);

		const memo = $.switch(condition, [
			[0, "0"],
			[-0, "-0"],
		]);

		expect(memo()).toBe("0");

		condition(-0);

		expect(memo()).toBe("-0");
	});
});
