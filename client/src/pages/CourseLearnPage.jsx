import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  fetchCourse,
  fetchCourseChallenges,
  fetchCourseDomTemplates,
  fetchCourseQuizzes,
  fetchLessonViewModel,
  fetchRegistry,
} from '../services/courseService.js';
import { rpcAwardLearningEvent, rpcSubmitQuizAttempt } from '../services/rpcService.js';
import { queueCourseProgressSync } from '../services/syncService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useLearningStore } from '../store/useLearningStore.js';
import { Sidebar } from '../components/layout/Sidebar.jsx';
import { Topbar } from '../components/layout/Topbar.jsx';
import { StepReader } from '../components/reader/StepReader.jsx';
import { FullPageReader } from '../components/reader/FullPageReader.jsx';
import { AttributionFooter } from '../components/reader/AttributionFooter.jsx';
import { QuizView } from '../components/quiz/QuizView.jsx';
import { SandboxDrawer } from '../components/practice/SandboxDrawer.jsx';
import { AutoGradePanel } from '../components/practice/AutoGradePanel.jsx';
import { BookTaskPanel } from '../components/practice/BookTaskPanel.jsx';
import { DomLiveStudio } from '../components/practice/DomLiveStudio.jsx';
import { NotesBookmarksBackupModal } from '../components/modals/NotesBookmarksBackupModal.jsx';
import { NotFoundPage } from './NotFoundPage.jsx';
import { useT } from '../config/i18n.js';

const EMPTY_COURSE_PROGRESS = {};

