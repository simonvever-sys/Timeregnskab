interface PageHeaderProps {
  title: string;
  description?: string;
  /** Small line above the title, e.g. today's date. Rendered in sentence case. */
  eyebrow?: string;
}

export function PageHeader({ eyebrow, title, description }: PageHeaderProps) {
  return (
    <header className="page-header">
      {eyebrow && <p className="page-header__eyebrow">{eyebrow}</p>}
      <h1>{title}</h1>
      {description && <p className="page-description">{description}</p>}
    </header>
  );
}
