import { describe, expect, it } from "bun:test";
import $ from "../src";
import type { ObservableReadonly } from "../src/types";
import { isReadable, call, tick } from "./helpers";

describe("for", () => {
	describe("keyed", () => {
		it("calls the mapper function with an observable to the index", () => {
			const array = $(["a", "b", "c"]);
			const argsRaw: (() => unknown)[] = [];
			const args: unknown[] = [];

			const memo = $.for(array, (value, index) => {
				isReadable(index);
				argsRaw.push(index);
				args.push(index());
				return value;
			});

			expect([...memo()]).toEqual(["a", "b", "c"]);
			expect(argsRaw.map(call)).toEqual([0, 1, 2]);
			expect(args).toEqual([0, 1, 2]);

			array(["a", "b", "c", "d"]);

			expect(memo()).toEqual(["a", "b", "c", "d"]);
			expect(argsRaw.map(call)).toEqual([0, 1, 2, 3]);
			expect(args).toEqual([0, 1, 2, 3]);

			array(["d", "c", "a", "b"]);

			expect([...memo()]).toEqual(["d", "c", "a", "b"]);
			expect(argsRaw.map(call)).toEqual([2, 3, 1, 0]);
			expect(args).toEqual([0, 1, 2, 3]);
		});

		it("calls the mapper function with the raw index in some simple cases", () => {
			const array = ["a", "b", "c"];
			const args: unknown[] = [];

			const memo = $.for(array, (value, index) => {
				args.push(index);
				return value;
			});

			expect(memo()).toEqual(["a", "b", "c"]);
			expect(args).toEqual([0, 1, 2]);
		});

		it("disposes of any reactivity when the values array is emptied", () => {
			const array = $([1, 2, 3]);
			const args: unknown[] = [];

			const memo = $.for(array, (value) => {
				$.cleanup(() => {
					args.push(value);
				});
				return value;
			});

			expect([...memo()]).toEqual([1, 2, 3]);

			array([]);

			expect(memo()).toEqual([]);
			expect(args).toEqual([1, 2, 3]);
		});

		it("disposes of any reactivity when the parent computation is disposed", () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = $.root((dispose) => {
				const memo = $.memo(() => {
					const memo = $.for(array, (value) => {
						const memo = $.memo(() => {
							args.push(value());
						});
						memo();
					});
					memo();
				});
				memo();
				return dispose;
			});

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity when the parent effect is disposed", async () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = await $.root(async (dispose) => {
				$.effect(() => {
					const memo = $.for(array, (value) => {
						const memo = $.memo(() => {
							args.push(value());
						});
						memo();
					});
					memo();
				});
				await tick();
				return dispose;
			});

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity when the parent root is disposed", () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = $.root((dispose) => {
				const memo = $.for(array, (value) => {
					const memo = $.memo(() => {
						args.push(value());
					});
					memo();
				});
				memo();
				return dispose;
			});

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity created for items that got deleted", () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const memo = $.for(array, (value) => {
				const memo = $.memo(() => {
					args.push(value());
					return value();
				});
				return memo;
			});

			expect(memo().map(call)).toEqual([1, 2]);
			expect(args).toEqual([1, 2]);

			o1(11);

			expect(memo().map(call)).toEqual([11, 2]);
			expect(args).toEqual([1, 2, 11]);

			o2(22);

			expect(memo().map(call)).toEqual([11, 22]);
			expect(args).toEqual([1, 2, 11, 22]);

			array([o1]);

			expect(memo().map(call)).toEqual([11]);
			expect(args).toEqual([1, 2, 11, 22]);

			o1(111);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 2, 11, 22, 111]);

			o2(22);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 2, 11, 22, 111]);
		});

		it("disposes of any reactivity created for duplicated items", () => {
			const o = $(1);
			const array = $([o, o]);
			const args: unknown[] = [];

			const memo = $.for(array, (value) => {
				const memo = $.memo(() => {
					args.push(value());
					return value();
				});
				return memo;
			});

			expect(memo().map(call)).toEqual([1, 1]);
			expect(args).toEqual([1, 1]);

			o(11);

			expect(memo().map(call)).toEqual([11, 11]);
			expect(args).toEqual([1, 1, 11, 11]);

			o(22);

			expect(memo().map(call)).toEqual([22, 22]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22]);

			array([o]);

			expect(memo().map(call)).toEqual([22]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22]);

			o(111);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22, 111]);
		});

		it("renders only results for unknown values", () => {
			const array = $([1, 2, 3]);
			const args: unknown[] = [];

			const memo = $.for(array, (value) => {
				args.push(value);
				return value;
			});

			expect([...memo()]).toEqual([1, 2, 3]);
			expect(args).toEqual([1, 2, 3]);

			array([1, 2, 3, 4]);

			expect(memo()).toEqual([1, 2, 3, 4]);
			expect(args).toEqual([1, 2, 3, 4]);

			array([1, 2, 3, 4, 5]);

			expect(memo()).toEqual([1, 2, 3, 4, 5]);
			expect(args).toEqual([1, 2, 3, 4, 5]);
		});

		it("resolves the fallback value before returning it", () => {
			const result = $.for(
				[],
				() => () => 123,
				() => () => 321,
			) as ObservableReadonly<() => () => number>;

			isReadable(result);
			isReadable(result());
			isReadable(result()());

			expect(result()()()).toBe(321);
		});

		it("resolves the fallback once value before returning it, even if needed multiple times in a sequence", () => {
			const o = $([]);

			let calls = 0;

			const memo = $.for(
				o,
				() => () => 123,
				() => () => {
					calls += 1;
					return 321;
				},
			) as ObservableReadonly<() => () => number>;

			expect(calls).toBe(0);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);

			o([]);

			expect(calls).toBe(1);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);

			o([]);

			expect(calls).toBe(1);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);
		});

		it("resolves the mapped value before returning it", () => {
			const result = $.for([1], () => () => () => 123);

			isReadable(result);
			isReadable(result()[0]);
			isReadable(result()[0]!());

			expect(result()[0]!()()).toBe(123);
		});

		it("returns a memo to an empty array for an empty array and missing fallback", () => {
			expect($.for([], () => () => 123)()).toEqual([]);
		});

		it("returns a memo to fallback for an empty array and a provided fallback", () => {
			expect($.for([], () => () => 123, 123)()).toBe(123);
		});

		it("returns a memo to the same array if all values were cached", () => {
			const external = $(0);
			const values = $([1, 2, 3]);

			const valuesWithExternal = () => {
				external();
				return values();
			};

			let calls = 0;

			const result = $.for(valuesWithExternal, (value) => {
				calls += 1;
				return value;
			});

			expect(calls).toBe(0);

			const result1 = result();

			expect(calls).toBe(3);
			expect([...result1]).toEqual([1, 2, 3]);

			external(1);

			const result2 = result();

			expect(calls).toBe(3);
			expect([...result2]).toEqual([1, 2, 3]);
			expect(result1).toBe(result2);

			values([3, 2, 1]);

			const result3 = result();

			expect(calls).toBe(3);
			expect([...result3]).toEqual([3, 2, 1]);
			expect(result1).not.toBe(result3);

			values([3, 2]);

			const result4 = result();

			expect(calls).toBe(3);
			expect([...result4]).toEqual([3, 2]);

			external(2);

			const result5 = result();

			expect(calls).toBe(3);
			expect([...result5]).toEqual([3, 2]);
			expect(result4).toBe(result5);
		});

		it("works with an undefined array", () => {
			const memo = $.for(undefined, () => expect.unreachable());

			expect(memo().map(call)).toEqual([]);
		});

		it("works with an array of non-unique values", () => {
			const array = $([1, 1, 2]);
			const args: unknown[] = [];

			const memo = $.for(array, (value) => {
				const memo = $.memo(() => {
					args.push(value);
					return value;
				});
				return memo;
			});

			expect(memo().map(call)).toEqual([1, 1, 2]);
			expect(args).toEqual([1, 1, 2]);

			array([2, 2, 1]);

			expect(memo().map(call)).toEqual([2, 2, 1]);
			expect(args).toEqual([1, 1, 2, 2]);
		});
	});

	describe("unkeyed", () => {
		it("calls the mapper function with an observable to the index", () => {
			const array = $(["a", "b", "c"]);
			const argsRaw: (() => unknown)[] = [];
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value, index) => {
					isReadable(index);
					argsRaw.push(index);
					args.push(index());
					return value;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual(["a", "b", "c"]);
			expect(argsRaw.map(call)).toEqual([0, 1, 2]);
			expect(args).toEqual([0, 1, 2]);

			array(["a", "b", "c", "d"]);

			expect(memo().map(call)).toEqual(["a", "b", "c", "d"]);
			expect(argsRaw.map(call)).toEqual([0, 1, 2, 3]);
			expect(args).toEqual([0, 1, 2, 3]);

			array(["d", "c", "a", "b"]);

			expect(memo().map(call)).toEqual(["d", "c", "a", "b"]);
			expect(argsRaw.map(call)).toEqual([2, 3, 1, 0]);
			expect(args).toEqual([0, 1, 2, 3]);
		});

		it("calls the mapper function with the raw index in some simple cases", () => {
			const array = ["a", "b", "c"];
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value, index) => {
					args.push(index);
					return value;
				},
				{ unkeyed: true },
			);

			expect(memo()).toEqual(["a", "b", "c"]);
			expect(args).toEqual([0, 1, 2]);
		});

		it("calls the mapper function with an observable to the value", () => {
			const array = $(["a", "b", "c"]);
			const argsRaw: (() => unknown)[] = [];
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					isReadable(value);
					argsRaw.push(value);
					args.push(value());
					return value;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual(["a", "b", "c"]);
			expect(argsRaw.map(call)).toEqual(["a", "b", "c"]);
			expect(args).toEqual(["a", "b", "c"]);

			array(["a", "b", "c", "d"]);

			expect(memo().map(call)).toEqual(["a", "b", "c", "d"]);
			expect(argsRaw.map(call)).toEqual(["a", "b", "c", "d"]);
			expect(args).toEqual(["a", "b", "c", "d"]);

			array(["e", "b", "c", "d"]);

			expect(memo().map(call)).toEqual(["e", "b", "c", "d"]);
			expect(argsRaw.map(call)).toEqual(["e", "b", "c", "d"]);
			expect(args).toEqual(["a", "b", "c", "d"]);
		});

		it("disposes of any reactivity when the values array is emptied", () => {
			const array = $([1, 2, 3]);
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					$.cleanup(() => {
						args.push(value());
					});
					return value;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 2, 3]);
			expect(args).toEqual([]);

			array([]);

			expect(memo().map(call)).toEqual([]);
			expect(args).toEqual([1, 2, 3]);
		});

		it("disposes of any reactivity when the parent computation is disposed", async () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = $.root((dispose) => {
				const memo = $.memo(() => {
					const memo = $.for(
						array,
						(value) => {
							const memo = $.memo(() => {
								args.push(value());
							});
							$.effect(() => {
								memo();
							});
							return memo;
						},
						[],
						{ unkeyed: true },
					);
					memo();
				});
				memo();
				return dispose;
			});

			expect(args).toEqual([]);
			await tick();
			expect(args).toEqual([1, 2]);

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
			await tick();
			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity when the parent effect is disposed", async () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = $.root((dispose) => {
				$.effect(() => {
					const memo = $.for(
						array,
						(value) => {
							const memo = $.memo(() => {
								args.push(value());
							});
							$.effect(() => {
								memo();
							});
							return memo;
						},
						[],
						{ unkeyed: true },
					);
					memo();
				});
				return dispose;
			});

			expect(args).toEqual([]);
			await tick();
			expect(args).toEqual([1, 2]);

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
			await tick();
			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity when the parent root is disposed", async () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const dispose = $.root((dispose) => {
				const memo = $.for(
					array,
					(value) => {
						const memo = $.memo(() => {
							args.push(value());
						});
						$.effect(() => {
							memo();
						});
						return memo;
					},
					[],
					{ unkeyed: true },
				);
				$.effect(() => {
					memo();
				});
				return dispose;
			});

			expect(args).toEqual([]);
			await tick();
			expect(args).toEqual([1, 2]);

			dispose();

			expect(args).toEqual([1, 2]);

			o1(11);
			o2(22);

			expect(args).toEqual([1, 2]);
			await tick();
			expect(args).toEqual([1, 2]);
		});

		it("disposes of any reactivity created for items that got deleted", async () => {
			const o1 = $(1);
			const o2 = $(2);
			const array = $([o1, o2]);
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					const memo = $.memo(() => {
						args.push(value());
						return value();
					});
					return memo;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 2]);
			expect(args).toEqual([1, 2]);

			o1(11);

			expect(memo().map(call)).toEqual([11, 2]);
			expect(args).toEqual([1, 2, 11]);

			o2(22);

			expect(memo().map(call)).toEqual([11, 22]);
			expect(args).toEqual([1, 2, 11, 22]);

			array([o1]);

			expect(memo().map(call)).toEqual([11]);
			expect(args).toEqual([1, 2, 11, 22]);

			o1(111);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 2, 11, 22, 111]);

			o2(22);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 2, 11, 22, 111]);
		});

		it("disposes of any reactivity created for duplicated items", () => {
			const o = $(1);
			const array = $([o, o]);
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					return $.memo(() => {
						args.push(value());
						return value();
					});
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 1]);
			expect(args).toEqual([1, 1]);

			o(11);

			expect(memo().map(call)).toEqual([11, 11]);
			expect(args).toEqual([1, 1, 11, 11]);

			o(22);

			expect(memo().map(call)).toEqual([22, 22]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22]);

			array([o]);

			expect(memo().map(call)).toEqual([22]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22]);

			o(111);

			expect(memo().map(call)).toEqual([111]);
			expect(args).toEqual([1, 1, 11, 11, 22, 22, 111]);
		});

		it("renders only results for unknown values", () => {
			const array = $([1, 2, 3]);
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					args.push(value());
					return value;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 2, 3]);
			expect(args).toEqual([1, 2, 3]);

			array([1, 2, 3, 4]);

			expect(memo().map(call)).toEqual([1, 2, 3, 4]);
			expect(args).toEqual([1, 2, 3, 4]);

			array([1, 2, 3, 4, 5]);

			expect(memo().map(call)).toEqual([1, 2, 3, 4, 5]);
			expect(args).toEqual([1, 2, 3, 4, 5]);
		});

		it("reuses leftover items if possible", () => {
			const array = $([1, 2, 3]);
			const argsRaw: (() => unknown)[] = [];
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					argsRaw.push(value);
					args.push(value());
					return value;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 2, 3]);
			expect(argsRaw.map(call)).toEqual([1, 2, 3]);
			expect(args).toEqual([1, 2, 3]);

			array([1, 3, 4, 5]);

			expect(memo().map(call)).toEqual([1, 3, 4, 5]);
			expect(argsRaw.map(call)).toEqual([1, 4, 3, 5]);
			expect(args).toEqual([1, 2, 3, 5]);
		});

		it("resolves the fallback value before returning it", () => {
			const result = $.for(
				[],
				() => () => 123,
				() => () => 321,
				{ unkeyed: true },
			) as ObservableReadonly<() => () => number>;

			isReadable(result);
			isReadable(result());
			isReadable(result()());

			expect(result()()()).toBe(321);
		});

		it("resolves the fallback once value before returning it, even if needed multiple times in a sequence", () => {
			const o = $([]);

			let calls = 0;

			const memo = $.for(
				o,
				() => () => 123,
				() => () => {
					calls += 1;
					return 321;
				},
				{ unkeyed: true },
			) as ObservableReadonly<() => () => number>;

			expect(calls).toBe(0);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);

			o([]);

			expect(calls).toBe(1);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);

			o([]);

			expect(calls).toBe(1);
			expect(memo()()()).toBe(321);
			expect(calls).toBe(1);
		});

		it("resolves the mapped value before returning it", () => {
			const result = $.for([1], () => () => () => 123, [], { unkeyed: true });

			isReadable(result);
			isReadable(result()[0]);
			isReadable(result()[0]!());

			expect(result()[0]!()()).toBe(123);
		});

		it("returns a memo to an empty array for an empty array and missing fallback", () => {
			expect($.for([], () => () => 123)()).toEqual([]);
		});

		it("returns a memo to fallback for an empty array and a provided fallback", () => {
			expect($.for([], () => () => 123, 123)()).toBe(123);
		});

		it("returns a memo to the same array if all values were cached", () => {
			const external = $(0);
			const values = $([1, 2, 3]);

			const valuesWithExternal = () => {
				external();
				return values();
			};

			let calls = 0;

			const result = $.for(
				valuesWithExternal,
				(value) => {
					calls += 1;
					return value();
				},
				[],
				{ unkeyed: true },
			);

			expect(calls).toBe(0);

			const result1 = result();

			expect(calls).toBe(3);
			expect([...result1]).toEqual([1, 2, 3]);

			external(1);

			const result2 = result();

			expect(calls).toBe(3);
			expect([...result2]).toEqual([1, 2, 3]);
			expect(result1).toBe(result2);

			values([3, 2, 1]);

			const result3 = result();

			expect(calls).toBe(3);
			expect([...result3]).toEqual([3, 2, 1]);
			expect(result1).not.toBe(result3);

			values([3, 2]);

			const result4 = result();

			expect(calls).toBe(3);
			expect([...result4]).toEqual([3, 2]);

			external(2);

			const result5 = result();

			expect(calls).toBe(3);
			expect([...result5]).toEqual([3, 2]);
			expect(result4).toBe(result5);
		});

		//TODO: add a test for suspending pooled results

		it("supports pooling", () => {
			const array = $([1, 2, 3]);
			const args: unknown[] = [];

			const count = $(0);
			let calls = 0;

			const memo = $.for(
				array,
				(value) => {
					args.push(value());
					$.effect(
						() => {
							calls += 1;
							count();
						},
						{ sync: true },
					);
					return value;
				},
				[],
				{ unkeyed: true, pooled: true },
			);

			expect(memo().map(call)).toEqual([1, 2, 3]);
			expect(args).toEqual([1, 2, 3]);

			expect(calls).toBe(3);
			count((prev) => prev + 1);
			expect(calls).toBe(6);

			array([]);

			expect(memo().map(call)).toEqual([]);
			expect(args).toEqual([1, 2, 3]);

			expect(calls).toBe(6);
			count((prev) => prev + 1);
			expect(calls).toBe(6);

			array([1, 2, 3]);

			expect(memo().map(call)).toEqual([1, 2, 3]);
			expect(args).toEqual([1, 2, 3]);

			expect(calls).toBe(9);
			count((prev) => prev + 1);
			expect(calls).toBe(12);
		});

		it("works with an undefined array", () => {
			const memo = $.for(undefined, () => expect.unreachable(), [], { unkeyed: true });

			expect(memo().map(call)).toEqual([]);
		});

		it("works with an array of non-unique values", () => {
			const array = $([1, 1, 2]);
			const args: unknown[] = [];

			const memo = $.for(
				array,
				(value) => {
					const memo = $.memo(() => {
						args.push(value());
						return value();
					});
					return memo;
				},
				[],
				{ unkeyed: true },
			);

			expect(memo().map(call)).toEqual([1, 1, 2]);
			expect(args).toEqual([1, 1, 2]);

			array([2, 2, 1]);

			expect(memo().map(call)).toEqual([2, 2, 1]);
			expect(args).toEqual([1, 1, 2, 2]);
		});
	});
});
