// === BANCO DE IMÁGENES REALES POR DEFECTO ===
const IMAGENES_REALES = {
  electricas: [
    "https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1572981779307-38b8cabb2407?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=500&q=80"
  ],
  manuales: [
    "https://images.unsplash.com/photo-1581147036324-c17ac41dfa6c?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1426927308491-6380b6a9936f?auto=format&fit=crop&w=500&q=80"
  ],
  plomeria: [
    "https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=500&q=80"
  ],
  electricidad: [
    "https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1544724569-5f546fd6f2b5?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=500&q=80"
  ],
  pinturas: [
    "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1513694203232-719a283d0927?auto=format&fit=crop&w=500&q=80"
  ],
  seguridad: [
    "https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&w=500&q=80"
  ],
  construccion: [
    "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=500&q=80"
  ],
  cerrajeria: [
    "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=500&q=80",
    "https://images.unsplash.com/photo-1516455590571-18256e5bb9ff?auto=format&fit=crop&w=500&q=80"
  ]
};

const NOMBRES_CATEGORIA = {
  electricas: "Herramientas Eléctricas y Discos",
  manuales: "Herramientas Manuales",
  plomeria: "Gasfitería, Tubos y Grifería",
  electricidad: "Material Eléctrico e Iluminación",
  pinturas: "Pinturas, Barnices y Acabados",
  seguridad: "Seguridad Industrial (EPP)",
  construccion: "Fierro, Cemento y Construcción",
  cerrajeria: "Cerrajería y Fijaciones"
};

function obtenerImagenProducto(prod) {
  if (prod.img && prod.img.trim() !== "") return prod.img;
  const lista = IMAGENES_REALES[prod.cat] || IMAGENES_REALES.manuales;
  return lista[Math.abs(prod.id) % lista.length];
}

function obtenerStockProducto(prod) {
  return typeof prod.stock === 'number' ? prod.stock : 20;
}

// === ALMACENAMIENTO ULTRA-RÁPIDO (SIN SERVIDOR LENTO) ===
const STORAGE_OVERRIDES_KEY = 'waly_cambios_rapidos'; // Solo guarda productos modificados/nuevos (pesa 1 KB)
const STORAGE_DELETED_KEY = 'waly_eliminados_ids';
const STORAGE_VENTAS_KEY = 'waly_historial_ventas';
const STORAGE_USERS_KEY = 'waly_admin_users';
const STORAGE_SESSION_KEY = 'waly_admin_session';

// Aplicar cambios instantáneos sobre el catálogo cargado
(function aplicarCambiosInstantaneos() {
  if (typeof PRODUCTOS === 'undefined') return;
  const eliminados = new Set(JSON.parse(localStorage.getItem(STORAGE_DELETED_KEY) || '[]'));
  if (eliminados.size > 0) {
    for (let i = PRODUCTOS.length - 1; i >= 0; i--) {
      if (eliminados.has(PRODUCTOS[i].id)) PRODUCTOS.splice(i, 1);
    }
  }
  const cambios = JSON.parse(localStorage.getItem(STORAGE_OVERRIDES_KEY) || '{}');
  Object.values(cambios).forEach(prodMod => {
    const idx = PRODUCTOS.findIndex(p => p.id === prodMod.id);
    if (idx !== -1) PRODUCTOS[idx] = prodMod;
    else PRODUCTOS.unshift(prodMod);
  });
})();

function registrarCambioProducto(prod) {
  const cambios = JSON.parse(localStorage.getItem(STORAGE_OVERRIDES_KEY) || '{}');
  cambios[prod.id] = prod;
  localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(cambios));
  sincronizarArchivoCatalogoEnDisco();
}

// === ACCESO DIRECTO A TU CARPETA ferreteria_waly DESDE EL NAVEGADOR ===
let dirHandleProyecto = null;

async function vincularCarpetaProyecto() {
  if (!window.showDirectoryPicker) {
    alert('Tu navegador no soporta vinculación directa de carpetas. Usa Chrome o Edge actualizado.');
    return;
  }
  try {
    dirHandleProyecto = await window.showDirectoryPicker({ mode: 'readwrite' });
    const btn = document.getElementById('btn-vincular-carpeta');
    if (btn) {
      btn.textContent = 'Carpeta Vinculada ✓';
      btn.style.background = '#16a34a';
    }
    mostrarToast('Carpeta vinculada: las fotos se guardarán directo en img/');
  } catch (e) {
    console.log('Vinculación cancelada');
  }
}

async function guardarFotoEnCarpetaImg(nombreArchivo, blobImagen) {
  if (!dirHandleProyecto) return false;
  try {
    const imgDir = await dirHandleProyecto.getDirectoryHandle('img', { create: true });
    const fileHandle = await imgDir.getFileHandle(nombreArchivo, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blobImagen);
    await writable.close();
    return true;
  } catch (e) {
    console.error('Error guardando foto en img/:', e);
    return false;
  }
}

