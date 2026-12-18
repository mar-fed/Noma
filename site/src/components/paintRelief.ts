export function paintRelief(
  relief: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  photo: HTMLImageElement | ImageBitmap,
  grain: HTMLImageElement | ImageBitmap,
  aspect: number,
) {
  const { width, height } = relief.canvas
  function cover(image: HTMLImageElement | ImageBitmap, anchor: number) {
    const factor = Math.max(width / image.width, height / image.height)
    const iw = image.width * factor
    const ih = image.height * factor
    relief.drawImage(image, (width - iw) * anchor, (height - ih) / 2, iw, ih)
  }
  cover(photo, aspect > 0.6 && aspect <= 1.2 ? 0.54875 : 0.5)
  relief.globalAlpha = 0.34
  cover(grain, 0.5)
  relief.fillStyle = '#f0ece7'
  relief.fillRect(0, 0, width, height)
}
