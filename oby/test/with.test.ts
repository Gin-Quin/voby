import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";

describe("with", () => {
	it("calls the functions with no arguments, even for a root", () => {
		$.root(() => {
			const runWithRoot = $.with();

			runWithRoot((...args) => {
				expect(args).toEqual([]);
			});
		});
	});

	it("can execute a function as if it happend inside another owner", () => {
		$.root(() => {
			const name = Symbol();
			const value = { value: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				const runWithOuter = $.with();

				$.root(() => {
					const value2 = { value: 321 };
					const context2 = { [name]: value2 };

					$.context(context2, () => {
						expect($.context(name)).toBe(value2);

						runWithOuter(() => {
							expect($.context(name)).toBe(value);
						});
					});
				});
			});
		});
	});

	it("returns whatever the function returns", () => {
		expect($.with()(() => 123)).toBe(123);
	});

	it("does not override pre-exiting dependencies of effects", async () => {
		const o = $(0);

		let calls = 0;
		let runWith;

		$.effect(() => {
			calls += 1;
			o();
			runWith = $.with();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		runWith!(() => {});

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("does not override pre-exiting dependencies of effects", () => {
		const o = $(0);

		let calls = 0;
		let runWith;

		const memo = $.memo(() => {
			calls += 1;
			o();
			runWith = $.with();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		runWith!(() => {});

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);
	});
});
