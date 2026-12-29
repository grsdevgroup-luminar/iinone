import { headers } from "next/headers";
import { authPath } from "@iinone/core/routes";

export const PATH_HEADER = "x-iinone-path";

export async function loginPath() {
  return authPath("/login", { next: (await headers()).get(PATH_HEADER) ?? "" });
}
