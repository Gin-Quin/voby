import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, tick } from "./helpers";

describe("selector", () => {
	it("returns an observable", async () => {
		const source = $(0);
		const selector = $.selector(source);
		const selected = selector(1);

		isReadable(selected);

		await tick();

		expect(selected()).toBe(false);

		source(1);

		await tick();

		expect(selected()).toBe(true);
	});

	it("efficiently tells when the provided item is the selected one", async () => {
		const values = [1, 2, 3, 4, 5];
		const selected = $(-1);

		const select = (value: number) => selected(value);
		const selector = $.selector(selected);

		let sequence = "";

		values.forEach((value) => {
			$.effect(() => {
				sequence += value;

				if (!selector(value)()) return;

				sequence += value;
			});
		});

		await tick();

		expect(sequence).toBe("12345");

		select(1);

		await tick();

		expect(sequence).toBe("1234511");

		select(2);

		await tick();

		expect(sequence).toBe("1234511122");

		select(-1);

		await tick();

		expect(sequence).toBe("12345111222");
	});

	it("memoizes the source function", async () => {
		const values = [0, 1, 2, 3, 4];

		const selectedFactor1 = $(0);
		const selectedFactor2 = $(1);
		const selected = () => selectedFactor1() * selectedFactor2();
		const selector = $.selector(selected);

		let sequence = "";

		values.forEach((value) => {
			$.effect(() => {
				sequence += value;

				if (!selector(value)()) return;

				sequence += value;
			});
		});

		await tick();

		expect(sequence).toBe("001234");

		selectedFactor2(2);

		await tick();

		expect(sequence).toBe("001234");
	});

	it("survives checking a value inside a discarded root", async () => {
		const selected = $(-1);
		const selector = $.selector(selected);

		let calls = 0;

		$.root((dispose) => {
			selector(1)();

			$.root(() => {
				selector(1)();
			});

			dispose();
		});

		$.effect(() => {
			calls += 1;

			selector(1)();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		selected(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("treats 0 and -0 as the same value values", () => {
		const selected = $(0);
		const selector = $.selector(selected);

		expect(selector(0)()).toBe(true);
		expect(selector(-0)()).toBe(true);
	});

	it("works inside suspense", () => {
		$.suspense(true, () => {
			const selected = $(-1);

			const selector = $.selector(selected);

			expect(selector(1)()).toBe(false);

			selected(1);

			expect(selector(1)()).toBe(true);
		});
	});

	it("works with stores", () => {
		const store = $.store({ value: 0 });
		const selector = $.selector(() => store.value);
		const selected = selector(1);

		isReadable(selected);

		expect(selected()).toBe(false);

		store.value = 1;

		expect(selected()).toBe(true);
	});
});
