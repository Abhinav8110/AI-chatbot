import { useState } from "react";
import Icon from "./Icon.jsx";

function readCode(children) {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(readCode).join("");
  if (children?.props?.children) return readCode(children.props.children);
  return "";
}

export default function CodeBlock({ children }) {
  const [copyStatus, setCopyStatus] = useState("");
  const code = readCode(children);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus("Copied");
      window.setTimeout(() => setCopyStatus(""), 1500);
    } catch (error) {
      console.error("Could not copy code block.", error);
      setCopyStatus("Copy failed");
      window.setTimeout(() => setCopyStatus(""), 2500);
    }
  };

  return (
    <div className="code-card">
      <div className="code-card-header">
        <span><i /> Code</span>
        <button className="code-copy" onClick={copy} aria-label="Copy code" title={copyStatus === "Copy failed" ? "Clipboard access was denied" : undefined}>
          <Icon name="copy" size={14} />{copyStatus || "Copy"}
        </button>
      </div>
      <pre>{children}</pre>
    </div>
  );
}
