import type { ContainerWidth, InputWidth, LabelSize, LegendStyle } from '../types.js';

/** Joins class names, leaving out any that don't apply. */
export const css = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ');

export const labelCss = (size?: LabelSize) => css('nhsw-label', size && `nhsw-label--${size}`);

/** A number is roughly how many characters fit. */
export const widthCss = (block: string, width?: InputWidth) =>
  width && `${block}--${typeof width === 'number' ? `width-${width}` : width}`;

export const containerCss = (container: string, width?: ContainerWidth) =>
  css(container, width === 'page' && `${container}--width`, width === 'wide' && `${container}--wide`);

export const headerContainerCss = (width?: ContainerWidth, fullWidth?: boolean) =>
  fullWidth
    ? 'nhsw-site-header__container nhsw-site-header__container--fluid'
    : containerCss('nhsw-site-header__container', width);

const LEGENDS: Record<LegendStyle, string | null> = {
  h1: 'nhsw-h1',
  h2: 'nhsw-h2',
  h3: 'nhsw-h3',
  label: 'nhsw-label',
  body: null,
};

export const legendCss = (style: LegendStyle) => css('nhsw-fieldset__legend', LEGENDS[style]);
