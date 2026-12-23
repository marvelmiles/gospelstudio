import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgramSnapshot } from "../types/production";
import {
  OUTPUT_HEARTBEAT_MS,
  openStudioChannel,
  postStudioMessage,
} from "../lib/outputChannel";
import { applyProgramAssets } from "../lib/programAssets";

export interface ProgramFeed {
  program: ProgramSnapshot | null;
  isTesting: boolean;
  hasOperator: boolean;
  /* Asks the Studio to move everything but the backgrounds, in canvas pixels. */
  moveContentBy: (dx: number, dy: number) => void;
}

export const useProgramFeed = (): ProgramFeed => {
  const [program, setProgram] = useState<ProgramSnapshot | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [hasOperator, setHasOperator] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    const channel = openStudioChannel((message) => {
      if (message.type === "program") {
        applyProgramAssets(message.assets);
        setProgram(message.program);
        setHasOperator(true);
        return;
      }
      if (message.type === "test") setIsTesting(message.active);
    });
    channelRef.current = channel;
    postStudioMessage(channel, { type: "hello" });
    const heartbeat = window.setInterval(
      () => postStudioMessage(channel, { type: "alive" }),
      OUTPUT_HEARTBEAT_MS,
    );
    const sayGoodbye = () => postStudioMessage(channel, { type: "bye" });
    window.addEventListener("pagehide", sayGoodbye);
    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", sayGoodbye);
      sayGoodbye();
      channelRef.current = null;
      channel?.close();
    };
  }, []);

  const moveContentBy = useCallback(
    (dx: number, dy: number) =>
      postStudioMessage(channelRef.current, { type: "move", dx, dy }),
    [],
  );

  return { program, isTesting, hasOperator, moveContentBy };
};
