# Module 13: Web Scraping with Scrapy

## Scrapy Architecture & Spider Lifecycle

**Scrapy** is an asynchronous crawling framework built on Twisted. A `Spider` fetches `start_urls`, extracts structured fields using **XPath** or **CSS selectors**, and yields items or follow-up `scrapy.Request` objects:

```python
# Local setup: pip install scrapy
import scrapy

class CatalogSpider(scrapy.Spider):
    name = "catalog"
    start_urls = ["https://quotes.toscrape.com/"]

    def parse(self, response):
        for quote in response.css("div.quote"):
            yield {
                "text": quote.css("span.text::text").get(),
                "author": quote.css("small.author::text").get(),
                "tags": quote.css("div.tags a.tag::text").getall(),
            }
        next_page = response.css("li.next a::attr(href)").get()
        if next_page:
            yield response.follow(next_page, callback=self.parse)
```

## Cleaning & Normalizing Scraped Data

Raw web HTML contains whitespace, duplicate URLs, and missing fields. Always normalize items before saving to JSON/CSV:

```python
def clean_scraped_records(records):
    seen = set()
    cleaned = []
    for rec in records:
        url = (rec.get("url") or "").strip()
        title = " ".join((rec.get("title") or "").split())
        if url and url not in seen:
            seen.add(url)
            cleaned.append({"title": title, "url": url})
    return cleaned

sample = [
    {"title": "  Rock   Music ", "url": " https://example.com/rock "},
    {"title": "Duplicate", "url": "https://example.com/rock"},
]
print(clean_scraped_records(sample))
```

## Ethical Crawling Rules

- Always inspect `robots.txt` and configure `DOWNLOAD_DELAY` / `AUTOTHROTTLE_ENABLED = True`.
- Prefer official public JSON APIs whenever available instead of brittle HTML scraping.

## Exercises

### Exercise: Level 1

1. Write an XPath expression matching all `<a>` tags whose `id` contains `"genre"`.
2. Implement `clean_scraped_records(records)` deduplicating by normalized URL and stripping extra whitespace.
3. Build a local Scrapy spider exporting extracted title, author, and image links into JSON Lines (`-o output.jsonl`).
