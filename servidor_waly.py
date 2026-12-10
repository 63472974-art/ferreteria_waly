import http.server
import socketserver
import json
import base64
import os
import re
from datetime import datetime

PORT = 8000
os.makedirs('img', exist_ok=True)

def leer_productos():
    with open('js/catalogo.js', 'r', encoding='utf-8') as f:
        contenido = f.read()
    match = re.search(r'const PRODUCTOS_RAW\s*=\s*(\[.*\]);', contenido, re.DOTALL)
    return json.loads(match.group(1)) if match else []

def guardar_productos(lista):
    nuevo_js = (
        'const PRODUCTOS_RAW = ' + json.dumps(lista, ensure_ascii=False) + ';\n'
        'const PRODUCTOS = PRODUCTOS_RAW.map(p => ({\n'
        '  ...p,\n'
        '  descripcion: p.descripcion || `${p.nombre}. Producto original marca ${p.marca} con garantía de fábrica.`,\n'
        '  specs: p.specs || [`Código: ${p.codigo}`, `Marca: ${p.marca}`, `Unidad: ${p.unidad}`]\n'
        '}));\n'
    )
    with open('js/catalogo.js', 'w', encoding='utf-8') as f:
        f.write(nuevo_js)

def leer_ventas():
    if not os.path.exists('ventas.json'):
        return []
    with open('ventas.json', 'r', encoding='utf-8') as f:
        return json.load(f)

def guardar_ventas(ventas):
    with open('ventas.json', 'w', encoding='utf-8') as f:
        json.dump(ventas, f, ensure_ascii=False, indent=2)

class WalyHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == '/api/ventas':
            ventas = leer_ventas()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps(ventas, ensure_ascii=False).encode('utf-8'))
            return
        super().do_GET()

    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length).decode('utf-8')
        data = json.loads(body) if body else {}

        if self.path == '/api/guardar-producto':
            producto = data['producto']
            img_base64 = data.get('imgBase64', '')
            es_nuevo = data.get('esNuevo', False)

            if img_base64 and img_base64.startswith('data:image'):
                header, encoded = img_base64.split(',', 1)
                ext = 'png' if 'png' in header else ('webp' if 'webp' in header else 'jpg')
                nombre_limpio = re.sub(r'[^a-zA-Z0-9_-]', '', str(producto.get('codigo', producto['id']))) or f"prod_{producto['id']}"
                ruta_img = f"img/{nombre_limpio}.{ext}"
                with open(ruta_img, 'wb') as f_img:
                    f_img.write(base64.b64decode(encoded))
                producto['img'] = ruta_img

            lista = leer_productos()
            if es_nuevo:
                lista.insert(0, producto)
            else:
                for i, item in enumerate(lista):
                    if item['id'] == producto['id']:
                        lista[i] = producto
                        break
            guardar_productos(lista)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'ok': True, 'img': producto.get('img', '')}).encode('utf-8'))

        elif self.path == '/api/eliminar-producto':
            prod_id = data['id']
            lista = [p for p in leer_productos() if p['id'] != prod_id]
            guardar_productos(lista)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'ok': True}).encode('utf-8'))

        elif self.path == '/api/emitir-comprobante':
            items_venta = data.get('items', [])
            tipo = data.get('tipo', 'BOLETA')  # BOLETA o FACTURA
            cliente_doc = data.get('documento', '00000000')
            cliente_nombre = data.get('cliente', 'CLIENTE VARIOS')
            metodo_pago = data.get('pago', 'EFECTIVO')

            lista = leer_productos()
            mapa_prods = {p['id']: p for p in lista}

            # 1. Validar stock disponible antes de descontar
            for item in items_venta:
                prod = mapa_prods.get(item['id'])
                if not prod:
                    continue
                stock_actual = prod.get('stock', 20)
                if item['cantidad'] > stock_actual:
                    self.send_response(400)
                    self.send_header('Content-Type', 'application/json')
                    self.end_headers()
                    msg_err = f"Stock insuficiente para '{prod['nombre']}'. Disponible: {stock_actual}"
                    self.wfile.write(json.dumps({'ok': False, 'error': msg_err}).encode('utf-8'))
                    return

            # 2. Descontar stock de cada producto vendido
            total = 0.0
            for item in items_venta:
                prod = mapa_prods.get(item['id'])
                if prod:
                    stock_actual = prod.get('stock', 20)
                    prod['stock'] = max(0, stock_actual - int(item['cantidad']))
                total += float(item['precio']) * int(item['cantidad'])

            guardar_productos(lista)

            # 3. Generar correlativo y registrar comprobante en ventas.json
            ventas = leer_ventas()
            prefijo = 'F001' if tipo == 'FACTURA' else 'B001'
            correlativo = sum(1 for v in ventas if v.get('tipo') == tipo) + 1
            numero_doc = f"{prefijo}-{correlativo:06d}"

            igv = round(total - (total / 1.18), 2)
            subtotal = round(total - igv, 2)

            comprobante = {
                'numero': numero_doc,
                'tipo': tipo,
                'fecha': datetime.now().strftime('%d/%m/%Y %H:%M'),
                'documento': cliente_doc,
                'cliente': cliente_nombre,
                'pago': metodo_pago,
                'items': items_venta,
                'subtotal': subtotal,
                'igv': igv,
                'total': round(total, 2)
            }
            ventas.insert(0, comprobante)
            guardar_ventas(ventas)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'ok': True, 'comprobante': comprobante}, ensure_ascii=False).encode('utf-8'))

print(f"Servidor Ferretería Waly activo en: http://localhost:{PORT}")
with socketserver.TCPServer(("", PORT), WalyHandler) as httpd:
    httpd.serve_forever()