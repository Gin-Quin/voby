import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isFrozen, isReadable, call } from "./helpers";

describe("memo", () => {
	it("can return frozen observables, statically", () => {
		const memo = $.memo(() => 123);

		isReadable(memo);

		memo();

		isFrozen(memo);
	});

	it("can return frozen observables, dynamically", () => {
		const o = $(1);
		const memo = $.memo(() => ($.untrack(o) ? o() : 123));

		isReadable(memo);

		memo();

		isReadable(memo);

		o(0);
		memo();

		isFrozen(memo);
	});

	it("bypasses the comparator function on first run", () => {
		const o1 = $.memo(() => 123, { equals: () => true });

		expect(o1()).toBe(123);

		const o2 = $.memo(() => undefined, { equals: () => true });

		expect(o2()).toBe(undefined);
	});

	it("can not be running multiple times concurrently", () => {
		const o = $(0);

		let executions = 0;

		const result = $.memo(() => {
			executions += 1;

			const value = o();

			expect(executions).toBe(1);

			if (value === 0) o(1);
			if (value === 1) o(2);
			if (value === 2) o(3);

			expect(executions).toBe(1);

			executions -= 1;

			expect(executions).toBe(0);

			return value;
		});

		expect(result()).toBe(3);
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 1", () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;

			if (!$.untrack(a)) a(a() + 1);

			b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);

		a(2);

		expect(calls).toBe(2);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);

		b(1);

		expect(calls).toBe(2);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(3);
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 2", () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;

			a();
			b(Math.random());
			b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		a(2);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 3", () => {
		const branch = $(false);
		const o = new Array(100).fill(0).map(() => $(0));
		const oo = [...o, ...o];

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;

			oo.forEach((o) => o());

			if ($.untrack(branch)) return;

			oo.forEach((o) => o());
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		branch(true);
		o[0]!(1);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);

		o[0]!(2);

		expect(calls).toBe(2);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(3);
	});

	it("cleans up inner memos", () => {
		const o = $(0);
		const active = $(true);

		let calls = 0;

		const memo1 = $.memo(() => {
			if (!active()) return;

			const memo2 = $.memo(() => {
				calls += 1;

				o();
			});

			$.untrack(memo2);
		});

		expect(calls).toBe(0);
		expect(memo1()).toBe(undefined);
		expect(calls).toBe(1);

		active(false);
		o(1);

		expect(calls).toBe(1);
		expect(memo1()).toBe(undefined);
		expect(calls).toBe(1);
	});

	it("does not throw when disposing of itself", () => {
		expect(() => {
			$.root((dispose) => {
				const memo = $.memo(() => {
					dispose();

					return 1;
				});

				memo();
			});
		}).not.toThrow();
	});

	it("returns a readable observable", () => {
		const o = $.memo(() => {});

		isReadable(o);
	});

	it("returns an observable with the return of the function", () => {
		const a = $(1);
		const b = $(2);
		const c = $.memo(() => a() + b());

		expect($.isObservable(c)).toBe(true);
		expect(c()).toBe(3);
	});

	it("returns an observable with value undefined if the function does not return anything", () => {
		const o = $.memo(() => {});

		expect($.isObservable(o)).toBe(true);
		expect(o()).toBe(undefined);
	});

	it("supports any number of dependencies", () => {
		for (const nr of [1, 2, 3, 4, 5]) {
			const oo = new Array(nr).fill(0).map(() => $(0));

			let calls = 0;

			const memo = $.memo(() => {
				calls += 1;
				oo.map(call);
			});

			expect(calls).toBe(0);
			expect(memo()).toBe(undefined);
			expect(calls).toBe(1);

			for (const [i, o] of Array.from(oo.entries())) {
				o((prev) => prev + 1);

				expect(calls).toBe(i + 1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(i + 2);
			}
		}
	});

	it("supports a custom equality function", () => {
		const o = $(2);
		const equals = (value: number | undefined) => value! % 2 === 0;
		const oPlus1 = $.memo(() => o() + 1, { equals });

		expect(oPlus1()).toBe(3);

		o(3);

		expect(oPlus1()).toBe(3);

		o(4);

		expect(oPlus1()).toBe(5);

		o(5);

		expect(oPlus1()).toBe(5);
	});

	it("supports dynamic dependencies", () => {
		const a = $(1);
		const b = $(2);
		const bool = $(false);
		const c = $.memo(() => (bool() ? a() : b()));

		expect(c()).toBe(2);

		a(10);

		expect(c()).toBe(2);

		b(20);

		expect(c()).toBe(20);

		bool(true);

		expect(c()).toBe(10);
	});

	it("supports manually registering a function to be called when the parent computation updates", () => {
		const o = $(0);

		let sequence = "";

		const memo = $.memo(() => {
			o();

			$.cleanup(() => {
				sequence += "a";
			});

			$.cleanup(() => {
				sequence += "b";
			});
		});

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("");

		o(1);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("ba");

		o(2);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("baba");

		o(3);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("bababa");
	});

	it("supports refreshing itself even if its last dependency did not actually change", () => {
		const o = $(0);
		const memo = $.memo(() => Math.min(0, o()));

		let calls = 0;

		const memo2 = $.memo(() => {
			o();
			memo();
			calls += 1;
		});

		expect(calls).toBe(0);
		expect(memo2()).toBe(undefined);
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		expect(memo2()).toBe(undefined);
		expect(calls).toBe(2);
	});

	it("supports synchronous memos", () => {
		const o = $(0);

		let calls = 0;

		$.memo(
			() => {
				calls += 1;
				o();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(2);
	});

	it("supports checking dependecies for updates on synchronous memos also", () => {
		const o = $(0);
		const memo = $.memo(o, { equals: () => true });

		let calls = 0;

		$.memo(
			() => {
				calls += 1;

				memo();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
	});

	it("updates the observable with the last value when causing itself to re-execute", () => {
		const o = $(0);

		const memo = $.memo(() => {
			let value = o();

			if (!o()) o(1);

			return value;
		});

		expect(memo()).toBe(1);
	});

	it("updates the observable when the dependencies change", () => {
		const a = $(1);
		const b = $(2);
		const c = $.memo(() => a() + b());

		a(3);
		b(7);

		expect(c()).toBe(10);
	});

	it("updates the observable when the dependencies change inside other computations", () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		const memo1 = $.memo(() => {
			calls += 1;
			return a();
		});

		expect(calls).toBe(0);
		expect(memo1()).toBe(0);
		expect(calls).toBe(1);

		const memo2 = $.memo(() => {
			a(1);
			b();
			a(0);
		});

		expect(calls).toBe(1);
		expect(memo1()).toBe(0);
		expect(calls).toBe(1);

		memo2();

		expect(calls).toBe(1);
		expect(memo1()).toBe(0);
		expect(calls).toBe(2);

		b(1);
		memo2();

		expect(calls).toBe(2);
		expect(memo1()).toBe(0);
		expect(calls).toBe(3);

		a(1);
		memo2();

		expect(calls).toBe(3);
		expect(memo1()).toBe(1);
		expect(calls).toBe(4);
	});
});
