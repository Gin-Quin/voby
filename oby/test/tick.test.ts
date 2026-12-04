import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("tick", () => {
	it("flushes any scheduled effects immediately", () => {
		const o = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			o();
		});

		expect(calls).toBe(0);
		$.tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		$.tick();
		expect(calls).toBe(2);
	});

	it("flushes any scheduled effects recursively", () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		$.effect(() => {
			calls += 1;
			if ($.untrack(b) >= 5) return;
			b(a() + 1);
		});

		$.effect(() => {
			calls += 1;
			if ($.untrack(a) >= 5) return;
			a(b() + 1);
		});

		expect(calls).toBe(0);
		$.tick();
		expect(calls).toBe(7);
	});
});
