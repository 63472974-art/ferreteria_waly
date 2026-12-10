import zipfile
import xml.etree.ElementTree as ET
import json

MARCAS = [
    'TRUPER', 'PAVCO', 'KAMASA', 'REYES', 'PRETUL', 'INDECO', 'DEWALT',
    'BOSCH', '3M', 'VENCEDOR', 'CPP', 'UYUSTOOLS', 'TRAMONTINA', 'MARTELL',
    'FOX', 'FORTE', 'ROTOPLAS', 'CHEMA', 'PRODAC', 'ALTALUZ', 'OPALUX'
]

with zipfile.ZipFile('reporte (25).xlsx', 'r') as z:
    strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        ss = ET.fromstring(z.read('xl/sharedStrings.xml'))
        strings = [''.join(si.itertext()) for si in ss]

    root = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    rows = root.findall('.//main:row', ns)

    items = []
    for idx, row in enumerate(rows[2:], 1):
        celdas = {}
        for c in row.findall('main:c', ns):
            ref = c.attrib.get('r', '')
            col = ''.join(ch for ch in ref if ch.isalpha())
            t = c.attrib.get('t')
            v = c.find('main:v', ns)
            val = ''
            if v is not None and v.text is not None:
                val = strings[int(v.text)] if t == 's' else v.text
            celdas[col] = val.strip()

        desc = celdas.get('B', '')
        if not desc:
            continue

        cat_raw = celdas.get('C', '').upper()
        texto_busqueda = cat_raw + ' ' + desc.upper()

        cat = 'manuales'
        if any(k in texto_busqueda for k in ['TUBO', 'PVC', 'PAVCO', 'VALVULA', 'CODO', 'PLOMERIA', 'LAVATORIO', 'INODORO', 'MANGUERA']):
            cat = 'plomeria'
        elif any(k in texto_busqueda for k in ['PINTURA', 'ESMALTE', 'LATEX', 'BARNIZ', 'BROCHA', 'LIJA', 'THINNER']):
            cat = 'pinturas'
        elif any(k in texto_busqueda for k in ['ELECTRIC', 'CABLE', 'FOCO', 'LED', 'INTERRUPTOR', 'CINTA AISLANTE']):
            cat = 'electricidad'
        elif any(k in texto_busqueda for k in ['MAQUINA', 'AMOLADORA', 'TALADRO', 'DISCO', 'BROCA']):
            cat = 'electricas'
        elif any(k in texto_busqueda for k in ['SEGURIDAD', 'CASCO', 'ARNES', 'GUANTE']):
            cat = 'seguridad'
        elif any(k in texto_busqueda for k in ['FIERRO', 'CEMENTO', 'MALLA', 'ALAMBRE', 'ADITIVO', 'CALAMINA']):
            cat = 'construccion'
        elif any(k in texto_busqueda for k in ['CERRADURA', 'CANDADO', 'BISAGRA', 'TORNILLO', 'PERNO']):
            cat = 'cerrajeria'

        marca = next((m for m in MARCAS if m in desc.upper()), 'FERRETERÍA WALY')

        try:
            precio = float(celdas.get('I', '0') or 0)
        except ValueError:
            precio = 0.0

        items.append({
            'id': idx,
            'codigo': celdas.get('A', str(idx)),
            'nombre': desc,
            'cat': cat,
            'marca': marca,
            'unidad': celdas.get('F', 'UND') or 'UND',
            'precio': round(precio, 2),
            'destacado': idx <= 12
        })

js_code = (
    'const PRODUCTOS_RAW = ' + json.dumps(items, ensure_ascii=False) + ';\n'
    'const PRODUCTOS = PRODUCTOS_RAW.map(p => ({\n'
    '  ...p,\n'
    '  descripcion: `${p.nombre}. Producto original marca ${p.marca} con garantía de fábrica.`,\n'
    '  specs: [`Código: ${p.codigo}`, `Marca: ${p.marca}`, `Unidad: ${p.unidad}`]\n'
    '}));\n'
)

with open('js/catalogo.js', 'w', encoding='utf-8') as f:
    f.write(js_code)

print(f"¡Éxito! Se generaron {len(items)} productos en js/catalogo.js")