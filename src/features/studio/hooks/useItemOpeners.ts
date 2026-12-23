import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import routes from "../../../routes";
import type { ItemOpeners } from "../lib/itemEditing";
import { openItemPip } from "../pip/pipStore";
import { showItemSlides, startTextEdit } from "../store/editorStore";

export const useItemOpeners = (): ItemOpeners => {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      openEditor: (layerId: string) => navigate(routes.studioItem(layerId)),
      openPip: openItemPip,
      openSlides: showItemSlides,
      editText: startTextEdit,
    }),
    [navigate],
  );
};
