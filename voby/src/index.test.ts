import { expect, test } from "bun:test";
import { parseHTML } from "linkedom";

// Voby reads `document` at import time: install a DOM first.
const { document, Node, Element, HTMLElement } = parseHTML("<!doctype html><html><body></body></html>");
Object.assign(globalThis, { document, Node, Element, HTMLElement });
const { $, For, h, render, tick } = await import("./index");

test("renders, updates and diffs reactively", () => {
	const name = $("Ada");
	const items = $(["a", "b", "c", "d"]);
	const root = document.createElement("div");

	render(
		h("div", {}, h("p", {}, "Hello ", name), h("ul", {}, () => For({ values: items, children: (item) => h("li", {}, item) }))),
		root,
	);
	expect(root.querySelector("p")!.textContent).toBe("Hello Ada");
	expect(root.querySelector("ul")!.textContent).toBe("abcd");

	name("Bob");
	tick();
	expect(root.querySelector("p")!.textContent).toBe("Hello Bob");

	for (const next of [["d", "b", "c", "a"], ["c", "e", "a"], [], ["x", "y"], ["y", "z", "x"]]) {
		items(next);
		tick();
		expect(root.querySelector("ul")!.textContent).toBe(next.join(""));
	}
});

test("a boolean attribute written in camel case is removed when false", () => {
	const root = document.createElement("div");
	render(h("div", {}, h("button", { autoFocus: false }), h("button", { autoFocus: true })), root);
	const [off, on] = [...root.querySelectorAll("button")];
	expect(off!.getAttributeNames().some((name) => name.toLowerCase() === "autofocus")).toBe(false);
	expect(on!.getAttributeNames().some((name) => name.toLowerCase() === "autofocus")).toBe(true);
});

test("an ARIA state is written out, true or false", () => {
	const root = document.createElement("div");
	render(h("button", { "aria-expanded": true, "aria-pressed": false }), root);
	const button = root.querySelector("button")!;
	expect([button.getAttribute("aria-expanded"), button.getAttribute("aria-pressed")]).toEqual(["true", "false"]);
});

test("an element with a transition enters when an update adds it, and stays until it has left", async () => {
	Object.assign(globalThis, { matchMedia: () => ({ matches: false }) });
	const steps: string[] = [];
	let finish = () => {};
	const transition = () => {
		steps.push("played");
		const finished = new Promise<void>((resolve) => (finish = resolve));
		return { playState: "running", finished, reverse: () => steps.push("reversed"), cancel: () => {} };
	};
	const shown = $(true);
	const root = document.createElement("div");
	render(h("div", {}, () => (shown() ? h("p", { transition }, "tale") : null)), root);
	expect(steps).toEqual([]); // rendered with its tree: no entrance
	// In the document of what voby renders (another test may have loaded voby with its own), where linkedom plays
	// no animation: an element only has to say it could, the transition gives a fake one.
	const tale = root.querySelector("p")!;
	tale.ownerDocument.body.append(root);
	Object.assign(Object.getPrototypeOf(tale), { animate() {} });

	shown(false);
	tick();
	expect(steps).toEqual(["played", "reversed"]); // its entrance, backwards
	expect(root.querySelector("p")!.hasAttribute("inert")).toBe(true); // still there, out of reach
	finish();
	await new Promise((resolve) => setTimeout(resolve));
	expect(root.querySelector("p")).toBeNull();

	shown(true);
	tick();
	expect(steps).toEqual(["played", "reversed", "played"]);
	expect(root.querySelector("p")!.hasAttribute("inert")).toBe(false);
});
