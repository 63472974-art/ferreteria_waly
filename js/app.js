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
  if (Array.isArray(p.images) && p.images.length > 0) return p.images[0];
  if (p.img && p.img.trim() !== '') return p.img;
  return IMG_POR_CATEGORIA[p.cat] || IMG_POR_CATEGORIA.manuales;
}

function obtenerImagenesProducto(p) {
  if (Array.isArray(p.images) && p.images.length > 0) return p.images;
  return p.img ? [p.img] : [obtenerImagenProducto(p)];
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

function cerrarModal(id) {
  document.getElementById(id)?.classList.remove('open');
}

// ================= CUENTA DE CLIENTE =================
function abrirModalCuenta(modoInicial = 'login') {
  let modal = document.getElementById('modal-cuenta');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'modal-cuenta';
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-card client-auth-card">
        <div class="modal-header">
          <div>
            <small class="auth-eyebrow">Mi cuenta Waly</small>
            <h3 id="auth-titulo">Iniciar sesión</h3>
          </div>
          <button type="button" onclick="cerrarModal('modal-cuenta')" class="modal-close" aria-label="Cerrar">✕</button>
        </div>
        <div class="modal-body">
          <div class="auth-tabs" role="tablist">
            <button type="button" class="auth-tab active" data-auth-mode="login">Ingresar</button>
            <button type="button" class="auth-tab" data-auth-mode="register">Crear cuenta</button>
            <button type="button" class="auth-tab auth-tab-admin" data-auth-mode="admin">Administrador</button>
          </div>
          <div id="auth-session" class="auth-session"></div>
        </div>
      </div>`;
    document.body.appendChild(modal);
  }
  renderizarCuenta(modoInicial);
  modal.classList.add('open');
}

function renderizarCuenta(modo = 'login') {
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.authMode === modo);
  });
  const titulo = document.getElementById('auth-titulo');
  const contenedor = document.getElementById('auth-session');
  if (!contenedor) return;
  if (modo === 'profile') {
    fetch('/api/client/session')
      .then(response => response.json())
      .then(data => {
        if (data.authenticated) renderizarPerfilCliente(data.cliente);
        else renderizarCuenta('login');
      });
    return;
  }
  if (modo === 'admin') {
    if (titulo) titulo.textContent = 'Acceso administrativo';
    contenedor.innerHTML = `
      <div class="auth-security-note">
        <span class="auth-security-icon" aria-hidden="true">◆</span>
        <div>
          <strong>Área restringida</strong>
          <p>Acceso exclusivo para el personal autorizado de Ferretería Waly.</p>
        </div>
      </div>
      <form id="form-login-administrador" class="auth-form">
        <div class="form-group"><label for="login-admin-usuario">Usuario administrador</label><input id="login-admin-usuario" name="username" autocomplete="username" required></div>
        <div class="form-group"><label for="login-admin-password">Contraseña</label><input id="login-admin-password" name="password" type="password" autocomplete="current-password" required></div>
        <p id="auth-error-admin" class="auth-error" role="alert"></p>
        <button class="btn-primary auth-submit auth-admin-submit" type="submit">Ingresar al panel</button>
      </form>`;
    document.getElementById('form-login-administrador').addEventListener('submit', async event => {
      event.preventDefault();
      const error = document.getElementById('auth-error-admin');
      const submit = event.currentTarget.querySelector('[type="submit"]');
      error.textContent = '';
      submit.disabled = true;
      try {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: document.getElementById('login-admin-usuario').value,
            password: document.getElementById('login-admin-password').value
          })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Usuario o contraseña incorrectos.');
        window.location.href = 'admin.html';
      } catch (exception) {
        error.textContent = exception.message;
      } finally {
        submit.disabled = false;
      }
    });
    return;
  }
  if (titulo) titulo.textContent = modo === 'register' ? 'Crear cuenta' : 'Iniciar sesión';

  if (modo === 'register') {
    contenedor.innerHTML = `
      <form id="form-register-cliente" class="auth-form">
        <div class="form-group"><label for="register-nombre">Nombre completo</label><input id="register-nombre" autocomplete="name" required></div>
        <div class="form-group"><label for="register-email">Correo electrónico</label><input id="register-email" type="email" autocomplete="email" required></div>
        <div class="form-group"><label for="register-telefono">WhatsApp</label><input id="register-telefono" type="tel" autocomplete="tel" placeholder="+51"></div>
        <div class="form-group"><label for="register-password">Contraseña</label><input id="register-password" type="password" autocomplete="new-password" minlength="8" required></div>
        <p id="auth-error-register" class="auth-error" role="alert"></p>
        <button class="btn-primary auth-submit" type="submit">Crear mi cuenta</button>
      </form>`;
    document.getElementById('form-register-cliente').addEventListener('submit', async event => {
      event.preventDefault();
      await enviarAutenticacionCliente('/api/client/register', {
        nombre: document.getElementById('register-nombre').value,
        email: document.getElementById('register-email').value,
        telefono: document.getElementById('register-telefono').value,
        password: document.getElementById('register-password').value
      }, 'auth-error-register');
    });
    return;
  }

  contenedor.innerHTML = `
    <form id="form-login-cliente" class="auth-form">
      <div class="form-group"><label for="login-email">Correo electrónico</label><input id="login-email" type="email" autocomplete="email" required></div>
      <div class="form-group"><label for="login-password">Contraseña</label><input id="login-password" type="password" autocomplete="current-password" required></div>
      <p id="auth-error-login" class="auth-error" role="alert"></p>
      <button class="btn-primary auth-submit" type="submit">Ingresar a mi cuenta</button>
    </form>`;
  document.getElementById('form-login-cliente').addEventListener('submit', async event => {
    event.preventDefault();
    await enviarAutenticacionCliente('/api/client/login', {
      email: document.getElementById('login-email').value,
      password: document.getElementById('login-password').value
    }, 'auth-error-login');
  });
}

async function enviarAutenticacionCliente(url, datos, errorId) {
  const error = document.getElementById(errorId);
  if (error) error.textContent = '';
  const submit = document.querySelector(`#${errorId}`)?.closest('form')?.querySelector('[type="submit"]');
  if (submit) submit.disabled = true;
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo completar el acceso.');
    cerrarModal('modal-cuenta');
    actualizarAccesoCliente();
  } catch (exception) {
    if (error) error.textContent = exception.message;
  } finally {
    if (submit) submit.disabled = false;
  }
}

