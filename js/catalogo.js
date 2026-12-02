function imgFallback(img, texto) {
  img.onerror = null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
    <rect width="400" height="300" fill="#1f2937"/>
    <rect x="16" y="16" width="368" height="268" rx="10" fill="none" stroke="#f59e0b" stroke-width="3"/>
    <text x="200" y="145" font-family="sans-serif" font-size="22" font-weight="bold" fill="#f59e0b" text-anchor="middle">${texto}</text>
    <text x="200" y="175" font-family="sans-serif" font-size="14" fill="#e5e7eb" text-anchor="middle">Ferretería Waly</text>
  </svg>`;
  img.src = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

const PRODUCTOS = [
  {
    id: 1,
    nombre: 'Taladro Percutor 1/2" 650W',
    marca: 'Bosch',
    categoria: 'electricas',
    destacado: true,
    precio: 289.00,
    imagen: 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Taladro percutor profesional con velocidad variable reversible, ideal para concreto, madera y metal.',
    specs: ['Potencia: 650W', 'Mandril: 1/2" (13 mm)', 'Velocidad: 0 - 2,800 rpm', 'Incluye maletín y brocas']
  },
  {
    id: 2,
    nombre: 'Juego de Herramientas 85 Piezas',
    marca: 'Truper',
    categoria: 'manuales',
    destacado: true,
    precio: 195.00,
    imagen: 'https://images.unsplash.com/photo-1581147036324-c17ac41dfa6c?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Set completo de dados, llaves combinadas, desarmadores y alicates en acero al cromo vanadio.',
    specs: ['85 piezas', 'Acero cromo vanadio', 'Estuche plástico resistente', 'Garantía de por vida']
  },
  {
    id: 3,
    nombre: 'Tubo PVC Agua Fría 1/2" x 5m',
    marca: 'Pavco',
    categoria: 'plomeria',
    destacado: true,
    precio: 18.50,
    imagen: 'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Tubería PVC clase 10 con rosca para instalaciones domiciliarias e industriales de agua potable.',
    specs: ['Diámetro: 1/2 pulgada', 'Longitud: 5 metros', 'Presión: Clase 10', 'Norma NTP 399.002']
  },
  {
    id: 4,
    nombre: 'Cable Eléctrico THW 12 AWG (Rollo 100m)',
    marca: 'Indeco',
    categoria: 'electricidad',
    destacado: true,
    precio: 245.00,
    imagen: 'https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Conductor de cobre electrolítico con aislamiento de PVC resistente a la humedad y calor.',
    specs: ['Calibre: 12 AWG', 'Longitud: 100 metros', 'Tensión: 450/750V', 'Temperatura máx: 75°C']
  },
  {
    id: 5,
    nombre: 'Pintura Látex Satinado Blanco 1 Galón',
    marca: 'Vencedor',
    categoria: 'pinturas',
    destacado: false,
    precio: 68.00,
    imagen: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Pintura arquitectónica lavable de alto cubrimiento y acabado satinado para interiores y exteriores.',
    specs: ['Contenido: 1 Galón (3.78L)', 'Rendimiento: 40-45 m²/gal', 'Secado al tacto: 1 hora', 'Lavable']
  },
  {
    id: 6,
    nombre: 'Casco de Seguridad Tipo Jockey con Ratchet',
    marca: '3M',
    categoria: 'seguridad',
    destacado: false,
    precio: 35.00,
    imagen: 'https://images.unsplash.com/photo-1504917595217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80',
    descripcion: 'Casco dieléctrico de polietileno de alta densidad con suspensión de 4 puntos y ajuste ratchet.',
    specs: ['Clase E (Dieléctrico)', 'Norma ANSI Z89.1', 'Suspensión 4 puntos', 'Color amarillo/blanco']
  }
];