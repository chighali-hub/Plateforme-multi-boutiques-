import { Check, Minus } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";
import { mergeRefs } from "@/shared/lib/refs";

import { FieldMessages } from "./FieldMessages";
import { TICK_CONTROL } from "./fieldStyles";
import { RequiredMark } from "./RequiredMark";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type" | "size"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** État « en partie coché » (sélection partielle d'une liste). */
  indeterminate?: boolean;
  className?: string;
}

/**
 * Case à cocher (09 §9.1) : élément natif, coché avec Espace, lu « case à cocher » avec son
 * état ; l'apparence est dessinée par les rôles du thème. Le libellé est cliquable, à côté de
 * la case (au début de la ligne en arabe).
 */
export function Checkbox({
  label,
  hint,
  error,
  required,
  indeterminate = false,
  id,
  ref,
  className,
  "aria-describedby": extraDescribedBy,
  ...props
}: CheckboxProps) {
  const ids = useFieldIds(id);
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <div className="flex items-start gap-3 has-disabled:opacity-60 [&:has(:disabled)_label]:cursor-not-allowed">
        <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
          <input
            {...props}
            ref={mergeRefs(ref, (node: HTMLInputElement | null) => {
              if (node) node.indeterminate = indeterminate;
            })}
            id={ids.id}
            type="checkbox"
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(
              hint && ids.hintId,
              error && ids.errorId,
              extraDescribedBy,
            )}
            className={cn(
              TICK_CONTROL,
              "col-start-1 row-start-1 size-5 rounded-sm",
              "checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary",
            )}
          />
          <Check
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none col-start-1 row-start-1 hidden size-3.5 text-primary-fg peer-checked:block peer-indeterminate:hidden"
          />
          <Minus
            aria-hidden="true"
            strokeWidth={3}
            className="pointer-events-none col-start-1 row-start-1 hidden size-3.5 text-primary-fg peer-indeterminate:block"
          />
        </span>
        <label htmlFor={ids.id} className="cursor-pointer text-sm text-text">
          {label}
          {required && <RequiredMark />}
        </label>
      </div>
      <FieldMessages ids={ids} hint={hint} error={error} className="ps-8" />
    </div>
  );
}
