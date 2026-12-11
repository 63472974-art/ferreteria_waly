const NOMBRES_CATEGORIA = {
  electricas: 'Herramientas Eléctricas',
  manuales: 'Herramientas Manuales',
  plomeria: 'Gasfitería y Tubos',
  electricidad: 'Material Eléctrico',
  pinturas: 'Pinturas y Acabados',
  construccion: 'Construcción y Acero',
  seguridad: 'Seguridad Industrial',
  cerrajeria: 'Cerrajería y Fijaciones'
};

// Imágenes ligeras por categoría (evita descargas pesadas por cada producto)
const IMG_POR_CATEGORIA = {
  electricas: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=360&q=70',
  manuales: 'https://images.unsplash.com/photo-1581147036324-c17ac41dfa6c?auto=format&fit=crop&w=360&q=70',
  plomeria: 'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=360&q=70',
  electricidad: 'https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?auto=format&fit=crop&w=360&q=70',
  pinturas: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=360&q=70',
  construccion: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=360&q=70',
  seguridad: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=360&q=70',
  cerrajeria: 'https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=360&q=70'
};

function obtenerImagenProducto(p) {
  if (p.img && p.img.trim() !== '') return p.img;
  return IMG_POR_CATEGORIA[p.cat] || IMG_POR_CATEGORIA.manuales;
}

// ================= CARRITO DE COTIZACIÓN =================
let carrito = JSON.parse(localStorage.getItem('waly_carrito') || '[]');

function guardarCarrito() {
  localStorage.setItem('waly_carrito', JSON.stringify(carrito));
  actualizarBadge();
}

function actualizarBadge() {
  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  document.querySelectorAll('.badge-count').forEach(el => el.textContent = totalItems);
}

function agregarAlCarrito(id) {
  const prod = PRODUCTOS.find(p => p.id === id);
  if (!prod) return;
  const existente = carrito.find(i => i.id === id);
  if (existente) {
    existente.cantidad += 1;
  } else {
    carrito.push({
      id: prod.id,
      codigo: prod.codigo,
      nombre: prod.nombre,
      precio: prod.precio,
      unidad: prod.unidad,
      cantidad: 1
    });
  }
  guardarCarrito();
  mostrarToast(`Agregado: ${prod.nombre}`);
}

function mostrarToast(msg) {
  let toast = document.getElementById('waly-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'waly-toast';
    toast.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#0f172a;color:#fff;padding:0.85rem 1.25rem;border-radius:10px;font-size:0.9rem;font-weight:600;z-index:2000;border-left:4px solid #d97706;box-shadow:0 10px 25px rgba(0,0,0,0.25);transition:0.3s;';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.opacity = '1';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => { toast.style.opacity = '0'; }, 2400);
}

// ================= MODAL COTIZACIÓN =================
function abrirModalCotizacion() {
  let modal = document.getElementById('modal-cotizacion');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-cotizacion';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-card" style="max-width:650px;">
        <div class="modal-header">
          <h3>Lista de Cotización</h3>
          <button onclick="cerrarModal('modal-cotizacion')" style="background:none;border:none;color:#fff;font-size:1.4rem;cursor:pointer;">✕</button>
        </div>
        <div class="modal-body" id="cotizacion-body"></div>
      </div>`;
    document.body.appendChild(modal);
  }
  renderizarCotizacion();
  modal.classList.add('open');
}

function renderizarCotizacion() {
  const body = document.getElementById('cotizacion-body');
  if (carrito.length === 0) {
    body.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--text-muted);">Tu lista de cotización está vacía. Agrega productos desde el catálogo.</p>';
    return;
  }
  const total = carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  body.innerHTML = `
    <table class="admin-table">
      <thead><tr><th>Producto</th><th>Cant.</th><th>Subtotal</th><th></th></tr></thead>
      <tbody>
        ${carrito.map((item, idx) => `
          <tr>
            <td><strong>${item.nombre}</strong><br><small style="color:var(--text-muted)">S/ ${item.precio.toFixed(2)} c/u</small></td>
            <td>
              <input type="number" min="1" value="${item.cantidad}" onchange="cambiarCant(${idx}, this.value)" style="width:65px;padding:0.3rem;border:1px solid var(--border);border-radius:6px;">
            </td>
            <td><strong>S/ ${(item.precio * item.cantidad).toFixed(2)}</strong></td>
            <td><button onclick="eliminarItemCarrito(${idx})" style="color:var(--danger);background:none;border:none;cursor:pointer;font-weight:700;">✕</button></td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:1.5rem;padding-top:1rem;border-top:2px solid var(--border);">
      <span style="font-size:1.25rem;font-weight:800;">Total Estimado: S/ ${total.toFixed(2)}</span>
      <button class="btn-primary" onclick="enviarCotizacionWhatsApp()">Enviar Pedido por WhatsApp</button>
    </div>`;
}

function cambiarCant(idx, val) {
  carrito[idx].cantidad = Math.max(1, parseInt(val) || 1);
  guardarCarrito();
  renderizarCotizacion();
}

function eliminarItemCarrito(idx) {
  carrito.splice(idx, 1);
  guardarCarrito();
  renderizarCotizacion();
}

function enviarCotizacionWhatsApp() {
  const lineas = carrito.map(i => `• ${i.cantidad} ${i.unidad} - ${i.nombre} (S/ ${(i.precio * i.cantidad).toFixed(2)})`).join('\n');
  const total = carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const texto = `Hola *Ferretería Waly*, deseo cotizar los siguientes productos:\n\n${lineas}\n\n*Total aprox:* S/ ${total.toFixed(2)}`;
  window.open(`https://wa.me/51929696181?text=${encodeURIComponent(texto)}`, '_blank');
}

// ================= ACCESO AL PANEL ADMIN =================
function abrirPanelAdmin() {
  window.location.href = 'admin.html';
}

function cerrarModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// ================= INICIALIZACIÓN AUTOMÁTICA =================
document.addEventListener('DOMContentLoaded', () => {
  actualizarBadge();

  // Conectar botones de "Cotizar"
  document.querySelectorAll('.btn-carrito').forEach(btn => {
    btn.addEventListener('click', abrirModalCotizacion);
  });

  // Inyectar acceso directo al inicio de sesión de administrador.
  const topBar = document.querySelector('.top-bar');
  if (topBar && !document.getElementById('btn-acceso-admin')) {
    const adminBtn = document.createElement('button');
    adminBtn.id = 'btn-acceso-admin';
    adminBtn.textContent = '⚙ Admin';
    adminBtn.style.cssText = 'background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.2);padding:0.2rem 0.65rem;border-radius:6px;font-size:0.75rem;cursor:pointer;margin-left:1rem;';
    adminBtn.onclick = abrirPanelAdmin;
    topBar.appendChild(adminBtn);
  }
});