import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("root", () => {
	it("allows child computations to escape their parents", () => {
		$.root(() => {
			const outer = $(0);
			const inner = $(0);

			let memo1: () => void;
			let memo2: (() => void)[] = [];

			const pull = () => {
				memo1();
				memo2.forEach((memo) => memo());
			};

			let outerCalls = 0;
			let innerCalls = 0;

			memo1 = $.memo(() => {
				outer();
				outerCalls += 1;
				$.root(() => {
					memo2.push(
						$.memo(() => {
							inner();
							innerCalls += 1;
						}),
					);
				});
			});

			expect(outerCalls).toBe(0);
			expect(innerCalls).toBe(0);
			pull();
			expect(outerCalls).toBe(1);
			expect(innerCalls).toBe(1);

			outer(1);
			outer(2);

			expect(outerCalls).toBe(1);
			expect(innerCalls).toBe(1);
			pull();
			expect(outerCalls).toBe(2);
			expect(innerCalls).toBe(2);

			inner(1);

			expect(outerCalls).toBe(2);
			expect(innerCalls).toBe(2);
			pull();
			expect(outerCalls).toBe(2);
			expect(innerCalls).toBe(4);
		});
	});

	it("can be disposed", () => {
		$.root((dispose) => {
			let calls = 0;

			const a = $(0);
			const b = $.memo(() => {
				calls += 1;
				return a();
			});

			expect(calls).toBe(0);
			expect(b()).toBe(0);
			expect(calls).toBe(1);

			a(1);

			expect(calls).toBe(1);
			expect(b()).toBe(1);
			expect(calls).toBe(2);

			dispose();

			a(2);

			expect(calls).toBe(2);
			expect(b()).toBe(1);
			expect(calls).toBe(2);
		});
	});

	it("can be disposed from a child computation", () => {
		$.root((dispose) => {
			let calls = 0;

			const a = $(0);

			const memo = $.memo(() => {
				calls += 1;
				if (a()) dispose();
				return a();
			});

			expect(calls).toBe(0);
			expect(memo()).toBe(0);
			expect(calls).toBe(1);

			a(1);

			expect(calls).toBe(1);
			expect(memo()).toBe(1);
			expect(calls).toBe(2);

			a(2);

			expect(calls).toBe(2);
			expect(memo()).toBe(1);
			expect(calls).toBe(2);
		});
	});

	it("can be disposed from a child computation of a child computation", () => {
		$.root((dispose) => {
			let calls = 0;

			const a = $(0);

			const memo1 = $.memo(() => {
				calls += 1;
				a();
				const memo2 = $.memo(() => {
					if (a()) dispose();
				});
				$.untrack(memo2);
			});

			expect(calls).toBe(0);
			expect(memo1()).toBe(undefined);
			expect(calls).toBe(1);

			a(1);

			expect(calls).toBe(1);
			expect(memo1()).toBe(undefined);
			expect(calls).toBe(2);

			a(2);

			expect(calls).toBe(2);
			expect(memo1()).toBe(undefined);
			expect(calls).toBe(2);
		});
	});

	it("persists through the entire scope when used at top level", () => {
		$.root(() => {
			const a = $(1);

			const b = $.memo(() => a());

			a(2);

			const c = $.memo(() => a());

			a(3);

			expect(b()).toBe(3);
			expect(c()).toBe(3);
		});
	});

	it("returns whatever the function returns", () => {
		const result = $.root(() => 123);

		expect(result).toBe(123);
	});
});
