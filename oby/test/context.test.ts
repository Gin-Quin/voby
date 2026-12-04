import { describe, expect, it } from "bun:test";
import $ from "../src";
import { tick } from "./helpers";

describe("context", () => {
	it("can read and write context values inside an effect", async () => {
		$.effect(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				expect($.context(name)).toBe(value);
			});
		});

		await tick();
	});

	it("can read and write context values inside a memo", () => {
		const memo = $.memo(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				expect($.context(name)).toBe(value);
			});
		});

		memo();
	});

	it("can read and write context values inside a root", () => {
		$.root(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				expect($.context(name)).toBe(value);
			});
		});
	});

	it("can read and write context values inside a suspense", () => {
		$.suspense(false, () => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				expect($.context(name)).toBe(value);
			});
		});
	});

	it("can read and write context values inside a deep effect", async () => {
		$.effect(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				$.effect(() => {
					expect($.context(name)).toBe(value);
				});
			});
		});

		await tick();
	});

	it("can read and write context values inside a deep memo", () => {
		const memo1 = $.memo(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				const memo2 = $.memo(() => {
					expect($.context(name)).toBe(value);
				});

				memo2();
			});
		});

		memo1();
	});

	it("can read and write context values inside a deep root", () => {
		$.root(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				$.root(() => {
					expect($.context(name)).toBe(value);
				});
			});
		});
	});

	it("can read and write context values inside a deep suspense", () => {
		$.suspense(false, () => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				$.suspense(false, () => {
					expect($.context(name)).toBe(value);
				});
			});
		});
	});

	it("returns whatever the function returns when setting", async () => {
		$.effect(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			const ret = $.context(context, () => 123);

			expect(ret).toBe(123);
		});

		await tick();
	});

	it("returns undefined for unknown contexts", async () => {
		$.effect(() => {
			const ctx = Symbol();

			expect($.context(ctx)).toBe(undefined);
		});

		await tick();
	});

	it("supports overriding the outer context", () => {
		$.root(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const context = { [name]: value };

			$.context(context, () => {
				expect($.context(name)).toBe(value);

				$.root(() => {
					const name2 = Symbol();
					const value2 = { foo: 321 };
					const context2 = { [name2]: value2 };

					$.context(context2, () => {
						expect($.context(name)).toBe(value);
						expect($.context(name2)).toBe(value2);
					});
				});

				expect($.context(name)).toBe(value);
			});
		});
	});

	it("supports setting the value to undefined", async () => {
		$.effect(() => {
			const name = Symbol();
			const value = { foo: 123 };
			const contextYes = { [name]: value };
			const contextNo = { [name]: undefined };

			$.context(contextYes, () => {
				$.context(contextNo, () => {
					expect($.context(name)).toBe(undefined);
				});
			});
		});

		await tick();
	});
});
