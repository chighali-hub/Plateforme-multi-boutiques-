import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Assemble des classes Tailwind : valeurs conditionnelles (clsx), puis fusion des classes
 * en conflit, la dernière l'emportant (tailwind-merge). À utiliser avec les variantes
 * `cva` des composants (04-architecture.md §2.4).
 *
 *   cn("px-2 text-sm", isLarge && "px-4") → "text-sm px-4"
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
