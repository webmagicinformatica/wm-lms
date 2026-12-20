from uuid import UUID

from pydantic import BaseModel


class NavCategory(BaseModel):
    id: UUID
    name: str
    slug: str
    course_count: int


class NavCourse(BaseModel):
    # Seeds the colour cover when the course has no image (same as its card).
    id: UUID
    title: str
    slug: str
    image_url: str | None
    lesson_count: int
    lab_count: int = 0
    quiz_count: int = 0


class NavTrack(BaseModel):
    """A learning path or career track as the site menu shows it."""

    title: str
    slug: str
    # One line: the track's first outcome, else its description.
    summary: str | None
    # The track's own image, else the first course image in it.
    image_url: str | None
    course_count: int


class NavCertification(BaseModel):
    title: str
    slug: str
    # Names of the linked CERT tools (used to group by vendor) and the first icon.
    cert_names: list[str]
    icon_url: str | None
    course_count: int
    has_mock_tests: bool


class NavCatalogRead(BaseModel):
    """`GET /api/public/nav-catalog`: everything the Learn mega menu needs, in one call."""

    course_count: int
    practice_lab_course_count: int
    # Most-enrolled courses (shown while there are too few categories to browse by).
    popular_courses: list[NavCourse]
    categories: list[NavCategory]
    career_track_count: int
    career_tracks: list[NavTrack]
    learning_path_count: int
    learning_paths: list[NavTrack]
    certifications: list[NavCertification]
    mock_test_count: int
