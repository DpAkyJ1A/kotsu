import { describe, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';

import { MarkdownLine, MarkdownText } from './markdown-text';

describe('MarkdownText', () => {
  test('draws Markdown as a doc does: paragraphs, lists and marks', async () => {
    await render(
      <MarkdownText
        markdown={'the **kitchen**\n\n- la cocina\n- el horno\n'}
      />,
    );

    await expect
      .element(page.getByText('kitchen'))
      .toHaveProperty('tagName', 'STRONG');
    await expect.element(page.getByRole('list')).toBeVisible();
    expect(page.getByRole('listitem').elements()).toHaveLength(2);
  });

  test('draws a span with colours from the palette in those colours', async () => {
    await render(
      <MarkdownText markdown='<span data-color="green" data-bg="yellow">verde</span>' />,
    );

    await expect
      .element(page.getByText('verde'))
      .toHaveClass('text-ink-green bg-marker-yellow');
  });

  test('draws any other HTML as its text, so nothing in an answer runs or loads', async () => {
    const { container } = await render(
      <MarkdownText
        markdown={
          '<img src="x" onerror="alert(1)"> <script>alert(2)</script> <span data-color="url(x)" style="color: red">plain</span>'
        }
      />,
    );

    expect(
      container.querySelector('img, script, [style], [onerror]'),
    ).toBeNull();
    await expect
      .element(
        page.getByText('<img src="x" onerror="alert(1)">', { exact: false }),
      )
      .toBeVisible();
    await expect
      .element(page.getByText('plain', { exact: false }))
      .not.toHaveAttribute('data-color');
  });

  test('never makes a javascript: address a link', async () => {
    const { container } = await render(
      <MarkdownText markdown="[click](javascript:alert(1))" />,
    );

    expect(container.querySelector('a[href^="javascript"]')).toBeNull();
  });
});

describe('MarkdownLine', () => {
  test('draws one line of Markdown inside its parent, with its marks and colours and no paragraph', async () => {
    const { container } = await render(
      <h2>
        <MarkdownLine
          markdown={'la <span data-color="blue">cocina</span><br>**grande**'}
        />
      </h2>,
    );

    expect(container.querySelector('p')).toBeNull();
    await expect.element(page.getByText('cocina')).toHaveClass('text-ink-blue');
    await expect
      .element(page.getByText('grande'))
      .toHaveProperty('tagName', 'STRONG');
    expect(container.querySelector('h2 br')).not.toBeNull();
  });
});
