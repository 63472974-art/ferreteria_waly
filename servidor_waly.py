import http.server
import ipaddress
import socketserver
import json
import base64
import hmac
import hashlib
import os
import re
import secrets
import sqlite3
import threading
import time
from contextlib import closing
from datetime import datetime


PORT = 8000
os.makedirs('img', exist_ok=True)
MAX_REQUEST_BYTES = 12 * 1024 * 1024
MAX_IMAGE_BYTES = 4 * 1024 * 1024
MAX_PRODUCT_IMAGES = 8
ADMIN_DATABASE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'waly_admin.sqlite3')

# Caché en memoria para no leer/parsear el archivo gigante en cada clic
CACHE_PRODUCTOS = None
ADMIN_SESSION_COOKIE = 'waly_admin_session'
ADMIN_SESSION_SECONDS = 8 * 60 * 60
ADMIN_SESSIONS = {}
ADMIN_SESSIONS_LOCK = threading.Lock()
CLIENT_SESSION_COOKIE = 'waly_client_session'
CLIENT_SESSION_SECONDS = 30 * 24 * 60 * 60
CLIENT_SESSIONS = {}
CLIENT_SESSIONS_LOCK = threading.Lock()
CLIENTES_FILE = 'clientes.json'


def leer_clientes():
    if not os.path.exists(CLIENTES_FILE):
        return []
    with open(CLIENTES_FILE, 'r', encoding='utf-8') as archivo:
        try:
            clientes = json.load(archivo)
            return clientes if isinstance(clientes, list) else []
        except json.JSONDecodeError:
            return []


def guardar_clientes(clientes):
    temporal = CLIENTES_FILE + '.tmp'
    with open(temporal, 'w', encoding='utf-8') as archivo:
        json.dump(clientes, archivo, ensure_ascii=False, indent=2)
    os.replace(temporal, CLIENTES_FILE)


def crear_hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    derivado = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt.encode('ascii'), 100000)
    return salt, derivado.hex()


def validar_password(password, usuario):
    if not isinstance(password, str):
        return False
    salt = usuario.get('password_salt')
    hash_guardado = usuario.get('password_hash')
    if not isinstance(salt, str) or not isinstance(hash_guardado, str):
        return False
    _, hash_calculado = crear_hash_password(password, salt)
    return hmac.compare_digest(hash_calculado, hash_guardado)


def inicializar_base_datos_admin():
    carpeta = os.path.dirname(ADMIN_DATABASE_PATH)
    if carpeta:
        os.makedirs(carpeta, exist_ok=True)
    with closing(sqlite3.connect(ADMIN_DATABASE_PATH, timeout=10)) as db:
        db.execute(
            'CREATE TABLE IF NOT EXISTS administrador ('
            'id INTEGER PRIMARY KEY CHECK (id = 1), '
            'username TEXT NOT NULL UNIQUE, '
            'password_salt TEXT NOT NULL, '
            'password_hash TEXT NOT NULL)'
        )
        db.commit()


def obtener_administrador():
    inicializar_base_datos_admin()
    with closing(sqlite3.connect(ADMIN_DATABASE_PATH, timeout=10)) as db:
        db.row_factory = sqlite3.Row
        registro = db.execute(
            'SELECT username, password_salt, password_hash '
            'FROM administrador WHERE id = 1'
        ).fetchone()
        return dict(registro) if registro else None


def crear_administrador(username, password):
    salt, password_hash = crear_hash_password(password)
    inicializar_base_datos_admin()
    with closing(sqlite3.connect(ADMIN_DATABASE_PATH, timeout=10)) as db:
        db.execute('BEGIN IMMEDIATE')
        existe = db.execute(
            'SELECT 1 FROM administrador WHERE id = 1'
        ).fetchone()
        if existe:
            db.rollback()
            return False
        db.execute(
            'INSERT INTO administrador (id, username, password_salt, password_hash) '
            'VALUES (1, ?, ?, ?)',
            (username, salt, password_hash)
        )
        db.commit()
        return True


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

