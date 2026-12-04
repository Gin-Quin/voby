import { describe, expect, it } from "bun:test";
import $ from "../src";
import { SYMBOL_UNTRACKED } from "../src/symbols";
import { tick } from "./helpers";
import type { Marked } from "../src/types";

describe("untracked", () => {
	it("does not pass on any eventual dispose function", () => {
		$.root(() => {
			$.untracked((dispose?: unknown) => {
				expect(dispose).toBe(undefined);
			})();
		});
	});

	it("does not leak memos", () => {
		const o = $(1);

		let cleaned = false;

		const memo1 = $.memo(() => {
			o();

			$.untracked(() => {
				const memo2 = $.memo(() => {
					$.cleanup(() => {
						cleaned = true;
					});
				});

				memo2();
			})();
		});

		expect(memo1()).toBe(undefined);
		expect(cleaned).toBe(false);

		o(2);

		expect(memo1()).toBe(undefined);
		expect(cleaned).toBe(true);
	});

	it("does not leak effects", async () => {
		const o = $(1);

		let cleaned = false;

		$.effect(() => {
			o();

			$.untracked(() => {
				$.effect(() => {
					$.cleanup(() => {
						cleaned = true;
					});
				});
			})();
		});

		await tick();

		expect(cleaned).toBe(false);

		o(2);

		await tick();

		expect(cleaned).toBe(true);
	});

	it("marks the untracked function as such", () => {
		const untracked = $.untracked(() => {});

		expect((untracked as Marked<typeof untracked>)[SYMBOL_UNTRACKED]).toBe(true);
	});

	it("wraps non-functions", () => {
		const values = [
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
			Symbol(),
		];

		for (const value of values) {
			expect(value).toBe($.untracked(value)());
		}
	});

	it("supports functions with arguments", () => {
		const sum = $.untracked((a: number, b: number) => a + b);

		expect(sum(1, 2)).toBe(3);
	});

	it("supports getting without creating dependencies in a memo", () => {
		const a = $(1);
		const b = $(2);
		const c = $(3);
		const d = $(0);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			a();
			a();
			d($.untracked(() => b())());
			c();
			c();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);
		expect(d()).toBe(2);

		b(4);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);
		expect(d()).toBe(2);

		a(5);
		c(6);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);
		expect(d()).toBe(4);
	});

	it("supports getting without creating dependencies in an effect", async () => {
		const a = $(1);
		const b = $(2);
		const c = $(3);
		const d = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			a();
			d($.untracked(() => b())());
			c();
			c();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);
		expect(d()).toBe(2);

		b(4);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
		expect(d()).toBe(2);

		a(5);
		c(6);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
		expect(d()).toBe(4);
	});

	it("works with functions containing a memo", async () => {
		const o = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			$.untracked(() => {
				o();

				const memo = $.memo(() => {
					o();
				});

				memo();

				o();
			})();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("works with functions containing an effect", async () => {
		const o = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			$.untracked(() => {
				o();

				$.effect(() => {
					o();
				});

				o();
			})();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("works with functions containing a root", async () => {
		const o = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			$.untracked(() => {
				o();

				$.root(() => {
					o();
				});

				o();
			})();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("works on the top-level computation", async () => {
		const o = $(0);

		let sequence = "";

		$.effect(() => {
			sequence += "p";

			$.untracked(() => {
				o();

				$.effect(() => {
					sequence += "c";

					o();
				});
			})();
		});

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("pc");

		o(1);

		expect(sequence).toBe("pc");
		await tick();
		expect(sequence).toBe("pcc");
	});
});
