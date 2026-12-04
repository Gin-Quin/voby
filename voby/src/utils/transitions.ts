
/* MAIN */

// Transitions, in the manner of Svelte: the `in`, `out` and `transition` props of an element take a function that
// plays its entrance with the Web Animations API, and returns the animation. `in` plays it when the element itself
// is added by an update (not with the tree it is first rendered in, nor when a parent of it is added); `out` plays
// it backwards when the element itself is removed, and the element stays in the document until it ends.

type State = {
  element: HTMLElement | SVGElement,
  in?: () => Animation,
  out?: () => Animation,
  animation?: Animation, // The last one played
  leaving?: boolean
};

const states = new WeakMap<Node, State> ();

let used = false; // Nothing is looked up before a first transition is set

const noop = (): void => {};

const setTransition = ( element: HTMLElement | SVGElement, key: 'in' | 'out' | 'transition', transition: JSX.Transition | null ): void => {

  const state = states.get ( element ) || { element };
  const play = transition ? () => transition ( element ) : undefined;

  if ( key !== 'out' ) state.in = play;
  if ( key !== 'in' ) state.out = play;

  states.set ( element, state );

  used = true;

};

const canPlay = ( element: HTMLElement | SVGElement ): boolean => {

  if ( !element.isConnected || typeof element.animate !== 'function' ) return false;

  return !matchMedia ( '(prefers-reduced-motion: reduce)' ).matches;

};

const hasLeave = ( nodes: Node | Node[] ): boolean => {

  if ( !used ) return false;

  if ( nodes instanceof Array ) return nodes.some ( node => !!states.get ( node )?.out );

  return !!states.get ( nodes )?.out;

};

/* Plays the entrance of the nodes added by an update */

const enter = ( prev: Node | Node[], next: Node | Node[] ): void => {

  if ( !used ) return;

  const nodes = ( next instanceof Array ) ? next : [next];

  for ( let i = 0, l = nodes.length; i < l; i++ ) {

    const node = nodes[i]!;
    const state = states.get ( node );

    if ( !state ) continue;

    if ( ( prev instanceof Array ) ? prev.includes ( node ) : prev === node ) continue;

    if ( state.leaving ) { // Back before it was gone: it returns from where it is

      const animation = state.animation;

      state.leaving = false;
      state.element.removeAttribute ( 'inert' );

      animation?.reverse ();
      animation?.finished.then ( () => animation.cancel (), noop ); // Letting go of the styles it holds

    } else if ( state.in && canPlay ( state.element ) ) {

      state.animation = state.in ();

    }

  }

};

/* Plays the exit of a node being removed: when it says true the node is left where it is, and removes itself */

const leave = ( node: Node ): boolean => {

  if ( !used ) return false;

  const state = states.get ( node );

  if ( !state ) return false;

  if ( state.leaving ) return true;

  if ( !state.out || !canPlay ( state.element ) ) return false;

  const entering = ( state.out === state.in && state.animation?.playState === 'running' ) ? state.animation : undefined; // Still coming in: it turns back from where it is
  const animation = entering || state.out ();

  animation.reverse ();
  animation.effect?.updateTiming ({ fill: 'both' }); // It stays as it ends, until it is removed

  state.leaving = true;
  state.animation = animation;
  state.element.setAttribute ( 'inert', '' ); // Out of reach while it leaves

  animation.finished.then ( () => {

    if ( state.leaving && state.animation === animation ) state.element.remove ();

  }, noop );

  return true;

};

/* EXPORT */

export {setTransition, hasLeave, enter, leave};
