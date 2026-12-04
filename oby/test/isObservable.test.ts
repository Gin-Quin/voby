import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("isObservable", () => {
	it("checks if a value is an observable", () => {
		expect($.isObservable($())).toBe(true);
		expect($.isObservable($(123))).toBe(true);
		expect($.isObservable($(false))).toBe(true);
		expect($.isObservable($.memo(() => {}))).toBe(true);

		// @ts-expect-error Without a value, on purpose
		expect($.isObservable()).toBe(false);
		expect($.isObservable(null)).toBe(false);
		expect($.isObservable({})).toBe(false);
		expect($.isObservable([])).toBe(false);
		expect($.isObservable($.effect(() => {}))).toBe(false);
	});
});
