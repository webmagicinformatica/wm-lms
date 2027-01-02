export type CourseStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED" | "COMING_SOON";
export type LessonType = "VIDEO" | "TEXT";
export type VideoProvider = "YOUTUBE" | "VIMEO" | "S3";
export type LessonResourceType = "EXTERNAL_LINK" | "FILE";

// --- Auth ---

export type User = {
  id: string;
  name: string;
  email: string;
  phone_number: string | null;
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  has_password: boolean;
  /** Account can sign in with Google. */
  has_google?: boolean;
  created_at?: string | null;
};

export type TokenPair = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};

// --- Taxonomy ---

export type Category = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
};

export type Tag = {
  id: string;
  name: string;
  slug: string;
};

// A named software tool, external certification, or hiring/financing
// partner logo, carrying an icon (see admin Tools page). TOOL/CERT rows are
// free-typed and split by `kind` into the `tools`/`certs` fields most
// entities below expose; HIRING_PARTNER/FINANCING_PARTNER rows are pure
// admin-managed CRUD and only ever attached to a Classroom.
export type ToolKind = "TOOL" | "CERT" | "HIRING_PARTNER" | "FINANCING_PARTNER";

export type ToolIconTone = "dark" | "light" | "ok";

export type Tool = {
  id: string;
  name: string;
  slug: string;
  kind: ToolKind;
  icon_url: string | null;
  /** UI-02: how the logo reads on light and dark cards, measured by the backend
   * (`dark`: flip in the dark theme; `light`: flip in the light theme; `ok` or
   * null: leave alone). See `toolIconToneClass`. */
  icon_tone?: ToolIconTone | null;
  /** CERT only (optional): exam code, e.g. "AIF-C01". */
  exam_code?: string | null;
  /** CERT only (optional): e.g. "Foundational", "Associate", "Professional". */
  level?: string | null;
};

export type Course = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: string;
  currency: string;
  status: CourseStatus;
  instructor_id: string;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  included_in_subscription: boolean;
  certificate_enabled: boolean;
  highlights: string[];
  /** Extra "This course includes" bullets. */
  includes?: string[];
  who_this_is_for: string[];
  prerequisites: string[];
  learning_outcomes: string[];
  // Search overrides for the public course page (course editor > SEO tab).
  seo_title?: string | null;
  seo_description?: string | null;
  // When the course row itself was last saved (course editor save bar).
  updated_at?: string | null;
};

// Lesson/Lab/ReferenceDocument are standalone, reusable content (owned by
// instructor_id, not by a course). Where a piece of content appears -- which
// section/course, at what order -- lives on the Attached* variant instead.

export type Lesson = {
  id: string;
  instructor_id: string;
  title: string;
  type: LessonType;
  video_url: string | null;
  video_provider: VideoProvider | null;
  body_content: string | null;
  duration_seconds: number | null;
  is_preview: boolean;
  /** Related video from the YouTube channel (P6-06), shown with a lite embed. */
  youtube_url?: string | null;
};

export type AttachedLesson = Lesson & {
  order: number;
};

// Quiz is standalone, reusable content like Lesson -- a container of
// questions of 4 types. `data` shape depends on `type`:
//   MCQ / FILL_BLANK: { options: string[], correct_index: number }
//   TRUE_FALSE:       { correct: boolean }
//   MATCH:            { pairs: { left: string; right: string }[] }
// The instructor-facing QuizQuestion includes the answer key; the public/
// student-facing QuizQuestionPublic (data below) never does.

export type QuizQuestionType = "MCQ" | "TRUE_FALSE" | "MATCH" | "FILL_BLANK";

export type McqData = { options: string[]; correct_index: number };
export type TrueFalseData = { correct: boolean };
export type MatchData = { pairs: { left: string; right: string }[] };
export type QuizQuestionData = McqData | TrueFalseData | MatchData | Record<string, never>;

export type QuizQuestion = {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  data: QuizQuestionData;
  order: number;
  explanation: string | null;
};

export type Quiz = {
  id: string;
  instructor_id: string;
  title: string;
  description: string | null;
  is_preview: boolean;
  duration_seconds: number | null;
};

export type QuizResource = {
  id: string;
  quiz_id: string;
  title: string;
  type: LessonResourceType;
  url: string;
  order: number;
};

export type QuizDetail = Quiz & { questions: QuizQuestion[]; resources: QuizResource[] };

export type AttachedQuiz = Quiz & {
  order: number;
  question_count: number;
};

export type Section = {
  id: string;
  course_id: string;
  title: string;
  order: number;
};

export type SectionDetail = Section & {
  lessons: AttachedLesson[];
  quizzes: AttachedQuiz[];
};

export type Lab = {
  id: string;
  instructor_id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  video_provider: VideoProvider | null;
  duration_seconds: number | null;
  is_preview?: boolean;
  /** Key of an in-browser practice lab (lib/sim/labs), or null. */
  simulator?: string | null;
  /** Languages with a video pipeline walkthrough besides English, e.g. ["hi"]. */
  video_languages?: string[];
};

export type AttachedLab = Lab & {
  section_id: string | null;
  order: number;
};

export type ReferenceDocument = {
  id: string;
  instructor_id: string;
  title: string;
  file_url: string;
  file_type: string;
};

export type AttachedReferenceDoc = ReferenceDocument & {
  section_id: string | null;
  order: number;
};

export type LessonResource = {
  id: string;
  lesson_id: string;
  title: string;
  type: LessonResourceType;
  url: string;
  order: number;
};

export type LabResource = {
  id: string;
  lab_id: string;
  title: string;
  type: LessonResourceType;
  url: string;
  order: number;
};

export type LibraryLesson = Lesson & { attachment_count: number };
export type LibraryLessonDetail = LibraryLesson & { resources: LessonResource[] };
export type LibraryLab = Lab & { attachment_count: number };
export type LibraryLabDetail = LibraryLab & { resources: LabResource[] };
export type LibraryReferenceDoc = ReferenceDocument & { attachment_count: number };
export type LibraryQuiz = Quiz & { attachment_count: number };

export type CourseDetail = Course & {
  sections: SectionDetail[];
  labs: AttachedLab[];
  reference_documents: AttachedReferenceDoc[];
};

export type UploadKind =
  | "THUMBNAIL"
  | "LAB_FILE"
  | "REFERENCE_DOC"
  | "CV"
  | "AVATAR"
  | "LESSON_RESOURCE"
  | "TOOL_ICON"
  | "CLASSROOM_BROCHURE"
  | "TESTIMONIAL_PHOTO"
  | "MILESTONE_ICON"
  | "ACHIEVEMENT_ICON"
  | "JOB_LOGO";

export type UploadResponse = {
  upload_url: string;
  blob_url: string;
  expires_at: string;
};

// --- Public catalog ---

export type LessonResourcePublic = {
  id: string;
  title: string;
  type: LessonResourceType;
  url: string;
  order: number;
};

