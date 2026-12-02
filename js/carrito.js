let carrito = JSON.parse(localStorage.getItem('cotizacion_waly')) || [];

function guardarCarrito() {
  localStorage.setItem('cotizacion_waly', JSON.stringify(carrito));
  actualizarContador();
  renderizarCarrito();
}

function agregarAlCarrito(idProducto) {
  const prod = PRODUCTOS.find(p => p.id === idProducto);
  if (!prod) return;

  const existente = carrito.find(item => item.id === idProducto);
  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({ ...prod, cantidad: 1 });
  }
  guardarCarrito();
  alert(`"${prod.nombre}" se agregó a tu lista de cotización.`);
}

function eliminarDelCarrito(idProducto) {
  carrito = carrito.filter(item => item.id !== idProducto);
  guardarCarrito();
}

function actualizarContador() {
  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  document.querySelectorAll('.btn-carrito').forEach(btn => {
    btn.textContent = `Cotizar (${totalItems})`;
  });
}

function renderizarCarrito() {
  const contenedor = document.getElementById('carrito-items');
  const totalEl = document.getElementById('carrito-total');
  if (!contenedor || !totalEl) return;

  if (carrito.length === 0) {
    contenedor.innerHTML = '<p>Tu lista de cotización está vacía.</p>';
    totalEl.textContent = 'S/ 0.00';
    return;
  }

  let total = 0;
  contenedor.innerHTML = carrito.map(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;
    return `
      <div class="carrito-item">
        <div>
          <strong>${item.nombre}</strong><br>
          <small>${item.cantidad} x S/ ${item.precio.toFixed(2)}</small>
        </div>
        <div>
          <span>S/ ${subtotal.toFixed(2)}</span>
          <button onclick="eliminarDelCarrito(${item.id})" style="margin-left:8px; color:red; border:none; background:none; cursor:pointer; font-weight:bold;">X</button>
        </div>
      </div>
    `;
  }).join('');

  totalEl.textContent = `S/ ${total.toFixed(2)}`;
}

function enviarCotizacionWhatsApp() {
  if (carrito.length === 0) {
    alert('Agrega productos antes de cotizar.');
    return;
  }
  let mensaje = 'Hola *Ferretería Waly*, quisiera cotizar los siguientes productos:\n\n';
  let total = 0;
  carrito.forEach(item => {
    const sub = item.precio * item.cantidad;
    total += sub;
    mensaje += `- ${item.cantidad}x ${item.nombre} (S/ ${sub.toFixed(2)})\n`;
  });
  mensaje += `\n*Total Referencial: S/ ${total.toFixed(2)}*`;

  const url = `https://wa.me/51929696181?text=${encodeURIComponent(mensaje)}`;
  window.open(url, '_blank');
}