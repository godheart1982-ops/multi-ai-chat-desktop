export function sanitizeSvg(svg: string): string | undefined {
  if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') return undefined;
  try {
    const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const root = document.documentElement;
    if (root.tagName.toLowerCase() !== 'svg' || root.querySelector('parsererror')) return undefined;

    root.querySelectorAll('script, iframe, object, embed, audio, video, canvas, image, img, use, link, base, form, input, button, textarea, select').forEach((element) => element.remove());
    [root, ...root.querySelectorAll('*')].forEach((element) => {
      for (const attribute of Array.from(element.attributes)) {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim();
        if (name.startsWith('on') || name === 'srcdoc') element.removeAttribute(attribute.name);
        if (['href', 'src', 'xlink:href'].includes(name) && !value.startsWith('#')) {
          element.removeAttribute(attribute.name);
        }
        if (name === 'style' && /(?:@import|url\s*\(|expression\s*\(|javascript\s*:)/i.test(value)) {
          element.removeAttribute(attribute.name);
        }
      }
      if (element.tagName.toLowerCase() === 'style' && /(?:@import|url\s*\(|expression\s*\(|javascript\s*:)/i.test(element.textContent ?? '')) {
        element.remove();
      }
    });
    return new XMLSerializer().serializeToString(root);
  } catch {
    return undefined;
  }
}