export type LessonPublic = {
  id: string;
  title: string;
  order: number;
  type: LessonType;
  is_preview: boolean;
  duration_seconds: number | null;
  completed: boolean;
  bookmarked: boolean;
  video_url: string | null;
  /** WebVTT captions for videos rendered by the course studio. */
  captions_url?: string | null;
  /** WebVTT chapters next to our own Blob videos (may 404: the player then shows no chapters). */
  chapters_url?: string | null;
  /** Other languages of the same video (Hindi), for the player's language picker. */
  video_tracks?: VideoTrack[];
  body_content: string | null;
  youtube_url?: string | null;
  resources: LessonResourcePublic[];
};

export type VideoTrack = {
  lang: string;
  label: string;
  video_url: string | null;
  captions_url?: string | null;
  chapters_url?: string | null;
  duration_seconds?: number | null;
};

/** GET /api/student/bookmarks/count */
export type BookmarkCount = { count: number };

export type BookmarkedLesson = {
  lesson_id: string;
  lesson_title: string;
  course_slug: string;
  course_title: string;
  section_title: string | null;
  duration_seconds: number | null;
  bookmarked_at: string;
};

export type LessonRating = {
  id: string;
  user_id: string;
  lesson_id: string;
  rating: number;
  feedback: string | null;
  created_at: string;
  updated_at: string;
};

export type LessonRatingSummary = {
  average: number | null;
  count: number;
  my_rating: LessonRating | null;
};

/** The signed-in user's private notes for one lesson. */
export type LessonNote = {
  body: string;
  updated_at: string | null;
};

/** Mirrors LESSON_NOTE_MAX_CHARS in backend/app/models/lesson_note.py. */
export const LESSON_NOTE_MAX_CHARS = 20_000;

export type InstructorSlotStatus = "OPEN" | "BOOKED";

/** Full detail -- returned to the instructor managing their own slots, and
 * to the student who booked/holds the slot in question. */
export type InstructorSlot = {
  id: string;
  instructor_id: string;
  starts_at: string;
  ends_at: string;
  status: InstructorSlotStatus;
  student_id: string | null;
  student_name: string | null;
  topic: string | null;
  meeting_url: string | null;
  created_at: string;
  booked_at: string | null;
};

export type InstructorSlotPage = {
  items: InstructorSlot[];
  total: number;
  page: number;
  page_size: number;
};

/** What a browsing student sees before booking -- no other student's identity. */
export type InstructorSlotPublic = {
  id: string;
  starts_at: string;
  ends_at: string;
};

/** day_of_week: 0=Monday..6=Sunday, all times UTC. */
export type InstructorAvailabilityRule = {
  id: string;
  instructor_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_active: boolean;
  created_at: string;
};

export type InstructorCalendarCc = {
  calendar_cc_email: string | null;
};

export type AdvisorSlotStatus = "OPEN" | "BOOKED";
export type AdvisorEnquiryStatus = "PENDING" | "CONTACTED" | "CLOSED";

/** Full detail -- returned to admins managing the shared advisor-slot pool. */
export type AdvisorSlot = {
  id: string;
  starts_at: string;
  ends_at: string;
  status: AdvisorSlotStatus;
  advisor_name: string | null;
  created_at: string;
};

export type AdvisorSlotPage = {
  items: AdvisorSlot[];
  total: number;
  page: number;
  page_size: number;
};

/** What a browsing visitor sees before booking. */
export type AdvisorSlotPublic = {
  id: string;
  starts_at: string;
  ends_at: string;
  advisor_name: string | null;
};

/** day_of_week: 0=Monday..6=Sunday, all times UTC. */
export type AdvisorAvailabilityRule = {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  advisor_name: string | null;
  is_active: boolean;
  created_at: string;
};

export type AdvisorEnquiry = {
  id: string;
  slot_id: string | null;
  slot_starts_at: string | null;
  name: string;
  email: string;
  phone: string;
  message: string | null;
  meet_link: string | null;
  status: AdvisorEnquiryStatus;
  created_at: string;
};

export type QuizSummaryPublic = {
  id: string;
  title: string;
  description: string | null;
  order: number;
  question_count: number;
  is_preview: boolean;
  duration_seconds: number | null;
  /** Passed in a real (not practice) attempt: counts toward course progress (P10-25). */
  completed?: boolean;
};

export type QuizQuestionPublic = {
  id: string;
  type: QuizQuestionType;
  prompt: string;
  data: QuizQuestionData; // answer-stripped -- see backend/app/services/quiz.py
  order: number;
};

export type QuizPublic = {
  id: string;
  title: string;
  description: string | null;
  questions: QuizQuestionPublic[];
  // Fixed, global quiz-taking rules, sourced from the backend (see
  // backend/app/services/quiz.py) rather than hardcoded on the frontend.
  time_limit_seconds: number;
  points_per_question: number;
  pass_threshold: number;
};

export type QuizSubmitAnswer = {
  question_id: string;
  answer: number | boolean | Record<string, string> | null;
};

export type QuizQuestionResult = {
  question_id: string;
  correct: boolean;
  correct_answer: number | boolean | Record<string, string> | null;
  explanation: string | null;
};

export type QuizSubmitResult = {
  score: number;
  total: number;
  passed: boolean;
  pass_threshold: number;
  results: QuizQuestionResult[];
  achievements_awarded: AchievementStudent[];
  /** A passed quiz can finish the course (P10-25). */
  certificates_issued?: Certificate[];
  milestones_awarded?: MilestoneStudent[];
};

// --- Student: own attempt history for one quiz ---

export type QuizAttempt = {
  id: string;
  is_practice: boolean;
  score: number;
  total: number;
  passed: boolean;
  created_at: string;
};

// --- Admin: quiz attempt history, across all students/courses ---

export type QuizAttemptAdmin = {
  id: string;
  quiz_id: string;
  quiz_title: string;
  user_id: string;
  user_name: string;
  user_email: string;
  course_id: string | null;
  course_title: string | null;
  is_practice: boolean;
  score: number;
  total: number;
  passed: boolean;
  created_at: string;
};

export type SectionPublic = {
  id: string;
  title: string;
  order: number;
  lessons: LessonPublic[];
  quizzes: QuizSummaryPublic[];
};

export type LabResourcePublic = {
  id: string;
  title: string;
  type: LessonResourceType;
  url: string;
  order: number;
};

export type LabPublic = {
  id: string;
  section_id: string | null;
  order: number;
  title: string;
  duration_seconds: number | null;
  is_preview: boolean;
  description: string | null;
  video_url: string | null;
  /** WebVTT captions and chapters next to our own Blob walkthroughs (read links). */
  captions_url?: string | null;
  chapters_url?: string | null;
  /** Other languages of the walkthrough (Hindi), for the player's language picker. */
  video_tracks?: VideoTrack[];
  simulator?: string | null;
  resources: LabResourcePublic[];
  /** Marked done by the current learner (P10-22). */
  completed?: boolean;
};

export type ReferenceDocumentPublic = {
  id: string;
  section_id: string | null;
  title: string;
  file_type: string;
};

