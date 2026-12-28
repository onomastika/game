import unittest
from runner import normalize_link, bounds
class Links(unittest.TestCase):
 def test_equivalent(self):
  urls=['https://www.openstreetmap.org/#map=17/48.136/10.0695','https://www.google.com/maps/@48.136,10.0695,17z','https://www.google.com/maps/search/?api=1&query=48.136%2C10.0695','https://maps.google.com/?q=48.136,10.0695','https://yandex.ru/maps/?ll=10.0695%2C48.136&z=17','https://yandex.com/maps/?pt=10.0695,48.136,pm2rdm']
  for u in urls:
   with self.subTest(u=u): self.assertEqual(normalize_link(u),normalize_link(urls[0]))
 def test_invalid(self):
  for u in ['https://maps.app.goo.gl/abc','https://yandex.ru/maps/?ll=999,48','https://google.com.evil/maps/@48,10,17z','http://google.com/maps/@48,10,17z','https://google.com/maps?q=Berlin','https://google.com/maps/@90,10,17z']:
   with self.subTest(u=u),self.assertRaises(ValueError): normalize_link(u)
 def test_bbox(self):
  u='https://www.openstreetmap.org/export?bbox=10.068,48.135,10.071,48.137'; self.assertEqual(normalize_link(u),u)
if __name__=='__main__':unittest.main(verbosity=2)
