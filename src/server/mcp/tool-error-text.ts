import 'server-only';

import type { AppErrorCode } from '../domain';

const HINTS: Record<AppErrorCode, string> = {
  VALIDATION:
    "Kotsu refused the arguments; check them against the tool's input schema.",
  NOT_FOUND:
    'No such shelf, doc or card for this user; take ids from list_shelves or search.',
  CONFLICT: 'The item changed while this call ran; call the tool again.',
  LIMIT:
    'Over a limit, such as the size of one doc, how deep its Markdown nests or the cards one practice set draws; split or flatten the content, or start another doc.',
  STORAGE_FULL:
    "The user's storage is full; ask them to free some space in Settings → Storage.",
  INTERNAL: "Something went wrong on Kotsu's side; try again later.",
};

export function toolErrorText(code: AppErrorCode) {
  return `${code}: ${HINTS[code]}`;
}
