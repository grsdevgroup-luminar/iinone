"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * For a tab row that scrolls sideways on a phone: a ref for the current tab,
 * scrolled into view whenever the page changes, so the reader always sees
 * where they are. A no-op where the row is not scrollable (desktop).
 */
export function useActiveIntoView<T extends HTMLElement = HTMLAnchorElement>() {
  const pathname = usePathname();
  const ref = useRef<T>(null);
  // Block body: newer Chrome returns a Promise from scrollIntoView, which React would call as a cleanup.
  useEffect(() => {
    ref.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [pathname]);
  return ref;
}
