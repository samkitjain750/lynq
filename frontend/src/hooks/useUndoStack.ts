import { useCallback, useRef, useState } from "react";

export function useUndoStack<T>(initial: T, maxSize = 40) {
  const [current, setCurrent] = useState(initial);
  const [undoDepth, setUndoDepth] = useState(0);
  const past = useRef<T[]>([]);
  const skipReset = useRef(false);

  const reset = useCallback((value: T) => {
    if (skipReset.current) {
      skipReset.current = false;
      return;
    }
    past.current = [];
    setUndoDepth(0);
    setCurrent(value);
  }, []);

  const push = useCallback(
    (next: T | ((prev: T) => T)) => {
      setCurrent((prev) => {
        const value = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        past.current = [...past.current.slice(-(maxSize - 1)), prev];
        setUndoDepth(past.current.length);
        return value;
      });
    },
    [maxSize],
  );

  const undo = useCallback(() => {
    if (past.current.length === 0) return false;
    const prev = past.current[past.current.length - 1]!;
    past.current = past.current.slice(0, -1);
    setUndoDepth(past.current.length);
    setCurrent(() => {
      skipReset.current = true;
      return prev;
    });
    return true;
  }, []);

  return { current, push, undo, canUndo: undoDepth > 0, reset };
}
