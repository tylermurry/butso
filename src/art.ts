// Each illustration sheet holds six complete dice, one per row.
export function picture(id: number) {
  return {
    src: "./faces" + Math.floor(id / 36) + ".webp",
    col: id % 6,
    row: Math.floor(id / 6) % 6,
  };
}

const sheets = new Map<string, Promise<HTMLImageElement>>();
export function loadSheet(src: string) {
  let cached = sheets.get(src);
  if (!cached) {
    const image = new Image();
    image.src = src;
    cached = image
      .decode()
      .then(() => image)
      .catch((error) => {
        sheets.delete(src);
        throw error;
      });
    sheets.set(src, cached);
  }
  return cached;
}
