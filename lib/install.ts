// Whether this phone still needs the Home Screen app. Only for use in the browser.
export type InstallPrompt = Event & { prompt: () => Promise<void> };
declare global {
  interface Window {
    sunsetInstall?: InstallPrompt | null;
  }
}

export const inApp = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
export const isPhone = () => /iPhone|iPad|iPod|Android/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/** Android offers its install button once, early, on whichever page opened first. Runs before anything else so it's never missed. */
export const CATCH_PROMPT = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.sunsetInstall=e;dispatchEvent(new Event("can-install"))});addEventListener("appinstalled",function(){window.sunsetInstall=null})`;