async function actualizarAccesoCliente() {
  try {
    const response = await fetch('/api/client/session');
    const data = await response.json();
    const boton = document.getElementById('btn-cuenta-cliente');
    if (!boton) return;
    if (data.authenticated) {
      const nombre = data.cliente.nombre.split(' ')[0];
      boton.textContent = `👤 ${nombre}`;
      boton.dataset.authenticated = 'true';
    } else {
      boton.textContent = 'Mi cuenta';
      boton.dataset.authenticated = 'false';
    }
  } catch (_) {}
}

async function abrirCuentaPersonal() {
  try {
    const response = await fetch('/api/client/session');
    const data = await response.json();
    if (!data.authenticated) {
      abrirModalCuenta('login');
      return;
    }
    abrirModalCuenta('profile');
  } catch (_) {
    abrirModalCuenta('login');
  }
}

function renderizarPerfilCliente(cliente) {
  const contenedor = document.getElementById('auth-session');
  const titulo = document.getElementById('auth-titulo');
  if (!contenedor) return;
  if (titulo) titulo.textContent = 'Mi cuenta';
  document.querySelectorAll('.auth-tab').forEach(tab => tab.classList.remove('active'));
  contenedor.innerHTML = `
    <div class="client-profile">
      <div class="client-profile-avatar">${String(cliente.nombre).charAt(0).toUpperCase()}</div>
      <h4>${cliente.nombre}</h4>
      <p>${cliente.email}</p>
      ${cliente.telefono ? `<p>${cliente.telefono}</p>` : ''}
      <div class="client-profile-actions">
        <button type="button" class="btn-primary" onclick="cerrarModal('modal-cuenta'); document.getElementById('modal-cotizacion')?.classList.add('open')">Ver cotización</button>
        <button type="button" class="page-btn" onclick="cerrarSesionCliente()">Cerrar sesión</button>
      </div>
    </div>`;
}

async function cerrarSesionCliente() {
  await fetch('/api/client/logout', { method: 'POST' });
  actualizarAccesoCliente();
  cerrarModal('modal-cuenta');
}

// ================= INICIALIZACIÓN AUTOMÁTICA =================
document.addEventListener('DOMContentLoaded', () => {
  actualizarBadge();

  // Conectar botones de "Cotizar"
  document.querySelectorAll('.btn-carrito').forEach(btn => {
    btn.addEventListener('click', abrirModalCotizacion);
  });

  document.addEventListener('click', event => {
    const tab = event.target.closest('.auth-tab');
    if (tab) renderizarCuenta(tab.dataset.authMode);
  });

  const navList = document.querySelector('.main-nav ul');
  if (navList && !document.getElementById('btn-cuenta-cliente')) {
    const item = document.createElement('li');
    item.innerHTML = '<button type="button" id="btn-cuenta-cliente" class="btn-client-account">Mi cuenta</button>';
    navList.insertBefore(item, navList.lastElementChild);
    document.getElementById('btn-cuenta-cliente').addEventListener('click', abrirCuentaPersonal);
  }
  actualizarAccesoCliente();

});