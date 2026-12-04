
/* IMPORT */

import {SYMBOL_UNTRACKED_UNWRAPPED} from '../constants';

/* MAIN */

const wrapElement = <T extends Function> ( element: T ): T => {

  ( element as unknown as Record<symbol, unknown> )[SYMBOL_UNTRACKED_UNWRAPPED] = true;

  return element;

};

/* EXPORT */

export default wrapElement;
