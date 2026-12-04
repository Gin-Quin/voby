import { describe, expect, it } from "bun:test";
import $ from "../src";
import { call, tick } from "./helpers";

describe("cleanup", () => {
	it("calls callbacks in reverse order", async () => {
		let sequence = "";

		const dispose = $.root((dispose) => {
			$.effect(() => {
				$.cleanup(() => (sequence += "a"));

				$.effect(() => {
					$.cleanup(() => (sequence += "A"));

					$.cleanup(() => (sequence += "B"));
				});

				$.effect(() => {
					$.cleanup(() => (sequence += "C"));

					$.cleanup(() => (sequence += "D"));
				});

				$.cleanup(() => (sequence += "b"));
			});

			return dispose;
		});

		await tick();

		expect(sequence).toBe("");

		dispose();

		expect(sequence).toBe("DCBAba");
	});

	it("does not cause the parent memo to re-execute", () => {
		const disposed = $(false);

		let calls = 0;

		const memo = $.memo(() => {
			calls += 1;

			if (disposed()) return;

			const o = $(0);

			o(0);

			$.cleanup(() => {
				o(o() + Math.random());
			});
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		disposed(true);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);
	});

	it("does not cause the parent effect to re-execute", async () => {
		const disposed = $(false);

		let calls = 0;

		$.effect(() => {
			calls += 1;

			if (disposed()) return;

			const o = $(0);

			o(0);

			$.cleanup(() => {
				o(o() + Math.random());
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		disposed(true);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("registers a function to be called when the parent computation is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			const memo = $.memo(() => {
				$.cleanup(() => {
					sequence += "a";
				});

				$.cleanup(() => {
					sequence += "b";
				});
			});

			memo();
			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent computation updates", () => {
		const o = $(0);

		let sequence = "";

		const memo = $.memo(() => {
			o();

			$.cleanup(() => {
				sequence += "a";
			});

			$.cleanup(() => {
				sequence += "b";
			});
		});

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("");

		o(1);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("ba");

		o(2);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("baba");

		o(3);

		expect(memo()).toBe(undefined);
		expect(sequence).toBe("bababa");
	});

	it("registers a function to be called when the parent effect is disposed", async () => {
		let sequence = "";

		await $.root(async (dispose) => {
			$.effect(() => {
				$.cleanup(() => {
					sequence += "a";
				});

				$.cleanup(() => {
					sequence += "b";
				});
			});

			await tick();

			dispose();

			expect(sequence).toBe("ba");
		});
	});

	it("registers a function to be called when the parent init effect is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.effect(
				() => {
					$.cleanup(() => {
						sequence += "a";
					});

					$.cleanup(() => {
						sequence += "b";
					});
				},
				{ sync: "init" },
			);

			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent sync effect is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.effect(
				() => {
					$.cleanup(() => {
						sequence += "a";
					});

					$.cleanup(() => {
						sequence += "b";
					});
				},
				{ sync: true },
			);

			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent sync memo is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.memo(
				() => {
					$.cleanup(() => {
						sequence += "a";
					});

					$.cleanup(() => {
						sequence += "b";
					});
				},
				{ sync: true },
			);

			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent context is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.context({}, () => {
				$.cleanup(() => {
					sequence += "a";
				});

				$.cleanup(() => {
					sequence += "b";
				});
			});

			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent suspense is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.suspense(false, () => {
				$.cleanup(() => {
					sequence += "a";
				});

				$.cleanup(() => {
					sequence += "b";
				});
			});

			dispose();
		});

		expect(sequence).toBe("ba");
	});

	it("registers a function to be called when the parent effect updates", async () => {
		const o = $(0);

		let sequence = "";

		$.effect(() => {
			o();

			$.cleanup(() => {
				sequence += "a";
			});

			$.cleanup(() => {
				sequence += "b";
			});
		});

		await tick();

		expect(sequence).toBe("");

		o(1);

		await tick();

		expect(sequence).toBe("ba");

		o(2);

		await tick();

		expect(sequence).toBe("baba");

		o(3);

		await tick();

		expect(sequence).toBe("bababa");
	});

	it("registers a function to be called when the parent root is disposed", () => {
		$.root((dispose) => {
			const o = $(0);

			let sequence = "";

			$.cleanup(() => {
				sequence += "a";
			});

			$.cleanup(() => {
				sequence += "b";
			});

			expect(sequence).toBe("");

			o(1);
			o(2);

			expect(sequence).toBe("");

			dispose();

			expect(sequence).toBe("ba");

			dispose();
			dispose();
			dispose();

			expect(sequence).toBe("ba");
		});
	});

	it("registers a function to be called when the parent suspense is disposed", () => {
		let sequence = "";

		$.root((dispose) => {
			$.suspense(false, () => {
				$.cleanup(() => {
					sequence += "a";
				});

				$.cleanup(() => {
					sequence += "b";
				});
			});

			dispose();

			expect(sequence).toBe("ba");
		});
	});

	it("returns undefined", () => {
		const result1 = $.cleanup(() => {});
		const result2 = $.cleanup(() => 123);
		const result3 = $.cleanup(() => () => {});

		expect(result1).toBe(undefined);
		expect(result2).toBe(undefined);
		expect(result3).toBe(undefined);
	});

	it("supports a callable object", async () => {
		const o = $(0);

		let sequence = "";

		$.effect(() => {
			o();

			const onCleanupA = {
				call: (thiz: unknown) => {
					sequence += "a";
					expect(thiz).toBe(onCleanupA);
				},
			};

			const onCleanupB = {
				call: (thiz: unknown) => {
					sequence += "b";
					expect(thiz).toBe(onCleanupB);
				},
			};

			$.cleanup(onCleanupA);

			$.cleanup(onCleanupB);
		});

		await tick();

		expect(sequence).toBe("");

		o(1);

		await tick();

		expect(sequence).toBe("ba");

		o(2);

		await tick();

		expect(sequence).toBe("baba");

		o(3);

		await tick();

		expect(sequence).toBe("bababa");
	});
});
