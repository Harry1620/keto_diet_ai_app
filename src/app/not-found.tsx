import Link from "next/link";

export default function NotFound() {
  return (
    <main className="fatal-state">
      <p>Page not found</p>
      <h1>This path is not part of your Nourish workspace.</h1>
      <Link className="button button-primary" href="/">
        Return home
      </Link>
    </main>
  );
}
