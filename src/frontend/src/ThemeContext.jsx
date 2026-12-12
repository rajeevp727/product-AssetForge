import { createContext, useContext, useLayoutEffect, useState } from "react";

const ThemeContext = createContext();
const STORAGE_KEY = "theme";

function getInitialTheme() {
    try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved === "light" || saved === "dark") return saved;
    } catch {
        // Privacy settings can disable storage; the toggle still works.
    }

    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState(getInitialTheme);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.classList.remove("light", "dark");
        root.classList.add(theme);
        root.dataset.theme = theme;
        root.style.colorScheme = theme;
        try {
            window.localStorage.setItem(STORAGE_KEY, theme);
        } catch {
            // Keep the current theme applied even when persistence is unavailable.
        }
    }, [theme]);

    const toggleTheme = () => setTheme(current => current === "dark" ? "light" : "dark");

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export const useTheme = () => useContext(ThemeContext);

export function ThemeToggle() {
    const { theme, toggleTheme } = useTheme();
    return (
        <button className="theme-toggle" type="button" onClick={toggleTheme}>
            {theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        </button>
    );
}
