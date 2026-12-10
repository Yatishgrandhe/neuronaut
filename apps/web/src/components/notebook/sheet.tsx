import type { ComponentPropsWithoutRef, ElementType } from "react";

type SheetProps<T extends ElementType> = { as?: T; className?: string } & Omit<ComponentPropsWithoutRef<T>, "as" | "className">;

/**
 * A sheet of quad-ruled notebook paper with a red margin line (`.sheet` in globals.css).
 * Use it only where DESIGN.md says: a question, the honor code, the lesson frame, the review planner.
 */
export function Sheet<T extends ElementType = "div">({ as, className = "", ...rest }: SheetProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag className={`sheet ${className}`} {...rest} />;
}
