import Header from './Header';
export default function LegalPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <>
      <Header active="none" />
      <main id="main" className="pg legal">
        <h1>{title}</h1>
        {updated && <p className="legal-date">Last updated: {updated}</p>}
        <div className="legal-body">{children}</div>
      </main>
    </>
  );
}
