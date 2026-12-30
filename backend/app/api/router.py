from fastapi import APIRouter

from app.api.routes import (
    achievements,
    admin_backups,
    admin_candidates,
    admin_dashboard,
    admin_acs,
    admin_email,
    admin_errors,
    admin_ratings,
    admin_exports,
    admin_gmail_oauth,
    admin_google_calendar,
    admin_google_contacts,
    admin_payments,
    admin_quiz_attempts,
    admin_subscription_plans,
    admin_subscriptions,
    admin_users,
    advisor,
    admin_traffic,
    analytics,
    auth,
    blog,
    cart,
    catalog,
    catalog_settings,
    certificates,
    certifications,
    classrooms,
    community,
    contact,
    content,
    course_waitlist,
    courses,
    csp_report,
    dashboard,
    enrollments,
    events,
    homepage,
    instructor_slots,
    jobs,
    lead_forms,
    leaderboard,
    learning_paths,
    milestones,
    newsletter,
    notifications,
    payments,
    reviews,
    seo_settings,
    site_content,
    site_features,
    site_visits,
    student_profile,
    subscription_plans,
    subscriptions,
    taxonomy,
    uploads,
)
from app.api.routes import student_dashboard
from app.api.routes import mock_readiness, mock_tests
from app.api.routes import referrals
from app.api.routes import course_assistant
from app.api.routes import ai_providers
from app.api.routes import premium
from app.api.routes import career
from app.api.routes import career_home
from app.api.routes import youtube
from app.api.routes import job_readiness
from app.api.routes import job_feed
from app.api.routes import career_tools
from app.api.routes import cv
from app.api.routes import onboarding
from app.api.routes import admin_premium
from app.api.routes import nav_catalog
from app.api.routes import course_reviews
from app.api.routes import premium_funnel, two_factor
from app.api.routes import course_studio, course_studio_editor, course_studio_render
from app.api.routes import course_studio_paths
from app.api.routes import video_pipeline
from app.api.routes import admin_service_tokens, content_library

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(content.router)
api_router.include_router(courses.router)
api_router.include_router(uploads.router)
api_router.include_router(catalog.router)
api_router.include_router(course_waitlist.router)
api_router.include_router(catalog_settings.router)
api_router.include_router(cart.router)
api_router.include_router(contact.router)
api_router.include_router(csp_report.router)
api_router.include_router(enrollments.router)
api_router.include_router(payments.router)
api_router.include_router(admin_payments.router)
api_router.include_router(analytics.router)
api_router.include_router(admin_traffic.router)
api_router.include_router(admin_subscriptions.router)
api_router.include_router(admin_subscription_plans.router)
api_router.include_router(subscription_plans.router)
api_router.include_router(events.router)
api_router.include_router(instructor_slots.router)
api_router.include_router(advisor.router)
api_router.include_router(learning_paths.router)
api_router.include_router(certifications.router)
api_router.include_router(certificates.router)
api_router.include_router(milestones.router)
api_router.include_router(achievements.router)
api_router.include_router(leaderboard.router)
api_router.include_router(taxonomy.router)
api_router.include_router(lead_forms.router)
api_router.include_router(classrooms.router)
api_router.include_router(reviews.router)
api_router.include_router(subscriptions.router)
api_router.include_router(jobs.router)
api_router.include_router(student_profile.router)
api_router.include_router(admin_candidates.router)
api_router.include_router(admin_quiz_attempts.router)
api_router.include_router(admin_users.router)
api_router.include_router(admin_backups.router)
api_router.include_router(admin_email.router)
api_router.include_router(admin_acs.router)
api_router.include_router(admin_errors.router)
api_router.include_router(admin_exports.router)
api_router.include_router(admin_google_contacts.router)
api_router.include_router(admin_google_calendar.router)
api_router.include_router(admin_gmail_oauth.router)
api_router.include_router(community.router)
api_router.include_router(blog.router)
api_router.include_router(newsletter.router)
api_router.include_router(site_content.router)
api_router.include_router(nav_catalog.router)
api_router.include_router(homepage.router)
api_router.include_router(seo_settings.router)
api_router.include_router(site_features.router)
api_router.include_router(notifications.router)
api_router.include_router(site_visits.router)
api_router.include_router(admin_ratings.router)
api_router.include_router(course_reviews.router)
api_router.include_router(student_dashboard.router)
api_router.include_router(admin_dashboard.router)
api_router.include_router(mock_tests.router)
api_router.include_router(mock_readiness.router)
api_router.include_router(referrals.router)
api_router.include_router(course_assistant.router)
api_router.include_router(ai_providers.router)
api_router.include_router(premium.router)
api_router.include_router(career.router)
api_router.include_router(career_home.router)
api_router.include_router(youtube.router)
api_router.include_router(job_readiness.router)
api_router.include_router(job_feed.router)
api_router.include_router(career_tools.router)
api_router.include_router(cv.router)
api_router.include_router(onboarding.router)
api_router.include_router(admin_premium.router)
api_router.include_router(two_factor.router)
api_router.include_router(premium_funnel.router)
api_router.include_router(course_studio.router)
api_router.include_router(course_studio_editor.router)
api_router.include_router(course_studio_render.router)
api_router.include_router(course_studio_paths.router)
api_router.include_router(video_pipeline.router)
api_router.include_router(admin_service_tokens.router)
api_router.include_router(content_library.router)
