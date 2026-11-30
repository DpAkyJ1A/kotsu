const SCROLLING = new Set(['auto', 'scroll']);

export function isInSidewaysScroller(target: EventTarget | null) {
  for (
    let element = target instanceof Element ? target : null;
    element;
    element = element.parentElement
  ) {
    if (scrollsSideways(element)) return true;
  }
  return false;
}

function scrollsSideways(element: Element) {
  return (
    element.scrollWidth > element.clientWidth &&
    SCROLLING.has(getComputedStyle(element).overflowX)
  );
}
