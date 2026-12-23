import { createContext, useContext, type ComponentProps, type ComponentType, type ReactNode } from 'react';

type AnchorProps = ComponentProps<'a'>;

const LinkContext = createContext<ComponentType<AnchorProps> | 'a'>('a');

export interface NhswLinkProviderProps {
  /** Takes the same props as an <a>, including href. */
  component: ComponentType<AnchorProps>;
  children?: ReactNode;
}

/**
 * Makes every link in the components use your router's link, so going to another page doesn't reload the app.
 * Without it, they're ordinary links.
 */
export function NhswLinkProvider({ component, children }: NhswLinkProviderProps) {
  return <LinkContext value={component}>{children}</LinkContext>;
}

export function Link(props: AnchorProps) {
  const Component = useContext(LinkContext);
  return <Component {...props} />;
}

/** A link in a list of actions, with its extra words for screen readers. */
export function ActionItem({ text, href, visuallyHiddenText }: { text: string; href: string; visuallyHiddenText?: string }) {
  return (
    <Link className="nhsw-link" href={href}>
      {text}
      {visuallyHiddenText && <span className="nhsw-visually-hidden">{` ${visuallyHiddenText}`}</span>}
    </Link>
  );
}
