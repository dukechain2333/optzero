import katex from "katex";

export function Equation({ math, block = true, className = "formula-block" }) {
  const html = katex.renderToString(math, {
    throwOnError: false,
    displayMode: block
  });

  if (block) {
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
  }

  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}
