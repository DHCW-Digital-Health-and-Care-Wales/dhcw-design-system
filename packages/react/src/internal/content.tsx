import type { ComponentProps, ReactNode } from 'react';
import type { HeadingLevel } from '../types.js';

/** Plain text gets a paragraph. Markup is shown as it is, because it brings its own. */
export function Body({ children }: { children?: ReactNode }) {
  const isText = typeof children === 'string' || typeof children === 'number';
  return isText ? <p className="nhsw-body">{children}</p> : children;
}

export function Heading({ level, ...props }: { level: HeadingLevel } & ComponentProps<'h2'>) {
  const Tag = `h${level}` as const;
  return <Tag {...props} />;
}
