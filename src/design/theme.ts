export type Theme = "light" | "dark";
export const THEME_KEY = "ru-theme";

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme:
 * the visitor's saved choice wins, otherwise their system setting.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}})()`;