async function sincronizarArchivoCatalogoEnDisco() {
  if (!dirHandleProyecto) return;
  try {
    const jsDir = await dirHandleProyecto.getDirectoryHandle('js', { create: true });
    const fileHandle = await jsDir.getFileHandle('catalogo.js', { create: true });
    const writable = await fileHandle.createWritable();
    const contenido =
      'const PRODUCTOS_RAW = ' + JSON.stringify(PRODUCTOS) + ';\n' +
      'const PRODUCTOS = PRODUCTOS_RAW.map(p => ({\n' +
      '  ...p,\n' +
      '  descripcion: p.descripcion || `${p.nombre}. Producto original marca ${p.marca} con garantía de fábrica.`,\n' +
      '  specs: p.specs || [`Código: ${p.codigo}`, `Marca: ${p.marca}`, `Unidad: ${p.unidad}`]\n' +
      '}));\n';
    await writable.write(contenido);
    await writable.close();
  } catch (e) {
    console.error('Error sincronizando catalogo.js:', e);
  }
}

// === USUARIOS ADMINISTRADORES ===
function obtenerUsuariosAdmin() {
  const raw = localStorage.getItem(STORAGE_USERS_KEY);
  if (raw) return JSON.parse(raw);
  const inicial = [{ usuario: 'admin', pass: 'waly2026', nombre: 'Administrador Principal' }];
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(inicial));
  return inicial;
}

function esAdministrador() {
  return Boolean(sessionStorage.getItem(STORAGE_SESSION_KEY));
}

function obtenerAdminActual() {
  return JSON.parse(sessionStorage.getItem(STORAGE_SESSION_KEY) || 'null');
}
// === CARRITO / PEDIDO ACTUAL ===
let carrito = JSON.parse(localStorage.getItem('waly_carrito') || '[]');

function guardarCarrito() {
  localStorage.setItem('waly_carrito', JSON.stringify(carrito));
  actualizarUI();
}

function agregarAlCarrito(id) {
  const prod = PRODUCTOS.find(p => p.id === id);
  if (!prod) return;
  const stockDisp = obtenerStockProducto(prod);
  const existe = carrito.find(item => item.id === id);
  const cantActual = existe ? existe.cantidad : 0;

  if (esAdministrador() && cantActual + 1 > stockDisp) {
    alert(`Stock máximo alcanzado (${stockDisp} ${prod.unidad}).`);
    return;
  }

  if (existe) existe.cantidad += 1;
  else carrito.push({ id: prod.id, codigo: prod.codigo, nombre: prod.nombre, precio: prod.precio, unidad: prod.unidad, img: obtenerImagenProducto(prod), cantidad: 1 });
  guardarCarrito();
  mostrarToast(`Agregado: ${prod.nombre.substring(0, 35)}...`);
}

function cambiarCantidad(id, delta) {
  const item = carrito.find(i => i.id === id);
  if (!item) return;
  if (delta > 0 && esAdministrador()) {
    const prod = PRODUCTOS.find(p => p.id === id);
    if (prod && item.cantidad + delta > obtenerStockProducto(prod)) {
      alert(`No hay más stock disponible (Máx: ${obtenerStockProducto(prod)}).`);
      return;
    }
  }
  item.cantidad += delta;
  if (item.cantidad <= 0) carrito = carrito.filter(i => i.id !== id);
  guardarCarrito();
}

