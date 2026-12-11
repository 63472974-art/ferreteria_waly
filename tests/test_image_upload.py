import base64
import os
import tempfile
import unittest

import servidor_waly


class ProductImageUploadTests(unittest.TestCase):
    def setUp(self):
        self.original_directory = os.getcwd()
        self.temp_directory = tempfile.TemporaryDirectory()
        os.chdir(self.temp_directory.name)

    def tearDown(self):
        os.chdir(self.original_directory)
        self.temp_directory.cleanup()

    def test_saves_supported_image_formats_under_product_storage(self):
        images = {
            'jpeg': b'\xff\xd8\xfftest',
            'png': b'\x89PNG\r\n\x1a\ntest',
            'webp': b'RIFF\x04\x00\x00\x00WEBPtest'
        }

        for mime, content in images.items():
            with self.subTest(mime=mime):
                data_url = f'data:image/{mime};base64,{base64.b64encode(content).decode()}'
                path = servidor_waly.guardar_imagen_producto(42, data_url)
                self.assertTrue(path.startswith('img/products/42-'))
                with open(path, 'rb') as image_file:
                    self.assertEqual(image_file.read(), content)

    def test_rejects_mismatched_or_invalid_image_data(self):
        invalid_images = (
            'data:image/gif;base64,R0lGODlh',
            'data:image/png;base64,not-base64!',
            'data:image/webp;base64,' + base64.b64encode(b'not-webp').decode()
        )

        for data_url in invalid_images:
            with self.subTest(data_url=data_url[:24]):
                with self.assertRaises(ValueError):
                    servidor_waly.guardar_imagen_producto(42, data_url)

        self.assertFalse(os.path.exists('img/products'))


if __name__ == '__main__':
    unittest.main()