export type CourseCatalogItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: string;
  currency: string;
  instructor_id: string;
  instructor_name: string;
  /** Byline name; null when the owner is an admin account with a placeholder name ("Admin"). */
  instructor_display_name?: string | null;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  included_in_subscription: boolean;
  lesson_count: number;
  total_duration_seconds: number;
  average_rating: number | null;
  rating_count: number;
  // Only populated on endpoints that know the current user (e.g. the
  // learning-path detail page); null means "not computed", not "zero done".
  completed_lesson_count: number | null;
  /** Labs marked done and quizzes passed (P10-25); null like completed_lesson_count. */
  completed_lab_count?: number | null;
  completed_quiz_count?: number | null;
  /** Labs attached to the course and section quizzes (P10-26). */
  lab_count?: number;
  quiz_count?: number;
  /** Planned course: listed with a badge, can't be enrolled in yet. */
  coming_soon?: boolean;
  /** Students actively enrolled. */
  enrollment_count?: number;
  /** In-browser practice labs (Lab.simulator set) among the course's labs. */
  practice_lab_count?: number;
};

export type CourseCatalogListResponse = {
  items: CourseCatalogItem[];
  total: number;
  page: number;
  page_size: number;  /** Published courses that have at least one in-browser practice lab. */
  practice_lab_course_count?: number;
};

export type CourseCatalogDetail = CourseCatalogItem & {
  sections: SectionPublic[];
  labs: LabPublic[];
  reference_documents: ReferenceDocumentPublic[];
  highlights: string[];
  includes?: string[];
  who_this_is_for: string[];
  prerequisites: string[];
  learning_outcomes: string[];
  seo_title?: string | null;
  seo_description?: string | null;
};

// --- Batches & Events ---

export type DeliveryMode = "ONLINE" | "OFFLINE";
export type BatchStatus = "SCHEDULED" | "ONGOING" | "COMPLETED" | "CANCELLED";

export type EventType = "BATCH_ANNOUNCEMENT" | "DEMO_LECTURE";

export type Event = {
  id: string;
  type: EventType;
  title: string;
  description: string | null;
  course_id: string | null;
  classroom_id: string | null;
  starts_at: string;
  ends_at: string | null;
  meeting_url: string | null;
  is_public: boolean;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  classroom: { id: string; title: string; slug: string } | null;
};

export type EventRegistration = {
  id: string;
  event_id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  attended: boolean | null;
};

// --- Learning Paths ---
// A learning path is either organized around a subject (TECHNOLOGY, e.g.
// "Cloud") or around a job title (CAREER_TRACK, e.g. "Cloud Administrator")
// -- same shape either way, distinguished only by `kind`.

export type CuratedListStatus = "DRAFT" | "PUBLISHED";
export type LearningPathKind = "TECHNOLOGY" | "CAREER_TRACK";

export type LearningPath = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  status: CuratedListStatus;
  kind: LearningPathKind;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  outcomes: string[];
  audience: string | null;
  prerequisites: string | null;
  faqs: LearningPathFaq[];
  /** "Jobs this path prepares you for" (PATH-08): roles shown publicly. */
  job_roles?: PathJobRole[];
  /** Lowercase words matched against job titles on the board. */
  job_keywords?: string[];
  /** The whole path in one payment, INR (CP-01); null = not sold as a whole. */
  price?: string | null;
};

/** A job a path or certification leads to (title <= 80, summary <= 200, experience <= 40 chars). */
export type PathJobRole = { title: string; summary: string; experience: string };

export type LearningPathItem = {
  id: string;
  course_id: string;
  order: number;
  stage?: string | null;
  course: Course;
};

export type LearningPathDetail = LearningPath & {
  items: LearningPathItem[];
};

export type LearningPathCatalogItem = {
  /** Distinct students enrolled in any of its courses. */
  learner_count?: number;
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  kind: LearningPathKind;
  course_count: number;
  /** Price of the whole path while it is sold in one payment. */
  price?: string | null;
  category: Category | null;
  tools: Tool[];
  certs: Tool[];
};

export type LearningPathFaq = { question: string; answer: string };

export type LearningPathCourseCatalogItem = CourseCatalogItem & {
  /** Roadmap stage label ("Stage 1 · Foundations"); consecutive equal labels are grouped. */
  stage: string | null;
  quiz_count: number;
  lab_count: number;
  certificate_enabled: boolean;
  /** First free-preview lesson, for "Watch first lesson". */
  preview_lesson_id: string | null;
};

export type LearningPathMilestonePublic = {
  id: string;
  title: string;
  description: string | null;
  icon_url: string | null;
  points: number;
};

/** The whole career path in one payment, for whoever is asking (CP-01). */
export type PathOffer = {
  /** "claim": nothing left to pay, courses still to add. "owned": every open course is theirs. */
  state: "buy" | "claim" | "owned";
  price: string;
  /** Already paid for courses on this path; comes off the price. */
  credit: string;
  payable: string;
  currency: string;
  /** The open courses bought one at a time: all of them / the ones not owned yet. */
  courses_total: string;
  remaining_total: string;
  open_count: number;
  coming_soon_count: number;
  owned_count: number;
};

export type LearningPathCatalogDetail = {
  /** Distinct students enrolled in any of its courses. */
  learner_count?: number;
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  kind: LearningPathKind;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  courses: LearningPathCourseCatalogItem[];
  outcomes: string[];
  audience: string | null;
  prerequisites: string | null;
  faqs: LearningPathFaq[];
  milestones: LearningPathMilestonePublic[];
  offer?: PathOffer | null;
};

/** One exam section from the official guide (admin-entered). */
export type CertificationExamDomain = {
  name: string;
  weight_percent: number | null;
  course_id: string | null;
};

/** Public-page fields of a certification track; every one optional (sections hide while empty). */
export type CertificationPageContent = {
  exam_duration: string | null;
  exam_questions: string | null;
  exam_fee: string | null;
  exam_delivery: string | null;
  official_url: string | null;
  /** ISO date (YYYY-MM-DD) the exam facts were last checked against the official guide. */
  facts_checked_on: string | null;
  /** "Book ... when your practice scores are consistently above N%". */
  practice_target_percent: number | null;
  no_coding: boolean;
  readiness_items: string[];
  /** Ticks needed for the "go straight to exam prep" line; null = 80% of the items. */
  readiness_threshold: number | null;
  faqs: LearningPathFaq[];
  job_roles?: PathJobRole[];
  job_keywords?: string[];
};

export type Certification = CertificationPageContent & {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  status: CuratedListStatus;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  exam_domains: CertificationExamDomain[];
};

export type CertificationItem = {
  id: string;
  course_id: string;
  order: number;
  /** Prep-plan step label ("Foundations", "Exam prep"). */
  stage?: string | null;
  course: Course;
};

export type CertificationDetail = Certification & {
  items: CertificationItem[];
};

export type CertificationCatalogItem = {
  /** Distinct students enrolled in any of its courses. */
  learner_count?: number;
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  course_count: number;
  category: Category | null;
  tools: Tool[];
  certs: Tool[];
};

export type CertificationCourseCatalogItem = LearningPathCourseCatalogItem & {
  /** Quiz questions across the course's quizzes (0 for coming-soon courses). */
  question_count: number;
};

export type CertificationDomainPublic = {
  name: string;
  weight_percent: number | null;
  course_title: string | null;
  course_slug: string | null;
};

