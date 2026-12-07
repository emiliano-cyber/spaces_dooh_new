// Next lo llama UNA vez al arrancar el servidor (`experimental.instrumentationHook`
// en next.config.mjs). Solo en el runtime de Node: el barrido usa `pg` y lanza
// el SDK de DOOHmain con `child_process`, que no existen en el de edge
// (middleware).
//
// La forma importa, y no es estilo: el `import()` va DENTRO de un
// `if (process.env.NEXT_RUNTIME === 'nodejs')` literal. Webpack sustituye esa
// variable al compilar cada runtime y elimina la rama muerta. Con un
// `if (... !== 'nodejs') return` delante, la rama NO se elimina y el build de
// edge se rompe con «Can't resolve 'fs'» desde `pg` (medido el 07/12).
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { iniciarBarridoDoohmain } = await import('./lib/server/barrido-doohmain')
    iniciarBarridoDoohmain()
  }
}
