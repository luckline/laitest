import json
import re
import unittest
import xml.etree.ElementTree as ET

from api.timelens_share import app


class TimeLensSeoTest(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_public_route_contains_indexable_content(self):
        response = self.client.get("/travel/hangzhou")
        page = response.get_data(as_text=True)

        self.assertEqual(response.status_code, 200)
        self.assertIn("<h1>西湖城市漫游周末线</h1>", page)
        self.assertIn('property="og:site_name" content="圈圈足迹"', page)
        self.assertIn('property="og:title" content="西湖城市漫游周末线｜杭州旅游攻略与逐日路线 · 圈圈足迹"', page)
        self.assertIn('property="og:description" content="杭州旅游攻略', page)
        self.assertIn('alt="圈圈足迹微信小程序码"', page)
        self.assertIn('rel="canonical" href="https://laitest.tech/travel/hangzhou"', page)
        self.assertIn('name="robots" content="index,follow,max-image-preview:large"', page)
        self.assertNotIn("正在加载路线", page)

        match = re.search(r'<script type="application/ld\+json">(.*?)</script>', page)
        self.assertIsNotNone(match)
        schema = json.loads(match.group(1))
        self.assertEqual(schema["@context"], "https://schema.org")
        article, breadcrumb = schema["@graph"]
        self.assertEqual(article["publisher"]["name"], "圈圈足迹")
        self.assertEqual(breadcrumb["itemListElement"][0]["name"], "圈圈足迹")

    def test_missing_route_is_a_real_404(self):
        response = self.client.get("/travel/does-not-exist")

        self.assertEqual(response.status_code, 404)
        self.assertIn('name="robots" content="noindex"', response.get_data(as_text=True))

    def test_route_sitemap_uses_canonical_urls(self):
        response = self.client.get("/timelens-routes-sitemap.xml")

        self.assertEqual(response.status_code, 200)
        ET.fromstring(response.data)
        self.assertIn(b"https://laitest.tech/travel/hangzhou", response.data)


if __name__ == "__main__":
    unittest.main()
