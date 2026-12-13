/** Countdown pill and adjacent controls for a timed cooking step. */

"use client";

import type { Ref } from "react";
import { mdiClose, mdiPause, mdiPlay, mdiTimerOutline } from "@mdi/js";
import styles from "@/components/styles/step-timer.module.css";

export interface StepTimerInfo {
  status: "idle" | "running" | "paused" | "done";
  remainingSeconds: number;
}

interface StepTimerProps {
  ref: Ref<HTMLDivElement>;
  instruction: string;
  timerInfo: StepTimerInfo;
  onStart: () => void;
  onPause: () => void;
  onCancel: () => void;
}

/** Show minutes and seconds, including short timers. */
export function formatSeconds(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

/** Render a decorative control icon. */
export function TimerIcon({ path = mdiTimerOutline }: { path?: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d={path} />
    </svg>
  );
}

/** Give pause and stop their own targets on touch screens and keyboards. */
export function StepTimer({ ref, instruction, timerInfo, onStart, onPause, onCancel }: StepTimerProps) {
  const { status, remainingSeconds } = timerInfo;
  const running = status === "running";
  const active = running || status === "paused";
  const time = formatSeconds(remainingSeconds);

  return (
    <div ref={ref} className={styles.timer}>
      <button
        type="button"
        className={styles.pill}
        disabled={active}
        data-running={running}
        aria-label={active ? time : `Start timer for ${instruction}, ${time}`}
        onClick={onStart}
      >
        <TimerIcon />
        {status === "done" ? "Done" : time}
      </button>
      {active && (
        <>
          <button type="button" aria-label={`${running ? "Pause" : "Resume"} timer for ${instruction}`} onClick={running ? onPause : onStart}>
            <TimerIcon path={running ? mdiPause : mdiPlay} />
          </button>
          <button type="button" aria-label={`Stop timer for ${instruction}`} onClick={onCancel}>
            <TimerIcon path={mdiClose} />
          </button>
        </>
      )}
    </div>
  );
}
