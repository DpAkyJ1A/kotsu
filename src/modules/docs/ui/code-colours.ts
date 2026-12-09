import { cn } from 'cn';

export const CODE_COLOURS_CLASS_NAME = cn(
  '[&_:is(.hljs-keyword,.hljs-selector-tag,.hljs-name,.hljs-doctag,.hljs-template-tag)]:text-violet-foreground',
  '[&_:is(.hljs-title,.hljs-attr,.hljs-attribute,.hljs-built_in,.hljs-section,.hljs-selector-id,.hljs-selector-class)]:text-blue-foreground',
  '[&_:is(.hljs-string,.hljs-regexp,.hljs-addition,.hljs-code)]:text-green-foreground',
  '[&_:is(.hljs-number,.hljs-literal,.hljs-type,.hljs-symbol,.hljs-bullet,.hljs-variable,.hljs-template-variable,.hljs-link,.hljs-selector-pseudo)]:text-amber-foreground',
  '[&_:is(.hljs-comment,.hljs-quote)]:italic [&_:is(.hljs-comment,.hljs-quote,.hljs-meta)]:text-muted-foreground',
  '[&_.hljs-deletion]:text-red-foreground [&_.hljs-emphasis]:italic [&_.hljs-strong]:font-bold',
);
