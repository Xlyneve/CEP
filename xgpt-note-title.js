// Shared entry point for ChatGPTx and search-card first-line titles.
export function decorateXgptNoteTitle(root) {
  const title = window.decorateCepChatNoteTitle?.(root);
  if (title && document.documentElement.dataset.xlyneveColorTheme === 'vintage-pastel') {
    // Normalize the rendered title only; the saved rich-text note is untouched.
    for (const element of [title, ...title.querySelectorAll('*')]) {
      for (const property of ['color','-webkit-text-fill-color','background','background-color','background-image','text-shadow','box-shadow']) {
        element.style.removeProperty(property);
      }
      if (element.tagName === 'FONT') element.removeAttribute('color');
    }
  }
  return title;
}
