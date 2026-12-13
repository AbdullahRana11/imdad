import { m } from 'framer-motion';
import { lazy, Suspense, useEffect, type ComponentType, type LazyExoticComponent } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Skeleton } from '../components/ui';
import { Shell } from './Shell';

const OperationsPage = lazy(() => import('../features/operations/OperationsPage'));
const PolicyPage = lazy(() => import('../features/policy/PolicyPage'));
const AuditPage = lazy(() => import('../features/audit/AuditPage'));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage'));
const HelpPage = lazy(() => import('../features/help/HelpPage'));
const PrivacyPage = lazy(() => import('../features/legal/PrivacyPage'));
const TermsPage = lazy(() => import('../features/legal/TermsPage'));
const StyleguidePage = lazy(() => import('../features/styleguide/StyleguidePage'));
const NotFoundPage = lazy(() => import('../features/notfound/NotFoundPage'));

interface RouteMeta {
  path: string;
  title: string;
  description: string;
  showControlBar: boolean;
  showBreadcrumbs: boolean;
  Component: LazyExoticComponent<ComponentType>;
}

const APP_ROUTES: ReadonlyArray<RouteMeta> = [
  {
    path: '/operations',
    title: 'Operations',
    description:
      'Imdad SE314 offline, rule-based emergency dispatch support simulation with live Rawalpindi-Islamabad map and operator story.',
    showControlBar: true,
    showBreadcrumbs: false,
    Component: OperationsPage,
  },
  {
    path: '/policy',
    title: 'Rulebook editor',
    description: 'Edit and check the rules that guide how Imdad reads reports and suggests simulated units.',
    showControlBar: false,
    showBreadcrumbs: false,
    Component: PolicyPage,
  },
  {
    path: '/audit',
    title: 'Audit trace',
    description: 'Plain-language timeline of every report, rule check, and decision in this simulation run.',
    showControlBar: true,
    showBreadcrumbs: true,
    Component: AuditPage,
  },
  {
    path: '/fleet',
    title: 'Operations',
    description: 'Imdad SE314 simulated units and operations console.',
    showControlBar: true,
    showBreadcrumbs: false,
    Component: OperationsPage,
  },
  {
    path: '/settings',
    title: 'Settings',
    description: 'Language, Plain or Engineer view, light or night theme, motion, and clock settings.',
    showControlBar: false,
    showBreadcrumbs: true,
    Component: SettingsPage,
  },
  {
    path: '/help',
    title: 'Help & Guide',
    description: 'Plain-language guide explaining what Imdad is, how suggestions work, and a full glossary.',
    showControlBar: false,
    showBreadcrumbs: true,
    Component: HelpPage,
  },
  {
    path: '/privacy',
    title: 'Privacy Notice',
    description: 'Offline simulation privacy statement for the Imdad SE314 coursework application.',
    showControlBar: false,
    showBreadcrumbs: true,
    Component: PrivacyPage,
  },
  {
    path: '/terms',
    title: 'Terms of Use',
    description: 'Educational simulation terms of use for Imdad SE314.',
    showControlBar: false,
    showBreadcrumbs: true,
    Component: TermsPage,
  },
  {
    path: '/styleguide',
    title: 'Styleguide',
    description: 'Margalla Morning design tokens, urgency labels, inline help, and component states.',
    showControlBar: false,
    showBreadcrumbs: true,
    Component: StyleguidePage,
  },
];

function RouteSkeleton() {
  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton width="32%" height={28} />
      <Skeleton width="85%" height={18} />
      <Skeleton width="68%" height={18} />
    </div>
  );
}

export function AppRoutes() {
  const location = useLocation();
  const activeMeta = APP_ROUTES.find((r) => r.path === location.pathname) ?? {
    path: '/404',
    title: location.pathname === '/' ? 'Operations' : 'Page Not Found',
    description: 'Imdad SE314 offline emergency dispatch support simulation.',
    showControlBar: false,
    showBreadcrumbs: location.pathname !== '/',
    Component: NotFoundPage,
  };

  useEffect(() => {
    document.title = `${activeMeta.title} - Imdad Dispatch Support Simulation`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', activeMeta.description);
    }
  }, [activeMeta.title, activeMeta.description]);

  const fullBleed =
    activeMeta.path === '/operations' ||
    activeMeta.path === '/fleet' ||
    activeMeta.path === '/policy';

  return (
    <Shell
      pageTitle={activeMeta.title}
      showControlBar={activeMeta.showControlBar}
      showBreadcrumbs={activeMeta.showBreadcrumbs}
      fullBleed={fullBleed}
    >
      <Suspense fallback={<RouteSkeleton />}>
        <m.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes>
            <Route path="/" element={<Navigate to="/operations" replace />} />
            <Route path="/index.html" element={<Navigate to="/operations" replace />} />
            {APP_ROUTES.map((r) => (
              <Route key={r.path} path={r.path} element={<r.Component />} />
            ))}
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </m.div>
      </Suspense>
    </Shell>
  );
}
