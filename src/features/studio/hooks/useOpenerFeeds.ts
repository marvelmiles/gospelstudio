import { useEffect, useState } from "react";
import {
  EMPTY_FEEDS,
  readOpenerFeeds,
  type SourceFeeds,
} from "../lib/outputStreams";

const POLL_MS = 400;

export const useOpenerFeeds = (): SourceFeeds => {
  const [feeds, setFeeds] = useState<SourceFeeds>(EMPTY_FEEDS);

  useEffect(() => {
    let seenVersion = -1;
    const pull = () => {
      const read = readOpenerFeeds();
      if (!read || read.version === seenVersion) return;
      seenVersion = read.version;
      setFeeds(read.feeds);
    };
    pull();
    const timer = window.setInterval(pull, POLL_MS);
    return () => window.clearInterval(timer);
  }, []);

  return feeds;
};
