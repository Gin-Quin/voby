import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, tick } from "./helpers";

describe("resolve", () => {
	it("properly disposes of inner memos", () => {
		const o = $(2);

		let calls = 0;

		const dispose = $.root((dispose) => {
			const fn = () => {
				const memo = $.memo(() => {
					calls += 1;
					return o() ** 2;
				});
				$.effect(
					() => {
						memo();
					},
					{ sync: true },
				);
			};

			const memo: () => unknown = $.resolve(fn);

			memo();

			return dispose;
		});

		expect(calls).toBe(1);

		o(3);

		expect(calls).toBe(2);

		dispose();

		o(4);

		expect(calls).toBe(2);
	});

	it("properly disposes of inner effects", async () => {
		const o = $(2);

		let calls = 0;

		const dispose = $.root((dispose) => {
			const fn = () => {
				$.effect(() => {
					calls += 1;
					o() ** 2;
				});
			};

			const memo: () => unknown = $.resolve(fn);

			memo();

			return dispose;
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(3);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		dispose();

		o(4);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(2);
	});

	it("resolves an array", () => {
		const arr = [() => 123];
		const resolved = $.resolve(arr);

		isReadable(resolved[0]);

		expect(resolved[0]()).toBe(123);
	});

	it("resolves a nested array", () => {
		const arr: [number, [() => number]] = [123, [() => 123]];
		const resolved = $.resolve(arr);

		isReadable(resolved[1][0]);

		expect(resolved[1][0]()).toBe(123);
	});

	it("resolves an observable", () => {
		const o = $(123);
		const resolved = $.resolve(o);

		expect(resolved).toBe(o);
	});

	it("resolves nested observable", () => {
		const a = $(123);
		const b = $(a);
		const resolved = $.resolve(b);

		expect(resolved).toBe(b);
		expect(resolved()).toBe(a);
	});

	it("resolves a plain object", () => {
		const ia = { foo: true };
		const ib = { foo: () => true };
		const ic = { foo: [() => true] };

		const oa = $.resolve(ia);
		const ob = $.resolve(ib);
		const oc = $.resolve(ic);

		expect(oa).toBe(ia);
		expect(ob).toBe(ib);
		expect(oc).toBe(ic);

		expect($.isObservable(ob.foo)).toBe(false);
		expect($.isObservable(oc.foo[0])).toBe(false);
	});

	it("resolves a primitive", () => {
		const symbol = Symbol();

		expect($.resolve(null)).toBe(null);
		expect($.resolve(undefined)).toBe(undefined);
		expect($.resolve(true)).toBe(true);
		expect($.resolve(false)).toBe(false);
		expect($.resolve(123)).toBe(123);
		expect($.resolve(123n)).toBe(123n);
		expect($.resolve("foo")).toBe("foo");
		expect($.resolve(symbol)).toBe(symbol);
	});

	it("resolves a function", () => {
		const fn = () => 123;
		const resolved = $.resolve(fn);

		isReadable(resolved);

		expect(resolved()).toBe(123);
	});

	it("resolves nested functions", () => {
		const fn = () => () => 123;
		const resolved = $.resolve(fn);

		isReadable(resolved);
		isReadable(resolved());

		expect(resolved()()).toBe(123);
	});

	it("resolves mixed nested arrays and functions", () => {
		const arr: [() => [() => number]] = [() => [() => 123]];
		const resolved = $.resolve(arr);

		isReadable(resolved[0]);
		isReadable(resolved[0]()[0]);

		expect(resolved[0]()[0]()).toBe(123);
	});
});
