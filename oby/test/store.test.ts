import { describe, expect, it } from "bun:test";
import $ from "../src";
import { SYMBOL_STORE_VALUES } from "../src/symbols";
import type { Marked } from "../src/types";
import { call, tick } from "./helpers";

describe("store", () => {
	describe("mutable", () => {
		describe("base", () => {
			it("is both a getter and a setter, for shallow primitive properties", () => {
				const o = $.store<{ value: number | undefined }>({ value: undefined });

				expect(o.value).toBe(undefined);

				o.value = 123;

				expect(o.value).toBe(123);

				o.value = 321;

				expect(o.value).toBe(321);

				o.value = undefined;

				expect(o.value).toBe(undefined);
			});

			it("is both a getter and a setter, for shallow non-primitive properties", () => {
				const obj1 = { foo: 123 };
				const obj2: number[] = [];

				const o = $.store<{ value: object }>({ value: obj1 });

				expect(o.value).toEqual(obj1);

				o.value = obj2;

				expect(o.value).toEqual(obj2);

				o.value = obj1;

				expect(o.value).toEqual(obj1);
			});

			it("is both a getter and a setter, for deep primitive properties", () => {
				const o = $.store<{ deep: { value: number | undefined } }>({ deep: { value: undefined } });

				expect(o.deep.value).toBe(undefined);

				o.deep.value = 123;

				expect(o.deep.value).toBe(123);

				o.deep.value = 321;

				expect(o.deep.value).toBe(321);

				o.deep.value = undefined;

				expect(o.deep.value).toBe(undefined);
			});

			it("is both a getter and a setter, for deep non-primitive properties", () => {
				const obj1 = { foo: 123 };
				const obj2: number[] = [];

				const o = $.store<{ deep: { value: object } }>({ deep: { value: obj1 } });

				expect(o.deep.value).toEqual(obj1);

				o.deep.value = obj2;

				expect(o.deep.value).toEqual(obj2);

				o.deep.value = obj1;

				expect(o.deep.value).toEqual(obj1);
			});

			it("creates a dependency in a memo when getting a shallow property", () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					return o.value;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(1);
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(2);
				expect(calls).toBe(2);

				o.value = 3;

				expect(calls).toBe(2);
				expect(memo()).toBe(3);
				expect(calls).toBe(3);
			});

			it("creates a dependency in an effect when getting a shallow property", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value = 3;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("creates a dependency in a memo when getting a deep property", () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					return o.deep.value;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(1);
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(2);
				expect(calls).toBe(2);

				o.deep.value = 3;

				expect(calls).toBe(2);
				expect(memo()).toBe(3);
				expect(calls).toBe(3);
			});

			it("creates a dependency in an effect when getting a deep property", async () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.deep.value = 3;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("creates a single dependency in an memo even if getting a shallow property multiple times", () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o.value;
					o.value;
					o.value;
					return o.value;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(1);
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(2);
				expect(calls).toBe(2);

				o.value = 3;

				expect(calls).toBe(2);
				expect(memo()).toBe(3);
				expect(calls).toBe(3);
			});

			it("creates a single dependency in an effect even if getting a shallow property multiple times", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
					o.value;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value = 3;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("creates a single dependency in a memo even if getting a deep property multiple times", async () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o.deep.value;
					o.deep.value;
					o.deep.value;
					return o.deep.value;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(1);
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(2);
				expect(calls).toBe(2);

				o.deep.value = 3;

				expect(calls).toBe(2);
				expect(memo()).toBe(3);
				expect(calls).toBe(3);
			});

			it("creates a single dependency in an effect even if getting a deep property multiple times", async () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value;
					o.deep.value;
					o.deep.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.deep.value = 3;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("does not access a getter when setting without a setter", () => {
				expect.assertions(2);

				const o = $.store({
					get value(): undefined {
						calls += 1;
						return undefined;
					},
				});

				let calls = 0;

				try {
					// @ts-expect-error The property only has a getter: writing it throws, on purpose
					o.value = 0;
				} catch (error) {
					expect(error instanceof Error).toBe(true);
				}

				expect(calls).toBe(0);
			});

			it("does not access a getter when performing an in property check", () => {
				const o = $.store({
					get value(): undefined {
						calls += 1;
						return undefined;
					},
				});

				let calls = 0;

				expect("value" in o).toBe(true);
				expect(calls).toBe(0);
			});

			it("does not create a dependency in a memo when creating", () => {
				let o!: { value: number };
				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o = $.store({ value: 1 });
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);
			});

			it("does not create a dependency in an effect when creating", async () => {
				let o!: { value: number };
				let calls = 0;

				$.effect(() => {
					calls += 1;
					o = $.store({ value: 1 });
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("does not create a dependency in a memo when setting a shallow property", () => {
				let o = $.store({ value: 0 });
				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o.value = 1;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);
			});

			it("does not create a dependency in an effect when setting a shallow property", async () => {
				let o = $.store({ value: 0 });
				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value = 1;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("does not create a dependency in a memo when getting a parent property of the one being updated", () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o.deep;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.deep.value = 3;

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);
			});

			it("does not create a dependency in an effect when getting a parent property of the one being updated", async () => {
				const o = $.store({ deep: { value: 1 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.deep.value = 2;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o.deep.value = 3;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("does create a dependency (on the parent) in a memo when setting a deep property", () => {
				//FIXME: This can't quite be fixed, it's a quirk of how mutable stores work

				const o = $.store<{ deep: { value?: number } }>({ deep: { value: 1 } });

				let calls = 0;

				const memo = $.memo(() => {
					calls += 1;
					o.deep.value = 2;
				});

				expect(calls).toBe(0);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.deep.value = 3;

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(1);

				o.deep = {};

				expect(calls).toBe(1);
				expect(memo()).toBe(undefined);
				expect(calls).toBe(2);
			});

			it("does create a dependency (on the parent) in an effect when setting a deep property", async () => {
				//FIXME: This can't quite be fixed, it's a quirk of how mutable stores work

				const o = $.store<{ deep: { value?: number } }>({ deep: { value: 1 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value = 2;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.deep.value = 3;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o.deep = {};

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("preserves references to existing stores, without re-proxying them", () => {
				const obj = { foo: 123 };
				const o1 = $.store({ value: obj });
				const o2 = $.store({ value: obj });
				const o3 = $.store({ value: o1 });
				const o4 = $.store({ value: o2 });

				expect(o1.value === o2.value).toBe(true);
				expect(o2.value === o3.value.value).toBe(true);
				expect(o3.value === o1).toBe(true);
				expect(o3.value.value === o4.value.value).toBe(true);
			});

			it.skip("preserves references to existing stores, without triggering dependents", async () => {
				const inner = $.store({ foo: 1 });
				const outer = $.store({ value: inner });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					outer.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				outer.value = inner;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				outer.value = outer.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				outer.value = $.store.unwrap(inner);

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("properly forgets about getters and setters when deleting them", () => {
				let calls = 0;

				const o = $.store<{ b?: number }>({
					get b(): number | undefined {
						calls += 1;
						return undefined;
					},
					set b(value: number | undefined) {
						calls += 1;
					},
				});

				delete o.b;

				o.b;
				o.b = 3;

				expect(calls).toBe(0);
			});

			it("respects the get proxy trap invariant about non-writable non-configurable properties", () => {
				type Properties = { nonConfigurable: object; nonWritable: object; nonConfigurableNonWritable: object };
				const object = Object.defineProperties(
					{} as Properties, // Gets them below
					{
						nonConfigurable: {
							value: {},
							configurable: false,
							writable: true,
						},
						nonWritable: {
							value: {},
							configurable: true,
							writable: false,
						},
						nonConfigurableNonWritable: {
							value: {},
							configurable: false,
							writable: false,
						},
					},
				);

				const o = $.store(object);

				expect($.isStore(o.nonConfigurable)).toBe(true);
				expect($.isStore(o.nonWritable)).toBe(true);
				expect($.isStore(o.nonConfigurableNonWritable)).toBe(false);
			});

			it("returns a frozen object as is", () => {
				const frozen = Object.freeze({ user: { name: "John" } });

				let o = $.store(frozen);

				expect(Object.isFrozen(o)).toBe(true);
				expect($.isStore(o)).toBe(false);

				expect(Object.isFrozen(o.user)).toBe(false);
				expect($.isStore(o.user)).toBe(false);
			});

			it("returns a deep frozen object as is", () => {
				const frozen = Object.freeze({ user: { name: "John" } });

				let o = $.store({ deep: frozen });

				expect(Object.isFrozen(o)).toBe(false);
				expect($.isStore(o)).toBe(true);

				expect(Object.isFrozen(o.deep)).toBe(true);
				expect($.isStore(o.deep)).toBe(false);
			});

			it("returns primitive values as is", () => {
				const o = $.store(123);

				expect(o).toBe(123);
			});

			it('returns unproxied "__proto__", "prototype" and "constructor" properties', () => {
				const a = {};
				const b = {};
				const c = {};
				const sa = $.store<Record<string, unknown>>({ prototype: a });
				const sb = $.store<Record<string, unknown>>({ __proto__: b });
				const sc = $.store({ constructor: c });

				expect($.isStore(sa.__proto__)).toBe(false);
				expect($.isStore(sb.prototype)).toBe(false);
				expect($.isStore(sc.constructor)).toBe(false);
			});

			it('returns unproxied "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "toSource", "toString", "valueOf", properties', async () => {
				const o = $.store<
					Partial<
						Record<
							| "hasOwnProperty"
							| "isPrototypeOf"
							| "propertyIsEnumerable"
							| "toLocaleString"
							| "toSource"
							| "toString"
							| "valueOf",
							unknown
						>
					>
				>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.hasOwnProperty;
					o.isPrototypeOf;
					o.propertyIsEnumerable;
					o.toLocaleString;
					o.toSource;
					o.toString;
					o.valueOf;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.hasOwnProperty = 1;
				o.isPrototypeOf = 1;
				o.propertyIsEnumerable = 1;
				o.toLocaleString = 1;
				o.toSource = 1;
				o.toString = 1;
				o.valueOf = 1;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("returns the value being set", () => {
				const o = $.store<{ value: number | undefined }>({ value: undefined });

				expect((o.value = 123)).toBe(123);
			});

			it("supports a custom equality function", () => {
				const equals = (next: unknown, prev: unknown) => (next as number) % 10 === (prev as number) % 10;
				const o = $.store({ value: 0 }, { equals });

				expect(o.value).toBe(0);

				o.value = 10;

				expect(o.value).toBe(0);

				o.value = 11;

				expect(o.value).toBe(11);
			});

			it("supports a false equality function", async () => {
				const o = $.store({ value: true }, { equals: false });

				let calls = 0;

				$.effect(() => {
					calls += 1;

					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = true;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports a custom equality function, when setting property descriptors", () => {
				const equals = (next: unknown, prev: unknown) => (next as number) % 10 === (prev as number) % 10;
				const o = $.store({ value: 0 }, { equals });

				expect(o.value).toBe(0);

				Object.defineProperty(o, "value", {
					configurable: true,
					enumerable: true,
					writable: true,
					value: 10,
				});

				expect(o.value).toBe(0);

				Object.defineProperty(o, "value", {
					configurable: true,
					enumerable: true,
					writable: true,
					value: 11,
				});

				expect(o.value).toBe(11);
			});

			it("supports a custom equality function, which is inherited also", () => {
				const equals = (next: unknown, prev: unknown) => (next as number) % 10 === (prev as number) % 10;
				const o = $.store({ nested: { value: 0 } }, { equals });

				expect(o.nested.value).toBe(0);

				o.nested.value = 10;

				expect(o.nested.value).toBe(0);

				o.nested.value = 11;

				expect(o.nested.value).toBe(11);
			});

			it("supports a custom equality function, which cannot be overridden", () => {
				const equals1 = (next: unknown, prev: unknown) => (next as number) % 10 === (prev as number) % 10;
				const equals2 = (next: unknown, prev: unknown) => next === "a";
				const other = $.store<{ value: number | string }>({ value: 0 }, { equals: equals2 });
				const o = $.store<{ value: number | string; other: typeof other }>({ value: 0, other }, { equals: equals1 });

				expect(o.value).toBe(0);

				o.value = 10;

				expect(o.value).toBe(0);

				o.value = 11;

				expect(o.value).toBe(11);

				o.value = "a";

				expect(o.value).toBe("a");

				// --------

				expect(o.other.value).toBe(0);

				o.other.value = 10;

				expect(o.other.value).toBe(10);

				o.other.value = 11;

				expect(o.other.value).toBe(11);

				o.other.value = "a";

				expect<number | string>(o.other.value).toBe(11); // Not "a": the assignment above narrows the type, not the value

				o.other.value = "b";

				expect(o.other.value).toBe("b");
			});

			it("supports setting functions as is", () => {
				const fn = () => {};
				const o = $.store({ value: () => {} });

				o.value = fn;

				expect(o.value).toBe(fn);
			});

			it("supports wrapping a plain object", () => {
				const o = $.store({});

				expect($.isStore(o)).toBe(true);
			});

			it("supports wrapping a deep array inside a plain object", () => {
				const o = $.store({ value: [] });

				expect($.isStore(o.value)).toBe(true);
			});

			it("supports wrapping a deep plain object inside a plain object", () => {
				const o = $.store({ value: {} });

				expect($.isStore(o.value)).toBe(true);
			});

			it("supports wrapping an array", () => {
				const o = $.store([]);

				expect($.isStore(o)).toBe(true);
			});

			it("supports wrapping a deep array inside an array", () => {
				const o = $.store([[]]);

				expect($.isStore(o[0])).toBe(true);
			});

			it("supports wrapping a deep plain object inside an array", () => {
				const o = $.store([{}]);

				expect($.isStore(o[0])).toBe(true);
			});

			it("supports reacting to deleting a shallow property", async () => {
				const o = $.store<{ value?: number }>({ value: 123 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports not reacting when deleting a shallow property that was undefined", async () => {
				const o = $.store<{ value?: undefined }>({ value: undefined });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports reacting to deleting a deep property", async () => {
				const o = $.store<{ deep: { value?: number } }>({ deep: { value: 123 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.deep.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports not reacting when deleting a deep property that was undefined", async () => {
				const o = $.store({ deep: { value: undefined } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.deep.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports not reacting when setting a primitive property to itself", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 1;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports not reacting when setting a non-primitive property to itself", async () => {
				const o = $.store({ deep: { value: 2 } });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.deep.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.deep = o.deep;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports not reacting when setting a non-primitive property to itself, when reading all values", async () => {
				const o = $.store<Marked<number[]>>([0]);

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o[SYMBOL_STORE_VALUES];
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o[0] = o[0]!;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports not reacting when reading the length on a array, when reading all values, if the length does not actually change", async () => {
				const o = $.store({ value: [0] });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value.length;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value.splice(0, 1, 1);

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports not reacting when reading the length on a non-array, when reading all values, if the length does not actually change", async () => {
				//TODO

				const o = $.store<Marked<{ length: number }>>({ length: 0 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o[SYMBOL_STORE_VALUES];
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.length = o.length;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
			});

			it("supports reacting to own keys", async () => {
				const o = $.store<{ foo?: number; bar: number; baz: number; qux?: number }>({ foo: 1, bar: 2, baz: 3 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.qux = 4;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.foo = 2;
				o.bar = 3;
				o.baz = 4;
				o.qux = 5;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(2);

				delete o.foo;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("supports reacting to properties read by a getter, for plain objects", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					get fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn).toBe(12);

				o.bar = 20;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
				expect(o.fn).toBe(30);
			});

			it.skip("supports reacting to properties read by a getter, for a class", async () => {
				class Class {
					foo = 1;
					bar = 2;
					get fn() {
						return this.foo + this.bar;
					}
				}

				const o = $.store(new Class());

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn).toBe(12);

				o.bar = 20;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
				expect(o.fn).toBe(30);
			});

			it("supports reacting to properties read by a regular function", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn();
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn()).toBe(12);

				o.bar = 20;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
				expect(o.fn()).toBe(30);
			});

			it("supports reacting to properties read by a regular function, called via the call method", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn.call(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn.call(o)).toBe(12);

				o.bar = 20;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
				expect(o.fn.call(o)).toBe(30);
			});

			it("supports reacting to properties read by a regular function, called via the apply method", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn.apply(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn.apply(o)).toBe(12);

				o.bar = 20;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
				expect(o.fn.apply(o)).toBe(30);
			});

			it("supports reacting to changes in the length property of an array, when indirectly deleting values", async () => {
				const o = $.store([1, 2, 3]);

				let calls = "";

				$.effect(() => {
					o[0];
					calls += "0";
				});

				$.effect(() => {
					o[1];
					calls += "1";
				});

				$.effect(() => {
					o[2];
					calls += "2";
				});

				expect(calls).toBe("");
				await tick();
				expect(calls).toBe("012");
				expect(o[0]).toBe(1);
				expect(o[1]).toBe(2);
				expect(o[2]).toBe(3);
				expect(o.length).toBe(3);

				o.length = 1;

				await tick();
				expect(calls).toBe("01212");
				expect(o[0]).toBe(1);
				expect(o[1]).toBe(undefined);
				expect(o[2]).toBe(undefined);
				expect(o.length).toBe(1);
			});

			it("supports reacting to changes in the length property of an array, when indirectly deleting the presence of properties", async () => {
				const o = $.store([1, 2, 3]);

				let calls = "";

				$.effect(() => {
					"0" in o;
					calls += "0";
				});

				$.effect(() => {
					"1" in o;
					calls += "1";
				});

				$.effect(() => {
					"2" in o;
					calls += "2";
				});

				expect(calls).toBe("");
				await tick();
				expect(calls).toBe("012");
				expect(0 in o).toBe(true);
				expect(1 in o).toBe(true);
				expect(2 in o).toBe(true);
				expect(o.length).toBe(3);

				o.length = 1;

				await tick();
				expect(calls).toBe("01212");
				expect(0 in o).toBe(true);
				expect(1 in o).toBe(false);
				expect(2 in o).toBe(false);
				expect(o.length).toBe(1);
			});

			it("supports reacting to changes in the length property of an array, when indirectly deleting some keys", async () => {
				const o = $.store([1, 2, 3]);

				let calls = 0;

				$.effect(() => {
					Object.keys(o);
					calls += 1;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.length = 1;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports reacting to changes in the length property of an array, when it happens indiretly by inserting a new item", async () => {
				const o = $.store(["foo"]);

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.join(" ");
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o[1] = "bar";

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o[3] = "baz";

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);
			});

			it("supports batching implicitly", async () => {
				const o = $.store({ foo: 1, bar: 2 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo;
					o.bar;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 10;
				o.bar = 20;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.foo).toBe(10);
				expect(o.bar).toBe(20);
			});

			it("supports batching setters automatically", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					set fn(increment: number) {
						this.foo += increment;
						this.bar += increment;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo;
					o.bar;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.fn = 1;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.foo).toBe(2);
				expect(o.bar).toBe(3);
			});

			it("supports batching deletions automatically", async () => {
				const o = $.store<{ foo?: number; bar: number }>({ foo: 1, bar: 2 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo;
					if ("foo" in o) {
					}
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.foo;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports batching additions automatically", async () => {
				const o = $.store<{ foo?: number; bar: number }>({ bar: 2 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.foo;
					if ("foo" in o) {
					}
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.foo = 1;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports reacting to changes in deep arrays", async () => {
				const o = $.store({ value: [1, 2] });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value.length;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value.pop();

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value.pop();

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);

				o.value.push(1);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(4);
			});

			it("supports reacting to changes in top-level arrays", async () => {
				const o = $.store([1, 2]);

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.length;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.pop();

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.pop();

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);

				o.push(1);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(4);
			});

			it("supports reacting to changes at a specific index in deep arrays", async () => {
				const o = $.store({ value: [1, 2] });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value[0];
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value.pop();

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o.value.push(10);

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o.value[0] = 123;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value.unshift(1);

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);

				o.value.unshift(1);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(3);

				o.value.unshift(2);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(4);
			});

			it("supports reacting to changes at a specific index in top-level arrays", async () => {
				const o = $.store([1, 2]);

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o[0];
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.pop();

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o.push(10);

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);

				o[0] = 123;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.unshift(1);

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(3);

				o.unshift(1);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(3);

				o.unshift(2);

				expect(calls).toBe(3);
				await tick();
				expect(calls).toBe(4);
			});

			it("supports reacting to changes on custom classes", async () => {
				class Foo {
					declare foo: number; // `declare`: a field would be defined on the store returned by the base class

					constructor() {
						this.foo = 0;
						return $.store(this);
					}
				}

				class Bar extends Foo {
					declare bar: number;

					constructor() {
						super();
						this.bar = 0;
						return $.store(this);
					}
				}

				const foo = new Foo();
				const bar = new Bar();

				let calls = "";

				$.effect(() => {
					foo.foo;
					calls += "f";
				});

				$.effect(() => {
					bar.bar;
					calls += "b";
				});

				expect(calls).toBe("");
				await tick();
				expect(calls).toBe("fb");

				foo.foo += 1;

				expect(calls).toBe("fb");
				await tick();
				expect(calls).toBe("fbf");

				bar.bar += 1;

				expect(calls).toBe("fbf");
				await tick();
				expect(calls).toBe("fbfb");
			});

			it("supports batching array methods automatically", async () => {
				const o = $.store({ value: [1, 2, 3] });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.value.forEach(() => {});
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value.forEach((value, index) => {
					o.value[index] = value * 2;
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports reacting to in property checks, deleting", async () => {
				const o = $.store({ value: undefined });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				delete o.value;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports reacting to in property checks, adding", async () => {
				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = undefined;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value = undefined;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(2);
			});

			it.skip("supports reacting to hasOwnProperty property checks, deleting", async () => {
				// This is problematic to support, too many built-ins read descriptors, with no intention of tracking

				const o = $.store({ value: undefined });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if (o.hasOwnProperty("value")) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				delete o.value;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				delete o.value;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(2);
			});

			it.skip("supports reacting to hasOwnProperty property checks, adding", async () => {
				// This is problematic to support, too many built-ins read descriptors, with no intention of tracking

				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if (o.hasOwnProperty("value")) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = undefined;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);

				o.value = undefined;

				expect(calls).toBe(2);
				await tick();
				expect(calls).toBe(2);
			});

			it("survives reading a value inside a discarded root", async () => {
				const o = $.store({ value: 123 });

				let calls = 0;

				$.root((dispose) => {
					o.value;

					$.root(() => {
						o.value;
					});

					dispose();
				});

				$.effect(() => {
					calls += 1;

					o.value;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);

				o.value = 321;

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
			});

			it("supports reacting to changes of keys caused by Object.defineProperty, adding enumerable property", async () => {
				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(undefined);

				Object.defineProperty(o, "value", {
					enumerable: true,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.value).toBe(123);
			});

			it("supports reacting to changes of keys caused by Object.defineProperty, deleting enumerable property", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(1);

				Object.defineProperty(o, "value", {
					enumerable: false,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.value).toBe(123);
			});

			it("supports not reacting to changes of keys caused by Object.defineProperty, overriding enumerable property", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(1);

				Object.defineProperty(o, "value", {
					enumerable: true,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(123);
			});

			it("supports not reacting to changes of keys caused by Object.defineProperty, adding non-enumerable property", async () => {
				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					Object.keys(o);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(undefined);

				Object.defineProperty(o, "value", {
					enumerable: false,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(123);
			});

			it("supports reacting to changes of in caused by Object.defineProperty, adding enumerable property", async () => {
				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(undefined);

				Object.defineProperty(o, "value", {
					enumerable: true,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.value).toBe(123);
			});

			it("supports not reacting to changes of in caused by Object.defineProperty, making the property non-enumerable", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(1);

				Object.defineProperty(o, "value", {
					enumerable: false,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(123);
			});

			it("supports not reacting to changes of in caused by Object.defineProperty, overriding enumerable property", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(1);

				Object.defineProperty(o, "value", {
					enumerable: true,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(123);
			});

			it("supports reacting to changes of in caused by Object.defineProperty, adding non-enumerable property", async () => {
				const o = $.store<{ value?: unknown }>({});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					if ("value" in o) {
					}
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.value).toBe(undefined);

				Object.defineProperty(o, "value", {
					enumerable: false,
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.value).toBe(123);
			});

			it("supports reacting to changes in getters caused by Object.defineProperty, addition", async () => {
				const o = $.store<{ foo: number; bar: number; fn?: number }>({ foo: 1, bar: 2 });

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.fn);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([undefined]);

				Object.defineProperty(o, "fn", {
					get: function () {
						return this.foo + this.bar;
					},
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(args).toEqual([undefined, 3]);
			});

			it("supports reacting to changes in getters caused by Object.defineProperty, override with value", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					get fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.fn);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([3]);

				Object.defineProperty(o, "fn", {
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(args).toEqual([3, 123]);
			});

			it("supports reacting to changes in getters caused by Object.defineProperty, override with new getter", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					get fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.fn);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([3]);

				Object.defineProperty(o, "fn", {
					get: function () {
						return (this.foo + this.bar) * 10;
					},
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(args).toEqual([3, 30]);
			});

			it("supports not reacting to changes in getters caused by Object.defineProperty, override with same getter", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					get fn() {
						return this.foo + this.bar;
					},
				});

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.fn);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([3]);

				Object.defineProperty(o, "fn", {
					get: Object.getOwnPropertyDescriptor(o, "fn")!.get,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([3]);
			});

			it("supports not reacting to changes for a provably equivalent property descriptors set by Object.defineProperty", async () => {
				const o = $.store({
					foo: 1,
					bar: 2,
					get baz() {
						return 1;
					},
					set baz(value) {},
				});

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.foo);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([1]);

				Object.defineProperty(o, "foo", Object.getOwnPropertyDescriptor(o, "foo")!);
				Object.defineProperty(o, "bar", Object.getOwnPropertyDescriptor(o, "bar")!);
				Object.defineProperty(o, "baz", Object.getOwnPropertyDescriptor(o, "baz")!);

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([1]);
			});

			it("supports reacting to changes in setters caused by Object.defineProperty, addition", async () => {
				const o = $.store<{ foo: number; bar: number; fn?: number; _fn?: number }>({ foo: 1, bar: 2 });

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn = 3;
					o.fn;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o.fn).toBe(3);
				expect(o._fn).toBe(undefined);

				Object.defineProperty(o, "fn", {
					set: function (value: number) {
						return (this._fn = value * 10);
					},
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(o.fn).toBe(undefined);
				expect(o._fn).toBe(30);
			});

			it.skip("supports reacting to changes in setters caused by Object.defineProperty, override with new setter", async () => {
				//TODO: Maybe too expensive to support

				const o = $.store<{ foo: number; bar: number; fn: number; _fn?: number }>({
					foo: 1,
					bar: 2,
					set fn(value: number) {
						this._fn = value;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn = 3;
					o.fn;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o._fn).toBe(3);

				Object.defineProperty(o, "fn", {
					set: function (value: number) {
						return (this._fn = value * 10);
					},
				});

				expect(calls).toBe(1);
				await tick();
				// t.is ( calls, 2 );
				// t.is ( o._fn, 30 );
			});

			it("supports not reacting to changes in setters caused by Object.defineProperty, override with same setter", async () => {
				const o = $.store<{ foo: number; bar: number; fn: number; _fn?: number }>({
					foo: 1,
					bar: 2,
					set fn(value: number) {
						this._fn = value;
					},
				});

				let calls = 0;

				$.effect(() => {
					calls += 1;
					o.fn = 3;
					o.fn;
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(o._fn).toBe(3);

				Object.defineProperty(o, "fn", {
					set: Object.getOwnPropertyDescriptor(o, "fn")!.set,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(o._fn).toBe(3);
			});

			it("supports reacting to changes of value caused by Object.defineProperty", async () => {
				const o = $.store({ value: 1 });

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.value);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([1]);

				Object.defineProperty(o, "value", {
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(2);
				expect(args).toEqual([1, 123]);
			});

			it("supports not reacting to changes of value caused by Object.defineProperty", async () => {
				const o = $.store({ value: 123 });

				let calls = 0;
				let args: unknown[] = [];

				$.effect(() => {
					calls += 1;
					args.push(o.value);
				});

				expect(calls).toBe(0);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([123]);

				Object.defineProperty(o, "value", {
					value: 123,
				});

				expect(calls).toBe(1);
				await tick();
				expect(calls).toBe(1);
				expect(args).toEqual([123]);
			});

			it("treats number and string properties the same way", async () => {
				const o = $.store([0]);

				let callsNumber = 0;
				let callsString = 0;

				$.effect(() => {
					callsNumber += 1;
					o[0];
				});

				$.effect(() => {
					callsString += 1;
					o["0"];
				});

				expect(callsNumber).toBe(0);
				expect(callsString).toBe(0);
				await tick();
				expect(callsNumber).toBe(1);
				expect(callsString).toBe(1);

				o[0] = 1;

				expect(callsNumber).toBe(1);
				expect(callsString).toBe(1);
				await tick();
				expect(callsNumber).toBe(2);
				expect(callsString).toBe(2);

				o["0"] = 2;

				expect(callsNumber).toBe(2);
				expect(callsString).toBe(2);
				await tick();
				expect(callsNumber).toBe(3);
				expect(callsString).toBe(3);
			});
		});
	});
});
