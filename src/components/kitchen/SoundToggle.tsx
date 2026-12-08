"use client";

import { Bell, BellOff } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SoundToggleProps {
  muted: boolean;
  onToggle: () => void;
}

/** Browsers block autoplay until the first interaction, so the kitchen can mute the new-ticket ding here. */
export function SoundToggle({ muted, onToggle }: SoundToggleProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={onToggle}
      aria-label={muted ? "Unmute kitchen alerts" : "Mute kitchen alerts"}
      aria-pressed={muted}
      title={muted ? "Unmute sound" : "Mute sound"}
      className="h-11 w-11 rounded-xl border-border bg-card"
    >
      {muted ? (
        <BellOff className="h-5 w-5" aria-hidden="true" />
      ) : (
        <Bell className="h-5 w-5" aria-hidden="true" />
      )}
    </Button>
  );
}
