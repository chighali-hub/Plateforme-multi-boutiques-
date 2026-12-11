import type { Ref, RefCallback } from "react";

/** Réunit plusieurs refs (objet ou fonction) en une seule : celle du composant et celle reçue. */
export function mergeRefs<T>(...refs: (Ref<T> | undefined)[]): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }
  };
}
