import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";

describe("owner", () => {
	it("detects the super root", () => {
		const owner = $.owner();

		expect(owner.isSuperRoot).toBe(true);
		expect(owner.isRoot).toBe(false);
		expect(owner.isSuspense).toBe(false);
		expect(owner.isComputation).toBe(false);
	});

	it("detects a root", () => {
		$.root(() => {
			const owner = $.owner();

			expect(owner.isSuperRoot).toBe(false);
			expect(owner.isRoot).toBe(true);
			expect(owner.isSuspense).toBe(false);
			expect(owner.isComputation).toBe(false);
		});
	});

	it("detects an effect", async () => {
		$.effect(() => {
			const owner = $.owner();

			expect(owner.isSuperRoot).toBe(false);
			expect(owner.isRoot).toBe(false);
			expect(owner.isSuspense).toBe(false);
			expect(owner.isComputation).toBe(true);
		});

		await tick();
	});

	it("detects a memo", () => {
		const memo = $.memo(() => {
			const owner = $.owner();

			expect(owner.isSuperRoot).toBe(false);
			expect(owner.isRoot).toBe(false);
			expect(owner.isSuspense).toBe(false);
			expect(owner.isComputation).toBe(true);
		});

		memo();
	});

	it("detects a suspense", () => {
		$.suspense(false, () => {
			const owner = $.owner();

			expect(owner.isSuperRoot).toBe(false);
			expect(owner.isRoot).toBe(false);
			expect(owner.isSuspense).toBe(true);
			expect(owner.isComputation).toBe(false);
		});
	});
});
