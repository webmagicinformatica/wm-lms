from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field, model_validator

from app.models.community import CommunityPost, CommunityReport, CommunityReportStatus, CommunityScope
from app.models.homepage_settings import BRAND_INSTRUCTOR_NAME
from app.models.user import Role
from app.schemas.taxonomy import TagRead

STAFF_ROLES = (Role.ADMIN, Role.INSTRUCTOR)


class CommunityPostCreate(BaseModel):
    scope: CommunityScope
    course_id: UUID | None = None
    classroom_id: UUID | None = None
    lesson_id: UUID | None = None
    parent_id: UUID | None = None
    title: str | None = None
    tag_names: list[str] = Field(default_factory=list)
    body: str

    @model_validator(mode="after")
    def _check_scope_ids(self) -> "CommunityPostCreate":
        """Exactly the FK combination this scope allows -- mirrors how
        LESSON posts need course_id too (a Lesson can be attached to
        multiple courses, see SectionLesson), same disambiguation
        authorize_lesson_access already requires."""
        if self.scope == CommunityScope.COURSE:
            ok = self.course_id is not None and self.classroom_id is None and self.lesson_id is None
        elif self.scope == CommunityScope.CLASSROOM:
            ok = self.classroom_id is not None and self.course_id is None and self.lesson_id is None
        elif self.scope == CommunityScope.LESSON:
            ok = self.course_id is not None and self.lesson_id is not None and self.classroom_id is None
        else:  # GLOBAL
            ok = self.course_id is None and self.classroom_id is None and self.lesson_id is None
        if not ok:
            raise ValueError(f"Invalid course_id/classroom_id/lesson_id combination for scope {self.scope}")
        return self

    @model_validator(mode="after")
    def _check_title(self) -> "CommunityPostCreate":
        """A title makes sense only for a top-level GLOBAL post -- that's
        the only scope with a browsable feed/single-post page. Replies never
        get one (whatever scope they're in); top-level COURSE/CLASSROOM/
        LESSON posts (the still-untouched embedded discussion widgets) stay
        title-optional so their existing composers keep working unchanged."""
        is_reply = self.parent_id is not None
        if is_reply and self.title is not None:
            raise ValueError("Replies cannot have a title")
        if not is_reply and self.scope == CommunityScope.GLOBAL and not self.title:
            raise ValueError("Top-level GLOBAL posts require a title")
        return self


class CommunityPinUpdate(BaseModel):
    pinned: bool


class CommunityRemoveRequest(BaseModel):
    reason: str | None = None


class CommunityUpvoteUpdate(BaseModel):
    upvoted: bool


class CommunityReportCreate(BaseModel):
    reason: str


class CommunityReportResolve(BaseModel):
    status: CommunityReportStatus


class CommunityPostRead(BaseModel):
    id: UUID
    scope: CommunityScope
    course_id: UUID | None
    classroom_id: UUID | None
    lesson_id: UUID | None
    parent_id: UUID | None
    author_id: UUID
    author_name: str
    author_role: Role
    title: str | None
    tags: list[TagRead]
    body: str | None
    is_pinned: bool
    is_removed: bool
    removed_reason: str | None
    upvote_count: int
    my_upvoted: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_post(
        cls,
        post: CommunityPost,
        *,
        upvote_count: int,
        my_upvoted: bool,
        viewer_can_moderate: bool,
    ) -> "CommunityPostRead":
        """Blanks body/removed_reason for non-moderators once a post is
        removed, rather than trusting the client to hide fields it
        receives -- same conditional-field-building approach as
        LessonPublicRead.from_attachment for gated content."""
        hide = post.is_removed and not viewer_can_moderate
        return cls(
            id=post.id,
            scope=post.scope,
            course_id=post.course_id,
            classroom_id=post.classroom_id,
            lesson_id=post.lesson_id,
            parent_id=post.parent_id,
            author_id=post.author_id,
            # Staff replies are shown under the brand, never a personal name
            # (owner decision, P5-03); author_role keeps the staff badge.
            author_name=BRAND_INSTRUCTOR_NAME if post.author.role in STAFF_ROLES else post.author.name,
            author_role=post.author.role,
            title=post.title,
            tags=[TagRead.model_validate(t) for t in post.tags],
            body=None if hide else post.body,
            is_pinned=post.is_pinned,
            is_removed=post.is_removed,
            removed_reason=None if hide else post.removed_reason,
            upvote_count=upvote_count,
            my_upvoted=my_upvoted,
            created_at=post.created_at,
            updated_at=post.updated_at,
        )


class CommunityPostDetailRead(CommunityPostRead):
    replies: list[CommunityPostRead] = []


class CommunityPostAdminRead(CommunityPostRead):
    """CommunityPostRead plus the fields only the admin post browser needs --
    author contact info, ban status, and the human-readable name of whatever
    this post is scoped to (denormalized here so the admin table never has
    to look up a course/classroom/lesson by id separately)."""

    author_email: str
    author_banned: bool
    course_title: str | None = None
    classroom_title: str | None = None
    lesson_title: str | None = None

    @classmethod
    def from_post_admin(
        cls,
        post: CommunityPost,
        *,
        upvote_count: int,
        my_upvoted: bool,
        course_title: str | None,
        classroom_title: str | None,
        lesson_title: str | None,
    ) -> "CommunityPostAdminRead":
        # viewer_can_moderate=True: an admin always sees full content/reason,
        # even for a removed post -- this endpoint is admin-only.
        base = CommunityPostRead.from_post(
            post, upvote_count=upvote_count, my_upvoted=my_upvoted, viewer_can_moderate=True
        )
        return cls(
            **base.model_dump(),
            author_email=post.author.email,
            author_banned=post.author.community_banned,
            course_title=course_title,
            classroom_title=classroom_title,
            lesson_title=lesson_title,
        )


class CommunityUserBanUpdate(BaseModel):
    banned: bool


class CommunityUserBanRead(BaseModel):
    id: UUID
    name: str
    email: str
    community_banned: bool


class CommunityReportRead(BaseModel):
    id: UUID
    post_id: UUID
    reporter_id: UUID
    reporter_name: str
    reason: str
    status: CommunityReportStatus
    resolved_by_id: UUID | None
    resolved_at: datetime | None
    created_at: datetime
    post: CommunityPostRead

    @classmethod
    def from_report(cls, report: CommunityReport, *, post: CommunityPostRead) -> "CommunityReportRead":
        return cls(
            id=report.id,
            post_id=report.post_id,
            reporter_id=report.reporter_id,
            reporter_name=report.reporter.name,
            reason=report.reason,
            status=report.status,
            resolved_by_id=report.resolved_by_id,
            resolved_at=report.resolved_at,
            created_at=report.created_at,
            post=post,
        )


class CommunityStatsRead(BaseModel):
    member_count: int
    discussion_count: int
    upcoming_event_count: int
    course_count: int


class CommunityPopularTagRead(BaseModel):
    id: UUID
    name: str
    slug: str
    count: int
