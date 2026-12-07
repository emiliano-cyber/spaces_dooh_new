import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import nextConfig from '../../next.config.mjs'

// ============================================================================
//  07/12 · que el barrido periódico de DOOHmain DE VERDAD arranque.
//  En Next 14 `instrumentation.ts` se ignora en silencio sin la bandera
//  `experimental.instrumentationHook`: todo seguiría en verde y la pausa
//  volvería a depender de que alguien entre a SPACE OS.
// ============================================================================

const iniciar = vi.fn()
vi.mock('./barrido-doohmain', () => ({ iniciarBarridoDoohmain: iniciar }))

const { register } = await import('../../instrumentation')

const antes = process.env.NEXT_RUNTIME
beforeEach(() => iniciar.mockClear())
afterEach(() => {
  process.env.NEXT_RUNTIME = antes
})

describe('arranque del barrido periódico de DOOHmain', () => {
  it('next.config enciende instrumentation.ts', () => {
    expect((nextConfig.experimental as { instrumentationHook?: boolean })?.instrumentationHook).toBe(true)
  })

  it('en el runtime de Node arranca el barrido', async () => {
    process.env.NEXT_RUNTIME = 'nodejs'
    await register()
    expect(iniciar).toHaveBeenCalledTimes(1)
  })

  it('en el de edge no (ahí no hay pg ni child_process)', async () => {
    process.env.NEXT_RUNTIME = 'edge'
    await register()
    expect(iniciar).not.toHaveBeenCalled()
  })
})
