import http.client
import json
import os
import sqlite3
import tempfile
import threading
import unittest
from contextlib import closing

import servidor_waly


class AdminAuthenticationTests(unittest.TestCase):
    def setUp(self):
        self.temp_directory = tempfile.TemporaryDirectory()
        self.original_database_path = servidor_waly.ADMIN_DATABASE_PATH
        servidor_waly.ADMIN_DATABASE_PATH = os.path.join(
            self.temp_directory.name, 'waly_admin.sqlite3'
        )
        with servidor_waly.ADMIN_SESSIONS_LOCK:
            servidor_waly.ADMIN_SESSIONS.clear()
        self.start_server()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        with servidor_waly.ADMIN_SESSIONS_LOCK:
            servidor_waly.ADMIN_SESSIONS.clear()
        servidor_waly.ADMIN_DATABASE_PATH = self.original_database_path
        self.temp_directory.cleanup()

    def start_server(self):
        self.server = servidor_waly.ThreadedHTTPServer(
            ('127.0.0.1', 0), servidor_waly.WalyHandler
        )
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()

    def restart_server(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        with servidor_waly.ADMIN_SESSIONS_LOCK:
            servidor_waly.ADMIN_SESSIONS.clear()
        self.start_server()

    def request(self, method, path, data=None, cookie=None):
        connection = http.client.HTTPConnection(
            '127.0.0.1', self.server.server_port, timeout=5
        )
        headers = {}
        body = None
        if data is not None:
            body = json.dumps(data)
            headers['Content-Type'] = 'application/json'
        if cookie:
            headers['Cookie'] = cookie
        connection.request(method, path, body=body, headers=headers)
        response = connection.getresponse()
        payload = json.loads(response.read().decode('utf-8'))
        response_headers = dict(response.getheaders())
        status = response.status
        connection.close()
        return status, payload, response_headers

    def test_setup_persists_hashed_admin_and_logs_in(self):
        status, payload, _ = self.request('GET', '/api/admin/session')
        self.assertEqual(status, 200)
        self.assertTrue(payload['setup_required'])
        self.assertFalse(payload['authenticated'])

        status, payload, _ = self.request('POST', '/api/admin/setup', {
            'username': 'waly.manager',
            'password': 'UnaClaveDePrueba!2026',
            'confirm_password': 'UnaClaveDePrueba!2026'
        })
        self.assertEqual(status, 201)
        self.assertTrue(payload['ok'])

        with closing(sqlite3.connect(servidor_waly.ADMIN_DATABASE_PATH)) as db:
            username, salt, password_hash = db.execute(
                'SELECT username, password_salt, password_hash FROM administrador'
            ).fetchone()
        self.assertEqual(username, 'waly.manager')
        self.assertNotEqual(password_hash, 'UnaClaveDePrueba!2026')
        self.assertTrue(servidor_waly.validar_password(
            'UnaClaveDePrueba!2026',
            {'password_salt': salt, 'password_hash': password_hash}
        ))

        self.restart_server()
        status, payload, _ = self.request('GET', '/api/admin/session')
        self.assertEqual(status, 200)
        self.assertFalse(payload['authenticated'])
        self.assertFalse(payload['setup_required'])

        status, payload, headers = self.request('POST', '/api/admin/login', {
            'username': '  waly.manager  ',
            'password': 'UnaClaveDePrueba!2026'
        })
        self.assertEqual(status, 200)
        self.assertTrue(payload['ok'])
        cookie = headers['Set-Cookie'].split(';', 1)[0]
        status, payload, _ = self.request(
            'GET', '/api/admin/session', cookie=cookie
        )
        self.assertEqual(status, 200)
        self.assertTrue(payload['authenticated'])
        self.assertFalse(payload['setup_required'])

    def test_setup_validates_password_and_only_allows_one_admin(self):
        status, _, _ = self.request('POST', '/api/admin/setup', {
            'username': 'admin',
            'password': 'short',
            'confirm_password': 'short'
        })
        self.assertEqual(status, 400)
        self.assertIsNone(servidor_waly.obtener_administrador())

        account = {
            'username': 'admin',
            'password': 'LongEnoughPassword!2026',
            'confirm_password': 'LongEnoughPassword!2026'
        }
        status, _, _ = self.request('POST', '/api/admin/setup', account)
        self.assertEqual(status, 201)
        status, payload, _ = self.request('POST', '/api/admin/setup', account)
        self.assertEqual(status, 409)
        self.assertIn('ya está configurado', payload['error'])


if __name__ == '__main__':
    unittest.main()
