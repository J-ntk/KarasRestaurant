/** A smaller copy of an image. Framer's CDN resizes on request; our own uploads are already shrunk. */
export function thumb(url: string, w: 512 | 1024 | 2048 = 1024) {
  return /^https:\/\/framerusercontent\.com\/images\//.test(url) ? `${url.split('?')[0]}?scale-down-to=${w}` : url;
}
