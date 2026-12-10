
function PagePlaceholder({ title, description }) {
  return (
    <section className="panel placeholder-panel">
      <h2>{title}</h2>
      <p>{description}</p>
      <p className="placeholder-message">
        This module will be implemented in the next development phase.
      </p>
    </section>
  );
}

export default PagePlaceholder;
