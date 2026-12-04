import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";
import { setTimeout as delay } from "node:timers/promises";

describe("batch", () => {
	it("batches synchronous changes implicitly, for a memo", () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return a() + b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		a(10);
		b(100);

		expect(calls).toBe(1);
		expect(memo()).toBe(110);
		expect(calls).toBe(2);
	});

	it("batches synchronous changes implicitly, for an effect", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		a(10);
		b(100);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("batches asynchronous changes implicitly, for a memo", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return a() + b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		a(10);
		await tick();
		b(100);

		expect(calls).toBe(1);
		expect(memo()).toBe(110);
		expect(calls).toBe(2);
	});

	it("batches asynchronous changes manually, for a memo", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return a() + b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		await $.batch(async () => {
			a(10);
			await tick();
			b(100);

			expect(calls).toBe(1);
			expect(memo()).toBe(110);
			expect(calls).toBe(2);
		});
	});

	it("batches asynchronous changes manually, for an effect", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		await $.batch(async () => {
			a(10);
			await tick();
			b(100);
			expect(calls).toBe(1);
		});

		await tick();

		expect(calls).toBe(2);
	});

	it("does not batch synchronous changes implicitly, for a manually pulled memo", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;
			return a() + b();
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		a(10);

		expect(calls).toBe(1);
		expect(memo()).toBe(11);
		expect(calls).toBe(2);

		b(100);

		expect(calls).toBe(2);
		expect(memo()).toBe(110);
		expect(calls).toBe(3);
	});

	it("does not batch synchronous changes implicitly, for a synchronous effect", () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(
			() => {
				calls += 1;
				a();
				b();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		a(10);

		expect(calls).toBe(2);

		b(100);

		expect(calls).toBe(3);
	});

	it("does not batch synchronous changes implicitly, for a synchronous memo", () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.memo(
			() => {
				calls += 1;
				a();
				b();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		a(10);

		expect(calls).toBe(2);

		b(100);

		expect(calls).toBe(3);
	});

	it("does not batch synchronous changes manually, for a synchronous effect", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(
			() => {
				calls += 1;
				a();
				b();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		await $.batch(() => {
			a(10);
			b(100);
			expect(calls).toBe(3);
		});
	});

	it("does not batch synchronous changes manually, for a synchronous memo", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.memo(
			() => {
				calls += 1;
				a();
				b();
			},
			{ sync: true },
		);

		expect(calls).toBe(1);

		await $.batch(() => {
			a(10);
			b(100);
			expect(calls).toBe(3);
		});
	});

	it("does not batch asynchronous changes implicitly, for an effect", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		a(10);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		b(100);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("does not swallow thrown errors, for sync functions", async () => {
		try {
			await $.batch(() => {
				throw new Error("Something");
			});
		} catch (error) {
			expect(error instanceof Error).toBe(true);
			expect((error as Error).message).toBe("Something");
		}
	});

	it("does not swallow thrown errors, for async functions", async () => {
		try {
			await $.batch(async () => {
				await tick();

				throw new Error("Something");
			});
		} catch (error) {
			expect(error instanceof Error).toBe(true);
			expect((error as Error).message).toBe("Something");
		}
	});

	it("returns the value being returned, wrapped in a promise, for sync functions", async () => {
		const o = $(0);

		const result = $.batch(() => o());

		expect(result instanceof Promise).toBe(true);
		expect(await result).toBe(0);
	});

	it("returns the value being returned, wrapped in a promise, for async functions", async () => {
		const o = $(0);

		const result = $.batch(async () => {
			await tick();
			return o();
		});

		expect(result instanceof Promise).toBe(true);
		expect(await result).toBe(0);
	});

	it("supports being nested", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		await $.batch(async () => {
			a(10);
			await tick();
			await $.batch(async () => {
				b(100);
			});
			await tick();
			expect(calls).toBe(1);
		});

		await tick();

		expect(calls).toBe(2);
	});

	it("supports multiple concurrent batch calls", async () => {
		const a = $(0);
		const b = $(1);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			a();
			b();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		const b1 = $.batch(async () => {
			a(10);
			await delay(10);
		});

		const b2 = $.batch(async () => {
			b(100);
			await delay(50);
		});

		await Promise.all([b1, b2]);

		await tick();

		expect(calls).toBe(2);
	});
});
