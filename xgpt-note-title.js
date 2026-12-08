// Shared entry point for ChatGPTx and search-card first-line titles.
export function decorateXgptNoteTitle(root) {
  return window.decorateCepChatNoteTitle?.(root);
}
