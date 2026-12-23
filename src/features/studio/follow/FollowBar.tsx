import { useEffect } from "react";
import { usePreviewScene } from "../store/productionStore";
import { endFollowSearch } from "./followStore";
import { ManuscriptFollow } from "./ManuscriptFollow";
import { PassageFollow } from "./PassageFollow";
import { useFollowTargets } from "./useFollowTargets";

/* Finds and follows what the preacher is reading, for whichever passage or manuscript the scene shows. */
export const FollowBar = ({ className }: { className?: string }) => {
  const { targets, active } = useFollowTargets(usePreviewScene());
  useEffect(() => endFollowSearch, []);
  if (!active) return null;

  const { layer } = active;
  const frame = { targets, active, className };
  return layer.type === "bible" ? (
    <PassageFollow key={layer.id} layer={layer} {...frame} />
  ) : (
    <ManuscriptFollow key={layer.id} layer={layer} {...frame} />
  );
};
