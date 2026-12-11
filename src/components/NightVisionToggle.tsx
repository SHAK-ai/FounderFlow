"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function NightVisionToggle() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("founderflow-night-vision") === "on";
    setEnabled(saved);
    document.documentElement.dataset.theme = saved ? "night" : "light";
  }, []);

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    window.localStorage.setItem("founderflow-night-vision", next ? "on" : "off");
    document.documentElement.dataset.theme = next ? "night" : "light";
  }

  return (
    <button
      className="btn night-vision-toggle"
      type="button"
      onClick={toggle}
      aria-label={enabled ? "Turn off night vision" : "Turn on night vision"}
      title={enabled ? "Turn off night vision" : "Turn on night vision"}
    >
      {enabled ? <Sun size={15} /> : <Moon size={15} />}
      <span>{enabled ? "Day vision" : "Night vision"}</span>
    </button>
  );
}
