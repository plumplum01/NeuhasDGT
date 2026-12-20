import { useEffect, useState } from 'react'

export function Typewriter({ text, speed = 45, delay = 0 }: { text: string; speed?: number; delay?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    setN(0)
    let id: number | undefined
    const start = window.setTimeout(() => {
      id = window.setInterval(() => {
        setN((v) => {
          if (v >= text.length) {
            window.clearInterval(id)
            return v
          }
          return v + 1
        })
      }, speed)
    }, delay)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(id)
    }
  }, [text, speed, delay])
  return <span>{text.slice(0, n)}</span>
}
