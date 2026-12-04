
/* IMPORT */

import isServer from './methods/is_server';

/* MAIN */

if ( !isServer () ) {

  const isLoaded = !!( globalThis as { VOBY?: boolean } ).VOBY;

  if ( isLoaded ) {

    throw new Error ( 'Voby has already been loaded' );

  } else {

    ( globalThis as { VOBY?: boolean } ).VOBY = true;

  }

}
