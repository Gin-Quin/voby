import { describe, expect, it } from "bun:test";
import $ from "../src";
import { isReadable, settle, type ResolvedTwice } from "./helpers";

describe("tryCatch", () => {
	//TODO: These "settle" calls look a bit ugly, but maybe no way around them with a lazy system?

	it("can catch and recover from errors", () => {
		const o = $(false);

		let err: Error | undefined;
		let recover: (() => void) | undefined;

		const fallback = ({ error, reset }: { error: Error; reset: () => void }) => {
			err = error;
			recover = reset;
			return "fallback";
		};

		const regular = () => {
			if (o()) throw "whoops";
			return "regular";
		};

		const memo = $.tryCatch(regular, fallback);

		expect(settle(memo)).toBe("regular");

		o(true);

		expect(settle(memo)).toBe("fallback");
		expect(err instanceof Error).toBe(true);
		expect(err!.message).toBe("whoops");

		o(false);

		recover!();

		expect(settle(memo)).toBe("regular");
	});

	it("casts thrown errors to Error instances", () => {
		const fallback = ({ error }: { error: Error }) => {
			expect(error instanceof Error).toBe(true);
			expect(error.message).toBe("err");
		};

		const regular = () => {
			throw "err";
		};

		const memo = $.tryCatch(regular, fallback);

		settle(memo);
	});

	it("resolves the fallback before returning it", () => {
		const result = $.tryCatch(
			() => {
				throw "err";
			},
			() => () => () => 123,
		);

		settle(result);

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(123);
	});

	it("resolves the value before returning it", () => {
		const result = $.tryCatch(
			() => () => 123,
			() => {},
		) as ResolvedTwice<number>;

		settle(result);

		isReadable(result);
		isReadable(result());
		isReadable(result()());

		expect(result()()()).toBe(123);
	});

	it("supports error handlers that throw", () => {
		let calls = "";

		const result = $.tryCatch(
			() => {
				return $.tryCatch(
					() => {
						return $.memo(() => {
							throw new Error();
						});
					},
					() => {
						calls += "b";
						throw new Error();
						calls += "c";
					},
				);
			},
			() => {
				calls += "a";
			},
		);

		settle(result);
		settle(result); //FIXME: Is is correct that this is needed though?

		expect(calls).toBe("ba");
	});
});
