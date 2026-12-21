import { paintRelief } from './paintRelief'

async function decode(url: string) {
  const response = await fetch(url)
  return createImageBitmap(await response.blob())
}

self.onmessage = async ({ data: { src, grain, w, h, anchor } }) => {
  try {
    const [photo, texture] = await Promise.all([decode(src), decode(grain)])
    const canvas = new OffscreenCanvas(w, h)
    paintRelief(canvas.getContext('2d')!, photo, texture, anchor)
    const bitmap = canvas.transferToImageBitmap()
    self.postMessage(bitmap, { transfer: [bitmap] })
  } catch {
    self.postMessage(null)
  }
}