/** A published learning path sharing one of this track's certifications. */
export type CertificationPathLink = {
  id: string;
  title: string;
  slug: string;
  kind: LearningPathKind;
  certs: Tool[];
};

export type CertificationCatalogDetail = CertificationPageContent & {
  /** Distinct students enrolled in any of its courses. */
  learner_count?: number;
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  courses: CertificationCourseCatalogItem[];
  exam_domains: CertificationDomainPublic[];
  learning_paths: CertificationPathLink[];
};

// --- Classrooms (sellable course bundles, own price + batches) ---

export type ClassroomStatus = "DRAFT" | "PUBLISHED";

// --- Site menu (header nav) & footer, admin-managed ---

export type MenuItem = {
  id: string;
  label: string;
  href: string | null;
  icon_key: string | null;
  order: number;
  children: MenuItem[];
};

export type SiteMenu = {
  items: MenuItem[];
};

export type FooterLink = {
  id: string;
  label: string;
  href: string;
  order: number;
};

export type FooterColumn = {
  id: string;
  title: string;
  order: number;
  links: FooterLink[];
};

export type FooterHighlight = {
  icon_key: string | null;
  label: string;
};

export type FooterStat = {
  icon_key: string | null;
  label: string;
  value: string;
};

export type FooterLegalLink = {
  label: string;
  href: string;
};

export type FooterSocialLink = {
  platform: string;
  url: string;
};

export type FooterSettings = {
  id: string;
  tagline: string;
  copyright_text: string;
  highlights: FooterHighlight[];
  newsletter_title: string;
  newsletter_description: string;
  stats: FooterStat[];
  legal_links: FooterLegalLink[];
  social_links: FooterSocialLink[];
  columns: FooterColumn[];
};

export type CatalogSettings = {
  id: string;
  courses_page_size: number;
};

export type SeoSettings = {
  id: string;
  robots_txt: string;
  sitemap_include_courses: boolean;
  sitemap_include_classrooms: boolean;
  sitemap_include_learning_paths: boolean;
  sitemap_include_certifications: boolean;
  sitemap_include_blog: boolean;
  head_scripts: string;
};

export type LeadFieldType = "TEXT" | "EMAIL" | "PHONE" | "TEXTAREA" | "SELECT" | "CHECKBOX";

export type LeadFormField = {
  id: string;
  label: string;
  field_key: string;
  field_type: LeadFieldType;
  required: boolean;
  order: number;
  options: string[] | null;
};

export type LeadForm = {
  id: string;
  name: string;
  created_at: string;
  fields: LeadFormField[];
};

export type LeadFormPublic = {
  id: string;
  name: string;
  fields: LeadFormField[];
};

export type LeadSubmission = {
  id: string;
  lead_form_id: string;
  classroom_id: string | null;
  data: Record<string, string>;
  created_at: string;
};

export type LeadFormPage = {
  items: LeadForm[];
  total: number;
  page: number;
  page_size: number;
};

export type LeadSubmissionPage = {
  items: LeadSubmission[];
  total: number;
  page: number;
  page_size: number;
};

// list[{label, value}] stat chips; list[{label, value, description?}] market
// stats; list[{label, percentage}] batch profile rows; list[{title,
// description}] career support cards; list[{question, answer}] FAQs -- all
// admin-editable JSON blobs on Classroom, kept loosely typed to match the
// backend's `list[dict]` columns.
export type ClassroomStat = { label: string; value: string; description?: string | null };
export type ClassroomBatchProfileRow = { label: string; percentage: number };
export type ClassroomCareerSupportFeature = { title: string; description: string };
export type ClassroomFaq = { question: string; answer: string };

// Fields shared by the admin detail read (ClassroomDetail) and the public
// catalog detail (ClassroomCatalogDetail) -- landing-page marketing copy.
export type ClassroomMarketingFields = {
  duration_text: string | null;
  rating: string | null;
  rating_count: number | null;
  learners_count: number | null;
  highlights: string[];
  who_this_is_for: string[];
  prerequisites: string[];
  skills_covered: string[];
  hero_stats: ClassroomStat[];
  market_stats: ClassroomStat[];
  batch_profile: ClassroomBatchProfileRow[];
  career_support_features: ClassroomCareerSupportFeature[];
  faqs: ClassroomFaq[];
  financing_note: string | null;
  installment_amount: string | null;
  installment_months: number | null;
  brochure_file_url: string | null;
  brochure_file_name: string | null;
};

export type Classroom = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: string;
  currency: string;
  status: ClassroomStatus;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  certificate_enabled: boolean;
};

export type ClassroomItem = {
  id: string;
  course_id: string;
  order: number;
  course: Course;
};

export type FeaturedCourseItem = {
  id: string;
  course_id: string;
  order: number;
  course: Course;
};

export type ClassroomBatch = {
  id: string;
  classroom_id: string;
  title: string;
  delivery_mode: DeliveryMode;
  start_date: string;
  end_date: string | null;
  location: string | null;
  max_seats: number | null;
  status: BatchStatus;
};

export type ClassroomDetail = Classroom &
  ClassroomMarketingFields & {
    items: ClassroomItem[];
    batches: ClassroomBatch[];
    hiring_partners: Tool[];
    financing_partners: Tool[];
    lead_form_id: string | null;
  };

export type ClassroomCatalogItem = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: string;
  currency: string;
  category: Category | null;
  course_count: number;
  tools: Tool[];
  certs: Tool[];
};

export type ClassroomCatalogDetail = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  price: string;
  currency: string;
  certificate_enabled: boolean;
  category: Category | null;
  tags: Tag[];
  tools: Tool[];
  certs: Tool[];
  courses: CourseCatalogItem[];
  batches: ClassroomBatch[];
  hiring_partners: Tool[];
  financing_partners: Tool[];
  lead_form: LeadFormPublic | null;
} & ClassroomMarketingFields;

// --- Enrollment ---

export type EnrollmentSource = "FREE" | "MANUAL" | "PAID" | "PREMIUM";
export type EnrollmentStatus = "ACTIVE" | "REVOKED";

export type Enrollment = {
  id: string;
  user_id: string;
  course_id: string;
  source: EnrollmentSource;
  status: EnrollmentStatus;
};

// Row shape for the admin enrollments table -- denormalizes student name/
// email and course title so the UI never has to show a raw user_id.
export type AdminEnrollment = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_phone: string | null;
  course_id: string;
  course_title: string;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  order_id: string | null;
  classroom_batch_id: string | null;
  enrolled_at: string;
};

export type AdminEnrollmentListResponse = {
  items: AdminEnrollment[];
  total: number;
  page: number;
  page_size: number;
};

export type EnrollmentCountByCourse = {
  course_id: string;
  count: number;
};

export type EnrollmentProgress = {
  completed_lessons: number;
  completed_labs?: number;
  completed_quizzes?: number;
  /** Lessons, labs and passed quizzes together (P10-25). */
  percent: number;
};

export type StudentEnrollment = {
  id: string;
  course_id: string;
  source: EnrollmentSource;
  status: EnrollmentStatus;
  course: CourseCatalogItem;
  progress: EnrollmentProgress;
  enrolled_at?: string | null;
  /** Latest lesson completion in this course; null = not started. */
  last_studied_at?: string | null;
};

