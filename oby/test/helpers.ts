import { expect } from "bun:test";
import { setTimeout as delay } from "node:timers/promises";
import $ from "../src";
import isObservableFrozen from "../src/methods/is_observable_frozen";
import isObservableReadable from "../src/methods/is_observable_readable";
import isObservableWritable from "../src/methods/is_observable_writable";
import type { ObservableReadonly } from "../src/types";

/** An observable as these checks see it: callable, and without the members of older observables */
type Inspected = ((value?: unknown) => unknown) & { read?: unknown; write?: unknown; value?: unknown };

/** What a value checked to be an observable is: its callable part, if its type has one */
type Checked<T> = [Extract<T, Function>] extends [never] ? ObservableReadonly : Extract<T, Function>;

export function isFrozen<T>(input: T): asserts input is T & Checked<T> {
	const value = input as Inspected; // Checked to be an observable right below

	expect($.isObservable(value)).toBe(true);
	expect(isObservableFrozen(value)).toBe(true);
	expect(typeof value.read === "undefined").toBe(true);
	expect(typeof value.write === "undefined").toBe(true);
	expect(typeof value.value === "undefined").toBe(true);
	expect(typeof value.bind === "function").toBe(true);
	expect(typeof value.apply === "function").toBe(true);

	expect(() => value(Math.random())).toThrow("A readonly Observable can not be updated");
}

export function isReadable<T>(input: T): asserts input is T & Checked<T> {
	const value = input as Inspected; // Checked to be an observable right below

	expect($.isObservable(value)).toBe(true);
	expect(isObservableFrozen(value) || isObservableReadable(value)).toBe(true);
	// t.true ( isObservableReadable ( value ) );
	expect(typeof value.read === "undefined").toBe(true);
	expect(typeof value.write === "undefined").toBe(true);
	expect(typeof value.value === "undefined").toBe(true);
	expect(typeof value.bind === "function").toBe(true);
	expect(typeof value.apply === "function").toBe(true);

	expect(() => value(Math.random())).toThrow("A readonly Observable can not be updated");
}

export function isWritable<T>(input: T): asserts input is T & Checked<T> {
	const value = input as Inspected; // Checked to be an observable right below

	expect($.isObservable(value)).toBe(true);
	expect(isObservableWritable(value)).toBe(true);
	expect(typeof value.read === "undefined").toBe(true);
	expect(typeof value.write === "undefined").toBe(true);
	expect(typeof value.value === "undefined").toBe(true);
	expect(typeof value.bind === "function").toBe(true);
	expect(typeof value.apply === "function").toBe(true);
}

export const call = <T>(fn: () => T): T => {
	return fn();
};

export const settle = (value: unknown): unknown => {
	let resolvedValue: unknown;

	$.effect(
		() => {
			let temp = value;

			while (typeof temp === "function") {
				temp = temp();
			}

			resolvedValue = temp;
		},
		{ sync: true },
	);

	return resolvedValue;
};

export const tick = () => {
	return delay(1);
};

/** What `() => () => value` resolves to, which the types of oby do not tell: readonly observables, two deep */
export type ResolvedTwice<T> = ObservableReadonly<ObservableReadonly<ObservableReadonly<T>>>;
