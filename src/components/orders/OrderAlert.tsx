'use client'

import { BellRinging, BellSlash } from '@phosphor-icons/react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

const REFRESH = 10_000
const KEEP_ALIVE = 30 * 60_000

/* Keeps the order list fresh and rings while new orders wait. Browsers allow sound only after a click. */
export function OrderAlert({ waiting, newest, idleTitle = 'Orders', remind = true, every = 60_000, keepAlive }: { waiting: number; newest: number; idleTitle?: string; remind?: boolean; every?: number; keepAlive: () => Promise<unknown> }) {
  const router = useRouter()
  const audio = useRef<AudioContext | null>(null)
  const seen = useRef(newest)
  const rang = useRef(0)
  const [sound, setSound] = useState(false)
  const [tick, setTick] = useState(0)

  const ring = () => {
    const ctx = audio.current
    if (!ctx) return
    void ctx.resume()
    ;[0, 0.25, 0.5].forEach((at, i) => {
      const tone = ctx.createOscillator()
      const volume = ctx.createGain()
      tone.frequency.value = [880, 1175, 1568][i]
      volume.gain.setValueAtTime(0.3, ctx.currentTime + at)
      volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.4)
      tone.connect(volume).connect(ctx.destination)
      tone.start(ctx.currentTime + at)
      tone.stop(ctx.currentTime + at + 0.45)
    })
    rang.current = Date.now()
  }

  useEffect(() => {
    const timer = setInterval(() => {
      router.refresh()
      setTick((t) => t + 1)
    }, REFRESH)
    return () => clearInterval(timer)
  }, [router])

  useEffect(() => {
    const timer = setInterval(() => void keepAlive(), KEEP_ALIVE)
    return () => clearInterval(timer)
  }, [keepAlive])

  useEffect(() => {
    document.title = waiting ? `(${waiting}) ${idleTitle}` : idleTitle
    const arrived = newest > seen.current
    seen.current = Math.max(seen.current, newest)
    if (arrived || (remind && waiting && Date.now() - rang.current > every - 1000)) ring()
  }, [waiting, newest, tick, idleTitle, remind, every])

  const toggle = () => {
    if (sound) {
      void audio.current?.close()
      audio.current = null
      setSound(false)
    } else {
      audio.current = new AudioContext()
      setSound(true)
      ring()
    }
  }

  return (
    <button type="button" onClick={toggle} title={sound ? 'Click to turn the sound off' : 'Click to turn on the sound for new orders'} className={`btn h-9 ${sound ? '!bg-tint' : '!border-side !bg-side text-white'}`}>
      {sound ? <BellRinging size={16} weight="fill" aria-hidden /> : <BellSlash size={16} aria-hidden />}
      {sound ? 'Sound on' : 'Turn on sound'}
    </button>
  )
}