// --- Certificates ---
// Issued once a student finishes every lesson in a Course, or every course
// in a Classroom ("Program" bundle -- see Classroom's docstring in the
// backend). Not to be confused with `Certification`, the curated-course-list
// catalog entity above.

export type CertificateKind = "COURSE" | "PROGRAM";
export type CertificateStatus = "ISSUED" | "REVOKED";

export type Certificate = {
  id: string;
  kind: CertificateKind;
  course_id: string | null;
  classroom_id: string | null;
  slug: string | null;
  title: string;
  certificate_number: string;
  status: CertificateStatus;
  // Relative path on this frontend (proxies to the backend, which streams
  // the PDF via storage-account credentials -- the account has anonymous
  // blob access disabled, so there's no directly-fetchable blob URL).
  download_url: string;
  issued_at: string;
};

export type CertificateAdmin = Certificate & {
  user_id: string;
  user_name: string;
  user_email: string;
};

export type CertificateVerification = {
  valid: boolean;
  certificate_number: string;
  recipient_name: string;
  title: string;
  kind: CertificateKind;
  issued_at: string;
  download_url: string;
  slug: string | null;
};

// --- Milestones / Achievements / Leaderboard ---
// Milestones are sequential progress-tier badges (courses completed,
// certificates earned, learning path finished). Achievements are one-off
// skill/quality badges (quiz performance) plus purely admin-manual grants.
// Both are auto-awarded by the backend and can also be awarded/revoked by
// an admin -- see the admin/milestones and admin/achievements pages.

export type MilestoneTriggerType =
  | "COURSES_COMPLETED"
  | "CERTIFICATES_EARNED"
  | "LEARNING_PATH_COMPLETED";

export type AchievementTriggerType =
  | "QUIZ_PERFECT_SCORE"
  | "QUIZZES_PASSED_COUNT"
  | "ADMIN_MANUAL";

export type AwardStatus = "AWARDED" | "REVOKED";

export type Milestone = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  icon_url: string | null;
  points: number;
  trigger_type: MilestoneTriggerType;
  threshold: number | null;
  learning_path_id: string | null;
  created_at: string;
};

export type MilestoneStudent = {
  id: string;
  title: string;
  description: string | null;
  icon_url: string | null;
  points: number;
  trigger_type: MilestoneTriggerType;
  threshold: number | null;
  learning_path_id: string | null;
  earned: boolean;
  earned_at: string | null;
};

export type MilestoneAwardAdmin = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  status: AwardStatus;
  points_awarded: number;
  awarded_at: string;
};

export type Achievement = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  icon_url: string | null;
  points: number;
  trigger_type: AchievementTriggerType;
  quiz_id: string | null;
  threshold: number | null;
  created_at: string;
};

export type AchievementStudent = {
  id: string;
  title: string;
  description: string | null;
  icon_url: string | null;
  points: number;
  trigger_type: AchievementTriggerType;
  earned: boolean;
  earned_at: string | null;
};

export type AchievementAwardAdmin = {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  status: AwardStatus;
  points_awarded: number;
  awarded_at: string;
};

export type LeaderboardWindow = "month" | "all_time";

export type LeaderboardEntry = {
  rank: number;
  user_id: string;
  name: string;
  points: number;
};

export type Leaderboard = {
  window: LeaderboardWindow;
  entries: LeaderboardEntry[];
  me: LeaderboardEntry | null;
};

// --- Orders / Payments ---

export type OrderStatus = "CREATED" | "PAID" | "FAILED" | "CANCELLED";
export type PaymentMethod = "RAZORPAY" | "MANUAL" | "FREE";
export type ManualPaymentMethod = "CASH" | "BANK_TRANSFER" | "CHEQUE" | "OTHER";

export type OrderCreateResponse = {
  status: "free" | "pending" | "paid";
  order_id: string;
  amount: string;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_key_id: string | null;
};

export type Order = {
  id: string;
  user_id: string;
  course_id: string | null;
  classroom_id: string | null;
  classroom_batch_id: string | null;
  cart_checkout_id: string | null;
  amount: string;
  currency: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  created_at: string;
  paid_at: string | null;
};

export type OrderByCourse = {
  course_id: string;
  course_title: string;
  total_revenue: string;
  order_count: number;
};

export type OrderByClassroom = {
  classroom_id: string;
  classroom_title: string;
  total_revenue: string;
  order_count: number;
};

export type OrderByLearningPath = {
  learning_path_id: string;
  learning_path_title: string;
  total_revenue: string;
  order_count: number;
};

export type OrderByMonth = {
  month: string;
  total_revenue: string;
  order_count: number;
};

export type OrderSummary = {
  total_revenue: string;
  total_orders: number;
  by_course: OrderByCourse[];
  by_classroom: OrderByClassroom[];
  by_learning_path?: OrderByLearningPath[];
  by_month: OrderByMonth[];
};

// --- Analytics ---

export type AnalyticsRangeKey = "7d" | "30d" | "90d" | "custom";

export type TrendValue = {
  current: number;
  previous: number;
  change_percent: number | null;
};

export type EnrollmentsByMonth = {
  month: string;
  count: number;
};

export type NewStudentsByMonth = {
  month: string;
  count: number;
};

export type TopCourseByEnrollment = {
  course_id: string;
  course_title: string;
  enrollment_count: number;
  completion_rate_percent: number;
};

export type BreakdownItem = {
  id: string;
  label: string;
  enrollment_count: number;
  completion_rate_percent: number;
};

export type SourceBreakdown = {
  source: string;
  count: number;
};

export type EngagementMetrics = {
  active_learners_7d: number;
  active_learners_30d: number;
  avg_lessons_completed_per_active_learner_30d: number;
  at_risk_students: number;
};

export type AdminAnalyticsSummary = {
  range_start: string;
  range_end: string;
  total_users: number;
  total_students: number;
  total_instructors: number;
  total_enrollments: number;
  active_enrollments: number;
  new_enrollments: TrendValue;
  new_students: TrendValue;
  overall_completion_rate_percent: number;
  engagement: EngagementMetrics;
  enrollments_by_month: EnrollmentsByMonth[];
  new_students_by_month: NewStudentsByMonth[];
  top_courses_by_enrollment: TopCourseByEnrollment[];
  by_instructor: BreakdownItem[];
  by_category: BreakdownItem[];
  by_source: SourceBreakdown[];
};

export type LessonCompletionRow = {
  lesson_id: string;
  lesson_title: string;
  completion_count: number;
  completion_rate_percent: number;
};

export type RecentEnrollment = {
  user_name: string;
  user_email: string;
  enrolled_at: string;
  source: string;
};

export type StudentLeaderboardRow = {
  user_name: string;
  user_email: string;
  lessons_completed: number;
  completion_rate_percent: number;
  enrolled_at: string;
};

export type CourseAnalytics = {
  course_id: string;
  course_title: string;
  total_enrollments: number;
  active_enrollments: number;
  students_completed: number;
  completion_rate_percent: number;
  at_risk_students: number;
  by_source: SourceBreakdown[];
  per_lesson_completion: LessonCompletionRow[];
  top_students: StudentLeaderboardRow[];
  recent_enrollments: RecentEnrollment[];
};

