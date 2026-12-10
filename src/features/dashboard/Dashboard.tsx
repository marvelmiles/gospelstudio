import { Link } from "react-router-dom";
import { Clapperboard, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "../../hooks/usePageMeta";
import routes from "../../routes";
import { pageClassName } from "@/components/shared/PageHeader";
import { useDashboardData } from "./useDashboardData";
import { GreetingHeader } from "./components/GreetingHeader";
import { OverviewGrid } from "./components/OverviewGrid";
import { StorageCard } from "./components/StorageCard";
import { RecentActivities } from "./components/RecentActivities";
import { ManuscriptsByCategory } from "./components/ManuscriptsByCategory";
import { MostUsedArtifacts } from "./components/MostUsedArtifacts";

export const Dashboard = () => {
  usePageMeta("home");
  const {
    greeting,
    counts,
    manuscriptsByCollection,
    largestCollectionCount,
    mostUsed,
    activities,
    storage,
  } = useDashboardData();

  const showStorage =
    storage && (storage.level !== "ok" || storage.backend !== "indexeddb");

  return (
    <div className={pageClassName}>
      <GreetingHeader
        label={greeting.label}
        heading={greeting.heading}
        tag={greeting.tag}
        actions={
          <>
            <Button variant="secondary" asChild>
              <Link to={routes.studio()}>
                <Clapperboard />
                Studio
              </Link>
            </Button>
            <Button asChild>
              <Link to={routes.newManuscript()}>
                <Plus />
                New manuscript
              </Link>
            </Button>
          </>
        }
      />

      <OverviewGrid counts={counts} />

      {showStorage && <StorageCard storage={storage} />}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4">
        <RecentActivities activities={activities} />

        <div className="grid min-w-0 gap-4">
          <ManuscriptsByCategory
            data={manuscriptsByCollection}
            largest={largestCollectionCount}
          />
          <MostUsedArtifacts mostUsed={mostUsed} />
        </div>
      </div>
    </div>
  );
};
