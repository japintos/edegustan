import { exportHelpPdf, helpTopics } from "./adminHelpPdf";

export function AdminHelp() {
  return (
    <div className="admin-section admin-help">
      <div className="admin-card admin-help-intro">
        <p className="eyebrow">Manual del panel</p>
        <h3>Guía de ayuda para administradores</h3>
        <p>
          Acá explicamos cada parte del panel con palabras simples. No hace falta ser técnico: leé la sección que
          necesites y seguí los pasos numerados.
        </p>
        <div className="admin-help-export">
          <button type="button" onClick={() => exportHelpPdf(helpTopics)}>Exportar PDF</button>
          <p>Abre la impresión del manual completo. En el destino elegí «Guardar como PDF».</p>
        </div>
      </div>

      <nav className="admin-card admin-help-index" aria-label="Índice de ayuda">
        <p className="eyebrow">Ir directo a</p>
        <div className="admin-help-links">
          {helpTopics.map((topic) => (
            <a key={topic.id} href={`#help-${topic.id}`}>
              {topic.title}
            </a>
          ))}
        </div>
      </nav>

      {helpTopics.map((topic) => (
        <article className="admin-card admin-help-topic" id={`help-${topic.id}`} key={topic.id}>
          <p className="eyebrow">Ayuda</p>
          <h3>{topic.title}</h3>
          <p className="admin-help-summary">{topic.summary}</p>

          {topic.steps && topic.steps.length > 0 && (
            <div className="admin-help-block">
              <h4>Paso a paso</h4>
              <ol>
                {topic.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}

          {topic.bullets && topic.bullets.length > 0 && (
            <div className="admin-help-block">
              <h4>Detalle</h4>
              <ul>
                {topic.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {topic.tips && topic.tips.length > 0 && (
            <div className="admin-help-block admin-help-tips">
              <h4>Consejos</h4>
              <ul>
                {topic.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          {topic.warning && (
            <p className="admin-help-warning">
              <strong>Atención:</strong> {topic.warning}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
