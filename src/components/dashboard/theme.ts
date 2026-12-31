const KEY = "theme";
const NAV_KEY = "nav";
const NAV_CLASS = "nav-collapsed";

/** Runs before first paint so saved choices do not flash. */
export const themeScript = `try{var c=document.documentElement.classList;if(localStorage.getItem("${KEY}")==="dark")c.add("dark");if(localStorage.getItem("${NAV_KEY}")==="collapsed")c.add("${NAV_CLASS}")}catch(e){}`;

function toggle(className: string, key: string, on: string, off: string) {
  const active = document.documentElement.classList.toggle(className);
  try {
    localStorage.setItem(key, active ? on : off);
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}

export const toggleTheme = () => toggle("dark", KEY, "dark", "light");
export const toggleNav = () => toggle(NAV_CLASS, NAV_KEY, "collapsed", "open");

export const isNavCollapsed = () => document.documentElement.classList.contains(NAV_CLASS);

export function onRootClassChange(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}
