import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";
import { setTimeout as delay } from "node:timers/promises";

type Circular = { circular: Circular; value?: number };

describe("store", () => {
	describe("mutable", () => {
		describe("on", () => {
			it("automatically batches listeners", async () => {
				const o = $.store({ foo: 1, bar: 1 });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o.foo = 2;
				o.foo = 3;
				o.bar = 2;
				o.bar = 3;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);
			});

			it("automatically waits for an async batch to resolve", async () => {
				const o = $.store({ foo: 1 });

				let calls = "";

				$.effect(() => {
					o.foo;

					calls += "r";
				});

				$.store.on(o, () => {
					calls += "s";
				});

				await tick();

				expect(calls).toBe("r");

				await $.batch(async () => {
					await delay(25);

					o.foo = 2;

					await delay(25);

					expect(calls).toBe("r");
				});

				await tick();

				expect(calls).toBe("rrs");
			});

			it("detects when a new property is added", async () => {
				const o = $.store<{ foo: number; bar?: undefined }>({ foo: 1 });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o.bar = undefined;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);
			});

			it("detects when a new property is added with Object.defineProperty", async () => {
				const o = $.store({ foo: 1 });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				Object.defineProperty(o, "bar", {
					value: 1,
				});

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);
			});

			it("detects when a property is deleted", async () => {
				const o = $.store<{ foo: number; bar?: number }>({ foo: 1, bar: 1 });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				delete o.bar;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);
			});

			it("detects when nothing changes when setting", async () => {
				const o = $.store({ foo: { value: 1 }, bar: { value: 1 } });

				let calls = 0;

				$.store.on([() => o.foo.value, o.bar], () => (calls += 1));

				o.foo.value = 1;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(0);
			});

			it("returns a dispose function", async () => {
				const o = $.store({ foo: 1, bar: 1 });

				let calls = 0;

				const dispose = $.store.on([() => o.foo, o], () => (calls += 1));

				dispose();

				o.foo = 2;
				o.bar = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(0);
			});

			it("supports listening to a single primitive", async () => {
				const o = $.store({ foo: 1, bar: 1 });

				let calls = 0;

				$.store.on(
					() => o.foo,
					() => (calls += 1),
				);

				o.foo = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.bar = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(1);
			});

			it("supports listening to multiple primitives", async () => {
				const o = $.store({ foo: 1, bar: 1 });

				let calls = 0;

				$.store.on([() => o.foo, () => o.bar], () => (calls += 1));

				o.foo = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.bar = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to a single store, object", async () => {
				const o = $.store({ foo: 1, bar: 1 });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o.foo = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.bar = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to a single store, array", async () => {
				const o = $.store([1, 2]);

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o[2] = 3;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o[2] = 3;

				expect(calls).toBe(1);

				await tick();

				o.length = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to a single store, deep array", async () => {
				const o = $.store<{ value: number[]; length?: number }>({ value: [1, 2] });

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o.value[2] = 3;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.value[2] = 3;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(1);

				o.length = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to multiple stores", async () => {
				const o = $.store({ foo: { value: 1 }, bar: { value: 1 } });

				let calls = 0;

				$.store.on([o.foo, o.bar], () => (calls += 1));

				o.foo.value = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.bar.value = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to multiple primitives and stores", async () => {
				const o = $.store({ foo: { value: 1 }, bar: { value: 1 } });

				let calls = 0;

				$.store.on([() => o.foo.value, o.bar], () => (calls += 1));

				o.foo.value = 2;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.bar.value = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports listening to a single store under multiple, fully pre-traversed, parents", async () => {
				const value = { value: 1 };
				const o = $.store({ foo: { deep1: value }, bar: { deep2: value } });

				let calls = "";

				o.foo.deep1.value;
				o.bar.deep2.value;

				$.store.on(o.foo, () => (calls += "1"));
				$.store.on(o.bar, () => (calls += "2"));

				o.foo.deep1.value = 2;

				expect(calls).toBe("");

				await tick();

				expect(calls).toBe("12");

				o.bar.deep2.value = 3;

				expect(calls).toBe("12");

				await tick();

				expect(calls).toBe("1212");
			});

			it("supports listening to a raw observable", async () => {
				const o = $(1);

				let calls = "";

				$.store.on(o, () => (calls += "a"));
				$.store.on(
					() => o(),
					() => (calls += "b"),
				);

				expect(calls).toBe("");

				o(2);

				expect(calls).toBe("");

				await tick();

				expect(calls).toBe("ab");
			});

			it.skip("supports listening to a single store under multiple, not fully pre-traversed, parents", async () => {
				//TODO: This seems unimplementable without traversing the entire structure ahead of time, which is expensive

				const value = { value: 1 };
				const o = $.store({ foo: { deep1: value }, bar: { deep2: value } });

				let calls = "";

				$.store.on(o.foo, () => (calls += "1"));
				$.store.on(o.bar, () => (calls += "2"));

				o.foo.deep1.value = 2;

				expect(calls).toBe("");

				await delay(50);

				expect(calls).toBe("12");

				o.bar.deep2.value = 3;

				expect(calls).toBe("12");

				await delay(50);

				expect(calls).toBe("1212");
			});

			it("supports not reacting when setting a primitive property to itself", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.store.on(
					() => o.value,
					() => {
						calls += 1;
					},
				);

				expect(calls).toBe(0);

				o.value = 1;

				await tick();

				expect(calls).toBe(0);
			});

			it("supports not reacting when setting a non-primitive property to itself", async () => {
				const o = $.store({ deep: { value: 2 } });

				let calls = 0;

				$.store.on(o, () => {
					calls += 1;
				});

				expect(calls).toBe(0);

				o.deep = o.deep;

				await tick();

				expect(calls).toBe(0);
			});

			it("supports circular references", async () => {
				const circular = {} as Circular; // Made circular on the next line

				circular.circular = circular;

				const o = $.store(circular);

				let calls = 0;

				$.store.on(o, () => (calls += 1));

				o.circular.circular.circular.circular.circular.value = 1;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				o.circular.circular.circular.circular.circular.circular.circular.value = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});
		});

		describe("onRoots", () => {
			type Item = { id: string; value?: number; foo?: number; bar?: number };

			it("can detect additions", async () => {
				const store = $.store<Record<string, Item>>({ a: { id: "a" }, b: { id: "b" } });

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(2);
					expect(roots[0] === store.c).toBe(true);
					expect(roots[1] === store.d).toBe(true);
				});

				store.c = { id: "c" };
				store.d = { id: "d" };

				await tick();
			});

			it("can detect deletions", async () => {
				const store = $.store<Record<string, Item>>({ a: { id: "a" }, b: { id: "b" } });

				const a = store.a;
				const b = store.b;

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(2);
					expect(roots[0] === a).toBe(true);
					expect(roots[1] === b).toBe(true);
				});

				delete store.a;
				delete store.b;

				await tick();
			});

			it("can detect mutations", async () => {
				const store = $.store<{ a: Item; b: Item }>({ a: { id: "a" }, b: { id: "b" } });

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(2);
					expect(roots[0] === store.a).toBe(true);
					expect(roots[1] === store.b).toBe(true);
				});

				store.a.value = 1;
				store.b.value = 1;

				await tick();
			});

			it("can detect defined properties", async () => {
				const store = $.store<Record<string, Item>>({ a: { id: "a" }, b: { id: "b" } });

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(1);
					expect(roots[0] === store.c).toBe(true);
				});

				Object.defineProperty(store, "c", {
					enumerable: true,
					configurable: true,
					value: {
						id: "c",
					},
				});

				await tick();
			});

			it("can detect defined properties that overwrite", async () => {
				const store = $.store<{ a: Item; b: Item }>({ a: { id: "a" }, b: { id: "b" } });

				const a = store.a;

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(2);
					expect(roots[0] === a).toBe(true);
					expect(roots[1] === store.a).toBe(true);
				});

				Object.defineProperty(store, "a", {
					enumerable: true,
					configurable: true,
					value: {
						id: "c",
					},
				});

				await tick();
			});

			it("can deduplicate mutations", async () => {
				const store = $.store<{ a: Item; b: Item }>({ a: { id: "a" }, b: { id: "b" } });

				$.store._onRoots(store, (roots) => {
					expect(roots.length).toBe(2);
					expect(roots[0] === store.a).toBe(true);
					expect(roots[1] === store.b).toBe(true);
				});

				store.a.foo = 1;
				store.b.foo = 1;
				store.a.bar = 1;
				store.b.bar = 1;

				await tick();
			});

			it("supports circular references", async () => {
				const circular = {} as Circular; // Made circular on the next line

				circular.circular = circular;

				const store = $.store({ circular });

				let calls = 0;

				$.store._onRoots(store, (roots) => {
					calls += 1;
					expect(roots.length).toBe(1);
					expect(roots[0] === store.circular).toBe(true);
				});

				store.circular.circular.circular.circular.circular.value = 1;

				expect(calls).toBe(0);

				await tick();

				expect(calls).toBe(1);

				store.circular.circular.circular.circular.circular.circular.circular.value = 2;

				expect(calls).toBe(1);

				await tick();

				expect(calls).toBe(2);
			});

			it("supports only top-level stores", () => {
				const store = $.store({ a: { id: "a" }, b: { id: "b" } });

				try {
					$.store._onRoots(store.a, () => {});
				} catch (error) {
					expect(error instanceof Error).toBe(true);
					expect((error as Error).message).toBe("Only top-level stores are supported");
				}
			});
		});

		describe("reconcile", () => {
			it("reconciles a store with another", () => {
				const data = { foo: { deep: { value: 123, value2: true } }, arr1: ["a", "b", "c"], arr2: ["a", "b"] };
				const dataNext = {
					foo: { deep: { value: 321, value3: 123 } },
					arr1: ["d", "e"],
					arr2: ["d", "e", "f"],
					value: true,
				};

				const o = $.store<Record<string, unknown>>(data);

				expect(o).not.toEqual(dataNext);

				$.store.reconcile(o, dataNext);

				expect(o).toEqual(dataNext);
			});

			it("can shrink the size of a top-level array", () => {
				const data = ["a", "b", "c"];
				const dataNext = ["a", "b"];

				const o = $.store(data);

				expect(o).not.toEqual(dataNext);

				$.store.reconcile(o, dataNext);

				expect(o).toEqual(dataNext);
			});

			it("can grow the size of a top-level array", () => {
				const data = ["a", "b"];
				const dataNext = ["a", "b", "c"];

				const o = $.store(data);

				expect(o).not.toEqual(dataNext);

				$.store.reconcile(o, dataNext);

				expect(o).toEqual(dataNext);
			});
		});

		describe("untrack", () => {
			it("does nothing for primitives", () => {
				const o = $.store({ foo: $.store.untrack(123) });

				expect(o.foo).toBe(123);
			});

			it("supports bailing out of tracking for an outer object", async () => {
				const o = $.store($.store.untrack<{ value?: number }>({}));

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect($.isStore(o)).toBe(false);

				o.value = 123;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect($.isStore(o)).toBe(false);
			});

			it("supports bailing out of tracking for an inner object", async () => {
				const o = $.store({ foo: $.store.untrack<{ value?: number }>({}) });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect($.isStore(o.foo)).toBe(false);

				o.foo.value = 123;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect($.isStore(o.foo)).toBe(false);
			});
		});

		describe("unwrap", () => {
			it("supports unwrapping a plain object", () => {
				const wrapped = $.store({ value: [] });

				expect($.isStore(wrapped)).toBe(true);
				expect($.isStore(wrapped.value)).toBe(true);

				const unwrapped = $.store.unwrap(wrapped);

				expect($.isStore(unwrapped)).toBe(false);
				expect($.isStore(unwrapped.value)).toBe(false);
			});

			it("supports unwrapping an array", () => {
				const wrapped = $.store([{}]);

				expect($.isStore(wrapped)).toBe(true);
				expect($.isStore(wrapped[0])).toBe(true);

				const unwrapped = $.store.unwrap(wrapped);

				expect($.isStore(unwrapped)).toBe(false);
				expect($.isStore(unwrapped[0])).toBe(false);
			});

			it("supports wrapping, unwrapping, and re-wrapping without losing reactivity", async () => {
				const o = $.store({ foo: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				const rewrapped = $.store($.store.unwrap(o));

				rewrapped.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.foo).toBe(10);
				expect(rewrapped.foo).toBe(10);
			});

			it("supports unwrapping properly after setting a store into the other, directly", () => {
				const store1 = $.store<{ foo: number; deep?: { bar: number } }>({ foo: 1 });
				const store2 = $.store({ bar: 1 });

				store1.deep = store2;

				expect($.isStore(store1.deep)).toBe(true);
				expect($.isStore($.store.unwrap(store1).deep)).toBe(false);
			});

			it("supports unwrapping properly after setting a store into the other, with defineProperty", () => {
				const store1 = $.store<{ foo: number; deep?: { bar: number } }>({ foo: 1 });
				const store2 = $.store({ bar: 1 });

				Object.defineProperty(store1, "deep", {
					enumerable: true,
					configurable: true,
					value: store2,
				});

				expect($.isStore(store1.deep)).toBe(true);
				expect($.isStore($.store.unwrap(store1).deep)).toBe(false);
			});
		});
	});
});