// --- Cart ---

export type CartItem = {
  id: string;
  course: CourseCatalogItem | null;
  classroom: ClassroomCatalogItem | null;
  classroom_batch_id: string | null;
  plan: SubscriptionPlanDefinition | null;
  added_at: string;
};

export type Cart = {
  items: CartItem[];
  item_count: number;
  orders_subtotal: string;
  plan_subtotal: string | null;
  currency: string;
};

export type CartCheckoutResponse = {
  status: "free" | "pending" | "paid";
  checkout_id: string;
  amount: string;
  currency: string;
  razorpay_order_id: string | null;
  razorpay_subscription_id: string | null;
  razorpay_key_id: string | null;
};

// --- Subscriptions ---

export type SubscriptionPlan = "TRIAL" | "STANDARD" | "PREMIUM";
export type SubscriptionStatus = "CREATED" | "ACTIVE" | "HALTED" | "CANCELLED" | "COMPLETED";

export type Subscription = {
  id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  amount: string;
  currency: string;
  current_period_end: string | null;
  created_at: string;
  cancelled_at: string | null;
};

export type SubscriptionSource = "RAZORPAY" | "MANUAL" | "TRIAL";

export type SubscriptionAdminRead = {
  id: string;
  user_id: string;
  user_email: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  source: SubscriptionSource;
  razorpay_subscription_id: string | null;
  amount: string;
  currency: string;
  current_period_end: string | null;
  created_at: string;
  cancelled_at: string | null;
  granted_by_admin_id: string | null;
  note: string | null;
};

export type SubscriptionPlanSummary = {
  plan: SubscriptionPlan;
  active_count: number;
  mrr: string;
};

export type SubscriptionSummary = {
  active_count: number;
  mrr: string;
  by_plan: SubscriptionPlanSummary[];
};

export type SubscriptionPlanDefinition = {
  plan: SubscriptionPlan;
  name: string;
  price: string;
  /** Premium's 365-day pass (PREMIUM only). */
  yearly_price: string | null;
  currency: string;
  features: string[];
};

export type SubscriptionPlanDefinitionAdmin = SubscriptionPlanDefinition & {
  feature_flags: Record<string, boolean>;
  razorpay_plan_id: string | null;
  /** PREMIUM: the Razorpay plan behind monthly auto-pay and the price it was made for (P7-01). */
  autopay_razorpay_plan_id?: string | null;
  autopay_plan_amount?: string | null;
  updated_at: string;
};

// --- Job Opportunities (Premium subscription perk) ---

export type JobStatus = "DRAFT" | "PUBLISHED";
export type EmploymentType = "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP" | "FREELANCE";
export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE";
export type ApplyMethod = "EXTERNAL_LINK" | "EMAIL";

export type Job = {
  id: string;
  title: string;
  slug: string;
  company_name: string;
  logo_url: string | null;
  description: string | null;
  location: string | null;
  employment_type: EmploymentType;
  work_mode: WorkMode;
  salary_min: string | null;
  salary_max: string | null;
  salary_currency: string;
  experience_min_years: number | null;
  experience_max_years: number | null;
  apply_method: ApplyMethod;
  apply_url: string | null;
  apply_email: string | null;
  status: JobStatus;
  category: Category | null;
  tags: Tag[];
  created_at: string;
  updated_at: string;
  is_saved: boolean;
};

export type JobListResponse = {
  items: Job[];
  total: number;
  page: number;
  page_size: number;
};

export type SavedJobRead = {
  saved: boolean;
};

// --- Student profile / candidate pool (Premium subscription perk) ---

export type StudentProfile = {
  id: string;
  avatar_url: string | null;
  headline: string | null;
  resume_url: string | null;
  resume_file_name: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  skills: Tag[];
  updated_at: string;
};

export type CandidateProfile = StudentProfile & {
  user_id: string;
  student_name: string;
  student_email: string;
  /** Admin, or a live Premium pass (backend services/premium.py). */
  is_premium: boolean;
};

// --- Admin user directory ---

export type AdminSubscriptionSummary = {
  plan: "TRIAL" | "STANDARD" | "PREMIUM";
  status: "CREATED" | "ACTIVE" | "HALTED" | "CANCELLED" | "COMPLETED";
  source: "RAZORPAY" | "MANUAL" | "TRIAL";
  current_period_end: string | null;
};

export type AdminStudentProfileSummary = {
  headline: string | null;
  resume_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone_number: string | null;
  role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  auth_provider: "google" | "password";
  created_at: string;
  enrollments_count: number;
  certificates_count: number;
  orders_count: number;
  total_spent: string;
  /** Admin, or a live Premium pass (backend services/premium.py). */
  is_premium: boolean;
  active_subscription: AdminSubscriptionSummary | null;
  student_profile: AdminStudentProfileSummary | null;
  community_banned: boolean;
  last_active_at: string | null;
};

export type AdminUserBulkRoleResult = {
  updated: number;
  skipped_self: boolean;
};

export type AdminEnrollmentDetail = {
  id: string;
  course_id: string;
  course_title: string;
  source: "FREE" | "MANUAL" | "PAID";
  status: "ACTIVE" | "REVOKED";
  enrolled_at: string;
  completed_lessons: number;
  total_lessons: number;
  completed_labs?: number;
  total_labs?: number;
  completed_quizzes?: number;
  total_quizzes?: number;
  percent: number;
};

export type AdminQuizAttemptDetail = {
  id: string;
  quiz_id: string;
  quiz_title: string;
  course_id: string | null;
  course_title: string | null;
  score: number;
  total: number;
  passed: boolean;
  is_practice: boolean;
  created_at: string;
};

export type AdminLearningPathProgress = {
  id: string;
  title: string;
  kind: "TECHNOLOGY" | "CAREER_TRACK";
  total_courses: number;
  enrolled_courses: number;
  completed_courses: number;
  percent: number;
};

export type AdminCartItemDetail = {
  id: string;
  course_id: string | null;
  course_title: string | null;
  classroom_id: string | null;
  classroom_title: string | null;
  created_at: string;
};

export type AdminOrderDetail = {
  id: string;
  learning_path_title?: string | null;
  course_id: string | null;
  course_title: string | null;
  classroom_id: string | null;
  classroom_title: string | null;
  amount: string;
  currency: string;
  status: "CREATED" | "PAID" | "FAILED" | "CANCELLED";
  payment_method: "RAZORPAY" | "MANUAL" | "FREE";
  created_at: string;
  paid_at: string | null;
};

export type AdminSubscriptionDetail = {
  id: string;
  plan: "TRIAL" | "STANDARD" | "PREMIUM";
  status: "CREATED" | "ACTIVE" | "HALTED" | "CANCELLED" | "COMPLETED";
  source: "RAZORPAY" | "MANUAL" | "TRIAL";
  amount: string;
  currency: string;
  current_period_end: string | null;
  created_at: string;
  cancelled_at: string | null;
  note: string | null;
};

