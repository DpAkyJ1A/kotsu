import { type RefObject, useLayoutEffect, useState } from 'react';

type ScrollEdges = { atStart: boolean; atEnd: boolean };

const AT_BOTH_ENDS: ScrollEdges = { atStart: true, atEnd: true };

export function useScrollEdges(scroller: RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState(AT_BOTH_ENDS);

  useLayoutEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const update = () => {
      const next = edgesOf(element);
      setEdges((current) => (isSame(current, next) ? current : next));
    };
    update();
    const resizing = new ResizeObserver(update);
    resizing.observe(element);
    if (element.firstElementChild) resizing.observe(element.firstElementChild);
    element.addEventListener('scroll', update, { passive: true });
    return () => {
      resizing.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [scroller]);

  return edges;
}

function edgesOf({ scrollLeft, clientWidth, scrollWidth }: HTMLElement) {
  return {
    atStart: scrollLeft <= 1,
    atEnd: scrollLeft + clientWidth >= scrollWidth - 1,
  };
}

function isSame(a: ScrollEdges, b: ScrollEdges) {
  return a.atStart === b.atStart && a.atEnd === b.atEnd;
}
