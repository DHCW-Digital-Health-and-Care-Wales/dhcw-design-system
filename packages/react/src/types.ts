import type { ComponentProps, ComponentPropsWithoutRef, JSX, ReactNode } from 'react';

/** Text size of a label. Leave it out for the standard size. */
export type LabelSize = 'regular' | 's' | 'm' | 'l' | 'xl';

/** How a question looks when it's a legend. */
export type LegendStyle = 'h1' | 'h2' | 'h3' | 'label' | 'body';

/** A share of the space, or a number for roughly how many characters fit. */
export type InputWidth =
  | 'full' | 'three-quarters' | 'two-thirds' | 'half' | 'third' | 'quarter'
  | 2 | 3 | 4 | 5 | 10 | 20;

export type ContainerWidth = 'page' | 'wide';

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface LinkItem {
  text: string;
  href: string;
  /** More words for screen readers, for links that all say "Change". */
  visuallyHiddenText?: string;
}

export interface NavigationItem {
  text: string;
  href: string;
  current?: boolean;
  badge?: string;
  /** For the bottom navigation only. */
  icon?: ReactNode;
}

type Elements = keyof JSX.IntrinsicElements;

/** A component's own props, plus any other attribute for its main element. */
export type WithAttributes<E extends Elements, Own> = Own & Omit<ComponentProps<E>, keyof Own>;

/** The same, for components that need the element's ref themselves. */
export type WithAttributesNoRef<E extends Elements, Own> = Own & Omit<ComponentPropsWithoutRef<E>, keyof Own>;
