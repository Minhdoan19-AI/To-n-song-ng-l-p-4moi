import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from './firebase.ts';
import { api } from './services/api.ts';
import { audioManager } from './services/audioManager.ts';
import type {
  Language,
  LearningResultRecord,
  LessonSummary,
  SiteSettings,
  TopicCompletionSummary,
  TopicSummary,
  UserProfile,
} from './types.ts';
import { AuthModal, type AuthModalTab } from './components/AuthModal.tsx';
import { Navbar, type AppRoute } from './components/Navbar.tsx';
import { SoundSettingsModal } from './components/SoundSettingsModal.tsx';
import { BG_THEMES, HomePage, type BgThemeKey } from './components/HomePage.tsx';
import { LessonsView, TopicsView } from './components/TopicsAndLessons.tsx';
import { QuizWorkspace } from './components/QuizWorkspace.tsx';
import { CelebrationModal } from './components/CelebrationModal.tsx';
import { ResultView } from './components/ResultView.tsx';
import { MyAccountPage } from './components/MyAccountPage.tsx';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard.tsx';
import { GameCatalogView } from './components/game/GameCatalogView.tsx';
import { CityAdventureGame } from './components/game/CityAdventureGame.tsx';
import { RoboAngleGame } from './components/roboangle/RoboAngleGame.tsx';
import { NumberExpressGame } from './components/numberexpress/NumberExpressGame.tsx';

const DEFAULT_SETTINGS: SiteSettings = {
  heroImageUrl: '/src/assets/images/hero_math_world_1796710837870.jpg',
  heroTitle: 'MATHS WORLD – TOÁN HỌC SONG NGỮ LỚP 4',
  heroSubtitle: 'Learn Math – Practice Math – Improve Your Skills',
  heroDescription:
    'Hệ thống học tập Toán lớp 4 song ngữ Việt – Anh bám sát Chương trình Giáo dục phổ thông 2018.',
  updatedAt: '',
};

interface ParsedHash {
  route: AppRoute;
  param?: string;
}

