"""SEO-28: the search-article data file and its checks."""

from app.scripts.create_seo_blog_posts import category_slug, load, validate

GOOD = {
    "title": "DevOps Roadmap 2027",
    "slug": "devops-roadmap-2027",
    "excerpt": "x" * 120,
    "category": "DevOps",
    "tags": ["DevOps"],
    "content": "<p>Hello</p>",
    "publish_on": "2027-01-01",
}


def test_data_file_is_valid():
    posts = load()
    assert len({p["slug"] for p in posts}) == len(posts)


def test_validate_catches_problems():
    assert validate([GOOD]) == []
    assert validate([]) != []
    assert any("max 60" in p for p in validate([{**GOOD, "title": "x" * 61}]))
    assert any("excerpt" in p for p in validate([{**GOOD, "excerpt": "short"}]))
    assert any("twice" in p for p in validate([GOOD, GOOD]))
    assert any("slug" in p for p in validate([{**GOOD, "slug": "Bad Slug"}]))
    assert any("publish_on" in p for p in validate([{**GOOD, "publish_on": "soon"}]))
    for bad in ("<script>x</script>", "<h1>T</h1>", '<a href="javascript:x">', '<p onclick="x">'):
        assert validate([{**GOOD, "content": bad}]), bad


def test_category_slug():
    assert category_slug("Cloud Certifications") == "cloud-certifications"
