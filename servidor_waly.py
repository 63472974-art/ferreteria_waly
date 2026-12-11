import http.server
import socketserver
import json
import base64
import hmac
import os
import re
import secrets
import threading
import time
from datetime import datetime

PORT = 8000
os.makedirs('img', exist_ok=True)

# Caché en memoria para no leer/parsear el archivo gigante en cada clic
CACHE_PRODUCTOS = None
ADMIN_SESSION_COOKIE = 'waly_admin_session'
ADMIN_SESSION_SECONDS = 8 * 60 * 60
ADMIN_SESSIONS = {}
ADMIN_SESSIONS_LOCK = threading.Lock()

def leer_productos():
    global CACHE_PRODUCTOS
    if CACHE_PRODUCTOS is not None:
        return CACHE_PRODUCTOS
    if not os.path.exists('js/catalogo.js'):
        return []
    with open('js/catalogo.js', 'r', encoding='utf-8') as f:
        contenido = f.read()
    # Búsqueda rápida sin regex pesado
    inicio = contenido.find('[')
    fin = contenido.rfind('];')
    if inicio != -1 and fin != -1:
        CACHE_PRODUCTOS = json.loads(contenido[inicio:fin + 1])
    else:
        CACHE_PRODUCTOS = []
    return CACHE_PRODUCTOS

def guardar_productos(lista):
    global CACHE_PRODUCTOS
    CACHE_PRODUCTOS = lista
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

# Servidor MULTIHILO: evita que el navegador congele Python
class ThreadedHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

class WalyHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        # Silencia logs innecesarios en consola para mayor velocidad
        pass

    def send_json(self, data, status=200, headers=None):
        payload = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(payload)))
        for name, value in (headers or {}).items():
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(payload)

    def admin_session_token(self):
        for cookie in self.headers.get('Cookie', '').split(';'):
            name, separator, value = cookie.strip().partition('=')
            if separator and name == ADMIN_SESSION_COOKIE:
                return value
        return None

    def admin_session_valid(self):
        token = self.admin_session_token()
        if not token:
            return False
        now = time.time()
        with ADMIN_SESSIONS_LOCK:
            expires_at = ADMIN_SESSIONS.get(token)
            if expires_at is None:
                return False
            if expires_at <= now:
                del ADMIN_SESSIONS[token]
                return False
            return True

    def do_GET(self):
        if self.path == '/api/admin/session':
            self.send_json({'authenticated': self.admin_session_valid()})
            return
        if self.path == '/api/ventas':
            self.send_json(leer_ventas())
            return
        if self.path == '/api/productos':
            self.send_json(leer_productos())
            return
        super().do_GET()

    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length).decode('utf-8')
        data = json.loads(body) if body else {}

        if self.path == '/api/admin/login':
            username_config = os.environ.get('WALY_ADMIN_USER', '')
            password_config = os.environ.get('WALY_ADMIN_PASSWORD', '')
            if not username_config or not password_config:
                self.send_json({
                    'error': 'Configura WALY_ADMIN_USER y WALY_ADMIN_PASSWORD antes de iniciar el servidor.'
                }, 503)
                return

            username = data.get('username', '')
            password = data.get('password', '')
            if not isinstance(username, str) or not isinstance(password, str):
                self.send_json({'error': 'Usuario o contraseña incorrectos.'}, 401)
                return
            usuario_valido = hmac.compare_digest(username, username_config)
            clave_valida = hmac.compare_digest(password, password_config)
            if not (usuario_valido and clave_valida):
                self.send_json({'error': 'Usuario o contraseña incorrectos.'}, 401)
                return

            token = secrets.token_urlsafe(32)
            expires_at = time.time() + ADMIN_SESSION_SECONDS
            with ADMIN_SESSIONS_LOCK:
                for session_token, session_expiry in list(ADMIN_SESSIONS.items()):
                    if session_expiry <= time.time():
                        del ADMIN_SESSIONS[session_token]
                ADMIN_SESSIONS[token] = expires_at
            cookie = (
                f'{ADMIN_SESSION_COOKIE}={token}; Max-Age={ADMIN_SESSION_SECONDS}; '
                'Path=/; HttpOnly; SameSite=Strict'
            )
            self.send_json({'ok': True}, headers={'Set-Cookie': cookie})
            return

        if self.path == '/api/admin/logout':
            token = self.admin_session_token()
            if token:
                with ADMIN_SESSIONS_LOCK:
                    ADMIN_SESSIONS.pop(token, None)
            self.send_json(
                {'ok': True},
                headers={
                    'Set-Cookie': (
                        f'{ADMIN_SESSION_COOKIE}=; Max-Age=0; Path=/; '
                        'HttpOnly; SameSite=Strict'
                    )
                }
            )
            return

        if self.path in ('/api/guardar-producto', '/api/eliminar-producto'):
            if not self.admin_session_valid():
                self.send_json({'error': 'Inicia sesión como administrador.'}, 401)
                return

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
            self.send_json({'ok': True, 'img': producto.get('img', '')})

        elif self.path == '/api/eliminar-producto':
            prod_id = data['id']
            lista = [p for p in leer_productos() if p['id'] != prod_id]
            guardar_productos(lista)
            self.send_json({'ok': True})

        elif self.path == '/api/emitir-comprobante':
            items_venta = data.get('items', [])
            tipo = data.get('tipo', 'BOLETA')
            cliente_doc = data.get('documento', '00000000')
            cliente_nombre = data.get('cliente', 'CLIENTE VARIOS')
            metodo_pago = data.get('pago', 'EFECTIVO')

            lista = leer_productos()
            mapa_prods = {p['id']: p for p in lista}

            for item in items_venta:
                prod = mapa_prods.get(item['id'])
                if not prod:
                    continue
                stock_actual = prod.get('stock', 20)
                if item['cantidad'] > stock_actual:
                    self.send_json({'ok': False, 'error': f"Stock insuficiente para '{prod['nombre']}'. Disponible: {stock_actual}"}, 400)
                    return

            total = 0.0
            for item in items_venta:
                prod = mapa_prods.get(item['id'])
                if prod:
                    stock_actual = prod.get('stock', 20)
                    prod['stock'] = max(0, stock_actual - int(item['cantidad']))
                total += float(item['precio']) * int(item['cantidad'])

            guardar_productos(lista)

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
            self.send_json({'ok': True, 'comprobante': comprobante})

if __name__ == '__main__':
    if not os.environ.get('WALY_ADMIN_USER') or not os.environ.get('WALY_ADMIN_PASSWORD'):
        print("Configura WALY_ADMIN_USER y WALY_ADMIN_PASSWORD para habilitar el acceso de administrador.")
    print("Cargando catálogo en memoria...")
    prods = leer_productos()
    print(f"Listo ({len(prods)} productos). Servidor activo en: http://localhost:{PORT}")
    with ThreadedHTTPServer(("", PORT), WalyHandler) as httpd:
        httpd.serve_forever()