function parseHash(): ParsedHash {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return { route: 'home' };
  const [head, param] = raw.split('/');
  const validRoutes: AppRoute[] = [
    'home',
    'about',
    'topics',
    'games',
    'game-play',
    'lessons',
    'quiz',
    'result',
    'account',
    'admin',
  ];
  if (validRoutes.includes(head as AppRoute)) {
    return { route: head as AppRoute, param };
  }
  return { route: 'home' };
}

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [lang, setLang] = useState<Language>('vi');

  const [route, setRoute] = useState<AppRoute>('home');
  const [selectedTopicId, setSelectedTopicId] = useState('topic-1');
  const [selectedLessonId, setSelectedLessonId] = useState('lesson-1');
  const [selectedGameId, setSelectedGameId] = useState('city-of-numbers-topic-1');
  const [selectedResultId, setSelectedResultId] = useState('');
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('analytics');

  const [bgTheme, setBgTheme] = useState<BgThemeKey>(() => {
    try {
      const saved = window.localStorage.getItem('mw_bg_theme');
      if (saved === 'clean' || saved === 'sky' || saved === 'mint' || saved === 'warm') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'clean';
  });

  // Compact integrated Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('login');
  const [authPromptNotice, setAuthPromptNotice] = useState('');
  const [authInitialError, setAuthInitialError] = useState('');
  const [pendingRouteAfterAuth, setPendingRouteAfterAuth] = useState<AppRoute | null>(null);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);

  const [activeTopic, setActiveTopic] = useState<TopicSummary | null>(null);
  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(false);

  const [showSoundModal, setShowSoundModal] = useState(false);
  const [quizSessionKey, setQuizSessionKey] = useState(0);

  // Fresh submission celebration state (never triggered on page reload)
  const [freshResult, setFreshResult] = useState<LearningResultRecord | null>(null);
  const [celebrationState, setCelebrationState] = useState<{
    mode: 'lesson' | 'topic';
    result: LearningResultRecord;
    topicSummary: TopicCompletionSummary | null;
  } | null>(null);

  const syncHash = (nextRoute: AppRoute, param?: string) => {
    const target = param ? `#${nextRoute}/${param}` : `#${nextRoute}`;
    if (window.location.hash !== target) {
      window.location.hash = target;
    }
  };

  const navigateTo = (nextRoute: AppRoute, param?: string) => {
    setRoute(nextRoute);
    if (nextRoute === 'lessons' && param) setSelectedTopicId(param);
    if (nextRoute === 'quiz' && param) setSelectedLessonId(param);
    if (nextRoute === 'game-play' && param) setSelectedGameId(param);
    if (nextRoute === 'result' && param) setSelectedResultId(param);
    syncHash(nextRoute, param);
    window.scrollTo(0, 0);
  };

  const openAuthPrompt = (tab: AuthModalTab = 'login', notice = '', nextRoute: AppRoute | null = null) => {
    setAuthModalTab(tab);
    setAuthPromptNotice(notice);
    setAuthInitialError('');
    setPendingRouteAfterAuth(nextRoute);
    setAuthModalOpen(true);
  };

  const handleChangeBgTheme = (theme: BgThemeKey) => {
    setBgTheme(theme);
    try {
      window.localStorage.setItem('mw_bg_theme', theme);
    } catch {
      // Ignore
    }
  };

  // Load public Hero Banner settings immediately for Home Page
  useEffect(() => {
    api
      .getSiteSettings()
      .then((s) => setSiteSettings(s))
      .catch(() => {});
  }, []);

  // Firebase Auth Readiness Gate & Cloud Firestore Profile Restoration
  useEffect(() => {
    let active = true;

    void api.completeAdminGoogleRedirect().then((res) => {
      if (!active) return;
      if (res.error) {
        setAuthInitialError(res.error);
        setAuthPromptNotice('');
        setAuthModalTab('admin');
        setAuthModalOpen(true);
      } else if (res.profile) {
        setAuthModalOpen(false);
        setAuthInitialError('');
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setUser(null);
        setRoute('home');
        setAuthChecking(false);
        return;
      }

      try {
        await api.waitForPendingAuthSync();
        const profile = await api.getUserProfile(fbUser.uid);
        if (!active) return;
        if (profile) {
          setUser(profile);
          audioManager.applyUserSettings({
            soundEffects: profile.soundEffects,
            bgMusic: profile.bgMusic,
            volume: profile.volume,
          });
          void api.getTopics().catch(() => {});
          const parsed = parseHash();
          if (parsed.route === 'admin' && profile.role !== 'admin') {
            setRoute('home');
            syncHash('home');
          } else {
            setRoute(parsed.route);
            if (parsed.route === 'lessons' && parsed.param) setSelectedTopicId(parsed.param);
            if (parsed.route === 'quiz' && parsed.param) setSelectedLessonId(parsed.param);
            if (parsed.route === 'game-play' && parsed.param) setSelectedGameId(parsed.param);
            if (parsed.route === 'result' && parsed.param) setSelectedResultId(parsed.param);
          }
        } else {
          setUser(null);
          setRoute('home');
        }
      } catch {
        if (active) {
          setUser(null);
          setRoute('home');
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Hashchange listener (browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash();
      if (!user && parsed.route !== 'home' && parsed.route !== 'about') {
        setRoute('home');
        return;
      }
      if (parsed.route === 'admin' && user?.role !== 'admin') {
        setRoute('home');
        return;
      }
      setRoute(parsed.route);
      if (parsed.route === 'lessons' && parsed.param) setSelectedTopicId(parsed.param);
      if (parsed.route === 'quiz' && parsed.param) setSelectedLessonId(parsed.param);
      if (parsed.route === 'game-play' && parsed.param) setSelectedGameId(parsed.param);
      if (parsed.route === 'result' && parsed.param) setSelectedResultId(parsed.param);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [user]);

  // Load topics when entering topics route
  useEffect(() => {
    if (!user || route !== 'topics') return;
    setTopicsLoading(true);
    api
      .getTopics()
      .then((res) => setTopics(Array.isArray(res?.topics) ? res.topics : []))
      .catch((err: any) => {
        setTopics([]);
        if (err?.status === 401) {
          setUser(null);
          navigateTo('home');
        }
      })
      .finally(() => setTopicsLoading(false));
  }, [user?.id, route]);

  // Load lessons when entering lessons route
  useEffect(() => {
    if (!user || route !== 'lessons') return;
    setLessonsLoading(true);
    api
      .getTopicLessons(selectedTopicId)
      .then((res) => {
        setActiveTopic(res?.topic ?? null);
        setLessons(Array.isArray(res?.lessons) ? res.lessons : []);
      })
      .catch((err: any) => {
        setLessons([]);
        if (err?.status === 401) {
          setUser(null);
          navigateTo('home');
        }
      })
      .finally(() => setLessonsLoading(false));
  }, [user?.id, route, selectedTopicId]);

  const handleAuthSuccess = (authedUser: UserProfile) => {
    setUser(authedUser);
    audioManager.applyUserSettings({
      soundEffects: authedUser.soundEffects,
      bgMusic: authedUser.bgMusic,
      volume: authedUser.volume,
    });
    void api.getTopics().catch(() => {});
    setFreshResult(null);
    setCelebrationState(null);
    setAuthModalOpen(false);
    setAuthPromptNotice('');
    setAuthInitialError('');

    if (pendingRouteAfterAuth) {
      const target = pendingRouteAfterAuth;
      setPendingRouteAfterAuth(null);
      if (target === 'admin' && authedUser.role !== 'admin') {
        navigateTo('home');
      } else {
        navigateTo(target);
      }
    } else {
      navigateTo('home');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // Ignore
    }
    audioManager.resetOnLogout();
    setUser(null);
    setFreshResult(null);
    setCelebrationState(null);
    setShowSoundModal(false);
    navigateTo('home');
  };

  const handleProtectedNav = (next: AppRoute) => {
    if (next === 'home') {
      navigateTo('home');
      return;
    }
    if (next === 'about') {
      navigateTo('home');
      window.setTimeout(() => {
        document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    if (!user) {
      openAuthPrompt(
        'login',
        lang === 'vi'
          ? 'Vui lòng đăng nhập hoặc đăng ký tài khoản để vào học và lưu điểm cá nhân.'
          : 'Please log in or register to access lessons and save your scores.',
        next
      );
      return;
    }
    if (next === 'admin') setAdminInitialTab('analytics');
    navigateTo(next);
  };

  const activeBgClass =
    BG_THEMES.find((t) => t.key === bgTheme)?.pageClass || 'bg-slate-50';

  return (
    <div className={`min-h-screen ${activeBgClass} transition-colors duration-200 flex flex-col`}>
      <Navbar
        user={user}
        lang={lang}
        currentRoute={route}
        onNavigate={handleProtectedNav}
        onToggleLang={() => setLang((prev) => (prev === 'vi' ? 'en' : 'vi'))}
        onOpenAuthModal={() => openAuthPrompt('login')}
        onOpenAudioSettings={() => setShowSoundModal(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {authChecking && route !== 'home' ? (
          <div className="py-16 text-center text-slate-500 text-sm">
            {lang === 'vi' ? 'Đang kiểm tra phiên đăng nhập...' : 'Checking session...'}
          </div>
        ) : null}

        {(route === 'home' || route === 'about' || !user) && (
          <HomePage
            user={user}
            lang={lang}
            siteSettings={siteSettings}
            bgTheme={bgTheme}
            showAboutSection={route === 'about'}
            onChangeBgTheme={handleChangeBgTheme}
            onSiteSettingsUpdated={(next) => setSiteSettings(next)}
            onJoinClick={() => {
              if (!user) {
                openAuthPrompt(
                  'login',
                  lang === 'vi'
                    ? 'Đăng nhập (hoặc tạo tài khoản mới) để bắt đầu Chủ đề 1 và lưu kết quả của bạn!'
                    : 'Sign in (or register) to start Topic 1 and save your progress!',
                  'topics'
                );
              } else {
                navigateTo('topics');
              }
            }}
            onOpenAuth={(tab = 'login') => openAuthPrompt(tab)}
          />
        )}

        {user && route === 'topics' && (
          <TopicsView
            lang={lang}
            topics={topics}
            loading={topicsLoading}
            onSelectTopic={(topicId) => navigateTo('lessons', topicId)}
            onBackHome={() => navigateTo('home')}
          />
        )}

        {user && route === 'games' && (
          <GameCatalogView
            lang={lang}
            onBackHome={() => navigateTo('home')}
            onOpenGame={(gameId) => navigateTo('game-play', gameId)}
            onGoToTopicLessons={(topicId) => navigateTo('lessons', topicId)}
          />
        )}

        {user && route === 'game-play' && (
          selectedGameId === 'number-express-topic-3' ? (
            <NumberExpressGame
              lang={lang}
              studentName={user.fullName}
              studentClass={user.className}
              onBackToCatalog={() => navigateTo('games')}
              onGoToTopicLessons={() => navigateTo('lessons', 'topic-3')}
            />
          ) : selectedGameId === 'roboangle-topic-2' ? (
            <RoboAngleGame
              lang={lang}
              studentName={user.fullName}
              studentClass={user.className}
              onBackToCatalog={() => navigateTo('games')}
              onGoToTopicLessons={() => navigateTo('lessons', 'topic-2')}
            />
          ) : (
            <CityAdventureGame
              lang={lang}
              studentName={user.fullName}
              studentClass={user.className}
              onBackToCatalog={() => navigateTo('games')}
              onGoToTopicLessons={() => navigateTo('lessons', 'topic-1')}
              onBackHome={() => navigateTo('home')}
            />
          )
        )}

        {user && route === 'lessons' && (
          <LessonsView
            lang={lang}
            topic={activeTopic}
            lessons={lessons}
            loading={lessonsLoading}
            onBackTopics={() => navigateTo('topics')}
            onStartLesson={(lessonId) => {
              setQuizSessionKey((k) => k + 1);
              navigateTo('quiz', lessonId);
            }}
          />
        )}

        {user && route === 'quiz' && (
          <QuizWorkspace
            key={`${selectedLessonId}-${quizSessionKey}`}
            lessonId={selectedLessonId}
            lang={lang}
            onExit={() => navigateTo('lessons', selectedTopicId)}
            onSubmitted={(payload) => {
              setFreshResult(payload.result);
              if (payload.justCompletedTopic) {
                setUser((prev) => (prev ? { ...prev, topic1Celebrated: true } : prev));
              }
              setCelebrationState({
                mode: payload.justCompletedTopic ? 'topic' : 'lesson',
                result: payload.result,
                topicSummary: payload.topicSummary,
              });
              navigateTo('result', payload.result.id);
            }}
          />
        )}

        {user && route === 'result' && selectedResultId && (
          <ResultView
            resultId={selectedResultId}
            initialResult={freshResult?.id === selectedResultId ? freshResult : null}
            lang={lang}
            onPracticeAgain={(lessonId) => {
              setQuizSessionKey((k) => k + 1);
              navigateTo('quiz', lessonId);
            }}
            onBackToLessons={(topicId) => navigateTo('lessons', topicId)}
          />
        )}

        {user && route === 'account' && (
          <MyAccountPage
            user={user}
            lang={lang}
            onUserUpdated={(updated) => setUser(updated)}
            onViewResult={(resultId) => {
              setFreshResult(null);
              navigateTo('result', resultId);
            }}
          />
        )}

        {user && route === 'admin' && user.role === 'admin' && (
          <AdminDashboard
            lang={lang}
            siteSettings={siteSettings}
            initialTab={adminInitialTab}
            onSiteSettingsUpdated={(next) => setSiteSettings(next)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white py-5 px-6 text-center text-xs text-slate-500">
        MATHS WORLD – Toán Học Song Ngữ Lớp 4 · Chương trình GDPT 2018
      </footer>

      {authModalOpen && (
        <AuthModal
          lang={lang}
          initialTab={authModalTab}
          promptNotice={authPromptNotice}
          initialError={authInitialError}
          onClose={() => {
            setAuthModalOpen(false);
            setAuthPromptNotice('');
            setAuthInitialError('');
            setPendingRouteAfterAuth(null);
          }}
          onAuthSuccess={(authedUser) => {
            handleAuthSuccess(authedUser);
          }}
        />
      )}

      {user && showSoundModal && (
        <SoundSettingsModal
          user={user}
          lang={lang}
          onClose={() => setShowSoundModal(false)}
          onUserUpdated={(updated) => {
            setUser(updated);
            audioManager.applyUserSettings({
              soundEffects: updated.soundEffects,
              bgMusic: updated.bgMusic,
              volume: updated.volume,
            });
          }}
        />
      )}

      {user && celebrationState && (
        <CelebrationModal
          mode={celebrationState.mode}
          lang={lang}
          result={celebrationState.result}
          topicSummary={celebrationState.topicSummary}
          onReviewAnswers={() => setCelebrationState(null)}
          onPracticeAgain={() => {
            const lessonId = celebrationState.result.lessonId;
            setCelebrationState(null);
            setQuizSessionKey((k) => k + 1);
            navigateTo('quiz', lessonId);
          }}
          onBackToLessons={() => {
            const topicId = celebrationState.result.topicId || 'topic-1';
            setCelebrationState(null);
            navigateTo('lessons', topicId);
          }}
          onBackToHome={() => {
            setCelebrationState(null);
            navigateTo('home');
          }}
        />
      )}
    </div>
  );
}
