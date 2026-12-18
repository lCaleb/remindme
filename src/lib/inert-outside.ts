const locks = new WeakMap<HTMLElement, { count: number; previous: boolean }>();

/** Aislamiento nativo independiente de los contadores aria-hidden usados por Radix. */
export function inertOutside(targets: HTMLElement[]) {
  const elements = Array.from(document.body.children).filter(
    (node): node is HTMLElement =>
      node instanceof HTMLElement &&
      !["SCRIPT", "STYLE", "LINK"].includes(node.tagName) &&
      !targets.some((target) => node.contains(target)),
  );
  for (const element of elements) {
    const lock = locks.get(element) ?? { count: 0, previous: element.inert };
    lock.count++;
    locks.set(element, lock);
    element.inert = true;
  }
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    for (const element of elements) {
      const lock = locks.get(element);
      if (!lock) continue;
      if (--lock.count === 0) {
        element.inert = lock.previous;
        locks.delete(element);
      }
    }
  };
}
