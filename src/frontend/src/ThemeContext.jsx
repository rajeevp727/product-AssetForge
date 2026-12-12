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

export function ThemeToggle({ iconOnly = false } = {}) {
    const { theme, toggleTheme } = useTheme();
    const target = theme === "dark" ? "light" : "dark";
    const label = `Switch to ${target} theme`;
    return (
        <button className={`theme-toggle${iconOnly ? " theme-toggle-icon" : ""}`}
            type="button" onClick={toggleTheme} aria-label={label} title={iconOnly ? label : undefined}>
            {iconOnly ? (
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"
                    fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    {target === "light" ? (
                        <>
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
                        </>
                    ) : (
                        <path d="M20.7 15.2A8.8 8.8 0 0 1 8.8 3.3 9 9 0 1 0 20.7 15.2Z" />
                    )}
                </svg>
            ) : label}
        </button>
    );
}
