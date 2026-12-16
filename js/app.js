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

const WHATSAPP_DESTINATARIOS_COTIZACION = [
  { numero: '51929696181', etiqueta: '+51 929 696 181' }
];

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
let datosClienteCotizacion = { nombre: '', telefono: '', direccion: '' };
let urlDescargaPdfCotizacion = null;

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
  document.querySelectorAll('.badge-count').forEach(badge => {
    badge.classList.remove('is-bumping');
    requestAnimationFrame(() => badge.classList.add('is-bumping'));
    badge.addEventListener('animationend', () => badge.classList.remove('is-bumping'), { once: true });
  });
  mostrarToast(`Agregado: ${prod.nombre}`);
}

function mostrarToast(msg) {
  let toast = document.getElementById('waly-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'waly-toast';
    toast.className = 'waly-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2400);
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
  capturarDatosClienteCotizacion();
  if (carrito.length === 0) {
    body.innerHTML = '<p style="text-align:center;padding:2rem;color:var(--text-muted);">Tu lista de cotización está vacía. Agrega productos desde el catálogo.</p>';
    return;
  }
  const total = carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  body.innerHTML = `
    <div class="quote-table-wrap" role="region" aria-label="Productos de la cotización" tabindex="0">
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
    </div>
    <form id="form-datos-cotizacion" class="quote-customer-form">
      <h4>Datos del cliente</h4>
      <div class="quote-customer-grid">
        <div class="form-group">
          <label for="cotizacion-cliente">Nombre o razón social</label>
          <input id="cotizacion-cliente" name="cliente" type="text" autocomplete="name" minlength="2" maxlength="90" required>
        </div>
        <div class="form-group">
          <label for="cotizacion-telefono">Número de contacto</label>
          <input id="cotizacion-telefono" name="telefono" type="tel" autocomplete="tel" inputmode="tel" maxlength="24" placeholder="+51 999 999 999" required>
        </div>
        <div class="form-group quote-customer-address">
          <label for="cotizacion-direccion">Dirección</label>
          <textarea id="cotizacion-direccion" name="direccion" autocomplete="street-address" rows="2" minlength="3" maxlength="180" required></textarea>
        </div>
      </div>
    <div class="quote-customer-actions">
      <span class="quote-customer-total">Total estimado: S/ ${total.toFixed(2)}</span>
      <button id="btn-enviar-cotizacion" class="btn-primary" type="submit">Preparar PDF para WhatsApp</button>
    </div>
    </form>`;
  body.insertAdjacentHTML('beforeend', '<div id="cotizacion-share-status" class="cotizacion-share-status" role="status" aria-live="polite"></div>');
  document.getElementById('cotizacion-cliente').value = datosClienteCotizacion.nombre;
  document.getElementById('cotizacion-telefono').value = datosClienteCotizacion.telefono;
  document.getElementById('cotizacion-direccion').value = datosClienteCotizacion.direccion;
  document.getElementById('form-datos-cotizacion').addEventListener('input', capturarDatosClienteCotizacion);
  document.getElementById('form-datos-cotizacion').addEventListener('submit', event => {
    event.preventDefault();
    enviarCotizacionWhatsApp();
  });
}

function capturarDatosClienteCotizacion() {
  const nombre = document.getElementById('cotizacion-cliente');
  const telefono = document.getElementById('cotizacion-telefono');
  const direccion = document.getElementById('cotizacion-direccion');
  if (!nombre || !telefono || !direccion) return;
  datosClienteCotizacion = {
    nombre: nombre.value.trim(),
    telefono: telefono.value.trim(),
    direccion: direccion.value.trim()
  };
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

function textoPdfWinAnsi(texto) {
  const caracteresExtendidos = {
    '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86,
    '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c,
    'Ž': 0x8e, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95,
    '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b,
    'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f
  };
  return Array.from(String(texto), caracter => {
    const codigo = caracter.codePointAt(0);
    const byte = Object.prototype.hasOwnProperty.call(caracteresExtendidos, caracter)
      ? caracteresExtendidos[caracter]
      : (codigo >= 32 && codigo <= 255 ? codigo : 63);
    return byte.toString(16).padStart(2, '0');
  }).join('').toUpperCase();
}

function envolverTextoPdf(texto, maxCaracteres) {
  const palabras = String(texto).trim().split(/\s+/);
  const lineas = [];
  let linea = '';
  palabras.forEach(palabra => {
    if (linea && `${linea} ${palabra}`.length > maxCaracteres) {
      lineas.push(linea);
      linea = palabra;
    } else {
      linea = linea ? `${linea} ${palabra}` : palabra;
    }
  });
  if (linea) lineas.push(linea);
  return lineas.length ? lineas : [''];
}

async function codificarImagenPdf(datos) {
  let bytes = datos;
  let filtros = '/ASCIIHexDecode';
  if (typeof CompressionStream === 'function') {
    const streamComprimido = new Blob([datos]).stream().pipeThrough(new CompressionStream('deflate'));
    bytes = new Uint8Array(await new Response(streamComprimido).arrayBuffer());
    filtros = '[/ASCIIHexDecode /FlateDecode]';
  }
  const hexadecimal = `${Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase()}>`;
  return { filtros, hexadecimal };
}

async function crearPdfCotizacion(cliente = datosClienteCotizacion) {
  const respuestaLogo = await fetch('img/logo-waly-transparent-256.png');
  if (!respuestaLogo.ok) throw new Error('No se pudo cargar el logo de Logística Waly.');
  const bitmapLogo = await createImageBitmap(await respuestaLogo.blob());
  const lienzoLogo = document.createElement('canvas');
  lienzoLogo.width = bitmapLogo.width;
  lienzoLogo.height = bitmapLogo.height;
  const contextoLogo = lienzoLogo.getContext('2d', { willReadFrequently: true });
  if (!contextoLogo) {
    bitmapLogo.close();
    throw new Error('No se pudo preparar el logo para la cotización.');
  }
  contextoLogo.drawImage(bitmapLogo, 0, 0);
  bitmapLogo.close();
  const pixelesLogo = contextoLogo.getImageData(0, 0, lienzoLogo.width, lienzoLogo.height).data;
  const rgbLogo = new Uint8Array(lienzoLogo.width * lienzoLogo.height * 3);
  const alphaLogo = new Uint8Array(lienzoLogo.width * lienzoLogo.height);
  for (let indice = 0, indicePixel = 0; indice < alphaLogo.length; indice++, indicePixel += 4) {
    const indiceRgb = indice * 3;
    rgbLogo[indiceRgb] = pixelesLogo[indicePixel];
    rgbLogo[indiceRgb + 1] = pixelesLogo[indicePixel + 1];
    rgbLogo[indiceRgb + 2] = pixelesLogo[indicePixel + 2];
    alphaLogo[indice] = pixelesLogo[indicePixel + 3];
  }
  const [imagenLogoPdf, mascaraLogoPdf] = await Promise.all([
    codificarImagenPdf(rgbLogo),
    codificarImagenPdf(alphaLogo)
  ]);
  const paginas = [];
  const colores = {
    azul: '0.063 0.165 0.263',
    naranja: '0.941 0.471 0.098',
    texto: '0.118 0.173 0.231',
    tenue: '0.384 0.459 0.541',
    borde: '0.839 0.871 0.902',
    claro: '0.973 0.980 0.988',
    naranjaClaro: '1 0.945 0.898',
    blanco: '1 1 1'
  };
  const columnas = [48, 82, 333, 376, 426, 486, 547];
  const fecha = new Date().toLocaleDateString('es-PE');
  let comandosPagina;
  let posicionY;

  const texto = (comandos, valor, x, y, tamano, negrita, color) => {
    comandos.push(`${color || colores.texto} rg BT /${negrita ? 'F2' : 'F1'} ${tamano} Tf ${x} ${y} Td <${textoPdfWinAnsi(valor)}> Tj ET`);
  };
  const rectangulo = (comandos, x, y, ancho, alto, relleno, borde) => {
    if (relleno) comandos.push(`${relleno} rg ${x} ${y} ${ancho} ${alto} re f`);
    if (borde) comandos.push(`${borde} RG 0.6 w ${x} ${y} ${ancho} ${alto} re S`);
  };
  const linea = (comandos, x1, y1, x2, y2, color) => {
    comandos.push(`${color || colores.borde} RG 0.6 w ${x1} ${y1} m ${x2} ${y2} l S`);
  };
  const dibujarLogo = comandos => {
    comandos.push('q 76 0 0 73 48 736 cm /Logo Do Q');
  };
  const dibujarCabecera = numeroPagina => {
    const comandos = [];
    paginas.push(comandos);
    dibujarLogo(comandos);
    rectangulo(comandos, 382, 738, 165, 64, colores.claro, colores.azul);
    rectangulo(comandos, 382, 798, 165, 4, colores.naranja);
    texto(comandos, 'COTIZACIÓN', 407, 779, 15, true, colores.azul);
    texto(comandos, numeroPagina === 1 ? 'REFERENCIAL' : 'CONTINUACIÓN', 429, 761, 8, true, colores.tenue);
    texto(comandos, `Fecha: ${fecha}`, 402, 746, 8, false, colores.texto);
    linea(comandos, 48, 725, 547, 725, colores.borde);
    comandosPagina = comandos;
  };
  const dibujarCabeceraTabla = (baseY = 675) => {
    rectangulo(comandosPagina, 48, baseY, 499, 26, colores.azul);
    texto(comandosPagina, 'Nº', 56, baseY + 10, 8, true, colores.blanco);
    texto(comandosPagina, 'DESCRIPCIÓN', 88, baseY + 10, 8, true, colores.blanco);
    texto(comandosPagina, 'CANT.', 338, baseY + 10, 7, true, colores.blanco);
    texto(comandosPagina, 'P. UNIT.', 380, baseY + 10, 7, true, colores.blanco);
    texto(comandosPagina, 'TOTAL', 436, baseY + 10, 7, true, colores.blanco);
    texto(comandosPagina, 'UNIDAD', 495, baseY + 10, 7, true, colores.blanco);
    posicionY = baseY;
  };
  const dibujarDatosCliente = () => {
    rectangulo(comandosPagina, 48, 638, 499, 78, colores.blanco, colores.borde);
    rectangulo(comandosPagina, 48, 698, 499, 18, colores.claro);
    texto(comandosPagina, 'DATOS DEL CLIENTE', 58, 704, 8, true, colores.azul);
    texto(comandosPagina, 'Cliente:', 58, 682, 8, true, colores.tenue);
    envolverTextoPdf(String(cliente.nombre || ''), 53).forEach((lineaNombre, indice) => {
      texto(comandosPagina, lineaNombre, 99, 682 - indice * 9, 8, false, colores.texto);
    });
    texto(comandosPagina, 'Número de contacto:', 345, 682, 7, true, colores.tenue);
    texto(comandosPagina, String(cliente.telefono || ''), 422, 682, 8, false, colores.texto);
    texto(comandosPagina, 'Dirección:', 58, 658, 8, true, colores.tenue);
    envolverTextoPdf(String(cliente.direccion || ''), 84).forEach((lineaDireccion, indice) => {
      texto(comandosPagina, lineaDireccion, 110, 658 - indice * 9, 8, false, colores.texto);
    });
  };

  dibujarCabecera(1);
  dibujarDatosCliente();
  dibujarCabeceraTabla(610);
  carrito.forEach((item, indice) => {
    const cantidad = Math.max(1, Number(item.cantidad) || 1);
    const precio = Number(item.precio) || 0;
    const subtotal = precio * cantidad;
    const lineasDescripcion = envolverTextoPdf(String(item.nombre || 'Producto'), 48);
    if (item.codigo) lineasDescripcion.push(...envolverTextoPdf(`Código: ${item.codigo}`, 48));
    const altoFila = Math.max(30, lineasDescripcion.length * 10 + 12);
    if (posicionY - altoFila < 92) {
      dibujarCabecera(paginas.length + 1);
      dibujarCabeceraTabla();
    }

    const inferior = posicionY - altoFila;
    rectangulo(comandosPagina, 48, inferior, 499, altoFila, indice % 2 ? colores.claro : colores.blanco, colores.borde);
    columnas.slice(1, -1).forEach(x => linea(comandosPagina, x, inferior, x, posicionY, colores.borde));
    lineasDescripcion.forEach((descripcion, indiceLinea) => {
      texto(comandosPagina, descripcion, 88, posicionY - 15 - indiceLinea * 10, 8, indiceLinea === 0, colores.texto);
    });
    texto(comandosPagina, String(indice + 1), 57, posicionY - 17, 8, false, colores.texto);
    texto(comandosPagina, String(cantidad), 342, posicionY - 17, 8, false, colores.texto);
    texto(comandosPagina, precio.toFixed(2), 380, posicionY - 17, 8, false, colores.texto);
    texto(comandosPagina, subtotal.toFixed(2), 431, posicionY - 17, 8, true, colores.texto);
    texto(comandosPagina, String(item.unidad || 'UND'), 492, posicionY - 17, 7, false, colores.texto);
    posicionY = inferior;
  });

  const total = carrito.reduce((suma, item) =>
    suma + (Number(item.precio) || 0) * (Number(item.cantidad) || 1), 0);
  if (posicionY - 58 < 72) {
    dibujarCabecera(paginas.length + 1);
    posicionY = 675;
  }
  const yTotal = posicionY - 48;
  rectangulo(comandosPagina, 348, yTotal, 199, 42, colores.naranjaClaro, colores.naranja);
  texto(comandosPagina, 'TOTAL ESTIMADO', 359, yTotal + 25, 9, true, colores.azul);
  texto(comandosPagina, `S/ ${total.toFixed(2)}`, 474, yTotal + 13, 12, true, colores.azul);
  texto(comandosPagina, 'Precios referenciales. No es comprobante de pago.', 48, yTotal - 15, 8, false, colores.tenue);

  paginas.forEach((comandos, indice) => {
    linea(comandos, 48, 45, 547, 45, colores.borde);
    texto(comandos, `Página ${indice + 1} de ${paginas.length}`, 48, 29, 8, false, colores.tenue);
  });

  const objetos = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${paginas.map((_, indice) => `${7 + indice * 2} 0 R`).join(' ')}] /Count ${paginas.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Type /XObject /Subtype /Image /Width ${lienzoLogo.width} /Height ${lienzoLogo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ${imagenLogoPdf.filtros} /SMask 6 0 R /Length ${imagenLogoPdf.hexadecimal.length} >>\nstream\n${imagenLogoPdf.hexadecimal}\nendstream`,
    `<< /Type /XObject /Subtype /Image /Width ${lienzoLogo.width} /Height ${lienzoLogo.height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter ${mascaraLogoPdf.filtros} /Length ${mascaraLogoPdf.hexadecimal.length} >>\nstream\n${mascaraLogoPdf.hexadecimal}\nendstream`
  ];
  paginas.forEach((comandos, indice) => {
    const idPagina = 7 + indice * 2;
    const idContenido = idPagina + 1;
    const contenido = comandos.join('\n');
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Logo 5 0 R >> >> /Contents ${idContenido} 0 R >>`,
      `<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`
    );
  });

  let documento = '%PDF-1.4\n';
  const offsets = [0];
  objetos.forEach((objeto, indice) => {
    offsets.push(documento.length);
    documento += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const inicioXref = documento.length;
  documento += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach(offset => {
    documento += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  documento += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  return new Blob([documento], { type: 'application/pdf' });
}

function crearEnlaceDescargaPdf(archivo) {
  if (urlDescargaPdfCotizacion) URL.revokeObjectURL(urlDescargaPdfCotizacion);
  urlDescargaPdfCotizacion = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = urlDescargaPdfCotizacion;
  enlace.download = archivo.name;
  enlace.className = 'cotizacion-pdf-download';
  enlace.textContent = 'Descargar PDF';
  return enlace;
}

async function enviarCotizacionWhatsApp() {
  if (!carrito.length) return;
  capturarDatosClienteCotizacion();
  const form = document.getElementById('form-datos-cotizacion');
  const nombre = document.getElementById('cotizacion-cliente');
  const telefono = document.getElementById('cotizacion-telefono');
  const direccion = document.getElementById('cotizacion-direccion');
  const digitosTelefono = datosClienteCotizacion.telefono.replace(/\D/g, '').length;
  nombre.setCustomValidity(nombre.value.trim() ? '' : 'Ingresa el nombre o la razón social del cliente.');
  telefono.setCustomValidity(digitosTelefono >= 7 && digitosTelefono <= 15
    ? ''
    : 'Ingresa un número de contacto válido, con 7 a 15 dígitos.');
  direccion.setCustomValidity(direccion.value.trim() ? '' : 'Ingresa la dirección del cliente.');
  if (!form.reportValidity()) return;

  const boton = document.getElementById('btn-enviar-cotizacion');
  const estado = document.getElementById('cotizacion-share-status');
  boton.disabled = true;
  estado.textContent = '';
  estado.replaceChildren();

  try {
    const fecha = new Date().toISOString().slice(0, 10);
    const archivo = new File(
      [await crearPdfCotizacion(datosClienteCotizacion)],
      `cotizacion-logistica-waly-${fecha}.pdf`,
      { type: 'application/pdf' }
    );
    estado.textContent = 'El PDF está listo. Descárgalo y adjúntalo en el chat del +51 929 696 181:';
    const enlaces = document.createElement('div');
    enlaces.className = 'cotizacion-share-links';
    enlaces.appendChild(crearEnlaceDescargaPdf(archivo));

    if (typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [archivo] })) {
      const botonCompartir = document.createElement('button');
      botonCompartir.type = 'button';
      botonCompartir.className = 'page-btn';
      botonCompartir.textContent = 'Compartir PDF adjunto';
      botonCompartir.addEventListener('click', async () => {
        botonCompartir.disabled = true;
        try {
          await navigator.share({ files: [archivo], title: 'Cotización Logística Waly' });
          instrucciones.textContent = 'PDF compartido. Comprueba que se haya enviado al chat del +51 929 696 181.';
        } catch (error) {
          instrucciones.textContent = error.name === 'AbortError'
            ? 'Se canceló el uso compartido. Puedes descargar el PDF y adjuntarlo manualmente.'
            : 'No se pudo compartir el archivo. Descárgalo y adjúntalo manualmente en WhatsApp.';
        } finally {
          botonCompartir.disabled = false;
        }
      });
      enlaces.appendChild(botonCompartir);
    }

    WHATSAPP_DESTINATARIOS_COTIZACION.forEach(destinatario => {
      const enlace = document.createElement('a');
      enlace.href = `https://wa.me/${destinatario.numero}?text=${encodeURIComponent('Hola, adjunto la cotización de Logística Waly en PDF.')}`;
      enlace.target = '_blank';
      enlace.rel = 'noopener noreferrer';
      enlace.textContent = `Abrir chat ${destinatario.etiqueta}`;
      enlaces.appendChild(enlace);
    });
    estado.appendChild(enlaces);
    const instrucciones = document.createElement('p');
    instrucciones.className = 'cotizacion-share-instructions';
    instrucciones.textContent = 'En WhatsApp, pulsa el clip → Documento y elige el PDF descargado. El enlace abre el chat, pero no adjunta archivos.';
    estado.appendChild(instrucciones);
  } catch {
    estado.textContent = 'No se pudo preparar el PDF. Inténtalo de nuevo.';
  } finally {
    boton.disabled = false;
  }
}

function cerrarModal(id) {
  document.getElementById(id)?.classList.remove('open');
  if (id === 'modal-cotizacion' && urlDescargaPdfCotizacion) {
    URL.revokeObjectURL(urlDescargaPdfCotizacion);
    urlDescargaPdfCotizacion = null;
  }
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
          <p>Acceso exclusivo para el personal autorizado de Logística Waly.</p>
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

  document.querySelectorAll('.main-nav').forEach((nav, index) => {
    const header = nav.closest('.main-header');
    if (!header || header.querySelector('.mobile-menu-toggle')) return;
    if (!nav.id) nav.id = `main-nav-${index + 1}`;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'mobile-menu-toggle';
    toggle.setAttribute('aria-controls', nav.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span class="mobile-menu-icon" aria-hidden="true"><span></span><span></span><span></span></span><span>Menú</span>';
    header.insertBefore(toggle, nav);

    const setMenuOpen = open => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', () => {
      setMenuOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', event => {
      if (event.target.closest('a')) setMenuOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setMenuOpen(false);
    });
  });

  const actualizarHeader = () => {
    document.querySelectorAll('.main-header').forEach(header => {
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    });
  };
  let scrollPending = false;
  window.addEventListener('scroll', () => {
    if (scrollPending) return;
    scrollPending = true;
    requestAnimationFrame(() => {
      actualizarHeader();
      scrollPending = false;
    });
  }, { passive: true });
  actualizarHeader();

  if (!document.querySelector('.whatsapp-float')) {
    const whatsapp = document.createElement('a');
    whatsapp.className = 'whatsapp-float';
    whatsapp.href = 'https://wa.me/51929696181';
    whatsapp.target = '_blank';
    whatsapp.rel = 'noopener noreferrer';
    whatsapp.setAttribute('aria-label', 'Escríbenos por WhatsApp');
    whatsapp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.1 0C5.55 0 .22 5.33.22 11.89c0 2.1.55 4.15 1.6 5.96L.12 24l6.3-1.65a11.9 11.9 0 0 0 5.68 1.44h.01c6.55 0 11.88-5.33 11.88-11.89a11.82 11.82 0 0 0-3.47-8.42ZM12.1 21.77a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.64-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9a9.84 9.84 0 0 1 7.01 2.91 9.84 9.84 0 0 1 2.9 7.01c0 5.46-4.44 9.9-9.91 9.9Zm5.43-7.41c-.3-.15-1.77-.87-2.05-.97-.28-.1-.48-.15-.68.15-.2.3-.78.97-.96 1.17-.18.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.53.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.68-1.63-.93-2.23-.24-.58-.49-.5-.68-.51h-.58c-.2 0-.53.08-.8.38-.28.3-1.06 1.03-1.06 2.5 0 1.48 1.08 2.9 1.23 3.1.15.2 2.12 3.23 5.13 4.53.72.31 1.28.5 1.72.64.72.23 1.37.2 1.88.12.58-.09 1.77-.73 2.02-1.43.25-.7.25-1.3.18-1.43-.08-.13-.28-.2-.58-.35Z"/></svg><span>WhatsApp</span>';
    document.body.appendChild(whatsapp);
  }

  const reducirMovimiento = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reducirMovimiento) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -32px 0px', threshold: 0.08 });

    const revealSelector = '.hero-content, .page-intro, .section-header, .split-section > *, ' +
      '.mission-grid > *, .service-grid > *, .servicios > *, .contact-detail, .form-box, ' +
      '.card-cat, .producto-card, .marca-badge';
    const observarReveal = (element, indice = 0) => {
      if (element.classList.contains('reveal')) return;
      element.classList.add('reveal');
      element.style.setProperty('--reveal-delay', `${Math.min(indice % 5, 4) * 35}ms`);
      revealObserver.observe(element);
    };
    document.querySelectorAll(revealSelector).forEach((element, index) => observarReveal(element, index));

    const productosObserver = new MutationObserver(records => {
      records.forEach(record => {
        record.addedNodes.forEach(node => {
          if (node.nodeType !== Node.ELEMENT_NODE) return;
          if (node.matches('.producto-card')) {
            observarReveal(node, Array.from(node.parentElement.children).indexOf(node));
          }
          node.querySelectorAll('.producto-card').forEach((card, index) => observarReveal(card, index));
        });
      });
    });
    document.querySelectorAll('.grid-productos').forEach(grid => {
      productosObserver.observe(grid, { childList: true });
    });
    document.documentElement.classList.add('reveal-ready');
  }
});