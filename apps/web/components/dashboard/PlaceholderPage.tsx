import type { ReactNode } from "react";

export default function PlaceholderPage({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <section className="placeholder-page">
      <div className="placeholder-card">
        <div className="placeholder-icon">{icon}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    </section>
  );
}
