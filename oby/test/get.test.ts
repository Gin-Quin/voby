import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";

describe("get", () => {
	it("creates a dependency in a memo", () => {
		const o = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return $.get(o);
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

	it("creates a dependency in an effect", async () => {
		const o = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			$.get(o);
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

	it("gets the value out of a function", () => {
		const o = () => 123;

		expect($.get(o)).toBe(123);
	});

	it("gets the value out of an observable", () => {
		const o = $(123);

		expect($.get(o)).toBe(123);
	});

	it("gets the value out of a non-function and non-observable", () => {
		expect($.get(123)).toBe(123);
	});

	it("gets, optionally, the value out only of an observable", () => {
		const fn = () => 123;
		const o = $(123);

		expect($.get(fn, false)).toBe(fn);
		expect($.get(o, false)).toBe(123);
	});
});
