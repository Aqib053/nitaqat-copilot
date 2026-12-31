const KEY = "theme";

/** Runs before first paint so a saved choice does not flash. */
export const themeScript = `try{if(localStorage.getItem("${KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

export function toggleTheme() {
  const dark = document.documentElement.classList.toggle("dark");
  try {
    localStorage.setItem(KEY, dark ? "dark" : "light");
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}
