import { startLocalTokenStudio } from '../studioServer';
import { args } from './context';

export function handleStudio() {
  const portArg = args.find((a) => a.startsWith('--port='));
  // Explicit --port wins; otherwise the studio uses the manifest port
  // (falling back to 4000 when no manifest exists yet).
  const port = portArg ? parseInt(portArg.split('=')[1], 10) : undefined;
  const onboarding = args.includes('--onboarding');
  const openBrowser = !args.includes('--no-browser');
  startLocalTokenStudio({ port, cwd: process.cwd(), openBrowser, onboarding });
}
