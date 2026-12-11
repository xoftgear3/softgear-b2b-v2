import { useEffect, useState } from 'react';

export function useImageExists(files: string[]) {
  const [existing, setExisting] = useState<Record<string, boolean>>({});
  const key = files.join('|');

  useEffect(() => {
    if (!key) return;
    let alive = true;
    const list = key.split('|');
    Promise.all(
      list.map(
        (src) =>
          new Promise<[string, boolean]>((resolve) => {
            const img = document.createElement('img');
            img.onload = () => resolve([src, true]);
            img.onerror = () => resolve([src, false]);
            img.src = src;
          })
      )
    ).then((results) => {
      if (alive) setExisting(Object.fromEntries(results));
    });
    return () => {
      alive = false;
    };
  }, [key]);

  return existing;
}
