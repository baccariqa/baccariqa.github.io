import json
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib import robotparser
from urllib.parse import urljoin, urlsplit
import unittest
import xml.etree.ElementTree as ET


PUBLIC = Path(__file__).resolve().parents[1] / "public"
ORIGIN = "https://baccariqa.github.io"
VERSIONS = {"pt-BR": ORIGIN + "/", "en": ORIGIN + "/en/"}
CRAWLERS = ("Googlebot", "Google-Extended", "bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot")


class PortfolioHTML(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.language = None
        self.links = []
        self.meta = {}
        self.anchors = []
        self.articles = {"feature": [], "project-card": []}
        self.article = None
        self.schema = None
        self.inside_schema = False
        self.feed(source)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "html":
            self.language = attrs["lang"]
        elif tag == "link":
            self.links.append(attrs)
        elif tag == "meta":
            self.meta[attrs.get("property") or attrs.get("name")] = attrs.get("content", "")
        elif tag == "article":
            classes = attrs.get("class", "").split()
            for kind, entries in self.articles.items():
                if kind in classes:
                    self.article = []
                    entries.append(self.article)
        elif tag == "a" and "href" in attrs:
            self.anchors.append(attrs)
            if self.article is not None:
                self.article.append(attrs["href"])
        elif tag == "script":
            self.inside_schema = attrs.get("type") == "application/ld+json"

    def handle_endtag(self, tag):
        if tag == "article":
            self.article = None
        elif tag == "script":
            self.inside_schema = False

    def handle_data(self, value):
        if self.inside_schema:
            self.schema = json.loads(value)


class DiscoveryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {
            lang: PortfolioHTML((PUBLIC / urlsplit(url).path.strip("/") / "index.html").read_text(encoding="utf-8"))
            for lang, url in VERSIONS.items()
        }
        cls.index = (PUBLIC / "llms.txt").read_text(encoding="utf-8")

    def test_crawler_permissions_and_canonical_sitemap(self):
        robots = robotparser.RobotFileParser()
        robots.parse((PUBLIC / "robots.txt").read_text(encoding="utf-8").splitlines())
        self.assertEqual(robots.site_maps(), [ORIGIN + "/sitemap.xml"])
        sitemap = ET.parse(PUBLIC / "sitemap.xml")
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        urls = [node.text for node in sitemap.findall("sm:url/sm:loc", ns)]
        self.assertCountEqual(urls, VERSIONS.values())
        for bot in CRAWLERS:
            for url in [*urls, ORIGIN + "/sitemap.xml", ORIGIN + "/llms.txt"]:
                with self.subTest(bot=bot, url=url):
                    self.assertTrue(robots.can_fetch(bot, url))

    def test_static_translations_and_profile_agree(self):
        for lang, url in VERSIONS.items():
            with self.subTest(lang=lang):
                html = self.pages[lang]
                self.assertEqual(html.language, lang)
                self.assertEqual([a["href"] for a in html.links if a.get("rel") == "canonical"], [url])
                alternates = [(a["hreflang"], a["href"]) for a in html.links if "hreflang" in a]
                self.assertCountEqual(alternates, {**VERSIONS, "x-default": VERSIONS["pt-BR"]}.items())
                self.assertNotRegex(html.meta.get("robots", "").lower(), "noindex|none")
                self.assertEqual(html.meta["og:url"], url)
                self.assertEqual(html.schema["url"], url)
                self.assertEqual(html.schema["inLanguage"], lang)
                person = html.schema["mainEntity"]
                self.assertEqual(person["@id"], ORIGIN + "/#bruno-baccari")
                self.assertEqual(person["image"], html.meta["og:image"])
                self.assertEqual(urlsplit(person["image"]).netloc, urlsplit(ORIGIN).netloc)
                self.assertTrue((PUBLIC / urlsplit(person["image"]).path.lstrip("/")).is_file())
                other = "en" if lang == "pt-BR" else "pt-BR"
                self.assertTrue(any(
                    a.get("hreflang") == other and urlsplit(urljoin(url, a["href"])).path == urlsplit(VERSIONS[other]).path
                    for a in html.anchors
                ))

    def test_source_and_run_links_match_the_public_catalog(self):
        self.assertEqual(self.pages["en"].articles, self.pages["pt-BR"].articles)
        projects = self.pages["en"].articles
        self.assertTrue(projects["project-card"] and projects["feature"])
        for source, runs in projects["project-card"]:
            self.assertEqual(runs, source + "/actions")
            self.assertIn("](" + source + ")", self.index)
            self.assertIn("](" + runs + ")", self.index)
        for _, run in projects["feature"]:
            self.assertRegex(run, r"^https://github\.com/[^/]+/[^/]+/actions/runs/\d+$")
            self.assertIn("](" + run + ")", self.index)

    def test_indexed_credential_examples_match_both_languages(self):
        section = self.index.split("## Courses and certifications\n", 1)[1].split("\n## ", 1)[0]
        examples = set(re.findall(r"\((https://[^)\s]+\.pdf)\)", section))
        self.assertTrue(examples)
        for html in self.pages.values():
            credentials = {
                a["href"] for a in html.anchors
                if "credential-link" in a.get("class", "").split()
            }
            self.assertLessEqual(examples, credentials)


if __name__ == "__main__":
    unittest.main()
