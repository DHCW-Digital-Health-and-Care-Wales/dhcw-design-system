import type { ReactNode } from 'react';
import { css } from '../internal/css.js';
import { Body, Heading } from '../internal/content.js';
import { useScripts } from '../internal/scripts.js';
import type { HeadingLevel, WithAttributes, WithAttributesNoRef } from '../types.js';

export type NhswNotificationBannerProps = WithAttributes<
  'div',
  {
    /** Something worked. Screen readers read it out as soon as it appears. */
    success?: boolean;
    /** Default "Important", or "Success". */
    title?: ReactNode;
    titleId?: string;
    titleHeadingLevel?: HeadingLevel;
    /** The main message. */
    children?: ReactNode;
    contentIsHeading?: boolean;
    /** More detail under the message. */
    body?: ReactNode;
    fullWidth?: boolean;
  }
>;

/** A message about the service, or to say something worked. */
export function NhswNotificationBanner(props: NhswNotificationBannerProps) {
  const {
    success, title = success ? 'Success' : 'Important', titleId = 'notification-title', titleHeadingLevel = 2,
    children, contentIsHeading, body, fullWidth, className, ...rest
  } = props;
  const Message = contentIsHeading ? 'h3' : 'p';
  return (
    <div
      role={success ? 'alert' : 'region'}
      aria-labelledby={titleId}
      {...rest}
      className={css(
        'nhsw-notification-banner',
        success && 'nhsw-notification-banner--success',
        fullWidth && 'nhsw-notification-banner--full',
        className,
      )}
    >
      <div className="nhsw-notification-banner__header">
        <Heading level={titleHeadingLevel} className="nhsw-notification-banner__title" id={titleId}>{title}</Heading>
      </div>
      <div className="nhsw-notification-banner__content">
        <Message className="nhsw-notification-banner__heading">{children}</Message>
        {body && <p className="nhsw-body">{body}</p>}
      </div>
    </div>
  );
}

export type NhswInsetTextProps = WithAttributes<
  'div',
  {
    colour?: 'navy' | 'blue' | 'grey' | 'red' | 'yellow';
    /** Read out first by screen readers. Default "Information". */
    hiddenPrefix?: string;
  }
>;

/** Text set apart from the rest of the page. */
export function NhswInsetText({ colour, hiddenPrefix = 'Information', className, children, ...rest }: NhswInsetTextProps) {
  return (
    <div {...rest} className={css('nhsw-inset-text', colour && `nhsw-inset-text--${colour}`, className)}>
      {hiddenPrefix && <span className="nhsw-visually-hidden">{`${hiddenPrefix}: `}</span>}
      <Body>{children}</Body>
    </div>
  );
}

export type NhswWarningCalloutProps = WithAttributes<
  'div',
  {
    heading: ReactNode;
    /** Only for things that aren't urgent. Leave it off for a real warning. */
    important?: boolean;
    /** Read out first by screen readers. Default "Important", unless the heading already says it. */
    hiddenPrefix?: string;
  }
>;

/** A warning with a heading, for something users must not miss. */
export function NhswWarningCallout({ heading, important, hiddenPrefix, className, children, ...rest }: NhswWarningCalloutProps) {
  const headingSaysSo = typeof heading === 'string' && /important|warning/i.test(heading);
  const prefix = hiddenPrefix ?? (headingSaysSo ? '' : 'Important');
  return (
    <div {...rest} className={css('nhsw-warning-callout', important && 'nhsw-warning-callout--important', className)}>
      <h3 className="nhsw-warning-callout__heading">
        <span className="nhsw-warning-callout__icon" aria-hidden="true">!</span>
        <span className="nhsw-warning-callout__heading-text">
          {prefix && <span className="nhsw-visually-hidden">{`${prefix}: `}</span>}
          {heading}
        </span>
      </h3>
      <div className="nhsw-warning-callout__content"><Body>{children}</Body></div>
    </div>
  );
}

