import { describe, expect, it } from "bun:test";
import $ from "../src";

describe("S-like propagation", () => {
	it("only propagates in topological order", () => {
		//    a1
		//   /  \
		//  /    \
		// b1     b2
		//  \    /
		//   \  /
		//    c1

		let sequence = "";

		const a1 = $(0);

		const b1 = $.memo(() => {
			sequence += "b1";
			return a1() + 1;
		});

		const b2 = $.memo(() => {
			sequence += "b2";
			return a1() + 1;
		});

		const c1 = $.memo(() => {
			b1();
			b2();
			sequence += "c1";
		});

		expect(sequence).toBe("");
		expect(c1()).toBe(undefined);
		expect(sequence).toBe("b1b2c1");

		a1(1);

		expect(sequence).toBe("b1b2c1");
		expect(c1()).toBe(undefined);
		expect(sequence).toBe("b1b2c1b1b2c1");
	});

	it("only propagates once with linear convergences", () => {
		//         d
		//         |
		// +---+---+---+---+
		// v   v   v   v   v
		// f1  f2  f3  f4  f5
		// |   |   |   |   |
		// +---+---+---+---+
		//         v
		//         g

		const d = $(0);

		let calls = 0;

		const f1 = $.memo(() => {
			return d();
		});

		const f2 = $.memo(() => {
			return d();
		});

		const f3 = $.memo(() => {
			return d();
		});

		const f4 = $.memo(() => {
			return d();
		});

		const f5 = $.memo(() => {
			return d();
		});

		const g = $.memo(() => {
			calls += 1;
			return f1() + f2() + f3() + f4() + f5();
		});

		expect(calls).toBe(0);
		expect(g()).toBe(0);
		expect(calls).toBe(1);

		d(1);

		expect(calls).toBe(1);
		expect(g()).toBe(5);
		expect(calls).toBe(2);
	});

	it("only propagates once with exponential convergence", () => {
		//     d
		//     |
		// +---+---+
		// v   v   v
		// f1  f2 f3
		//   \ | /
		//     O
		//   / | \
		// v   v   v
		// g1  g2  g3
		// +---+---+
		//     v
		//     h

		const d = $(0);

		let calls = 0;

		const f1 = $.memo(() => {
			return d();
		});

		const f2 = $.memo(() => {
			return d();
		});

		const f3 = $.memo(() => {
			return d();
		});

		const g1 = $.memo(() => {
			return f1() + f2() + f3();
		});

		const g2 = $.memo(() => {
			return f1() + f2() + f3();
		});

		const g3 = $.memo(() => {
			return f1() + f2() + f3();
		});

		const h = $.memo(() => {
			calls += 1;
			return g1() + g2() + g3();
		});

		expect(calls).toBe(0);
		expect(h()).toBe(0);
		expect(calls).toBe(1);

		d(1);

		expect(calls).toBe(1);
		expect(h()).toBe(9);
		expect(calls).toBe(2);
	});

	it("parent supports going from one to two subscriptions", () => {
		const a = $(0);
		const b = $(0);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;

			if (!a()) return 1;

			b();

			return 2;
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(1);
		expect(calls).toBe(1);

		a(1);

		expect(calls).toBe(1);
		expect(memo()).toBe(2);
		expect(calls).toBe(2);

		a(2);

		expect(calls).toBe(2);
		expect(memo()).toBe(2);
		expect(calls).toBe(3);

		b(1);

		expect(calls).toBe(3);
		expect(memo()).toBe(2);
		expect(calls).toBe(4);
	});
});
