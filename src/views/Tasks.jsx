export default function Tasks({ t }) {
  const tasks = [
    { id: 1, title: "Enviar cotización ecosistema web a Inmobiliaria Torre Sur", due: "Hoy 16:00", priority: "Alta" },
    { id: 2, title: "Configurar pixel de conversión para Studio Fit León", due: "Mañana 10:00", priority: "Media" },
    { id: 3, title: "Llamada de seguimiento con Clínica Dental Aurora", due: "Jueves 12:30", priority: "Alta" },
  ];

  return (
    <main className="container-fluid px-3 px-lg-4 py-4">
      <h3 className="fw-bold mb-4">{t.tasks}</h3>
      <div className="hot-card p-3">
        <ul className="list-group list-group-flush">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="list-group-item bg-transparent d-flex justify-content-between align-items-center py-3"
            >
              <div>
                <div className="fw-semibold">{task.title}</div>
                <small className="text-secondary">
                  <i className="bi bi-clock me-1"></i>
                  {task.due}
                </small>
              </div>
              <span className={`badge ${task.priority === "Alta" ? "text-bg-danger" : "text-bg-warning"}`}>
                {task.priority}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
