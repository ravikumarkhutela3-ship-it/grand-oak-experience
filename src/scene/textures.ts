import * as THREE from 'three'
import { rng } from './Instanced'

function canvas(size: number, draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const el = document.createElement('canvas')
  el.width = el.height = size
  draw(el.getContext('2d')!, rng(seed))
  const t = new THREE.CanvasTexture(el)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const speckle = (c: CanvasRenderingContext2D, r: () => number, size: number, n: number, tones: string[], max: number) => {
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[Math.floor(r() * tones.length)]
    const s = 1 + r() * max
    c.fillRect(r() * size, r() * size, s, s)
  }
}

export const lawnTexture = (size: number) => {
  const t = canvas(size, (c, r) => {
    c.fillStyle = '#77845a'
    c.fillRect(0, 0, size, size)
    speckle(c, r, size, size * 18, ['#6c7a50', '#818e62', '#737f55', '#8a9569'], 2.5)
  }, 7)
  t.repeat.set(70, 70)
  return t
}

export const paveTexture = (size: number) =>
  canvas(size, (c, r) => {
    c.fillStyle = '#cfc4ae'
    c.fillRect(0, 0, size, size)
    speckle(c, r, size, size * 8, ['#c6baa2', '#d8cdb8', '#c2b7a0'], 2)
    c.strokeStyle = '#a99d85'
    c.lineWidth = 1.5
    const q = size / 4
    for (let i = 0; i <= 4; i++) {
      c.beginPath(); c.moveTo(0, i * q); c.lineTo(size, i * q); c.stroke()
      for (let j = 0; j <= 2; j++) {
        const x = j * q * 2 + (i % 2) * q
        c.beginPath(); c.moveTo(x, i * q); c.lineTo(x, (i + 1) * q); c.stroke()
      }
    }
  }, 11)

export const plankTexture = () =>
  canvas(512, (c, r) => {
    const h = 64
    for (let row = 0; row < 8; row++) {
      let x = -r() * 200
      while (x < 512) {
        const len = 150 + r() * 220
        const l = 55 + r() * 10
        c.fillStyle = `hsl(30 34% ${l}%)`
        c.fillRect(x, row * h, len, h)
        for (let g = 0; g < 14; g++) {
          c.fillStyle = `hsla(28 35% ${l - 14}% / ${0.08 + r() * 0.14})`
          c.fillRect(x, row * h + r() * h, len, 1 + r() * 1.5)
        }
        c.fillStyle = 'rgba(70,48,28,.45)'
        c.fillRect(x, row * h, 1.5, h)
        x += len
      }
      c.fillStyle = 'rgba(70,48,28,.38)'
      c.fillRect(0, row * h, 512, 1.5)
    }
  }, 5)

export const tileTexture = (base: string, line: string) =>
  canvas(256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    speckle(c, r, 256, 900, ['rgba(255,255,255,.18)', 'rgba(90,80,60,.1)'], 3)
    c.strokeStyle = line
    c.lineWidth = 2
    for (let i = 0; i <= 256; i += 128) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 256); c.stroke()
      c.beginPath(); c.moveTo(0, i); c.lineTo(256, i); c.stroke()
    }
  }, 23)
