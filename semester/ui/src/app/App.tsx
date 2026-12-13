import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from '../components/ui/Toast';
import { SettingsProvider } from '../lib/settingsStore';
import { SimProvider } from '../lib/simStore';
import { AppRoutes } from './routes';

export function App() {
  return (
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <LazyMotion features={domAnimation} strict>
          <SettingsProvider>
            <ToastProvider>
              <SimProvider>
                <AppRoutes />
              </SimProvider>
            </ToastProvider>
          </SettingsProvider>
        </LazyMotion>
      </MotionConfig>
    </BrowserRouter>
  );
}
