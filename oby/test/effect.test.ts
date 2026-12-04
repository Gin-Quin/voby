import { describe, expect, it } from "bun:test";
import $ from "../src";
import { call, tick } from "./helpers";

describe("effect", () => {
	it("can not be running multiple times concurrently", async () => {
		const o = $(0);

		let executions = 0;

		$.effect(() => {
			executions += 1;

			const value = o();

			expect(executions).toBe(1);

			if (value === 0) o(1);
			if (value === 1) o(2);
			if (value === 2) o(3);

			expect(executions).toBe(1);

			executions -= 1;

			expect(executions).toBe(0);
		});

		await tick();
	});

	it("checks if the returned value is actually a function", async () => {
		await (async () => {
			// @ts-expect-error Returns something that is not a cleanup function, on purpose
			$.effect(() => 123);

			await tick();
		})();
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 1", async () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			if (!$.untrack(a)) a(a() + 1);

			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(2);

		a(2);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(2);

		b(1);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 2", async () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			a();
			b(Math.random());
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		a(2);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("cleans up dependencies properly when causing itself to re-execute, scenario 3", async () => {
		const branch = $(false);
		const o = new Array(500).fill(0).map(() => $(0));
		const oo = [...o, ...o];

		let calls = 0;

		$.effect(() => {
			calls += 1;

			oo.forEach((o) => o());

			if ($.untrack(branch)) return;

			oo.forEach((o) => o());
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		branch(true);
		o[0]!(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		o[0]!(2);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("cleans up inner effects", async () => {
		const o = $(0);
		const active = $(true);

		let calls = 0;

		$.effect(() => {
			if (!active()) return;

			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		active(false);
		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("returns a disposer", async () => {
		const a = $(1);
		const b = $(2);
		const c = $();

		const dispose = $.effect(() => {
			c(a() + b());
		});

		await tick();

		expect(c()).toBe(3);

		dispose();

		a(2);

		await tick();

		expect(c()).toBe(3);
	});

	it("returns undefined to the function", async () => {
		const a = $(1);
		const aPrev = $();

		// @ts-expect-error Checks that effects are not given the previous value
		$.effect((prev: unknown) => {
			aPrev(prev);

			return a();
		});

		await tick();

		expect(a()).toBe(1);
		expect(aPrev()).toBe(undefined);

		a(2);

		await tick();

		expect(a()).toBe(2);
		expect(aPrev()).toBe(undefined);

		a(3);

		await tick();

		expect(a()).toBe(3);
		expect(aPrev()).toBe(undefined);

		a(4);

		await tick();

		expect(a()).toBe(4);
		expect(aPrev()).toBe(undefined);
	});

	it("supports any number of dependencies", async () => {
		for (const nr of [1, 2, 3, 4, 5]) {
			const oo = new Array(nr).fill(0).map(() => $(0));

			let calls = 0;

			$.effect(() => {
				calls += 1;
				oo.map(call);
			});

			expect(calls).toBe(0);
			await tick();
			expect(calls).toBe(1);

			for (const [i, o] of Array.from(oo.entries())) {
				o((prev) => prev + 1);

				expect(calls).toBe(i + 1);
				await tick();
				expect(calls).toBe(i + 2);
			}
		}
	});

	it("supports dynamic dependencies", async () => {
		const a = $(1);
		const b = $(2);
		const c = $();
		const bool = $(false);

		$.effect(() => {
			c(bool() ? a() : b());
		});

		await tick();

		expect(c()).toBe(2);

		a(10);

		await tick();

		expect(c()).toBe(2);

		b(20);

		await tick();

		expect(c()).toBe(20);

		bool(true);

		await tick();

		expect(c()).toBe(10);
	});

	it("supports manually registering a function to be called when the parent effect updates", async () => {
		const o = $(0);

		let sequence = "";

		$.effect(() => {
			o();

			$.cleanup(() => {
				sequence += "a";
			});

			$.cleanup(() => {
				sequence += "b";
			});
		});

		await tick();

		expect(sequence).toBe("");

		o(1);

		await tick();

		expect(sequence).toBe("ba");

		o(2);

		await tick();

		expect(sequence).toBe("baba");

		o(3);

		await tick();

		expect(sequence).toBe("bababa");
	});

	it("supports automatically registering a function to be called when the parent effect updates", async () => {
		const o = $(0);

		let sequence = "";

		$.effect(() => {
			o();

			return () => {
				sequence += "a";
				sequence += "b";
			};
		});

		await tick();

		expect(sequence).toBe("");

		o(1);

		await tick();

		expect(sequence).toBe("ab");

		o(2);

		await tick();

		expect(sequence).toBe("abab");

		o(3);

		await tick();

		expect(sequence).toBe("ababab");
	});

	it("supports synchronous effects", () => {
		const o = $(0);

		let calls = 0;

		$.effect(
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

	it("supports synchronous effects only on init", async () => {
		const o = $(0);

		let calls = 0;

		$.effect(
			() => {
				calls += 1;
				o();
			},
			{ sync: "init" },
		);

		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("supports checking dependecies for updates on synchronous effects also", () => {
		const o = $(0);
		const memo = $.memo(o, { equals: () => true });

		let calls = 0;

		$.effect(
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

	it("supports refreshing itself even if its last dependency did not actually change", () => {
		const o = $(0);
		const memo = $.memo(() => Math.min(0, o()));

		let calls = 0;

		$.effect(() => {
			o();
			memo();
			calls += 1;
		});

		expect(calls).toBe(0);
		$.tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		$.tick();
		expect(calls).toBe(2);
	});

	it("updates when the dependencies change", async () => {
		const a = $(1);
		const b = $(2);
		const c = $();

		$.effect(() => {
			c(a() + b());
		});

		a(3);
		b(7);

		await tick();

		expect(c()).toBe(10);
	});

	it("updates when the dependencies change inside other effects", async () => {
		const a = $(0);
		const b = $(0);
		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		$.effect(() => {
			a(1);
			b();
			a(0);
		});

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		b(1);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);

		a(1);

		expect(calls).toBe(3);
		await tick();
		expect(calls).toBe(4);
	});
});
