export default function SkipLinkPage() {
  return (
    <p className="nhsw-body">
      This page already has one: press Tab as soon as the page loads. Put <code className="nhsw-code">{'<NhswSkipLink />'}</code> first
      on the page, and give your main element the id <code className="nhsw-code">maincontent</code>.
    </p>
  );
}
