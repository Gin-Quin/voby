import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, tick } from "./helpers";
import { setTimeout as delay } from "node:timers/promises";

describe("disposed", () => {
	it("returns an observable that tells if the parent got disposed or not", async () => {
		const a = $(1);
		const values: boolean[] = [];

		$.effect(() => {
			const disposed = $.disposed();

			values.push(disposed());

			a();

			setTimeout(() => {
				values.push(disposed());
			}, 10);
		});

		await tick();

		a(2);

		await tick();

		a(3);

		await delay(50);

		expect(values).toEqual([false, false, false, true, true, false]);
	});

	it("returns a readable observable", () => {
		const o = $.disposed();

		isReadable(o);
	});
});