function mostrarToast(msg) {
  let toast = document.getElementById('waly-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'waly-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

function actualizarUI() {
  const totalItems = carrito.reduce((acc, item) => acc + item.cantidad, 0);
  document.querySelectorAll('.badge-count').forEach(el => el.textContent = totalItems);

  const contItems = document.getElementById('cart-items-list');
  const contTotal = document.getElementById('cart-total-amount');
  if (!contItems) return;

  if (carrito.length === 0) {
    contItems.innerHTML = '<p style="text-align:center; color:var(--text-muted); margin-top:2rem;">Tu lista está vacía.<br>Agrega productos del catálogo.</p>';
    contTotal.textContent = 'S/ 0.00';
    return;
  }

  let total = 0;
  contItems.innerHTML = carrito.map(item => {
    const subtotal = item.precio * item.cantidad;
    total += subtotal;
    return `
      <div class="cart-item">
        <img src="${item.img}" alt="${item.nombre}">
        <div class="cart-item-info">
          <h4>${item.nombre}</h4>
          <small style="color:var(--primary-dark); font-weight:700;">S/ ${item.precio.toFixed(2)} x ${item.unidad}</small>
          <div class="cart-qty">
            <button onclick="cambiarCantidad(${item.id}, -1)">-</button>
            <span><strong>${item.cantidad}</strong></span>
            <button onclick="cambiarCantidad(${item.id}, 1)">+</button>
            <span style="margin-left:auto; font-weight:700;">S/ ${subtotal.toFixed(2)}</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
  contTotal.textContent = `S/ ${total.toFixed(2)}`;
}

function enviarCotizacionWhatsApp() {
  if (carrito.length === 0) return alert('Agrega al menos un producto para cotizar.');
  let total = 0;
  let lineas = carrito.map((item, idx) => {
    const sub = item.precio * item.cantidad;
    total += sub;
    return `${idx + 1}. *${item.nombre}*\n   Cant: ${item.cantidad} (${item.unidad}) — S/ ${sub.toFixed(2)}`;
  }).join('\n');
  const msg = `Hola *Ferretería Waly*, solicito cotización:\n\n${lineas}\n\n*TOTAL ESTIMADO: S/ ${total.toFixed(2)}*`;
  window.open(`https://wa.me/51929696181?text=${encodeURIComponent(msg)}`, '_blank');
}

// === EMISIÓN INSTANTÁNEA DE BOLETAS Y FACTURAS (DESCUENTA STOCK AL SEGUNDO) ===
function abrirModalFacturacion() {
  if (!esAdministrador()) return alert('Solo los administradores pueden emitir comprobantes.');
  document.getElementById('cart-overlay')?.classList.remove('open');

  if (carrito.length === 0) {
    abrirModalHTML(`
      <div class="admin-modal-header">
        <h3>Emitir Boleta / Factura</h3>
        <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
      </div>
      <p style="margin-bottom:1rem; color:var(--text-muted);">Agrega productos usando <strong>"+ Agregar a cotización"</strong> en el catálogo y luego emite el comprobante.</p>
      <div style="display:flex; gap:0.6rem;">
        <a href="catalogo.html" class="btn-primary" style="flex:1; justify-content:center;">Ir al Catálogo</a>
        <button type="button" class="btn-secondary" style="border-color:var(--dark); color:var(--dark);" onclick="abrirModalHistorialVentas()">Ver Historial</button>
      </div>
    `);
    return;
  }

  const total = carrito.reduce((acc, i) => acc + (i.precio * i.cantidad), 0);

  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>Emitir Comprobante de Venta</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <form onsubmit="procesarEmisionComprobante(event)">
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.8rem;">
        <div class="form-group">
          <label>Tipo de Comprobante</label>
          <select id="fac-tipo" onchange="cambiarTipoComprobante(this.value)">
            <option value="BOLETA">BOLETA DE VENTA (B001)</option>
            <option value="FACTURA">FACTURA ELECTRÓNICA (F001)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Método de Pago</label>
          <select id="fac-pago">
            <option value="EFECTIVO">Efectivo</option>
            <option value="YAPE / PLIN">Yape / Plin</option>
            <option value="TRANSFERENCIA">Transferencia</option>
            <option value="TARJETA">Tarjeta</option>
          </select>
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1.6fr; gap:0.8rem;">
        <div class="form-group">
          <label id="lbl-fac-doc">DNI (Opcional)</label>
          <input type="text" id="fac-doc" maxlength="11" placeholder="8 dígitos">
        </div>
        <div class="form-group">
          <label id="lbl-fac-cliente">Nombre del Cliente</label>
          <input type="text" id="fac-cliente" required value="CLIENTE VARIOS">
        </div>
      </div>
      <div style="background:#f8fafc; padding:0.8rem; border-radius:8px; border:1px solid var(--border); margin-bottom:1rem; max-height:160px; overflow-y:auto;">
        <strong style="font-size:0.82rem; display:block; margin-bottom:0.4rem;">Detalle a descontar (${carrito.length} ítems):</strong>
        ${carrito.map(i => `
          <div style="display:flex; justify-content:space-between; font-size:0.82rem; padding:0.25rem 0; border-bottom:1px solid #e2e8f0;">
            <span>${i.cantidad} x ${i.nombre.substring(0, 32)}</span>
            <strong>S/ ${(i.precio * i.cantidad).toFixed(2)}</strong>
          </div>
        `).join('')}
        <div style="display:flex; justify-content:space-between; margin-top:0.5rem; font-size:1rem; color:var(--primary-dark);">
          <strong>TOTAL A COBRAR:</strong>
          <strong>S/ ${total.toFixed(2)}</strong>
        </div>
      </div>
      <button type="submit" class="btn-primary" style="width:100%; justify-content:center; background:#16a34a;">
        Confirmar Venta y Descontar Stock
      </button>
    </form>
  `);
}

function cambiarTipoComprobante(tipo) {
  const lblDoc = document.getElementById('lbl-fac-doc');
  const inpDoc = document.getElementById('fac-doc');
  const lblCli = document.getElementById('lbl-fac-cliente');
  const inpCli = document.getElementById('fac-cliente');
  if (tipo === 'FACTURA') {
    lblDoc.textContent = 'RUC (11 dígitos) *';
    inpDoc.required = true;
    inpDoc.placeholder = '20XXXXXXXXX';
    lblCli.textContent = 'Razón Social *';
    inpCli.value = '';
  } else {
    lblDoc.textContent = 'DNI (Opcional)';
    inpDoc.required = false;
    inpDoc.placeholder = '8 dígitos';
    lblCli.textContent = 'Nombre del Cliente';
    inpCli.value = 'CLIENTE VARIOS';
  }
}

function procesarEmisionComprobante(e) {
  e.preventDefault();
  const tipo = document.getElementById('fac-tipo').value;
  const pago = document.getElementById('fac-pago').value;
  const documento = document.getElementById('fac-doc').value.trim() || (tipo === 'FACTURA' ? '' : '00000000');
  const cliente = document.getElementById('fac-cliente').value.trim().toUpperCase();

  if (tipo === 'FACTURA' && documento.length !== 11) {
    return alert('Ingresa un RUC válido de 11 dígitos.');
  }

  // Validar stock
  for (const item of carrito) {
    const prod = PRODUCTOS.find(p => p.id === item.id);
    if (prod && item.cantidad > obtenerStockProducto(prod)) {
      return alert(`Stock insuficiente para "${prod.nombre}". Disponible: ${obtenerStockProducto(prod)}`);
    }
  }

  // Descontar stock al instante
  let total = 0;
  carrito.forEach(item => {
    total += item.precio * item.cantidad;
    const prod = PRODUCTOS.find(p => p.id === item.id);
    if (prod) {
      prod.stock = Math.max(0, obtenerStockProducto(prod) - item.cantidad);
      registrarCambioProducto(prod);
    }
  });

  const ventas = JSON.parse(localStorage.getItem(STORAGE_VENTAS_KEY) || '[]');
  const prefijo = tipo === 'FACTURA' ? 'F001' : 'B001';
  const correlativo = ventas.filter(v => v.tipo === tipo).length + 1;
  const numero = `${prefijo}-${String(correlativo).padStart(6, '0')}`;
  const igv = +(total - (total / 1.18)).toFixed(2);
  const subtotal = +(total - igv).toFixed(2);

  const ahora = new Date();
  const fecha = ahora.toLocaleDateString('es-PE') + ' ' + ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

  const comprobante = {
    numero, tipo, fecha, documento, cliente, pago,
    items: [...carrito], subtotal, igv, total: +total.toFixed(2)
  };
  ventas.unshift(comprobante);
  localStorage.setItem(STORAGE_VENTAS_KEY, JSON.stringify(ventas));

  carrito = [];
  guardarCarrito();
  if (typeof renderizarCatalogo === 'function') renderizarCatalogo();
  mostrarComprobanteEmitido(comprobante);
}

function mostrarComprobanteEmitido(comp) {
  abrirModalHTML(`
    <div id="ticket-imprimible" style="font-family:monospace; color:#000; padding:0.5rem;">
      <div style="text-align:center; border-bottom:1px dashed #000; padding-bottom:0.6rem; margin-bottom:0.6rem;">
        <strong style="font-size:1.15rem;">FERRETERÍA WALY</strong><br>
        <span>RUC: 20600000001</span><br>
        <span>Quillabamba - Cusco</span><br>
        <strong style="font-size:1rem; display:block; margin-top:0.4rem;">${comp.tipo} DE VENTA</strong>
        <strong>${comp.numero}</strong>
      </div>
      <div style="font-size:0.85rem; margin-bottom:0.6rem;">
        <div><strong>Fecha:</strong> ${comp.fecha}</div>
        <div><strong>Cliente:</strong> ${comp.cliente}</div>
        <div><strong>${comp.tipo === 'FACTURA' ? 'RUC' : 'DNI'}:</strong> ${comp.documento}</div>
        <div><strong>Pago:</strong> ${comp.pago}</div>
      </div>
      <table style="width:100%; font-size:0.8rem; border-top:1px dashed #000; border-bottom:1px dashed #000; padding:0.4rem 0; margin-bottom:0.6rem;">
        <thead><tr style="text-align:left;"><th>CANT</th><th>DESCRIPCIÓN</th><th style="text-align:right;">TOTAL</th></tr></thead>
        <tbody>
          ${comp.items.map(i => `<tr><td>${i.cantidad}</td><td>${i.nombre.substring(0, 26)}</td><td style="text-align:right;">${(i.precio * i.cantidad).toFixed(2)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div style="text-align:right; font-size:0.9rem;">
        <div>OP. GRAVADA: S/ ${comp.subtotal.toFixed(2)}</div>
        <div>IGV (18%): S/ ${comp.igv.toFixed(2)}</div>
        <strong style="font-size:1.1rem;">TOTAL: S/ ${comp.total.toFixed(2)}</strong>
      </div>
      <p style="text-align:center; font-size:0.78rem; margin-top:0.8rem; color:#16a34a; font-family:sans-serif;">
        ✓ Stock descontado al instante
      </p>
    </div>
    <div style="display:flex; gap:0.6rem; margin-top:1rem;">
      <button type="button" class="btn-primary" style="flex:1; justify-content:center;" onclick="imprimirTicket()">Imprimir / PDF</button>
      <button type="button" class="btn-secondary" style="border-color:var(--dark); color:var(--dark);" onclick="cerrarModalAdmin()">Cerrar</button>
    </div>
  `);
}

function imprimirTicket() {
  const contenido = document.getElementById('ticket-imprimible').innerHTML;
  const win = window.open('', '_blank', 'width=400,height=600');
  win.document.write(`<html><body style="padding:15px;">${contenido}</body></html>`);
  win.document.close();
  win.print();
}

function abrirModalHistorialVentas() {
  if (!esAdministrador()) return;
  const ventas = JSON.parse(localStorage.getItem(STORAGE_VENTAS_KEY) || '[]');
  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>Historial de Boletas y Facturas</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <div style="max-height:340px; overflow-y:auto;">
      ${ventas.length === 0 
        ? '<p style="color:var(--text-muted);">Aún no has emitido boletas ni facturas.</p>'
        : ventas.map(v => `
          <div class="user-row">
            <div>
              <strong>${v.numero}</strong> <span class="unidad-tag">${v.tipo}</span><br>
              <small style="color:var(--text-muted);">${v.fecha} • ${v.cliente}</small><br>
              <strong style="color:#16a34a;">Total: S/ ${v.total.toFixed(2)}</strong>
            </div>
            <button type="button" class="btn-card-edit" onclick='mostrarComprobanteEmitido(${JSON.stringify(v).replace(/'/g, "&apos;")})'>Ver Ticket</button>
          </div>
        `).join('')
      }
    </div>
  `);
}

// === PROCESAMIENTO DE FOTO INSTANTÁNEO ===
let imagenTemporalBase64 = "";
let imagenTemporalBlob = null;

function manejarSubidaImagen(input) {
  const archivo = input.files[0];
  if (!archivo) return;

  const lector = new FileReader();
  lector.onload = function(evento) {
    const imgObj = new Image();
    imgObj.onload = function() {
      const canvas = document.createElement('canvas');
      const MAX_ANCHO = 650;
      let ancho = imgObj.width;
      let alto = imgObj.height;
      if (ancho > MAX_ANCHO) {
        alto = Math.round((alto * MAX_ANCHO) / ancho);
        ancho = MAX_ANCHO;
      }
      canvas.width = ancho;
      canvas.height = alto;
      canvas.getContext('2d').drawImage(imgObj, 0, 0, ancho, alto);

      imagenTemporalBase64 = canvas.toDataURL('image/jpeg', 0.82);
      canvas.toBlob(blob => { imagenTemporalBlob = blob; }, 'image/jpeg', 0.82);

      const preview = document.getElementById('p-img-preview');
      if (preview) {
        preview.src = imagenTemporalBase64;
        preview.style.display = 'block';
      }
      mostrarToast('Foto cargada al instante');
    };
    imgObj.src = evento.target.result;
  };
  lector.readAsDataURL(archivo);
}

// === CONTROLES EN TARJETAS Y MODALES ===
function inyectarControlesAdminEnTarjetas() {
  if (!esAdministrador()) return;
  document.querySelectorAll('.producto-card').forEach(card => {
    const link = card.querySelector('a[href*="producto.html?id="]');
    if (!link) return;
    const id = parseInt(new URL(link.href).searchParams.get('id'));
    const prod = PRODUCTOS.find(p => p.id === id);
    const wrap = card.querySelector('.prod-img-wrap');
    if (wrap && prod) {
      const stock = obtenerStockProducto(prod);
      const claseStock = stock === 0 ? 'stock-out' : (stock <= 5 ? 'stock-low' : 'stock-ok');
      const textoStock = stock === 0 ? 'AGOTADO (0)' : `Stock: ${stock} ${prod.unidad}`;

      const badgeExistente = wrap.querySelector('.admin-stock-badge');
      if (badgeExistente) {
        badgeExistente.className = `admin-stock-badge ${claseStock}`;
        badgeExistente.textContent = textoStock;
        return;
      }

      wrap.insertAdjacentHTML('beforeend', `
        <div class="admin-card-actions">
          <button type="button" class="btn-card-edit" onclick="event.preventDefault(); abrirModalProducto(${id})">Editar</button>
          <button type="button" class="btn-card-del" onclick="event.preventDefault(); eliminarProductoAdmin(${id})">Eliminar</button>
        </div>
        <span class="admin-stock-badge ${claseStock}">${textoStock}</span>
      `);
    }
  });
}

function abrirModalStock() {
  if (!esAdministrador()) return;
  const totalProductos = PRODUCTOS.length;
  const totalUnidades = PRODUCTOS.reduce((acc, p) => acc + obtenerStockProducto(p), 0);
  const valorInventario = PRODUCTOS.reduce((acc, p) => acc + (p.precio * obtenerStockProducto(p)), 0);
  const agotados = PRODUCTOS.filter(p => obtenerStockProducto(p) === 0);
  const stockBajo = PRODUCTOS.filter(p => { const s = obtenerStockProducto(p); return s > 0 && s <= 5; });
  const alertas = [...agotados, ...stockBajo].slice(0, 30);

  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>Control de Stock e Inventario</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:0.6rem; margin-bottom:1.2rem; text-align:center;">
      <div style="background:#f8fafc; padding:0.7rem; border-radius:8px; border:1px solid var(--border);">
        <small style="color:var(--text-muted); display:block;">Productos</small>
        <strong style="font-size:1.15rem;">${totalProductos}</strong>
      </div>
      <div style="background:#f8fafc; padding:0.7rem; border-radius:8px; border:1px solid var(--border);">
        <small style="color:var(--text-muted); display:block;">Unidades</small>
        <strong style="font-size:1.15rem; color:#0284c7;">${totalUnidades}</strong>
      </div>
      <div style="background:#f8fafc; padding:0.7rem; border-radius:8px; border:1px solid var(--border);">
        <small style="color:var(--text-muted); display:block;">Valorizado</small>
        <strong style="font-size:1.05rem; color:#16a34a;">S/ ${valorInventario.toFixed(0)}</strong>
      </div>
    </div>
    <div style="display:flex; gap:0.6rem; margin-bottom:1rem;">
      <span class="admin-stock-badge stock-out" style="position:static;">Agotados: ${agotados.length}</span>
      <span class="admin-stock-badge stock-low" style="position:static;">Stock Bajo (≤ 5): ${stockBajo.length}</span>
    </div>
    <div style="max-height:240px; overflow-y:auto;">
      ${alertas.length === 0 
        ? '<p style="color:var(--text-muted); font-size:0.9rem;">Todo el catálogo tiene stock mayor a 5 unidades.</p>'
        : alertas.map(p => {
            const s = obtenerStockProducto(p);
            return `
              <div class="user-row">
                <div style="padding-right:0.5rem;">
                  <strong style="font-size:0.85rem;">${p.nombre}</strong><br>
                  <small style="color:${s === 0 ? '#dc2626' : '#d97706'}; font-weight:700;">Stock: ${s} ${p.unidad}</small>
                </div>
                <button type="button" class="btn-card-edit" onclick="abrirModalProducto(${p.id})">Reponer</button>
              </div>
            `;
          }).join('')
      }
    </div>
  `);
}

function abrirModalLogin() {
  if (esAdministrador()) {
    if (confirm(`Sesión activa como ${obtenerAdminActual().nombre}. ¿Cerrar sesión?`)) {
      localStorage.removeItem(STORAGE_SESSION_KEY);
      location.reload();
    }
    return;
  }
  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>Acceso Administrador</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <form onsubmit="procesarLoginAdmin(event)">
      <div class="form-group"><label>Usuario</label><input type="text" id="adm-user" required placeholder="admin"></div>
      <div class="form-group"><label>Contraseña</label><input type="password" id="adm-pass" required placeholder="••••••••"></div>
      <button type="submit" class="btn-primary" style="width:100%; justify-content:center;">Ingresar como Administrador</button>
    </form>
  `);
}

function procesarLoginAdmin(e) {
  e.preventDefault();
  const u = document.getElementById('adm-user').value.trim();
  const p = document.getElementById('adm-pass').value;
  const encontrado = obtenerUsuariosAdmin().find(acc => acc.usuario === u && acc.pass === p);
  if (!encontrado) return alert('Usuario o contraseña incorrectos.');
  sessionStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(encontrado));
  location.reload();
}

function abrirModalProducto(id = null) {
  if (!esAdministrador()) return;
  const prod = id ? PRODUCTOS.find(p => p.id === id) : null;
  imagenTemporalBase64 = "";
  imagenTemporalBlob = null;

  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>${prod ? 'Editar Producto y Stock' : 'Agregar Nuevo Producto'}</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <form onsubmit="guardarProductoAdmin(event, ${prod ? prod.id : 'null'})">
      <div class="form-group">
        <label>Nombre del Producto</label>
        <input type="text" id="p-nombre" required value="${prod ? prod.nombre.replace(/"/g, '&quot;') : ''}">
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.8rem;">
        <div class="form-group"><label>Código</label><input type="text" id="p-codigo" required value="${prod ? prod.codigo : Date.now().toString().slice(-8)}"></div>
        <div class="form-group"><label>Marca</label><input type="text" id="p-marca" required value="${prod ? prod.marca : 'TRUPER'}"></div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.8rem;">
        <div class="form-group">
          <label>Categoría</label>
          <select id="p-cat">
            ${Object.entries(NOMBRES_CATEGORIA).map(([k, v]) => `<option value="${k}" ${prod && prod.cat === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Unidad</label><input type="text" id="p-unidad" required value="${prod ? prod.unidad : 'UNIDADES'}"></div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:0.7rem;">
        <div class="form-group"><label>Precio (S/)</label><input type="number" step="0.01" id="p-precio" required value="${prod ? prod.precio : ''}"></div>
        <div class="form-group"><label style="color:#0284c7;">Stock Actual</label><input type="number" min="0" id="p-stock" required value="${prod ? obtenerStockProducto(prod) : 20}"></div>
        <div class="form-group">
          <label>¿Destacado?</label>
          <select id="p-destacado">
            <option value="true" ${prod && prod.destacado ? 'selected' : ''}>Sí</option>
            <option value="false" ${!prod || !prod.destacado ? 'selected' : ''}>No</option>
          </select>
        </div>
      </div>
      <div class="form-group" style="background:#f8fafc; padding:0.9rem; border-radius:8px; border:1px dashed #cbd5e1;">
        <label style="color:var(--primary-dark);">Subir Foto del Producto</label>
        <input type="file" accept="image/*" onchange="manejarSubidaImagen(this)" style="margin-bottom:0.6rem; background:#fff;">
        <img id="p-img-preview" src="${prod && prod.img ? prod.img : ''}" style="width:100%; max-height:140px; object-fit:contain; border-radius:6px; display:${prod && prod.img ? 'block' : 'none'}; background:#fff;">
        <input type="hidden" id="p-img-actual" value="${prod && prod.img ? prod.img : ''}">
      </div>
      <button type="submit" class="btn-primary" style="width:100%; justify-content:center;">Guardar al Instante</button>
    </form>
  `);
}

async function guardarProductoAdmin(e, id) {
  e.preventDefault();
  if (!esAdministrador()) return;

  const esNuevo = !id;
  const prodId = id || (PRODUCTOS.reduce((max, p) => Math.max(max, p.id), 0) + 1);
  const codigo = document.getElementById('p-codigo').value.trim();
  let rutaImg = document.getElementById('p-img-actual').value.trim();

  if (imagenTemporalBase64) {
    const nombreLimpio = codigo.replace(/[^a-zA-Z0-9_-]/g, '') || `prod_${prodId}`;
    const archivoImg = `${nombreLimpio}.jpg`;
    if (dirHandleProyecto && imagenTemporalBlob) {
      const ok = await guardarFotoEnCarpetaImg(archivoImg, imagenTemporalBlob);
      rutaImg = ok ? `img/${archivoImg}` : imagenTemporalBase64;
    } else {
      rutaImg = imagenTemporalBase64;
    }
  }

  const producto = {
    id: prodId,
    nombre: document.getElementById('p-nombre').value.trim(),
    codigo,
    marca: document.getElementById('p-marca').value.trim().toUpperCase(),
    cat: document.getElementById('p-cat').value,
    unidad: document.getElementById('p-unidad').value.trim().toUpperCase(),
    precio: parseFloat(document.getElementById('p-precio').value) || 0,
    stock: parseInt(document.getElementById('p-stock').value) || 0,
    destacado: document.getElementById('p-destacado').value === 'true',
    img: rutaImg
  };
  producto.descripcion = `${producto.nombre}. Producto original marca ${producto.marca} con garantía de fábrica.`;
  producto.specs = [`Código: ${producto.codigo}`, `Marca: ${producto.marca}`, `Unidad: ${producto.unidad}`];

  if (esNuevo) PRODUCTOS.unshift(producto);
  else {
    const idx = PRODUCTOS.findIndex(p => p.id === prodId);
    if (idx !== -1) PRODUCTOS[idx] = producto;
  }

  registrarCambioProducto(producto);
  mostrarToast(`Guardado al instante (Stock: ${producto.stock})`);
  cerrarModalAdmin();
  if (typeof renderizarCatalogo === 'function') renderizarCatalogo();
  else location.reload();
}

function eliminarProductoAdmin(id) {
  if (!esAdministrador()) return;
  const prod = PRODUCTOS.find(p => p.id === id);
  if (!prod || !confirm(`¿Eliminar "${prod.nombre}"?`)) return;

  const idx = PRODUCTOS.findIndex(p => p.id === id);
  if (idx !== -1) PRODUCTOS.splice(idx, 1);

  const eliminados = JSON.parse(localStorage.getItem(STORAGE_DELETED_KEY) || '[]');
  eliminados.push(id);
  localStorage.setItem(STORAGE_DELETED_KEY, JSON.stringify(eliminados));
  sincronizarArchivoCatalogoEnDisco();

  mostrarToast('Producto eliminado');
  if (typeof renderizarCatalogo === 'function') renderizarCatalogo();
  else location.reload();
}

function abrirModalUsuarios() {
  if (!esAdministrador()) return;
  const usuarios = obtenerUsuariosAdmin();
  abrirModalHTML(`
    <div class="admin-modal-header">
      <h3>Gestionar Administradores</h3>
      <button class="cart-close" style="color:var(--dark);" onclick="cerrarModalAdmin()">&times;</button>
    </div>
    <div style="margin-bottom:1.2rem;">
      ${usuarios.map((u, idx) => `
        <div class="user-row">
          <div><strong>${u.nombre}</strong><br><small style="color:var(--text-muted);">Usuario: ${u.usuario}</small></div>
          ${idx > 0 ? `<button type="button" class="btn-card-del" onclick="eliminarUsuarioAdmin('${u.usuario}')">Quitar</button>` : '<span class="unidad-tag">Principal</span>'}
        </div>
      `).join('')}
    </div>
    <h4 style="margin-bottom:0.6rem;">Crear Nuevo Administrador</h4>
    <form onsubmit="crearUsuarioAdmin(event)">
      <div class="form-group"><label>Nombre Completo</label><input type="text" id="new-adm-name" required></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.8rem;">
        <div class="form-group"><label>Usuario</label><input type="text" id="new-adm-user" required></div>
        <div class="form-group"><label>Contraseña</label><input type="password" id="new-adm-pass" required></div>
      </div>
      <button type="submit" class="btn-primary" style="width:100%; justify-content:center;">Crear Usuario Administrador</button>
    </form>
  `);
}

function crearUsuarioAdmin(e) {
  e.preventDefault();
  const nombre = document.getElementById('new-adm-name').value.trim();
  const usuario = document.getElementById('new-adm-user').value.trim();
  const pass = document.getElementById('new-adm-pass').value;
  const lista = obtenerUsuariosAdmin();
  if (lista.some(u => u.usuario === usuario)) return alert('Usuario ya existe.');
  lista.push({ usuario, pass, nombre });
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(lista));
  abrirModalUsuarios();
}

function eliminarUsuarioAdmin(usuario) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(obtenerUsuariosAdmin().filter(u => u.usuario !== usuario)));
  abrirModalUsuarios();
}

function abrirModalHTML(html) {
  let bg = document.getElementById('admin-modal-bg');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'admin-modal-bg';
    bg.className = 'admin-modal-bg';
    bg.innerHTML = '<div class="admin-modal" id="admin-modal-content"></div>';
    bg.addEventListener('click', (e) => { if (e.target === bg) cerrarModalAdmin(); });
    document.body.appendChild(bg);
  }
  document.getElementById('admin-modal-content').innerHTML = html;
  bg.classList.add('open');
}

function cerrarModalAdmin() {
  document.getElementById('admin-modal-bg')?.classList.remove('open');
}

// === INICIALIZACIÓN ===
document.addEventListener('DOMContentLoaded', () => {
  const topBar = document.querySelector('.top-bar');
  if (topBar) {
    const adminInfo = obtenerAdminActual();
    topBar.insertAdjacentHTML('beforeend', `
      <button type="button" class="btn-admin-top ${adminInfo ? 'logged' : ''}" onclick="abrirModalLogin()">
        ${adminInfo ? `Admin: ${adminInfo.usuario} (Salir)` : 'Acceso Admin'}
      </button>
    `);
  }

  if (esAdministrador()) {
    document.body.insertAdjacentHTML('beforeend', `
      <div class="admin-floating-bar">
        <strong style="font-size:0.8rem; color:#fdba74;">ADMIN:</strong>
        <button type="button" id="btn-vincular-carpeta" style="background:#7c3aed; color:#fff;" onclick="vincularCarpetaProyecto()">Vincular Carpeta img/</button>
        <button type="button" class="btn-adm-add" onclick="abrirModalProducto()">+ Producto</button>
        <button type="button" style="background:#16a34a; color:#fff;" onclick="abrirModalFacturacion()">Emitir Boleta / Factura</button>
        <button type="button" style="background:#475569; color:#fff;" onclick="abrirModalHistorialVentas()">Ventas</button>
        <button type="button" class="btn-adm-stock" onclick="abrirModalStock()">Stock</button>
        <button type="button" class="btn-adm-users" onclick="abrirModalUsuarios()">Usuarios</button>
      </div>
    `);
    inyectarControlesAdminEnTarjetas();
    const observer = new MutationObserver(() => inyectarControlesAdminEnTarjetas());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  const botonAdminCarrito = esAdministrador()
    ? `<button class="btn-primary" style="width:100%; justify-content:center; background:#16a34a; margin-bottom:0.5rem;" onclick="abrirModalFacturacion()">Emitir Boleta / Factura (Bajar Stock)</button>`
    : '';

  const drawerHTML = `
    <div class="cart-overlay" id="cart-overlay">
      <div class="cart-drawer">
        <div class="cart-header">
          <h3>${esAdministrador() ? 'Venta / Cotización' : 'Mi Lista de Cotización'}</h3>
          <button class="cart-close" id="close-cart">&times;</button>
        </div>
        <div class="cart-items" id="cart-items-list"></div>
        <div class="cart-footer">
          <div class="cart-total-row">
            <span>Total:</span>
            <span id="cart-total-amount">S/ 0.00</span>
          </div>
          ${botonAdminCarrito}
          <button class="btn-primary" style="width:100%; justify-content:center;" onclick="enviarCotizacionWhatsApp()">
            Enviar por WhatsApp
          </button>
        </div>
      </div>
    </div>
    <a href="https://wa.me/51929696181" target="_blank" class="wa-float">WhatsApp Ventas</a>
  `;
  document.body.insertAdjacentHTML('beforeend', drawerHTML);

  const overlay = document.getElementById('cart-overlay');
  document.querySelectorAll('.btn-carrito').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      overlay.classList.add('open');
      actualizarUI();
    });
  });
  document.getElementById('close-cart').addEventListener('click', () => overlay.classList.remove('open'));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('open'); });
  actualizarUI();
});