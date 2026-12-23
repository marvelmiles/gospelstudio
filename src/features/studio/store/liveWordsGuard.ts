import { useStore } from "../../../store/useStore";
import { holdLibraryWords } from "../lib/liveWords";
import { editProduction } from "./productionStore";

let isGuarding = false;

/* Runs for as long as the app is open, so a passage or manuscript changed on any page leaves the live screen as it was. */
export const guardLiveWords = (): void => {
  if (isGuarding) return;
  isGuarding = true;
  useStore.subscribe((library, previous) => {
    if (
      library.manuscripts === previous.manuscripts &&
      library.scriptures === previous.scriptures
    )
      return;
    editProduction(
      (production) => {
        const { program } = production;
        if (!program) return production;
        const layers = holdLibraryWords(program.layers, previous, library);
        return layers === program.layers
          ? production
          : { ...production, program: { ...program, layers } };
      },
      { record: false },
    );
  });
};