export type AdminCertificateDetail = {
  id: string;
  certificate_number: string;
  title: string;
  course_id: string | null;
  classroom_id: string | null;
  status: "ISSUED" | "REVOKED";
  pdf_url: string | null;
  issued_at: string;
};

export type AdminCandidateProfileDetail = {
  headline: string | null;
  resume_url: string | null;
  resume_file_name: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  skills: string[];
  updated_at: string;
};

export type AdminUserDetail = AdminUser & {
  enrollments: AdminEnrollmentDetail[];
  quiz_attempts: AdminQuizAttemptDetail[];
  learning_paths: AdminLearningPathProgress[];
  cart_items: AdminCartItemDetail[];
  orders: AdminOrderDetail[];
  subscriptions: AdminSubscriptionDetail[];
  certificates: AdminCertificateDetail[];
  candidate_profile: AdminCandidateProfileDetail | null;
  /** Two-step sign-in (P6-07) is on for this account. */
  two_factor_enabled?: boolean;
};

export type AdminUserListSummary = {
  total_users: number;
  premium_count: number;
  google_count: number;
  total_revenue: string;
};

export type AdminUserListResponse = {
  items: AdminUser[];
  total: number;
  page: number;
  page_size: number;
  summary: AdminUserListSummary;
};

// --- Mail (SMTP settings, email triggers, send logs) ---

export type SmtpProvider = "GMAIL" | "SENDGRID" | "SES" | "CUSTOM";
export type SmtpEncryption = "NONE" | "SSL" | "STARTTLS";

export type SmtpSettings = {
  provider: SmtpProvider;
  host: string;
  port: number;
  username: string;
  has_password: boolean;
  encryption: SmtpEncryption;
  from_email: string;
  from_name: string;
  notify_email: string;
  is_active: boolean;
  updated_at: string;
};

export type EmailTrigger = {
  id: string;
  key: string;
  label: string;
  description: string;
  is_enabled: boolean;
  subject: string;
  body_html: string;
  updated_at: string;
};

export type EmailLog = {
  id: string;
  trigger_key: string;
  recipient: string;
  subject: string;
  status: "SENT" | "FAILED";
  error_message: string | null;
  created_at: string;
};

export type AppErrorLog = {
  id: string;
  source: string;
  method: string;
  path: string;
  error_type: string;
  message: string;
  traceback: string;
  created_at: string;
};

// --- DB backups ---

export type BackupFrequency = "DAILY" | "WEEKLY" | "MONTHLY";
export type DbBackupStatus = "RUNNING" | "SUCCESS" | "FAILED";
export type DbBackupTrigger = "MANUAL" | "SCHEDULED";

export type BackupSettings = {
  is_enabled: boolean;
  frequency: BackupFrequency;
  hour_utc: number;
  retention_count: number;
  updated_at: string;
};

export type DbBackup = {
  id: string;
  status: DbBackupStatus;
  trigger: DbBackupTrigger;
  size_bytes: number | null;
  error_message: string | null;
  started_at: string;
  finished_at: string | null;
};

export type GoogleContactsStatus = {
  connected: boolean;
  connected_email: string;
  is_active: boolean;
  updated_at: string | null;
};

export type GoogleContactSyncLog = {
  id: string;
  source: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: "SENT" | "FAILED";
  error_message: string | null;
  created_at: string;
};

export type GoogleReviewsStatus = {
  configured: boolean;
  place_id: string | null;
  profile_url: string | null;
  review_count: number;
  last_synced_at: string | null;
};

export type GoogleReview = {
  author_name: string | null;
  author_title: string | null;
  author_company: string | null;
  profile_photo_url: string | null;
  rating: number | null;
  text: string | null;
  relative_time_description: string | null;
};

export type GoogleReviewList = {
  items: GoogleReview[];
  profile_url: string | null;
};

export type AdminGoogleReview = {
  id: string;
  author_name: string | null;
  author_title: string | null;
  author_company: string | null;
  profile_photo_url: string | null;
  rating: number | null;
  text: string | null;
  relative_time_description: string | null;
  source: "google" | "manual";
};

export type GoogleContactSyncLogPage = {
  items: GoogleContactSyncLog[];
  total: number;
  page: number;
  page_size: number;
};

export type GmailOAuthStatus = {
  connected: boolean;
  connected_email: string;
  from_name: string;
  is_active: boolean;
  updated_at: string | null;
};

export type GoogleCalendarStatus = {
  connected: boolean;
  connected_email: string;
  is_active: boolean;
  cc_email: string | null;
  instructor_event_title: string;
  advisor_event_title: string;
  updated_at: string | null;
};

export type GoogleCalendarSyncLog = {
  id: string;
  source: string;
  summary: string;
  attendees: string;
  status: "SENT" | "FAILED";
  error_message: string | null;
  created_at: string;
};

export type GoogleCalendarSyncLogPage = {
  items: GoogleCalendarSyncLog[];
  total: number;
  page: number;
  page_size: number;
};

// --- Blog ---

export type BlogPostStatus = "DRAFT" | "PUBLISHED";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  thumbnail_url: string | null;
  youtube_url?: string | null;
  status: BlogPostStatus;
  category: Category | null;
  tags: Tag[];
  author_id: string;
  author_name: string;
  created_at: string;
  updated_at: string;
};

export type SavedBlogPost = {
  blog_post_id: string;
  title: string;
  slug: string;
  thumbnail_url: string | null;
  author_name: string;
  saved_at: string;
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  subscribed_at: string;
};

// --- Public catalog (unauthenticated-safe) ---

export type BlogPostCatalogItem = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  thumbnail_url: string | null;
  youtube_url?: string | null;
  category: Category | null;
  tags: Tag[];
  author_name: string;
  is_saved: boolean;
  created_at: string;
};

// --- Community ---

export type CommunityScope = "COURSE" | "CLASSROOM" | "LESSON" | "GLOBAL";
export type CommunityReportStatus = "PENDING" | "RESOLVED" | "DISMISSED";

export type CommunityPost = {
  id: string;
  scope: CommunityScope;
  course_id: string | null;
  classroom_id: string | null;
  lesson_id: string | null;
  parent_id: string | null;
  author_id: string;
  author_name: string;
  author_role: "ADMIN" | "INSTRUCTOR" | "STUDENT";
  title: string | null;
  tags: Tag[];
  body: string | null;
  is_pinned: boolean;
  is_removed: boolean;
  removed_reason: string | null;
  upvote_count: number;
  my_upvoted: boolean;
  created_at: string;
  updated_at: string;
  replies?: CommunityPost[];
};

export type CommunityStats = {
  member_count: number;
  discussion_count: number;
  upcoming_event_count: number;
  course_count: number;
};

export type PopularTag = {
  id: string;
  name: string;
  slug: string;
  count: number;
};

export type CommunityReport = {
  id: string;
  post_id: string;
  reporter_id: string;
  reporter_name: string;
  reason: string;
  status: CommunityReportStatus;
  resolved_by_id: string | null;
  resolved_at: string | null;
  created_at: string;
  post: CommunityPost;
};

export type CommunityPostAdmin = CommunityPost & {
  author_email: string;
  author_banned: boolean;
  course_title: string | null;
  classroom_title: string | null;
  lesson_title: string | null;
};

