document.addEventListener('DOMContentLoaded', () => {
  // Inyectar modal del carrito en todas las páginas
  const modalHTML = `
    <div class="modal-overlay" id="modal-carrito">
      <div class="modal-carrito">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid #e5e7eb; padding-bottom:1rem;">
          <h3>Lista de Cotización</h3>
          <button id="cerrar-carrito" style="border:none; background:none; font-size:1.3rem; cursor:pointer;">✕</button>
        </div>
        <div class="carrito-items" id="carrito-items"></div>
        <div style="border-top:1px solid #e5e7eb; padding-top:1rem;">
          <p style="display:flex; justify-content:space-between; font-size:1.2rem; font-weight:bold; margin-bottom:1rem;">
            <span>Total Estimado:</span>
            <span id="carrito-total">S/ 0.00</span>
          </p>
          <button onclick="enviarCotizacionWhatsApp()" class="btn-primary" style="width:100%; text-align:center;">
            Enviar Cotización por WhatsApp
          </button>
        </div>
      </div>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', modalHTML);

  actualizarContador();
  renderizarCarrito();

  const modal = document.getElementById('modal-carrito');
  document.querySelectorAll('.btn-carrito').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      modal.classList.add('active');
    });
  });

  document.getElementById('cerrar-carrito').addEventListener('click', () => {
    modal.classList.remove('active');
  });
});