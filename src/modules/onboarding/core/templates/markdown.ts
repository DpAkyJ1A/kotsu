export function card(question: string, answer: string) {
  return `<details>\n<summary>${question}</summary>\n\n${answer}\n\n</details>`;
}

export function doc(...blocks: readonly string[]) {
  return `${blocks.join('\n\n')}\n`;
}
