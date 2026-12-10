import {
  ACTIVITY_PATH,
  type ActivityReport,
} from "@/contracts/activityContract";
import { callAccountApiWithoutContent } from "../account/api/authorizedApi";

export const sendActivityReport = (
  report: ActivityReport,
  keepalive: boolean,
): Promise<void> =>
  callAccountApiWithoutContent({
    path: ACTIVITY_PATH,
    method: "POST",
    body: report,
    keepalive,
  });
