import { isMobileShell } from './platform';
import { DesktopStudio } from './shells/desktop/DesktopStudio';
import { MobileStudio } from './shells/mobile/MobileStudio';

/**
 * App shell selector. Platform decides the shell (see docs/mobile-shell-plan.md):
 * the Android app and phone-sized touch browsers get the mobile shell, desktop
 * and wide browsers get the desktop shell. `?ui=mobile` / `?ui=desktop` override
 * for development.
 */
export default function App() {
  return isMobileShell ? <MobileStudio /> : <DesktopStudio />;
}
