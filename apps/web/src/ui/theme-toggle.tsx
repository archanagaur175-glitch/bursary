"use client";

import { useEffect, useState } from "react";

import { applyTheme, isTheme, nextTheme, type Theme } from "../theme/script";

import { Button } from "./button";
import { MoonIcon, SunIcon } from "./icons";

/**
 * The button renders the same markup on the server and on the first client
 * render (`theme === null`), then adopts the attribute the bootstrap wrote, so
 * hydration stays quiet and the label is only promised once it is known.
 */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(isTheme(current) ? current : "light");
  }, []);

  const next = theme ? nextTheme(theme) : "dark";

  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        applyTheme(next, document);
        setTheme(next);
      }}
    >
      <span aria-hidden="true">{theme === "dark" ? <SunIcon /> : <MoonIcon />}</span>
      <span className="hidden sm:inline">Theme</span>
    </Button>
  );
}
