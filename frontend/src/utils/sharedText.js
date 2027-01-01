// Text shared from another phone app is saved by public/sw.js. Read it once, then delete it.
export const takeSharedText = async () => {
  if (!('caches' in window)) return '';
  try {
    const cache = await caches.open('shared-text');
    const saved = await cache.match('/shared-text');
    if (!saved) return '';
    await cache.delete('/shared-text');
    return (await saved.text()).slice(0, 8000);
  } catch {
    return '';
  }
};