def guardar_imagen_producto(producto_id, data_url):
    match = re.fullmatch(r'data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/]*={0,2})', data_url)
    if not match:
        raise ValueError('Formato de imagen no válido.')

    mime, encoded = match.groups()
    try:
        contenido = base64.b64decode(encoded, validate=True)
    except (ValueError, base64.binascii.Error) as error:
        raise ValueError('La imagen está dañada o no es válida.') from error
    if not contenido or len(contenido) > MAX_IMAGE_BYTES:
        raise ValueError('Cada imagen debe pesar menos de 4 MB.')

    formatos = {
        'jpeg': (b'\xff\xd8\xff', 'jpg'),
        'png': (b'\x89PNG\r\n\x1a\n', 'png'),
        'webp': (b'RIFF', 'webp')
    }
    firma, extension = formatos[mime]
    if not contenido.startswith(firma) or (mime == 'webp' and contenido[8:12] != b'WEBP'):
        raise ValueError('El contenido de la imagen no coincide con su formato.')

    id_seguro = re.sub(r'[^A-Za-z0-9_-]', '', str(producto_id)) or 'producto'
    nombre = f'{id_seguro}-{secrets.token_hex(8)}.{extension}'
    carpeta = os.path.join('img', 'products')
    os.makedirs(carpeta, exist_ok=True)
    ruta = os.path.join(carpeta, nombre)
    with open(ruta, 'wb') as archivo:
        archivo.write(contenido)
    return ruta.replace(os.sep, '/')

