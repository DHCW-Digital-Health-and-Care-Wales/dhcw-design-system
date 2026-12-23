import type { ComponentProps, MouseEventHandler, ReactNode } from 'react';
import { css } from '../internal/css.js';
import { Link } from '../internal/link.js';
import type { WithAttributes } from '../types.js';

interface ButtonLook {
  variant?: 'primary' | 'secondary' | 'exceptional' | 'warning' | 'outline' | 'warning-outline' | 'link';
  small?: boolean;
  inline?: boolean;
  fullWidth?: boolean;
  reverse?: boolean;
}

export type NhswButtonProps = ButtonLook &
  (
    | ({ href?: undefined; htmlFor?: undefined } & ComponentProps<'button'>)
    /** A link that looks like a button. */
    | ({ href: string; htmlFor?: undefined; disabled?: boolean } & ComponentProps<'a'>)
    /** A label for a hidden control. */
    | ({ htmlFor: string; href?: undefined } & ComponentProps<'label'>)
  );

/** A button by default, a link that looks like one when you set href, or a label for a control when you set htmlFor. */
export function NhswButton({ variant, small, inline, fullWidth, reverse, className, ...rest }: NhswButtonProps) {
  const classes = css(
    'nhsw-button',
    variant && `nhsw-button--${variant}`,
    small && 'nhsw-button--small',
    inline && 'nhsw-button--inline',
    fullWidth && 'nhsw-button--full',
    reverse && 'nhsw-button--reverse',
    className,
  );

  if (rest.htmlFor !== undefined) {
    return <label {...rest} className={classes} />;
  }
  if (rest.href !== undefined) {
    const { disabled, href, onClick, ...link } = rest;
    // Browsers still follow a link marked as disabled, so a disabled one has no address and does nothing.
    const state = disabled ? { disabled, 'aria-disabled': true } : { href, onClick };
    const Tag = disabled ? 'a' : Link;
    return <Tag role="button" draggable={false} {...link} {...state} className={classes} />;
  }
  return <button type="button" aria-disabled={rest.disabled || undefined} {...rest} className={classes} />;
}

export type NhswButtonGroupProps = ComponentProps<'div'>;

/** Keeps related buttons together, with the right gaps. */
export function NhswButtonGroup({ className, ...rest }: NhswButtonGroupProps) {
  return <div {...rest} className={css('nhsw-button-group', className)} />;
}

export type NhswActionLinkProps = WithAttributes<
  'a',
  { href: string; variant?: 'navy' | 'red' | 'reverse'; children?: ReactNode }
>;

/** A prominent link with an arrow, for pointing people to a service. */
export function NhswActionLink({ variant, className, children, ...rest }: NhswActionLinkProps) {
  return (
    <Link {...rest} className={css('nhsw-action-link', variant && `nhsw-action-link--${variant}`, className)}>
      <svg className="nhsw-action-link__icon" viewBox="0 0 30 30" width="36" height="36" focusable="false" aria-hidden="true">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M14.9624 0C7.23963 -9.67762e-05 0.77228 5.83503 0 13.4998H17.5038L11.5639 7.57487C11.053 6.97974 11.0873 6.0926 11.6428 5.53856C12.1982 4.98451 13.0876 4.95025 13.6842 5.4599L22.1955 13.9348C22.4802 14.2164 22.6403 14.5998 22.6403 14.9997C22.6403 15.3997 22.4802 15.7831 22.1955 16.0647L13.6842 24.5396C13.0977 25.1211 12.1504 25.1211 11.5639 24.5396C10.9809 23.9545 10.9809 23.0097 11.5639 22.4246L17.5038 16.4997H0C0.810961 24.5483 7.87407 30.5058 15.9656 29.966C24.0572 29.4263 30.2621 22.5838 29.9915 14.4991C29.7208 6.41445 23.072 0.000101624 14.9624 0Z"
        />
      </svg>
      <span className="nhsw-action-link__text">{children}</span>
    </Link>
  );
}

export type NhswBackLinkProps = WithAttributes<
  'a',
  { href: string; reverse?: boolean; onClick?: MouseEventHandler<HTMLAnchorElement> }
>;

/** A link back to the previous page, at the top of a page. */
export function NhswBackLink({ reverse, className, children = 'Back', ...rest }: NhswBackLinkProps) {
  return (
    <Link {...rest} className={css('nhsw-back-link', reverse && 'nhsw-back-link--reverse', className)}>{children}</Link>
  );
}
