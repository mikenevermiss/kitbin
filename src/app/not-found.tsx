import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="not-found">
      <p className="kicker">404</p>
      <h1>That page is not in the drawer.</h1>
      <p>The tool or address you asked for is not part of Kitbin.</p>
      <Link className="btn btn-primary" href="/">
        Back to all tools
      </Link>
    </div>
  );
}
