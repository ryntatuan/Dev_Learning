import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CapstoneTracker } from '../components/practice/CapstoneTracker.jsx';
import { useLearningStore } from '../store/useLearningStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { pushCourseProgress } from '../services/syncService.js';

export function CourseCapstonePage() {
  const { courseId } = useParams();
  const user = useAuthStore((s) => s.user);
  const bucket = useLearningStore((s) => s.courses?.[courseId] || {});
  const toggleMilestone = useLearningStore((s) => s.toggleCapstoneMilestone);

  const handleToggle = (id, checked) => {
    toggleMilestone(courseId, id, checked);
    if (user) {
      const updated = useLearningStore.getState().courses?.[courseId];
      if (updated) pushCourseProgress(user.id, courseId, updated).catch(() => {});
    }
  };

  return (
    <div className="hub-page">
      <header className="hub-header">
        <Link to={`/courses/${courseId}`} className="btn btn-outline btn-sm">
          <ArrowLeft size={14} /> Quay lại khóa học
        </Link>
        <strong>Capstone Portfolio Tracker</strong>
      </header>
      <main className="hub-main">
        <CapstoneTracker
          courseId={courseId}
          milestones={bucket.capstoneMilestones || {}}
          onToggleMilestone={handleToggle}
        />
      </main>
    </div>
  );
}