export function CourseLearnPage() {
  const { t } = useT();
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  const [registry, setRegistry] = useState([]);
  const [course, setCourse] = useState(null);
  const [viewModel, setViewModel] = useState(null);
  const [quizzesMap, setQuizzesMap] = useState({});
  const [challengesAll, setChallengesAll] = useState([]);
  const [domTemplates, setDomTemplates] = useState({});
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [activeTab, setActiveTab] = useState('theory');
  const [exerciseSubMode, setExerciseSubMode] = useState('auto'); // 'auto' | 'dom' | 'book'
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  const [playgroundOpen, setPlaygroundOpen] = useState(() => window.innerWidth > 1024);
  const [sandboxState, setSandboxState] = useState({
    contextKey: 'default',
    label: 'Playground',
    starterCode: '',
    code: '',
    autoRunSignal: 0,
  });

  const theme = useLearningStore((s) => s.theme);
  const toggleTheme = useLearningStore((s) => s.toggleTheme);
  const sidebarCollapsed = useLearningStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useLearningStore((s) => s.toggleSidebarCollapsed);
  const viewMode = useLearningStore((s) => s.viewMode);
  const setViewMode = useLearningStore((s) => s.setViewMode);
  const preferredLang = useLearningStore((s) => s.preferredLang);
  const setPreferredLang = useLearningStore((s) => s.setPreferredLang);
  const courseProgressRaw = useLearningStore((s) => s.courses?.[courseId]);
  const courseProgress = courseProgressRaw || EMPTY_COURSE_PROGRESS;
  const stats = useLearningStore((s) => s.stats);
  const setCurrentLesson = useLearningStore((s) => s.setCurrentLesson);
  const markStepVisited = useLearningStore((s) => s.markStepVisited);
  const toggleLessonCompleted = useLearningStore((s) => s.toggleLessonCompleted);
  const toggleBookmark = useLearningStore((s) => s.toggleBookmark);
  const saveNote = useLearningStore((s) => s.saveNote);
  const saveCode = useLearningStore((s) => s.saveCode);
  const clearSavedCode = useLearningStore((s) => s.clearSavedCode);
  const markExerciseSolved = useLearningStore((s) => s.markExerciseSolved);
  const saveQuizScore = useLearningStore((s) => s.saveQuizScore);
  const awardLocalEvent = useLearningStore((s) => s.awardLocalEvent);
  const reconcileServerStats = useLearningStore((s) => s.reconcileServerStats);
  const recordMistakes = useLearningStore((s) => s.recordMistakes);
  const importBackupState = useLearningStore((s) => s.importBackupState);
  const resetAllLocalProgress = useLearningStore((s) => s.resetAllLocalProgress);

  const registryEntry = registry.find((c) => c.id === courseId);

  const syncProgressToCloud = useCallback(
    (cid) => {
      if (!user) return;
      const updated = useLearningStore.getState().courses?.[cid];
      if (updated) queueCourseProgressSync(user.id, cid, updated);
    },
    [user]
  );

  const triggerEventReward = useCallback(
    (eventType, refId) => {
      const res = awardLocalEvent(eventType, refId, courseId);
      if (user && res.awarded) {
        const creditsGuard = useLearningStore.getState().purchaseVersion || 0;
        rpcAwardLearningEvent(eventType, courseId, refId)
          .then((rpcRes) => reconcileServerStats(rpcRes, { creditsGuard }))
          .catch(() => {});
      }
    },
    [awardLocalEvent, courseId, reconcileServerStats, user]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFound(false);
    setLoadError(null);
    setActiveTab('theory');

    Promise.all([
      fetchRegistry(),
      fetchCourse(courseId),
      fetchCourseQuizzes(courseId),
      fetchCourseChallenges(courseId),
      fetchCourseDomTemplates(courseId),
    ])
      .then(([reg, loadedCourse, qMap, chList, domMap]) => {
        if (cancelled) return;
        setRegistry(reg);
        setCourse(loadedCourse);
        setQuizzesMap(qMap || {});
        setChallengesAll(Array.isArray(chList) ? chList : []);
        setDomTemplates(domMap || {});
      })
      .catch((err) => {
        if (cancelled) return;
        if (String(err.message).includes('404')) setNotFound(true);
        else setLoadError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const activeLesson = course
    ? lessonId
      ? course.lessons.find((l) => l.id === lessonId)
      : course.lessons.find((l) => l.id === courseProgress.currentLessonId) || course.lessons[0]
    : null;

  const lessonChallenges = useMemo(
    () => (activeLesson ? challengesAll.filter((c) => c.lessonId === activeLesson.id) : []),
    [challengesAll, activeLesson]
  );

  const lessonDomTemplate = activeLesson ? domTemplates?.[activeLesson.id] || null : null;
  const lessonQuizzes = activeLesson ? quizzesMap?.[activeLesson.id] || [] : [];

  useEffect(() => {
    if (!course) return;
    if (!activeLesson) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    if (!lessonId) {
      navigate(`/courses/${course.id}/lessons/${activeLesson.id}`, { replace: true });
      return;
    }

    let cancelled = false;
    setLoading(true);
    setCurrentLesson(course.id, activeLesson.id);

    fetchLessonViewModel(course, activeLesson)
      .then((vm) => {
        if (cancelled) return;
        setViewModel(vm);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [course, activeLesson?.id, lessonId, navigate, setCurrentLesson]);

  // Default exercise sub-mode per lesson
  useEffect(() => {
    if (!activeLesson) return;
    if (lessonDomTemplate) setExerciseSubMode('dom');
    else if (lessonChallenges.length > 0) setExerciseSubMode('auto');
    else setExerciseSubMode('book');
  }, [activeLesson?.id, lessonDomTemplate, lessonChallenges.length]);

  const steps = viewModel?.theorySteps || [];
  const savedStepId = activeLesson ? courseProgress.stepProgress?.[activeLesson.id] : null;
  const resolvedStepIdx = savedStepId ? Math.max(0, steps.findIndex((s) => s.stepId === savedStepId)) : 0;

  const loadContextIntoSandbox = (contextKey, label, starterCode = '') => {
    const saved = courseProgress.savedCode?.[contextKey];
    const savedStr = typeof saved === 'string' ? saved : saved?.code;
    const starter = (starterCode || '').trim() || `// ${label}\n`;
    setSandboxState({
      contextKey,
      label,
      starterCode: starter,
      code: typeof savedStr === 'string' ? savedStr : starter,
      autoRunSignal: 0,
    });
  };

  // Sync step visit & Sandbox when theory step changes
  useEffect(() => {
    if (!course || !activeLesson || steps.length === 0) return;
    const step = steps[resolvedStepIdx];
    if (!step) return;
    if (savedStepId !== step.stepId) {
      markStepVisited(course.id, activeLesson.id, step.stepId);
      triggerEventReward('step_read', step.stepId);
      syncProgressToCloud(course.id);
    }
    if (activeTab === 'theory' && course.runnerType !== 'none') {
      loadContextIntoSandbox(step.stepId, `Step ${resolvedStepIdx + 1}`, step.defaultCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, activeLesson?.id, resolvedStepIdx, steps.length, activeTab]);

  // Sync Sandbox when switching to Exercises tab
  useEffect(() => {
    if (activeTab !== 'exercises' || !activeLesson) return;
    if (exerciseSubMode === 'auto' && lessonChallenges[0]) {
      const ch = lessonChallenges[0];
      loadContextIntoSandbox(ch.id, ch.title, ch.starterCode);
    } else if (exerciseSubMode === 'book' && viewModel?.exerciseTasks?.[0]) {
      const t = viewModel.exerciseTasks[0];
      loadContextIntoSandbox(t.id, t.title, t.starterCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, exerciseSubMode, activeLesson?.id]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setPlaygroundOpen((v) => !v);
      } else if (activeTab === 'theory' && viewMode === 'step' && e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (resolvedStepIdx > 0) {
          const prevStep = steps[resolvedStepIdx - 1];
          markStepVisited(course.id, activeLesson.id, prevStep.stepId);
          triggerEventReward('step_read', prevStep.stepId);
        }
      } else if (activeTab === 'theory' && viewMode === 'step' && e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        if (resolvedStepIdx < steps.length - 1) {
          const nextStep = steps[resolvedStepIdx + 1];
          markStepVisited(course.id, activeLesson.id, nextStep.stepId);
          triggerEventReward('step_read', nextStep.stepId);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, viewMode, resolvedStepIdx, steps, course, activeLesson, markStepVisited, triggerEventReward]);

  const handleTryIt = useCallback(
    (snippet) => {
      const curStep = viewModel?.theorySteps?.[resolvedStepIdx];
      setPlaygroundOpen(true);
      setSandboxState((prev) => ({
        ...prev,
        contextKey: curStep ? `snippet:${curStep.stepId}` : 'snippet:default',
        label: 'Snippet Try-It',
        starterCode: snippet,
        code: snippet,
        autoRunSignal: prev.autoRunSignal + 1,
      }));
    },
    [resolvedStepIdx, viewModel?.theorySteps]
  );

  if (notFound) return <NotFoundPage />;

  const isKnowledgeOnly = course?.runnerType === 'none';
  const showPlaygroundDrawer =
    !isKnowledgeOnly &&
    playgroundOpen &&
    activeTab !== 'quiz' &&
    !(activeTab === 'exercises' && exerciseSubMode === 'dom');

  const handleSelectStepIdx = (idx) => {
    if (!course || !activeLesson || idx < 0 || idx >= steps.length) return;
    const target = steps[idx];
    markStepVisited(course.id, activeLesson.id, target.stepId);
    triggerEventReward('step_read', target.stepId);
    syncProgressToCloud(course.id);
  };

  const handleToggleComplete = () => {
    if (!course || !activeLesson) return;
    const wasDone = (courseProgress.completedLessons || []).includes(activeLesson.id);
    toggleLessonCompleted(course.id, activeLesson.id);
    if (!wasDone) triggerEventReward('lesson_complete', `${course.id}:${activeLesson.id}`);
    syncProgressToCloud(course.id);
  };

  const handleGoNextLesson = () => {
    if (!course || !activeLesson) return;
    if (!(courseProgress.completedLessons || []).includes(activeLesson.id)) {
      toggleLessonCompleted(course.id, activeLesson.id);
      triggerEventReward('lesson_complete', `${course.id}:${activeLesson.id}`);
      syncProgressToCloud(course.id);
    }
    const idx = course.lessons.findIndex((l) => l.id === activeLesson.id);
    const next = course.lessons[idx + 1];
    if (next) navigate(`/courses/${course.id}/lessons/${next.id}`);
  };

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <Sidebar
        registry={registry}
        course={course}
        activeLessonId={activeLesson?.id}
        completedLessons={courseProgress.completedLessons || []}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="main-column">
        <Topbar
          course={course}
          lesson={activeLesson}
          activeTab={activeTab}
          onSwitchTab={setActiveTab}
          completedCount={courseProgress.completedLessons?.length || 0}
          totalCount={course?.lessons?.length || 0}
          isCompleted={Boolean(activeLesson && (courseProgress.completedLessons || []).includes(activeLesson.id))}
          onToggleComplete={handleToggleComplete}
          onOpenNotes={() => setNotesOpen(true)}
          onTogglePlayground={() => setPlaygroundOpen((v) => !v)}
          showPlaygroundBtn={!isKnowledgeOnly}
          stats={stats}
          theme={theme}
          onToggleTheme={toggleTheme}
          onToggleSidebar={() =>
            window.innerWidth <= 900 ? setMobileOpen((p) => !p) : toggleSidebarCollapsed()
          }
        />

        <div className="workspace-container">
          <main className="content-area">
            <div className={`view-panel${isKnowledgeOnly ? ' centered-knowledge' : ''}`}>
              {loading && <div className="empty-state-card">{t('loadingLesson')}</div>}
              {loadError && <div className="empty-state-card">Error: {loadError}</div>}

              {!loading && !loadError && viewModel && activeLesson && (
                <>
                  {activeTab === 'theory' && (
                    <>
                      {viewMode === 'step' ? (
                        <StepReader
                          course={course}
                          lesson={activeLesson}
                          viewModel={viewModel}
                          currentStepIdx={resolvedStepIdx}
                          visitedStepIds={courseProgress.completedSteps?.[activeLesson.id] || []}
                          bookmarks={courseProgress.bookmarks || []}
                          viewMode={viewMode}
                          preferredLang={preferredLang}
                          onChangePreferredLang={setPreferredLang}
                          onChangeViewMode={setViewMode}
                          onSelectStepIdx={handleSelectStepIdx}
                          onToggleBookmark={(entry) => {
                            toggleBookmark(course.id, entry);
                            syncProgressToCloud(course.id);
                          }}
                          onTryIt={handleTryIt}
                          onGoNextLesson={handleGoNextLesson}
                        />
                      ) : (
                        <FullPageReader
                          course={course}
                          lesson={activeLesson}
                          viewModel={viewModel}
                          onChangeViewMode={setViewMode}
                        />
                      )}
                      <AttributionFooter attribution={registryEntry?.attribution} />
                    </>
                  )}

                  {activeTab === 'exercises' && (
                    <div>
                      <div className="subview-bar">
                        <span className="group-badge">{t('tabExercises')}</span>
                        <div className="view-mode-switch">
                          {lessonChallenges.length > 0 && (
                            <button
                              type="button"
                              className={`mode-btn${exerciseSubMode === 'auto' ? ' active' : ''}`}
                              onClick={() => setExerciseSubMode('auto')}
                            >
                              {t('autoGradeTabTitle')} ({lessonChallenges.length})
                            </button>
                          )}
                          {lessonDomTemplate && (
                            <button
                              type="button"
                              className={`mode-btn${exerciseSubMode === 'dom' ? ' active' : ''}`}
                              onClick={() => setExerciseSubMode('dom')}
                            >
                              {t('domStudioTitle')}
                            </button>
                          )}
                          <button
                            type="button"
                            className={`mode-btn${exerciseSubMode === 'book' ? ' active' : ''}`}
                            onClick={() => setExerciseSubMode('book')}
                          >
                            {t('bookTasksTitle')}
                          </button>
                        </div>
                      </div>

                      {exerciseSubMode === 'auto' && lessonChallenges.length > 0 && (
                        <AutoGradePanel
                          challenges={lessonChallenges}
                          completedIds={courseProgress.completedExercises || []}
                          runnerType={course.runnerType}
                          currentCode={sandboxState.code}
                          onSelectChallenge={(ch) => {
                            setPlaygroundOpen(true);
                            loadContextIntoSandbox(ch.id, ch.title, ch.starterCode);
                          }}
                          onLoadSolution={(sol) => {
                            setSandboxState((prev) => ({ ...prev, code: sol }));
                            saveCode(course.id, sandboxState.contextKey, sol);
                          }}
                          onChallengePassed={(chId) => {
                            markExerciseSolved(course.id, chId, true);
                            triggerEventReward('challenge_pass', chId);
                            syncProgressToCloud(course.id);
                          }}
                        />
                      )}

                      {exerciseSubMode === 'dom' && lessonDomTemplate && (
                        <DomLiveStudio
                          course={course}
                          lesson={activeLesson}
                          template={lessonDomTemplate}
                          savedBuffers={courseProgress.savedCode?.[`${activeLesson.id}-dom`]?.code}
                          onSaveBuffers={(buf) => {
                            saveCode(course.id, `${activeLesson.id}-dom`, buf);
                            syncProgressToCloud(course.id);
                          }}
                          onResetBuffers={() => {
                            clearSavedCode(course.id, `${activeLesson.id}-dom`);
                            syncProgressToCloud(course.id);
                          }}
                        />
                      )}

                      {exerciseSubMode === 'book' && (
                        <BookTaskPanel
                          course={course}
                          lesson={activeLesson}
                          viewModel={viewModel}
                          completedIds={courseProgress.completedExercises || []}
                          onToggleSolved={(taskId) => {
                            const exists = (courseProgress.completedExercises || []).includes(taskId);
                            markExerciseSolved(course.id, taskId, !exists);
                            syncProgressToCloud(course.id);
                          }}
                          onSelectTask={(task) => {
                            setPlaygroundOpen(true);
                            loadContextIntoSandbox(task.id, task.title, task.starterCode);
                          }}
                        />
                      )}
                    </div>
                  )}

                  {activeTab === 'quiz' && (
                    <QuizView
                      course={course}
                      lesson={activeLesson}
                      questions={lessonQuizzes}
                      savedScore={courseProgress.quizScores?.[activeLesson.id]}
                      preferredLang={preferredLang}
                      onSubmitQuiz={({ correct, total, wrongList }) => {
                        saveQuizScore(course.id, activeLesson.id, correct, total);
                        if (wrongList?.length > 0) {
                          recordMistakes(course.id, activeLesson.id, wrongList);
                        }
                        if (total > 0 && correct / total >= 0.8) {
                          triggerEventReward('quiz_pass', `${course.id}:${activeLesson.id}`);
                        }
                        if (user) {
                          const creditsGuard = useLearningStore.getState().purchaseVersion || 0;
                          rpcSubmitQuizAttempt(course.id, activeLesson.id, correct, total, wrongList)
                            .then((rpcRes) => reconcileServerStats(rpcRes, { creditsGuard }))
                            .catch(() => {});
                        }
                        syncProgressToCloud(course.id);
                      }}
                    />
                  )}
                </>
              )}
            </div>
          </main>

          <SandboxDrawer
            visible={showPlaygroundDrawer}
            runnerType={course?.runnerType || 'js-worker'}
            contextLabel={sandboxState.label}
            code={sandboxState.code}
            starterCode={sandboxState.starterCode}
            autoRunSignal={sandboxState.autoRunSignal}
            onChangeCode={(nextCode) => {
              setSandboxState((prev) => ({ ...prev, code: nextCode }));
              if (course) {
                saveCode(course.id, sandboxState.contextKey, nextCode);
                syncProgressToCloud(course.id);
              }
            }}
            onResetCode={(starter) => {
              setSandboxState((prev) => ({ ...prev, code: starter }));
              if (course) {
                clearSavedCode(course.id, sandboxState.contextKey);
                syncProgressToCloud(course.id);
              }
            }}
            onClose={() => setPlaygroundOpen(false)}
          />
        </div>
      </div>

      <NotesBookmarksBackupModal
        open={notesOpen}
        course={course}
        lesson={activeLesson}
        courseProgress={courseProgress}
        onClose={() => setNotesOpen(false)}
        onSaveNote={(cid, lid, txt) => {
          saveNote(cid, lid, txt);
          syncProgressToCloud(cid);
        }}
        onJumpBookmark={(cid, lid, stepId) => {
          markStepVisited(cid, lid, stepId);
          setActiveTab('theory');
          navigate(`/courses/${cid}/lessons/${lid}`);
        }}
        onDeleteBookmark={(cid, bm) => {
          toggleBookmark(cid, bm);
          syncProgressToCloud(cid);
        }}
        onImportBackup={(raw) => importBackupState(raw)}
        onResetAll={resetAllLocalProgress}
      />
    </div>
  );
}
