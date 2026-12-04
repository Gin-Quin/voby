import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";

describe("$", () => {
	it("is both a getter and a setter", () => {
		const o = $();

		expect(o()).toBe(undefined);

		o(123);

		expect(o()).toBe(123);

		o(321);

		expect(o()).toBe(321);

		o(undefined);

		expect(o()).toBe(undefined);
	});

	it("creates a dependency in a memo when getting", () => {
		const o = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return o();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		o(2);

		expect(calls).toBe(1);
		expect(memo()).toBe(2);
		expect(calls).toBe(2);

		o(3);

		expect(calls).toBe(2);
		expect(memo()).toBe(3);
		expect(calls).toBe(3);
	});

	it("creates a dependency in an effect when getting", async () => {
		const o = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			o();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(2);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		o(3);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("creates a single dependency in a memo even if getting multiple times", () => {
		const o = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			o();
			o();
			o();
			return o();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		o(2);

		expect(calls).toBe(1);
		expect(memo()).toBe(2);
		expect(calls).toBe(2);

		o(3);

		expect(calls).toBe(2);
		expect(memo()).toBe(3);
		expect(calls).toBe(3);
	});

	it("creates a single dependency in an effect even if getting multiple times", async () => {
		const o = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			o();
			o();
			o();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(2);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		o(3);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("does not create a dependency in a memo when instantiating", () => {
		let o;
		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			o = $(1);
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		o!(2);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);
	});

	it("does not create a dependency in an effect when instantiating", async () => {
		let o;
		let calls = 0;

		$.effect(() => {
			calls += 1;
			o = $(1);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o!(2);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("does not create a dependency in a memo when setting", () => {
		let o = $(1);
		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			o(2);
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		o(5);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);
	});

	it("does not create a dependency in an effect when setting", async () => {
		let o = $(1);
		let calls = 0;

		$.effect(() => {
			calls += 1;
			o(2);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(5);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("does not create a dependency in a memo when setting with a function", () => {
		const o = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			o((prev) => prev + 1);
			o((prev) => prev + 1);
			o((prev) => prev + 1);
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		o(5);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);
	});

	it("does not create a dependency in an effect when setting with a function", async () => {
		const o = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			o((prev) => prev + 1);
			o((prev) => prev + 1);
			o((prev) => prev + 1);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(5);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("does not emit when the setter does not change the value", () => {
		const o = $<unknown>(1); // Set to values of every type below

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return o();
		});

		const filteredValues = [
			0,
			-0,
			Infinity,
			NaN,
			"foo",
			true,
			false,
			{},
			[],
			Promise.resolve(),
			new Map(),
			new Set(),
			null,
			undefined,
			() => {},
			Symbol(),
		];

		for (const [index, value] of filteredValues.entries()) {
			const callsExpectedBefore = index;
			const callsExpectedAfter = index + 1;

			expect(calls).toBe(callsExpectedBefore);

			o(() => value);

			expect(calls).toBe(callsExpectedBefore);
			expect(memo()).toBe(value);
			expect(calls).toBe(callsExpectedAfter);

			o(() => value);

			expect(calls).toBe(callsExpectedAfter);
			expect(memo()).toBe(value);
			expect(calls).toBe(callsExpectedAfter);
		}
	});

	it("returns the value being set", () => {
		const o = $();

		expect(o(123)).toBe(123);
	});

	it("returns the value being set even if equal to the previous value", () => {
		const equals = () => true;

		const o = $(0, { equals });

		expect(o()).toBe(0);
		expect(o(123)).toBe(123);
		expect(o()).toBe(0);
	});

	it("supports an initial value", () => {
		const o = $(123);

		expect(o()).toBe(123);
	});

	it("supports a custom equality function", () => {
		const equals = (next: number[], prev: number[]) => next[0] === prev[0];

		const valuePrev = [1];
		const valueNext = [2];

		const o = $(valuePrev, { equals });

		o(valuePrev);

		expect(o()).toBe(valuePrev);

		o([1]);

		expect(o()).toBe(valuePrev);

		o(valueNext);

		expect(o()).toBe(valueNext);

		o([2]);

		expect(o()).toBe(valueNext);
	});

	it("supports a false equality function", async () => {
		const equals = false;

		const o = $({ foo: true }, { equals });

		let calls = 0;

		$.effect(() => {
			calls += 1;
			o();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(o());

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		o((value) => ({ ...value }));

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("supports updating with a new primitive value", () => {
		const o = $(1);

		expect(o((prev) => prev + 1)).toBe(2);
		expect(o()).toBe(2);
	});

	it("supports updating with a new object value", () => {
		const valuePrev: never[] = [];
		const valueNext: never[] = [];

		const o = $(valuePrev);

		expect(o(() => valueNext)).toBe(valueNext);
		expect(o()).toBe(valueNext);
	});
});
