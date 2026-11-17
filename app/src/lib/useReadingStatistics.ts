import { useEffect, useRef } from 'react'
import { saveSession, type FrameKind, type Position, type ReadingSession, type Visit } from './statisticsDb'

type Input = { bookId: string; chapterId: string; partNumber: number; fragmentIndex: number; kind: number; text: string; ready: boolean; hintOpen: boolean }
const emit = (error: unknown) => window.dispatchEvent(new CustomEvent('reading-statistics-error', { detail: error instanceof Error ? error.message : String(error) }))
let pending: Promise<unknown> = Promise.resolve()
export function settleStatistics() { return pending }

class Tracker {
  session: ReadingSession | null = null
  visits: Visit[] = []
  position: Position | null = null
  key = ''
  active = false
  allowed = false
  last = performance.now()
  readonly book: string

  constructor(book: string) {
    this.book = book
  }
  account() {
    const now = performance.now()
    const ms = Math.max(0, now - this.last)
    this.last = now
    if (this.active && this.session) {
      this.session.ms += ms
      this.session.updated = Date.now()
      const visit = this.visits[this.visits.length - 1]
      if (visit) visit.ms += ms
    }
  }
  update(position: Position | null, allowed: boolean) {
    this.account()
    this.position = position
    this.allowed = allowed
    this.activate()
  }
  activate() {
    this.active = this.allowed && this.position !== null && document.visibilityState === 'visible'
    if (!this.active || !this.position) return
    const key = JSON.stringify([this.position.chapter, this.position.part, this.position.fragment, this.position.kind])
    if (!this.session) this.session = { id: crypto.randomUUID(), book: this.book, started: Date.now(), updated: Date.now(), ended: null, ms: 0 }
    if (key !== this.key) {
      this.visits.push({ id: crypto.randomUUID(), session: this.session.id, sequence: this.visits.length + 1, shown: Date.now(), ms: 0, position: { ...this.position } })
      this.key = key
      this.session.updated = Date.now()
      this.save()
    }
  }
  save() {
    if (!this.session) return
    const session = { ...this.session }
    const visits = this.visits.map((v) => ({ ...v, position: { ...v.position } }))
    pending = pending.catch(() => undefined).then(() => saveSession(session, visits))
    void pending.catch(emit)
  }
  finish() {
    this.account()
    if (this.session) this.session.ended = Date.now()
    this.active = false
    this.save()
  }
}

export function useReadingStatistics(input: Input) {
  const tracker = useRef<Tracker | null>(null)
  useEffect(() => {
    const current = new Tracker(input.bookId)
    tracker.current = current
    const visibility = () => { current.account(); current.activate(); current.save() }
    const hide = () => { current.finish(); current.session = null; current.visits = []; current.key = '' }
    const show = () => { current.last = performance.now(); current.activate() }
    const timer = window.setInterval(() => { current.account(); current.save() }, 5000)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', show)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', show)
      current.finish()
      if (tracker.current === current) tracker.current = null
    }
  }, [input.bookId])
  useEffect(() => {
    const kinds: FrameKind[] = ['fr', 'pron', 'ru']
    const position: Position | null = input.ready ? { chapter: input.chapterId, part: input.partNumber, fragment: input.fragmentIndex + 1, kind: kinds[input.kind] ?? 'fr', excerpt: input.text.slice(0, 180) } : null
    tracker.current?.update(position, input.ready && !input.hintOpen)
  }, [input.bookId, input.chapterId, input.partNumber, input.fragmentIndex, input.kind, input.text, input.ready, input.hintOpen])
}
