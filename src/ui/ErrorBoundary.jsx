import { Component } from 'react';

/** Si una pantalla falla, se ofrece volver al inicio. Los datos guardados no se tocan. */
export class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app page">
        <div className="empty">
          <h3>Algo ha fallado en esta pantalla</h3>
          <p>Tus datos siguen guardados en el móvil.</p>
          <button type="button" className="btn btn-primary" onClick={() => { window.location.hash = '/inicio'; window.location.reload(); }}>Volver al inicio</button>
        </div>
      </div>
    );
  }
}
