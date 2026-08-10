import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { buildWhatsAppEnrollUrl } from '../lib/whatsapp';
import { toUploadUrl } from '../lib/apiClient';
import { CourseTiltCard } from './ui/3d-card';
import placeholderImage from '../assets/course-placeholder.svg';
import type { Course } from '../types/course';

export default function CourseCard({ course }: { course: Course }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const subtitle = course.categories[0]
    ? course.categories[0].name
    : `${course.lesson_count} ${course.lesson_count === 1 ? 'lesson' : 'lessons'}`;

  const imageUrl = course.featured_image ? toUploadUrl(course.featured_image) : placeholderImage;

  const actionText = user ? 'View Course' : 'Enroll Now';

  function handleActionClick() {
    if (user) {
      navigate(`/courses/${course.id}`);
    } else {
      window.open(buildWhatsAppEnrollUrl(course.title), '_blank', 'noopener,noreferrer');
    }
  }

  function handleCardClick() {
    navigate(`/courses/${course.id}`);
  }

  return (
    <div style={{ perspective: '1000px' }}>
      <CourseTiltCard
        title={course.title}
        subtitle={subtitle}
        imageUrl={imageUrl}
        actionText={actionText}
        href={`/courses/${course.id}`}
        onActionClick={handleActionClick}
        onCardClick={handleCardClick}
      />
    </div>
  );
}
