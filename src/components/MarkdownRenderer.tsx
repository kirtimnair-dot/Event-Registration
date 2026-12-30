import { Fragment, type ReactNode } from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function renderInline(text: string): ReactNode[] {
  // Supports **bold**, `code`, and [label](url)
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[#F1F5F9]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-[#0A192F] border border-[#1E3A5F] px-1.5 py-0.5 font-mono text-xs text-[#38BDF8]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      const safeHref = /^https?:\/\//i.test(href) ? href : '#';
      return (
        <a
          key={idx}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#38BDF8] underline hover:text-[#00B5E2]"
        >
          {label}
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  if (!content.trim()) return null;

  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let listItems: { ordered: boolean; text: string }[] = [];

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? 'ol' : 'ul';
    blocks.push(
      <Tag
        key={`${keyPrefix}-list`}
        className={`${
          isOrdered ? 'list-decimal' : 'list-disc'
        } pl-5 space-y-1.5 text-sm sm:text-[15px] text-[#94A3B8] leading-relaxed`}
      >
        {listItems.map((item, i) => (
          <li key={i}>{renderInline(item.text)}</li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(`empty-${index}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`h3-${index}`);
      blocks.push(
        <h3 key={`h3-${index}`} className="text-sm sm:text-base font-semibold text-[#38BDF8] pt-2">
          {renderInline(line.slice(4))}
        </h3>
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(`h2-${index}`);
      blocks.push(
        <h2 key={`h2-${index}`} className="text-base sm:text-lg font-bold text-[#F1F5F9] pt-2">
          {renderInline(line.slice(3))}
        </h2>
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushList(`h1-${index}`);
      blocks.push(
        <h1 key={`h1-${index}`} className="text-lg sm:text-xl font-bold text-[#F1F5F9] pt-2">
          {renderInline(line.slice(2))}
        </h1>
      );
      return;
    }

    const unorderedMatch = line.match(/^[-*]\s+(.+)$/);
    if (unorderedMatch) {
      if (listItems.length > 0 && listItems[0].ordered) {
        flushList(`ul-switch-${index}`);
      }
      listItems.push({ ordered: false, text: unorderedMatch[1] });
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) {
        flushList(`ol-switch-${index}`);
      }
      listItems.push({ ordered: true, text: orderedMatch[1] });
      return;
    }

    flushList(`p-${index}`);
    blocks.push(
      <p key={`p-${index}`} className="text-sm sm:text-[15px] text-[#94A3B8] leading-relaxed">
        {renderInline(line)}
      </p>
    );
  });

  flushList('end');

  return <div className={`space-y-2.5 ${className}`}>{blocks}</div>;
}
