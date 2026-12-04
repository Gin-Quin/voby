import { describe, expect, it } from "bun:test";
import $ from "../src";
import { call, tick } from "./helpers";

describe("suspense", () => {
	it("can accept a primitive falsy condition", async () => {
		const o = $(0);
		const suspended = 0;

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("can accept a primitive truthy condition", async () => {
		const o = $(0);
		const suspended = 1;

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		o(1);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);
	});

	it("can accept a function condition", async () => {
		const o = $(0);
		const suspended = $(true);
		const condition = () => !suspended();

		let calls = 0;

		$.suspense(condition, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(false);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);
	});

	it("can suspend and unsuspend again when the condition changes", async () => {
		const o = $(0);
		const suspended = $<boolean | number>(false); // Also set to numbers below, truthy and falsy

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(true);
		suspended(true);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);

		suspended(false);
		suspended(false);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		suspended(1);
		suspended(1);

		o(2);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(2);

		suspended(0);
		suspended(0);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(3);
	});

	it("can suspend and unsuspend the execution of a an effect", async () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);

		suspended(false);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("can suspend and unsuspend the execution of a sync effect", () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(
				() => {
					calls += 1;

					o();
				},
				{ sync: true },
			);
		});

		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);

		suspended(false);

		expect(calls).toBe(2);
	});

	it("can suspend and unsuspend the execution of an effect created in a context", async () => {
		const o = $(0);
		const suspended = $(false);

		let sequence = "";

		$.suspense(suspended, () => {
			$.context({}, () => {
				sequence += "a";

				$.effect(() => {
					sequence += "b";

					o();
				});
			});
		});

		expect(sequence).toBe("a");
		await tick();
		expect(sequence).toBe("ab");

		suspended(true);

		o(1);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("ab");

		suspended(false);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("abb");
	});

	it("can suspend and unsuspend the execution of an effect created in an effect", async () => {
		const o = $(0);
		const suspended = $(false);

		let sequence = "";

		$.suspense(suspended, () => {
			$.effect(() => {
				sequence += "a";

				$.effect(() => {
					sequence += "b";

					o();
				});
			});
		});

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("ab");

		suspended(true);

		o(1);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("ab");

		suspended(false);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("abb");
	});

	it("can suspend and unsuspend the execution of an effect created in a memo", async () => {
		const o = $(0);
		const suspended = $(false);

		let sequence = "";

		$.suspense(suspended, () => {
			const memo = $.memo(() => {
				sequence += "a";

				$.effect(() => {
					sequence += "b";

					o();
				});
			});

			memo();
		});

		expect(sequence).toBe("a");
		await tick();
		expect(sequence).toBe("ab");

		suspended(true);

		o(1);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("ab");

		suspended(false);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("abb");
	});

	it("can suspend and unsuspend the execution of an effect created in a root", async () => {
		const o = $(0);
		const suspended = $(false);

		let sequence = "";

		$.suspense(suspended, () => {
			$.root(() => {
				sequence += "a";

				$.effect(() => {
					sequence += "b";

					o();
				});
			});
		});

		expect(sequence).toBe("a");
		await tick();
		expect(sequence).toBe("ab");

		suspended(true);

		o(1);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("ab");

		suspended(false);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("abb");
	});

	it("can suspend and unsuspend the execution of an effect created in a for", async () => {
		const o = $(0);
		const suspended = $(false);
		const array = [1, 2, 3];

		let calls = 0;

		$.suspense(suspended, () => {
			const memo = $.for(
				array,
				() => {
					$.effect(() => {
						calls += 1;
						o();
					});
				},
				[],
				{ unkeyed: true },
			);
			memo();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(3);

		suspended(true);

		o(1);

		expect(calls).toBe(3);
		await tick();
		expect(calls).toBe(3);

		suspended(false);

		expect(calls).toBe(3);
		await tick();
		expect(calls).toBe(6);
	});

	it("can suspend and unsuspend the execution of an effect created in a forValue", async () => {
		const o = $(0);
		const suspended = $(false);
		const array = [1, 2, 3];

		let calls = 0;

		$.suspense(suspended, () => {
			const memo = $.for(
				array,
				() => {
					$.effect(() => {
						calls += 1;
						o();
					});
				},
				[],
				{ unkeyed: true },
			);
			memo();
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(3);

		suspended(true);

		o(1);

		expect(calls).toBe(3);
		await tick();
		expect(calls).toBe(3);

		suspended(false);

		expect(calls).toBe(3);
		await tick();
		expect(calls).toBe(6);
	});

	it("can suspend and unsuspend the execution of an effect created in a suspense", async () => {
		const o = $(0);
		const suspended = $(false);

		let sequence = "";

		$.suspense(suspended, () => {
			$.suspense(false, () => {
				sequence += "a";

				$.effect(() => {
					sequence += "b";

					o();
				});
			});
		});

		expect(sequence).toBe("a");
		await tick();
		expect(sequence).toBe("ab");

		suspended(true);

		o(1);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("ab");

		suspended(false);

		expect(sequence).toBe("ab");
		await tick();
		expect(sequence).toBe("abb");
	});

	it("can unsuspend only when all parents are unsuspended too", async () => {
		const o = $(0);
		const a = $(true);
		const b = $(true);
		const c = $(true);

		let sequence = "";

		$.suspense(a, () => {
			$.effect(() => {
				sequence += "a";

				o();
			});

			$.suspense(b, () => {
				$.effect(() => {
					sequence += "b";

					o();
				});

				$.suspense(c, () => {
					$.effect(() => {
						sequence += "c";

						o();
					});
				});
			});
		});

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("");

		c(false);

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("");

		b(false);

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("");

		a(false);

		expect(sequence).toBe("");
		await tick();
		expect(sequence).toBe("abc");
	});

	it("can suspend a lazily-crated effect", async () => {
		const o = $(0);
		const lazy = $(false);
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			const memo = $.memo(() => {
				if (!lazy()) return;

				$.effect(() => {
					calls += 1;

					o();
				});
			});

			$.effect(
				() => {
					memo();
				},
				{ suspense: false },
			);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		lazy(true);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);
	});

	it("can suspend a lazily-crated suspense", async () => {
		const o = $(0);
		const lazy = $(false);
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			const memo = $.memo(() => {
				if (!lazy()) return;

				$.suspense(false, () => {
					$.effect(() => {
						calls += 1;

						o();
					});
				});
			});

			$.effect(
				() => {
					memo();
				},
				{ suspense: false },
			);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		lazy(true);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);
	});

	it("can not suspend an effect with suspense disabled", async () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(
				() => {
					calls += 1;

					o();
				},
				{ suspense: false },
			);
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);

		suspended(false);

		expect(calls).toBe(2);
		await tick();
		expect(calls).toBe(2);
	});

	it("can not suspend a memo", () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		const memo = $.suspense(suspended, () => {
			return $.memo(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);

		suspended(false);

		expect(calls).toBe(2);
		expect(memo()).toBe(undefined);
		expect(calls).toBe(2);
	});

	it("does not call immediately an unsuspended async effect", async () => {
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;
			});
		});

		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);

		await tick();

		expect(calls).toBe(1);
	});

	it("does call immediately a sync effect", async () => {
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(
				() => {
					calls += 1;
				},
				{ sync: true },
			);
		});

		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(1);
	});

	it("does call immediately an init effect", async () => {
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(
				() => {
					calls += 1;
				},
				{ sync: "init" },
			);
		});

		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(1);
	});

	it("returns whatever the function returns", () => {
		const result = $.suspense(false, () => {
			return 123;
		});

		expect(result).toBe(123);
	});

	it("starts unsuspended with no parent and a false condition", async () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(suspended, () => {
			$.effect(() => {
				calls += 1;

				o();
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);

		suspended(false);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("starts unsuspended with an unsuspended parent and a false condition", async () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(false, () => {
			$.suspense(suspended, () => {
				$.effect(() => {
					calls += 1;

					o();
				});
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		suspended(true);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(1);

		suspended(false);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("starts suspended with a suspended parent and a false condition", async () => {
		const o = $(0);
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			$.suspense(false, () => {
				$.effect(() => {
					calls += 1;

					o();
				});
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(1);

		o(1);

		expect(calls).toBe(1);
		await tick();
		expect(calls).toBe(2);
	});

	it("starts suspended with an unuspended parent and a true condition", async () => {
		const o = $(0);
		const suspended = $(false);

		let calls = 0;

		$.suspense(suspended, () => {
			$.suspense(true, () => {
				$.effect(() => {
					calls += 1;

					o();
				});
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);
	});

	it("starts suspended with a suspended parent and a true condition", async () => {
		const o = $(0);
		const suspended = $(true);

		let calls = 0;

		$.suspense(suspended, () => {
			$.suspense(true, () => {
				$.effect(() => {
					calls += 1;

					o();
				});
			});
		});

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);

		suspended(false);

		expect(calls).toBe(0);
		await tick();
		expect(calls).toBe(0);
	});

	it("supports cleaning up suspended, but executed, effects", async () => {
		const suspended = $(false);

		let calls = 0;

		await $.root(async (dispose) => {
			$.suspense(suspended, () => {
				$.effect(() => {
					$.cleanup(() => {
						calls += 1;
					});
				});
			});

			await tick();

			suspended(true);

			expect(calls).toBe(0);

			dispose();

			expect(calls).toBe(1);
		});
	});

	it("supports not cleaning suspended, and never executed, effects", async () => {
		const suspended = $(true);

		let calls = 0;

		await $.root(async (dispose) => {
			$.suspense(suspended, () => {
				$.effect(() => {
					$.cleanup(() => {
						calls += 1;
					});
				});
			});

			await tick();

			dispose();

			expect(calls).toBe(0);
		});
	});

	it("supports unsuspending with a disposed always-suspended effect without causing the effect to be executed", async () => {
		const suspended = $(true);

		let calls = 0;

		await $.suspense(suspended, () => {
			return $.root(async (dispose) => {
				$.effect(() => {
					calls += 1;
				});

				await tick();

				dispose();

				suspended(false);

				await tick();

				expect(calls).toBe(0);
			});
		});
	});
});
