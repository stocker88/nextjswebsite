import unittest
from overlay_graph import detach_overlay
class OverlayTest(unittest.TestCase):
 def test_keeps_newer_reader_when_replacing_news(self):
  parts=[('base.mjs',b'export default {};','application/javascript+module'),('news.mjs',b'import previous from "./base.mjs";','application/javascript+module'),('reader.mjs',b'import previous from "./news.mjs";','application/javascript+module')]
  parts,entry=detach_overlay(parts,'reader.mjs','news.mjs')
  self.assertEqual(entry,'reader.mjs')
  self.assertIn(b'"./base.mjs"',dict((n,b) for n,b,t in parts)['reader.mjs'])
  self.assertNotIn('news.mjs',[n for n,b,t in parts])
 def test_top_wrapper(self):
  parts,entry=detach_overlay([('reader.mjs',b'import previous from "./base.mjs";','application/javascript+module')],'reader.mjs','reader.mjs')
  self.assertEqual(entry,'base.mjs');self.assertEqual(parts,[])
if __name__=='__main__':unittest.main()
