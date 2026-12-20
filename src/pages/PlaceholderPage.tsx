import { PageHeader } from '../components/PageHeader';
export function PlaceholderPage({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: string;
}) {
  return (
    <section className="page">
      <PageHeader title={title} description={description} />
      <div className="empty-state">
        <span className="empty-icon">{icon}</span>
        <h2>Kommer snart</h2>
        <p>Denne del af appen bygges i næste fase.</p>
      </div>
    </section>
  );
}
