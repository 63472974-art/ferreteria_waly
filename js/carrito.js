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
  document.getElementById('modal-carrito')?.classList.add('active');
}

function cambiarCantidad(idProducto, delta) {
  const item = carrito.find(i => i.id === idProducto);
  if (!item) return;
  item.cantidad += delta;
  if (item.cantidad <= 0) {
    eliminarDelCarrito(idProducto);
  } else {
    guardarCarrito();
  }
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
    contenedor.innerHTML = '<p style="color:#6b7280; text-align:center; margin-top:2rem;">Tu lista de cotización está vacía.</p>';
    totalEl.textContent = 'S/ 0.00';
    return;
  }

  let total = 0;
  contenedor.innerHTML = carrito.map(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;
    return `
      <div class="carrito-item">
        <div style="max-width:60%;">
          <strong>${item.nombre}</strong><br>
          <small style="color:#6b7280;">S/ ${item.precio.toFixed(2)} c/u</small>
          <div style="margin-top:4px; display:flex; align-items:center; gap:6px;">
            <button onclick="cambiarCantidad(${item.id}, -1)" style="width:24px; height:24px; cursor:pointer;">-</button>
            <span>${item.cantidad}</span>
            <button onclick="cambiarCantidad(${item.id}, 1)" style="width:24px; height:24px; cursor:pointer;">+</button>
          </div>
        </div>
        <div style="text-align:right;">
          <strong>S/ ${subtotal.toFixed(2)}</strong><br>
          <button onclick="eliminarDelCarrito(${item.id})" style="margin-top:4px; color:#dc2626; border:none; background:none; cursor:pointer; font-size:0.8rem;">Quitar</button>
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