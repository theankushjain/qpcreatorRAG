export function updateMetaTag(tagName: string, attribute: string, value: string) {
  const metaTag = document.querySelector(`meta[${attribute}="${tagName}"]`);
  if (metaTag) {
    metaTag.setAttribute(attribute, value);
  } else {
    const newMetaTag = document.createElement('meta');
    newMetaTag.setAttribute(attribute, tagName);
    newMetaTag.setAttribute('content', value);
    document.head.appendChild(newMetaTag);
  }
}

export function isSEOEnabled(): boolean {
  return true;
}

export function logSEOStatus(status: string): void {
  // console.log(`SEO status: ${status}`);
}

export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === 'production';
}

