import Link from "next/link";

export function BrandMark() {
  return (
    <Link className="brand-mark" href="/" aria-label="Nourish home">
      <span className="brand-seed" aria-hidden="true">
        <span />
      </span>
      <span>nourish</span>
    </Link>
  );
}