export type NhswWarningTextProps = WithAttributes<
  'div',
  {
    /** Read out first by screen readers. Default "Warning". */
    hiddenPrefix?: string;
    reverse?: boolean;
  }
>;

/** A one-line warning. */
export function NhswWarningText({ hiddenPrefix = 'Warning', reverse, className, children, ...rest }: NhswWarningTextProps) {
  return (
    <div {...rest} className={css('nhsw-warning-text', reverse && 'nhsw-warning-text--reverse', className)}>
      <span className="nhsw-warning-text__icon" aria-hidden="true">!</span>
      <strong className="nhsw-warning-text__text">
        <span className="nhsw-visually-hidden">{hiddenPrefix}</span> {children}
      </strong>
    </div>
  );
}

export type NhswPanelProps = WithAttributes<
  'div',
  {
    title: ReactNode;
    titleSize?: 'l' | 'm';
    /** Default: true, unless the title size is "l". */
    showIcon?: boolean;
    small?: boolean;
    navy?: boolean;
    fullWidth?: boolean;
  }
>;

/** The big confirmation at the end of a task. Its title is the page's h1. */
export function NhswPanel(props: NhswPanelProps) {
  const { title, titleSize, showIcon = titleSize !== 'l', small, navy, fullWidth, className, children, ...rest } = props;
  return (
    <div
      {...rest}
      className={css('nhsw-panel', small && 'nhsw-panel--small', navy && 'nhsw-panel--navy', fullWidth && 'nhsw-panel--full', className)}
    >
      {showIcon && (
        <svg className="nhsw-panel__icon" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M4 12l5 5L20 6" />
        </svg>
      )}
      <h1 className={css('nhsw-panel__title', titleSize && `nhsw-panel__title--${titleSize}`)}>{title}</h1>
      <div className="nhsw-panel__body">{children}</div>
    </div>
  );
}

export type NhswTimeoutProps = Omit<
  WithAttributesNoRef<
    'dialog',
    {
      title: string;
      countdownSeconds: number;
      /** The time left in words, shown until the script starts counting. */
      countdownText: string;
      onDismiss?: () => void;
      id?: string;
      textBeforeCountdown?: string;
      textAfterCountdown?: string;
      dismissButtonText?: string;
    }
  >,
  'open' | 'children'
>;

/**
 * Warns someone that they're about to be logged out, and counts down. It only shows the warning: your app decides when
 * to show it, and logs the user out.
 *
 * On Welsh pages, give the countdown its own words with data-nhsw-timeout-seconds-one, -seconds-other, -minutes-one,
 * -minutes-other, -minutes-and-seconds and -remaining.
 */
export function NhswTimeout(props: NhswTimeoutProps) {
  return <Timeout key={props.countdownSeconds} {...props} />;
}

function Timeout(props: NhswTimeoutProps) {
  const {
    title, countdownSeconds, countdownText, onDismiss, id = 'timeout',
    textBeforeCountdown = 'For your security, you will be logged out in', textAfterCountdown = '.',
    dismissButtonText = 'Stay logged in', className, ...rest
  } = props;
  const root = useScripts<HTMLDialogElement>();
  return (
    <dialog
      {...rest}
      ref={root}
      className={css('nhsw-timeout-modal', className)}
      open
      role="dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
    >
      <h2 className="nhsw-h3 nhsw-timeout-modal__title" id={`${id}-title`}>{title}</h2>
      <p className="nhsw-body nhsw-timeout-modal__text" id={`${id}-description`}>
        {textBeforeCountdown}{' '}
        <span aria-hidden="true" data-nhsw-timeout-countdown="" data-seconds={countdownSeconds}>{countdownText}</span>
        {textAfterCountdown}{' '}
        <span className="nhsw-visually-hidden" role="status" aria-live="polite" data-nhsw-timeout-live="" />
      </p>
      <button className="nhsw-button nhsw-button--inline" type="button" data-nhsw-timeout-dismiss="" onClick={onDismiss}>
        {dismissButtonText}
      </button>
    </dialog>
  );
}
