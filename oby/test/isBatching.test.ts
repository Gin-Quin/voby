import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";
import { setTimeout as delay } from "node:timers/promises";

describe("isBatching", () => {
	it("checks if automatic batching is active, for async effects", async () => {
		expect($.isBatching()).toBe(false);

		$.effect(() => {
			expect($.isBatching()).toBe(true);
		});

		expect($.isBatching()).toBe(true);

		await tick();

		expect($.isBatching()).toBe(false);
	});

	it("checks if automatic batching is active, for sync effects", async () => {
		expect($.isBatching()).toBe(false);

		$.effect(
			() => {
				// t.true ( $.isBatching () ); //FIXME: this should probably be "true" ideally
			},
			{ sync: true },
		);

		expect($.isBatching()).toBe(false);
	});

	it("checks if manual batching is active", async () => {
		expect($.isBatching()).toBe(false);

		await $.batch(async () => {
			expect($.isBatching()).toBe(true);
			await delay(50);
			expect($.isBatching()).toBe(true);
			await $.batch(async () => {
				expect($.isBatching()).toBe(true);
				await $.batch(() => {
					expect($.isBatching()).toBe(true);
				});
				expect($.isBatching()).toBe(true);
			});
			expect($.isBatching()).toBe(true);
			await delay(50);
			expect($.isBatching()).toBe(true);
		});

		expect($.isBatching()).toBe(false);
	});
});
