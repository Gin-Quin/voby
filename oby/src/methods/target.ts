/* IMPORT */

import { UNAVAILABLE } from "../constants";
import { SYMBOL_OBSERVABLE_READABLE, SYMBOL_OBSERVABLE_WRITABLE } from "../symbols";
import { isFunction } from "../utils";
import type { IObservable, Marked, Observable, ObservableReadonly } from "../types";

/* MAIN */

const target = <T>(observable: Observable<T> | ObservableReadonly<T> | IObservable<T>): IObservable<T> => {
	if (isFunction(observable)) {
		const marked: Marked<typeof observable> = observable;
		return marked[SYMBOL_OBSERVABLE_READABLE] || marked[SYMBOL_OBSERVABLE_WRITABLE] || UNAVAILABLE;
	} else {
		return observable;
	}
};

/* EXPORT */

export default target;
