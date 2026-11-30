const ITS_OWN_PRESS = 'a, button, input, textarea, select, summary';

export function hasItsOwnPress(target: EventTarget | null) {
  return target instanceof Element && target.closest(ITS_OWN_PRESS) !== null;
}