export type CommunityUserBan = {
  id: string;
  name: string;
  email: string;
  community_banned: boolean;
};

export type SiteFeatures = {
  id: string;
  live_training_enabled: boolean;
  subscriptions_enabled: boolean;
  all_courses_free: boolean;
  lesson_discussions_enabled: boolean;
  ai_assistant_enabled: boolean;
  premium_enabled: boolean;
  /** P6-22..24 */
  courses_visible: boolean;
  signups_enabled: boolean;
  emails_enabled: boolean;
};

export type CourseWaitlistEntry = {
  id: string;
  course_id: string;
  course_title: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
};

// --- Student dashboard (slim SQL-aggregate endpoints) ---

/** GET /api/student/enrollment-summaries -- most recently studied first. */
export type StudentEnrollmentSummary = {
  enrollment_id: string;
  course_id: string;
  /** In My Learning through Premium (Phase 9a). */
  via_premium?: boolean;
  /** Owned (with a career path) but not open yet. */
  coming_soon?: boolean;
  slug: string;
  title: string;
  thumbnail_url: string | null;
  category_id: string | null;
  category_name: string | null;
  status: EnrollmentStatus;
  enrolled_at: string;
  lesson_count: number;
  lab_count?: number;
  quiz_count?: number;
  total_duration_seconds: number;
  /** Lessons done; labs and quizzes below. percent counts all three (P10-25). */
  completed_count: number;
  completed_labs?: number;
  completed_quizzes?: number;
  percent: number;
  last_activity_at: string | null;
  next_lesson_id: string | null;
  next_lesson_title: string | null;
  next_section_title: string | null;
};

/** GET /api/student/courses/{course_id}/enrollment */
export type EnrollmentCheck = {
  course_id: string;
  /** Owns the course: bought, free or granted. */
  enrolled: boolean;
  /** In My Learning through Premium (Phase 9a): opens only while Premium is live. */
  via_premium?: boolean;
};

/** GET /api/student/courses/{course_id}/up-next */
export type UpNextLesson = {
  lesson_id: string;
  title: string;
  type: LessonType;
  duration_seconds: number | null;
  section_title: string;
  section_number: number;
  lesson_number: number;
};

export type ActivityDay = {
  date: string;
  lessons_completed: number;
};

export type NextMilestone = {
  id: string;
  title: string;
  icon_url: string | null;
  points: number;
  trigger_type: MilestoneTriggerType;
  threshold: number;
  current: number;
};

/** GET /api/student/dashboard/activity -- counted in lessons; the app
 * doesn't track time spent. */
export type StudentDashboardActivity = {
  timezone: string;
  today: string;
  week: ActivityDay[];
  streak_days: number;
  studied_today: boolean;
  lessons_this_week: number;
  lessons_last_week: number;
  courses_completed: number;
  certificates_earned: number;
  next_milestone: NextMilestone | null;
};

/** GET /api/student/recommendations */
export type CourseRecommendation = {
  course_id: string;
  slug: string;
  title: string;
  thumbnail_url: string | null;
  category_name: string | null;
  lesson_count: number;
  lab_count?: number;
  quiz_count?: number;
  reason: string;
};

// --- Student notification preferences (My Profile > Notifications) ---

export type NotificationPreferences = {
  reminders_push: boolean;
  reminders_email: boolean;
  new_courses_push: boolean;
  announcements_push: boolean;
  /** Premium members (backend services/premium_notifications.py). */
  premium_tips_email: boolean;
  premium_value_alerts: boolean;
  premium_expiry_reminders: boolean;
};

// --- Admin dashboard (GET /api/admin/dashboard) + command-palette search ---

export type AdminDashboardRange = "7d" | "30d" | "90d";

export type AdminIntTrend = { current: number; previous: number; change_percent: number | null };
export type AdminDecimalTrend = { current: string; previous: string; change_percent: number | null };

export type AdminNavBadges = {
  community_reports: number;
  course_reviews_pending: number;
  advisor_enquiries: number;
  lead_submissions_7d: number;
  errors_24h: number;
  backup_failed: boolean;
};

export type AdminAttentionItem = {
  key: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  cta: string;
  href: string;
  count: number | null;
};

export type AdminDashboardOrder = {
  id: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  item_title: string;
  amount: string;
  currency: string;
  status: "CREATED" | "PAID" | "FAILED" | "CANCELLED";
  created_at: string;
};

export type AdminDashboardEvent = {
  id: string;
  title: string;
  type: string;
  starts_at: string;
  registration_count: number;
};

export type AdminDashboard = {
  range_start: string;
  range_end: string;
  counts: {
    courses: number;
    published_courses: number;
    classrooms: number;
    upcoming_events: number;
    learning_paths: number;
    certifications: number;
    jobs: number;
    open_jobs: number;
    candidates: number;
  };
  kpis: {
    revenue: AdminDecimalTrend;
    new_enrollments: AdminIntTrend;
    active_learners: AdminIntTrend;
    active_subscriptions: AdminIntTrend;
  };
  attention: AdminAttentionItem[];
  badges: AdminNavBadges;
  weekly: { week_start: string; revenue: string; enrollments: number }[];
  latest_orders: AdminDashboardOrder[];
  upcoming_events: AdminDashboardEvent[];
};

export type AdminSearchResult = {
  kind: "user" | "order" | "course";
  id: string;
  title: string;
  subtitle: string;
  href: string;
};

export type AdminSearchResponse = { query: string; results: AdminSearchResult[] };

// ---- Admin tables: paginated list envelopes (page/page_size/total) ----

/** Shape of every paginated admin list endpoint (backend schemas/pagination.py Page[T]). */
export type Paginated<T> = {
  items: T[];
  total: number;
  page: number;
  page_size: number;
};

export type AdminOrder = Order & {
  user_name: string;
  user_email: string;
  item_title: string | null;
  /** Set for a whole career path (CP-03). */
  learning_path_id?: string | null;
  /** Something about the purchase to check, e.g. a double payment. */
  note?: string | null;
};

export type AdminOrderListResponse = Paginated<AdminOrder> & {
  /** Orders with a note, whatever the filters. */
  needs_check?: number;
};

export type QuizAttemptAdminSummary = {
  total_attempts: number;
  passed: number;
  exam_attempts: number;
  courses: number;
};

export type QuizAttemptAdminListResponse = Paginated<QuizAttemptAdmin> & {
  summary: QuizAttemptAdminSummary;
};

export type CandidateListSummary = {
  total_profiles: number;
  with_cv: number;
  premium: number;
};

export type CandidateListResponse = Paginated<CandidateProfile> & {
  summary: CandidateListSummary;
};

export type EventAdminPage = Paginated<Event> & {
  /** Registration count per event id, for the events on this page. */
  registration_counts: Record<string, number>;
};

export type CourseWaitlistCourseCount = {
  course_id: string;
  course_title: string;
  count: number;
};

export type CourseWaitlistPage = Paginated<CourseWaitlistEntry> & {
  /** Sign-ups per course across every page. */
  by_course: CourseWaitlistCourseCount[];
};
