import { describe, expect, it } from "bun:test";
import { observable } from "../src";

describe("observable", () => {
	it("is both a getter and a setter", () => {
		const o = observable();

		expect(o()).toBe(undefined);

		o(123);

		expect(o()).toBe(123);

		o(321);

		expect(o()).toBe(321);

		o(undefined);

		expect(o()).toBe(undefined);
	});
});
