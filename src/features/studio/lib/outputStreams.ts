export type SourceStreams = Readonly<Record<string, MediaStream | null>>;

type SourceViewAspects = Readonly<Record<string, number | null>>;

export interface SourceFeeds {
  streams: SourceStreams;
  viewAspects: SourceViewAspects;
}

interface StudioStreamBridge {
  version: number;
  getStreams: () => SourceStreams;
  /* Missing when the Studio window still runs an older version of the app. */
  getViewAspects?: () => SourceViewAspects;
}

declare global {
  interface Window {
    __gsStudioStreams?: StudioStreamBridge;
  }
}

export const EMPTY_FEEDS: SourceFeeds = { streams: {}, viewAspects: {} };

let published: SourceFeeds = EMPTY_FEEDS;
let version = 0;

/* Camera streams cannot travel over BroadcastChannel, so the projector window reads them from this window through window.opener. */
export const publishFeeds = (feeds: SourceFeeds): void => {
  published = feeds;
  version += 1;
  window.__gsStudioStreams = {
    version,
    getStreams: () => published.streams,
    getViewAspects: () => published.viewAspects,
  };
};

export interface OpenerFeeds {
  version: number;
  feeds: SourceFeeds;
}

export const readOpenerFeeds = (): OpenerFeeds | null => {
  try {
    const bridge = (window.opener as Window | null)?.__gsStudioStreams;
    if (!bridge) return null;
    return {
      version: bridge.version,
      feeds: {
        streams: bridge.getStreams(),
        viewAspects: bridge.getViewAspects?.() ?? {},
      },
    };
  } catch {
    return null;
  }
};
