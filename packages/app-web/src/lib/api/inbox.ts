import { request } from "./http";
import { API_ROUTES } from "./routes";
import { inboxSchema } from "@/lib/contracts/inbox.schemas";

export function getInbox() {
  return request(API_ROUTES.inbox, inboxSchema);
}
