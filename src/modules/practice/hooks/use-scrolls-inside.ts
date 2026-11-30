import { type RefObject, useEffect, useState } from 'react';

export function useScrollsInside(ref: RefObject<HTMLElement | null>) {
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setScrolls(element.scrollHeight > element.clientHeight + 1);
    });
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return scrolls;
}
