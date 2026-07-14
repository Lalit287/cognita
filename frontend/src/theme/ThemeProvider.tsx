import React, { createContext, useContext } from "react";

type Theme = "light";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<React.PropsWithChildren> = ({
  children
}) => {
  // Always light — remove any stale "dark" class from a previous session
  React.useEffect(() => {
    document.documentElement.classList.remove("dark");
    window.localStorage.removeItem("cognita-theme");
  }, []);

  const toggleTheme = () => {
    // no-op: dark mode is disabled
  };

  return (
    <ThemeContext.Provider value={{ theme: "light", toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
};
