import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import CodeBlock from "./CodeBlock.jsx";

const highlightLanguages = {
  bash,
  sh: bash,
  css,
  javascript,
  js: javascript,
  jsx: javascript,
  json,
  python,
  py: python,
  sql,
  typescript,
  ts: typescript,
  tsx: typescript,
  html: xml,
  xml,
};

export default function MarkdownResponse({ content }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[[rehypeHighlight, { languages: highlightLanguages }]]}
      components={{
        pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
        code: ({ className, children, ...props }) => (
          <code className={className} {...props}>{children}</code>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
