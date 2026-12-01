export default function Footer({ t }) {
  const year = new Date().getFullYear();

  return (
    <footer className="hot-footer py-3 px-4">
      <div className="container-fluid d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 small text-secondary">
        <div className="d-flex align-items-center gap-2">
          <img
            src="/logo-hot.jpg"
            alt="Hot Marketing Digital"
            width="24"
            height="24"
            className="rounded-circle"
            style={{ objectFit: "cover" }}
          />
          <strong className="hot-brand-text">{t.footer.appName}</strong>
          <span>— {t.footer.description}</span>
        </div>
        <div>
          © {year} <strong>Hot Marketing Digital</strong>. {t.footer.rights}.
        </div>
      </div>
    </footer>
  );
}
