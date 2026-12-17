"""ORM models. Importing this package registers every table on Base.metadata."""
from app.models.assessment import AnswerOption, Question, Quiz, QuizAttempt, QuizResponse  # noqa: F401
from app.models.base import new_id, utcnow  # noqa: F401
from app.models.course import (  # noqa: F401
    Course,
    CourseAnnouncement,
    CourseCategory,
    CourseModule,
    Exercise,
    ExerciseSubmission,
    Lesson,
    LessonResource,
)
from app.models.learning import Certificate, Enrolment, LessonProgress, TrainingAssignment  # noqa: F401
from app.models.system import AuditLog, PlatformSetting  # noqa: F401
from app.models.user import User, UserProfile  # noqa: F401