def producto_image_paths(producto):
    imagenes = producto.get('images', [])
    if not isinstance(imagenes, list):
        imagenes = []
    if not imagenes and producto.get('img'):
        imagenes = [producto['img']]
    return {image for image in imagenes if isinstance(image, str)}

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

    def crear_sesion_admin(self):
        token = secrets.token_urlsafe(32)
        expires_at = time.time() + ADMIN_SESSION_SECONDS
        with ADMIN_SESSIONS_LOCK:
            for session_token, session_expiry in list(ADMIN_SESSIONS.items()):
                if session_expiry <= time.time():
                    del ADMIN_SESSIONS[session_token]
            ADMIN_SESSIONS[token] = expires_at
        return {
            'Set-Cookie': (
                f'{ADMIN_SESSION_COOKIE}={token}; Max-Age={ADMIN_SESSION_SECONDS}; '
                'Path=/; HttpOnly; SameSite=Strict'
            )
        }

    def client_session_token(self):
        for cookie in self.headers.get('Cookie', '').split(';'):
            name, separator, value = cookie.strip().partition('=')
            if separator and name == CLIENT_SESSION_COOKIE:
                return value
        return None

    def client_session(self):
        token = self.client_session_token()
        if not token:
            return None
        now = time.time()
        with CLIENT_SESSIONS_LOCK:
            cliente_id = CLIENT_SESSIONS.get(token)
            if not cliente_id:
                return None
            expires_at = cliente_id.get('expires_at')
            if not isinstance(expires_at, (int, float)) or expires_at <= now:
                CLIENT_SESSIONS.pop(token, None)
                return None
            return cliente_id

    def do_GET(self):
        if self.path == '/api/admin/session':
            self.send_json({
                'authenticated': self.admin_session_valid(),
                'setup_required': obtener_administrador() is None
            })
            return
        if self.path == '/api/client/session':
            sesion = self.client_session()
            if not sesion:
                self.send_json({'authenticated': False})
                return
            clientes = leer_clientes()
            cliente = next((item for item in clientes if item.get('id') == sesion.get('id')), None)
            if not cliente:
                self.send_json({'authenticated': False})
                return
            self.send_json({
                'authenticated': True,
                'cliente': {
                    'id': cliente['id'],
                    'nombre': cliente['nombre'],
                    'email': cliente['email'],
                    'telefono': cliente.get('telefono', '')
                }
            })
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
        if length > MAX_REQUEST_BYTES:
            self.send_json({'error': 'La solicitud excede el límite de tamaño permitido.'}, 413)
            return
        body = self.rfile.read(length).decode('utf-8')
        data = json.loads(body) if body else {}

        if self.path == '/api/admin/setup':
            if not ipaddress.ip_address(self.client_address[0]).is_loopback:
                self.send_json({
                    'error': 'Por seguridad, crea el primer administrador desde este equipo.'
                }, 403)
                return

            username = data.get('username', '')
            password = data.get('password', '')
            confirmacion = data.get('confirm_password', '')
            if not all(isinstance(value, str) for value in (username, password, confirmacion)):
                self.send_json({'error': 'Completa todos los campos correctamente.'}, 400)
                return
            username = username.strip()
            if (len(username) < 3 or len(username) > 80 or
                    not username.isprintable() or any(caracter.isspace() for caracter in username)):
                self.send_json({
                    'error': 'El usuario debe tener entre 3 y 80 caracteres y no incluir espacios.'
                }, 400)
                return
            if len(password) < 12 or len(password) > 256:
                self.send_json({
                    'error': 'La contraseña debe tener entre 12 y 256 caracteres.'
                }, 400)
                return
            if password != confirmacion:
                self.send_json({'error': 'Las contraseñas no coinciden.'}, 400)
                return
            if not crear_administrador(username, password):
                self.send_json({
                    'error': 'El administrador ya está configurado. Recarga la página para ingresar.'
                }, 409)
                return

            self.send_json(
                {'ok': True},
                status=201,
                headers=self.crear_sesion_admin()
            )
            return

        if self.path == '/api/admin/login':
            administrador = obtener_administrador()
            if not administrador:
                self.send_json({
                    'error': 'Aún no se ha creado un administrador.',
                    'setup_required': True
                }, 503)
                return

            username = data.get('username', '')
            password = data.get('password', '')
            if (not isinstance(username, str) or not isinstance(password, str) or
                    len(password) > 256):
                self.send_json({'error': 'Usuario o contraseña incorrectos.'}, 401)
                return
            username = username.strip()
            if len(username) > 80:
                self.send_json({'error': 'Usuario o contraseña incorrectos.'}, 401)
                return
            usuario_valido = hmac.compare_digest(
                username.encode('utf-8'),
                administrador['username'].encode('utf-8')
            )
            clave_valida = validar_password(password, administrador)
            if not (usuario_valido and clave_valida):
                self.send_json({'error': 'Usuario o contraseña incorrectos.'}, 401)
                return

            self.send_json({'ok': True}, headers=self.crear_sesion_admin())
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

        if self.path == '/api/client/register':
            nombre = str(data.get('nombre', '')).strip()
            email = str(data.get('email', '')).strip().lower()
            telefono = str(data.get('telefono', '')).strip()
            password = data.get('password', '')

            if len(nombre) < 2:
                self.send_json({'error': 'Ingresa tu nombre completo.'}, 400)
                return
            if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
                self.send_json({'error': 'Ingresa un correo electrónico válido.'}, 400)
                return
            if not isinstance(password, str) or len(password) < 8:
                self.send_json({'error': 'La contraseña debe tener al menos 8 caracteres.'}, 400)
                return

            clientes = leer_clientes()
            if any(cliente.get('email', '').lower() == email for cliente in clientes):
                self.send_json({'error': 'Ya existe una cuenta con ese correo.'}, 409)
                return

            salt, password_hash = crear_hash_password(password)
            cliente = {
                'id': max([int(item.get('id', 0)) for item in clientes] or [1000]) + 1,
                'nombre': nombre,
                'email': email,
                'telefono': telefono,
                'password_salt': salt,
                'password_hash': password_hash,
                'creado': datetime.now().isoformat(timespec='seconds'),
                'cotizaciones': []
            }
            clientes.append(cliente)
            guardar_clientes(clientes)

            token = secrets.token_urlsafe(32)
            expires_at = time.time() + CLIENT_SESSION_SECONDS
            with CLIENT_SESSIONS_LOCK:
                CLIENT_SESSIONS[token] = {'id': cliente['id'], 'expires_at': expires_at}
            cookie = (
                f'{CLIENT_SESSION_COOKIE}={token}; Max-Age={CLIENT_SESSION_SECONDS}; '
                'Path=/; HttpOnly; SameSite=Strict'
            )
            self.send_json({
                'ok': True,
                'cliente': {
                    'id': cliente['id'],
                    'nombre': cliente['nombre'],
                    'email': cliente['email'],
                    'telefono': cliente['telefono']
                }
            }, headers={'Set-Cookie': cookie})
            return

        if self.path == '/api/client/login':
            email = str(data.get('email', '')).strip().lower()
            password = data.get('password', '')
            clientes = leer_clientes()
            cliente = next((item for item in clientes if item.get('email', '').lower() == email), None)
            if not cliente or not validar_password(password, cliente):
                self.send_json({'error': 'Correo o contraseña incorrectos.'}, 401)
                return

            token = secrets.token_urlsafe(32)
            expires_at = time.time() + CLIENT_SESSION_SECONDS
            with CLIENT_SESSIONS_LOCK:
                CLIENT_SESSIONS[token] = {'id': cliente['id'], 'expires_at': expires_at}
            cookie = (
                f'{CLIENT_SESSION_COOKIE}={token}; Max-Age={CLIENT_SESSION_SECONDS}; '
                'Path=/; HttpOnly; SameSite=Strict'
            )
            self.send_json({
                'ok': True,
                'cliente': {
                    'id': cliente['id'],
                    'nombre': cliente['nombre'],
                    'email': cliente['email'],
                    'telefono': cliente.get('telefono', '')
                }
            }, headers={'Set-Cookie': cookie})
            return

        if self.path == '/api/client/logout':
            token = self.client_session_token()
            if token:
                with CLIENT_SESSIONS_LOCK:
                    CLIENT_SESSIONS.pop(token, None)
            self.send_json(
                {'ok': True},
                headers={
                    'Set-Cookie': (
                        f'{CLIENT_SESSION_COOKIE}=; Max-Age=0; Path=/; '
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
            producto = data.get('producto')
            if not isinstance(producto, dict) or 'id' not in producto:
                self.send_json({'error': 'Datos del producto no válidos.'}, 400)
                return
            img_base64 = data.get('imgBase64', '')
            es_nuevo = data.get('esNuevo', False)

            lista = leer_productos()
            producto_id = producto['id']
            actual = next((p for p in lista if p.get('id') == producto_id), {})
            rutas_anteriores = producto_image_paths(actual)
            imagenes = data.get('images', producto.get('images', []))
            if not isinstance(imagenes, list) or len(imagenes) > MAX_PRODUCT_IMAGES:
                self.send_json({'error': f'Cada producto puede tener hasta {MAX_PRODUCT_IMAGES} imágenes.'}, 400)
                return

            rutas_nuevas = []
            imagenes_generadas = []
            try:
                for imagen in imagenes:
                    if not isinstance(imagen, str):
                        raise ValueError('La lista de imágenes no es válida.')
                    if imagen.startswith('data:'):
                        ruta = guardar_imagen_producto(producto_id, imagen)
                        imagenes_generadas.append(ruta)
                    elif re.fullmatch(r'img/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)', imagen, re.IGNORECASE):
                        ruta = imagen
                    elif re.fullmatch(r'https://[^\s<>"]+', imagen):
                        ruta = imagen
                    else:
                        raise ValueError('La ruta de una imagen no es válida.')
                    rutas_nuevas.append(ruta)

                if img_base64 and not rutas_nuevas:
                    ruta = guardar_imagen_producto(producto_id, img_base64)
                    rutas_nuevas.append(ruta)
                    imagenes_generadas.append(ruta)
            except ValueError as error:
                for imagen in imagenes_generadas:
                    if os.path.isfile(imagen):
                        os.remove(imagen)
                self.send_json({'error': str(error)}, 400)
                return

            producto['images'] = rutas_nuevas
            if rutas_nuevas:
                producto['img'] = rutas_nuevas[0]
            else:
                producto.pop('img', None)

            if es_nuevo:
                lista.insert(0, producto)
            else:
                for i, item in enumerate(lista):
                    if item.get('id') == producto_id:
                        lista[i] = producto
                        break
            guardar_productos(lista)
            imagenes_en_uso = set().union(*(producto_image_paths(p) for p in lista))
            for imagen in rutas_anteriores - imagenes_en_uso:
                if imagen.startswith('img/products/'):
                    ruta = os.path.normpath(imagen)
                    if os.path.isfile(ruta):
                        os.remove(ruta)
            self.send_json({'ok': True, 'img': producto.get('img', ''), 'images': rutas_nuevas})

        elif self.path == '/api/eliminar-producto':
            prod_id = data['id']
            productos = leer_productos()
            rutas_anteriores = set().union(*(producto_image_paths(p) for p in productos if p.get('id') == prod_id))
            lista = [p for p in productos if p.get('id') != prod_id]
            guardar_productos(lista)
            imagenes_en_uso = set().union(*(producto_image_paths(p) for p in lista))
            for imagen in rutas_anteriores - imagenes_en_uso:
                if imagen.startswith('img/products/'):
                    ruta = os.path.normpath(imagen)
                    if os.path.isfile(ruta):
                        os.remove(ruta)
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
    print("Cargando catálogo en memoria...")
    inicializar_base_datos_admin()
    prods = leer_productos()
    print(f"Listo ({len(prods)} productos). Servidor activo en: http://localhost:{PORT}")
    with ThreadedHTTPServer(("", PORT), WalyHandler) as httpd:
        httpd.serve_forever()