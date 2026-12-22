/** Reduz uma foto para caber no limite de 5 MB do site: lado maior de até 1920 px, JPEG. Arquivos já leves passam direto. */
export async function otimizarFoto(f: File, ladoMax = 1920, qualidade = 0.82): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error(`${f.name}: só JPG, PNG ou WebP.`)
  const bmp = await createImageBitmap(f)
  const k = Math.min(1, ladoMax / Math.max(bmp.width, bmp.height))
  if (k === 1 && f.size <= 1.5 * 1024 * 1024) { bmp.close(); return f }
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', qualidade))
  if (!blob) throw new Error(`${f.name}: não foi possível reduzir a foto.`)
  return new File([blob], f.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}
