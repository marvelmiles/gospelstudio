import { useMemo } from "react";
import type { Background, ImageSettings, VideoSettings } from "../../types";
import {
  backgroundImageSettings,
  backgroundVideoSettings,
  findBackgroundClip,
  isImageBackground,
  isVideoBackground,
  withoutEmptyBars,
} from "../../lib/media";
import { useBlobUrl, useThumbUrl } from "../../lib/blobUrls";
import { cn } from "../../lib/utils";
import { useStore } from "../../store/useStore";
import { ImageLayer } from "./ImageLayer";
import { VideoThumb } from "./VideoThumb";
import { BackgroundVideoLayer } from "./BackgroundVideoLayer";

const backgroundCss = (background?: Background): string | undefined => {
  if (!background) return undefined;
  if (background.type === "solid") return background.color || "#111";
  return background.css || "#111";
};

type SurfaceVariant = "full" | "thumb";

interface BackgroundSurfaceProps {
  background?: Background;
  settings?: ImageSettings | null;
  videoSettings?: VideoSettings | null;
  variant?: SurfaceVariant;
  coversFrame?: boolean;
  className?: string;
}

export const BackgroundSurface = ({
  background,
  settings,
  videoSettings,
  variant = "full",
  coversFrame = false,
  className,
}: BackgroundSurfaceProps) => {
  if (isVideoBackground(background))
    return (
      <VideoBackgroundSurface
        mediaId={background?.mediaId ?? ""}
        settings={videoSettings}
        variant={variant}
        coversFrame={coversFrame}
        className={className}
      />
    );
  if (isImageBackground(background))
    return (
      <ImageBackgroundSurface
        background={background}
        settings={settings}
        variant={variant}
        coversFrame={coversFrame}
        className={className}
      />
    );
  return (
    <div
      style={{ background: backgroundCss(background) }}
      className={cn("absolute inset-0 bg-thumbnail", className)}
    />
  );
};

const ImageBackgroundSurface = ({
  background,
  settings,
  variant,
  coversFrame,
  className,
}: Required<Pick<BackgroundSurfaceProps, "variant" | "coversFrame">> &
  Omit<BackgroundSurfaceProps, "variant" | "coversFrame">) => {
  const blobId = background?.blobId;
  const thumbUrl = useThumbUrl(variant === "thumb" ? blobId : null);
  const fullUrl = useBlobUrl(variant === "full" ? blobId : null);
  const fileSrc =
    variant === "thumb"
      ? (background?.thumbSrc ?? background?.src)
      : background?.src;
  const src = blobId
    ? variant === "thumb"
      ? thumbUrl
      : fullUrl
    : fileSrc || null;
  const look = settings ?? backgroundImageSettings(background);

  return (
    <ImageLayer
      src={src}
      alt={background?.name || ""}
      settings={coversFrame ? withoutEmptyBars(look) : look}
      className={cn("bg-thumbnail", className)}
    />
  );
};

const VideoBackgroundSurface = ({
  mediaId,
  settings,
  variant,
  coversFrame,
  className,
}: {
  mediaId: string;
  settings?: VideoSettings | null;
  variant: SurfaceVariant;
  coversFrame: boolean;
  className?: string;
}) => {
  const item = useStore((s) => findBackgroundClip(s, mediaId));
  const look = useMemo(() => {
    const chosen = settings ?? backgroundVideoSettings(item);
    return coversFrame ? withoutEmptyBars(chosen) : chosen;
  }, [settings, item, coversFrame]);
  const surfaceClassName = cn("absolute inset-0 bg-thumbnail", className);

  if (!item) return <div className={surfaceClassName} />;
  if (variant === "full")
    return (
      <BackgroundVideoLayer
        item={item}
        settings={look}
        className={cn("bg-thumbnail", className)}
      />
    );
  return (
    <div className={surfaceClassName}>
      <VideoThumb item={item} applySettings />
    </div>
  );
};
