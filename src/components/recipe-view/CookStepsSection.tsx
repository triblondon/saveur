/** Preparation and cooking instructions with independent timers and off-screen shortcuts. */

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { StepTimer, TimerIcon, formatSeconds, type StepTimerInfo } from "@/components/StepTimer";
import type { Recipe } from "@/lib/types";
import { getIngredientPattern, StepText } from "./StepText";
import styles from "@/components/styles/recipe-view.module.css";

type Timer = { endAt: number } | { paused: number };
type MethodProps = Pick<Recipe, "ingredients" | "prepTasks" | "cookSteps"> & { query: string };

/** Use a deadline so the clock catches up after the device sleeps. */
function getTimerInfo(timer: Timer | undefined, duration: number, now: number): StepTimerInfo {
  if (!timer) return { status: "idle", remainingSeconds: duration };
  if ("paused" in timer) return { status: "paused", remainingSeconds: timer.paused };
  const remainingSeconds = Math.max(0, Math.ceil((timer.endAt - now) / 1000));
  return { status: remainingSeconds ? "running" : "done", remainingSeconds };
}

/** Keep timers mounted across tab switches and searches. */
export function CookStepsSection({ ingredients, prepTasks, cookSteps, query }: MethodProps) {
  const [isCooking, setCooking] = useState(!prepTasks.length);
  const [timers, setTimers] = useState<Record<number, Timer>>({});
  const [now, setNow] = useState(0);
  const [target, setTarget] = useState<number | null>(null);
  const method = useRef<HTMLElement>(null);
  const controls = useRef<(HTMLDivElement | null)[]>([]);
  const [edges, setEdges] = useState<{ top: number[]; bottom: number[]; offset: number }>({
    top: [], bottom: [], offset: 0
  });
  const pattern = useMemo(() => getIngredientPattern({ ingredients, prepTasks, cookSteps }), [ingredients, prepTasks, cookSteps]);
  const timerInfo = cookSteps.map((step, i) => getTimerInfo(timers[i], step.timerSeconds ?? 0, now));
  const hasRunningTimer = timerInfo.some(info => info.status === "running");

  useEffect(() => {
    if (!hasRunningTimer) return;
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [hasRunningTimer]);

  useEffect(() => {
    if (!hasRunningTimer) return;
    const header = document.getElementById("site-header");

    // Measure the timer row against the sticky navigation, including mobile search.
    function measure() {
      const offset = header?.getBoundingClientRect().bottom ?? 0;
      const top: number[] = [];
      const bottom: number[] = [];
      controls.current.forEach((element, i) => {
        const timer = timers[i];
        if (!element || !timer || !("endAt" in timer)) return;
        const rect = element.getBoundingClientRect();
        if (!rect.height || rect.bottom > window.innerHeight) bottom.push(i);
        else if (rect.top < offset) top.unshift(i);
      });
      setEdges(previous => previous.offset === offset && previous.top.join() === top.join() &&
        previous.bottom.join() === bottom.join() ? previous : { top, bottom, offset });
    }

    const observer = new ResizeObserver(measure);
    if (method.current) observer.observe(method.current);
    if (header) observer.observe(header);
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [hasRunningTimer, timers, isCooking, query, cookSteps]);

  // Wait for tab and search changes to reveal the target before scrolling.
  useEffect(() => {
    if (target === null || query || !isCooking) return;
    controls.current[target]?.scrollIntoView({ block: "center" });
    setTarget(null);
  }, [target, query, isCooking]);

  /** Return to the running timer from its shortcut. */
  function revealStep(index: number) {
    setCooking(true);
    if (query) {
      const url = new URL(window.location.href);
      url.searchParams.delete("find");
      window.history.replaceState(null, "", url);
    }
    setTarget(index);
  }

  /** Show only running countdowns whose own controls are out of view. */
  function shortcuts(indices: number[]) {
    return indices.map(index => {
      const info = timerInfo[index];
      if (info?.status !== "running") return null;
      return (
        <button key={index} className={styles.stickyTimerButton} onClick={() => revealStep(index)}>
          <TimerIcon />
          {cookSteps[index].instruction}
          <span>{formatSeconds(info.remainingSeconds)}</span>
        </button>
      );
    });
  }

  /** Start and display the full duration against the same clock reading. */
  function startTimer(index: number, duration: number) {
    const start = Date.now();
    const timer = timers[index];
    const seconds = timer && "paused" in timer ? timer.paused : duration;
    setNow(start);
    setTimers({ ...timers, [index]: { endAt: start + seconds * 1000 } });
  }

  /** Remove the deadline so the next start uses the original duration. */
  function stopTimer(index: number) {
    const next = { ...timers };
    delete next[index];
    setTimers(next);
  }

  const phases = [
    { label: "Prep", steps: prepTasks, cooking: false },
    { label: "Cook", steps: cookSteps, cooking: true }
  ].filter(phase => phase.steps.length);
  const count = isCooking ? cookSteps.length : prepTasks.length;
  if (!phases.length) return null;

  return (
    <section className={styles.method} ref={method}>
      <div className={styles.ingredientsHeader}>
        <div className={styles.tabs}>
          {phases.map(phase => (
            <button key={phase.label} aria-pressed={Boolean(query) || phase.cooking === isCooking}
              disabled={Boolean(query)} onClick={() => setCooking(phase.cooking)}>
              {phase.label}
            </button>
          ))}
        </div>
        <span className="eyebrow">{query ? "Matches" : `${count} ${count === 1 ? "step" : "steps"}`}</span>
      </div>
      {phases.map(({ label, steps, cooking }) => (
        <ol key={label} aria-label={label} className={styles.steps} hidden={!query && cooking !== isCooking}>
          {steps.map((step, index) => {
            const title = "instruction" in step ? step.instruction : step.preparationName;
            const duration = "timerSeconds" in step ? step.timerSeconds : null;
            const matches = [title, step.detail].some(text => text?.toLowerCase().includes(query));
            return (
              <li key={index} hidden={!matches}>
                <span className={styles.number} aria-hidden="true">{index + 1}</span>
                <div>
                  <div className={styles.stepHeading}>
                    <h4><StepText text={title} pattern={pattern} title /></h4>
                    {duration ? (
                      <StepTimer
                        ref={node => { controls.current[index] = node; }}
                        instruction={title}
                        timerInfo={timerInfo[index]}
                        onStart={() => startTimer(index, duration)}
                        onPause={() => setTimers({ ...timers, [index]: { paused: timerInfo[index].remainingSeconds } })}
                        onCancel={() => stopTimer(index)}
                      />
                    ) : null}
                  </div>
                  {step.detail && <div className={styles.stepDetail}><StepText text={step.detail} pattern={pattern} /></div>}
                </div>
              </li>
            );
          })}
        </ol>
      ))}
      {query && <p className={styles.noMatches}>No matching steps.</p>}
      {!query && phases.length > 1 && (
        <button className={styles.next} onClick={() => {
          setCooking(!isCooking);
          method.current?.scrollIntoView({ block: "start" });
        }}>
          {isCooking ? "← Back to prep" : "Start cooking →"}
        </button>
      )}
      {hasRunningTimer && (
        <>
          <div className={styles.dock} style={{ top: edges.offset + 8 }}>{shortcuts(edges.top)}</div>
          <div className={styles.dock} style={{ bottom: 10 }}>{shortcuts(edges.bottom)}</div>
        </>
      )}
    </section>
  );
}
