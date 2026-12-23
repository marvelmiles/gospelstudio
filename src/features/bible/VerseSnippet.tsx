import escapeStringRegexp from "escape-string-regexp";
import { cn } from "../../lib/utils";

const SNIPPET_LENGTH = 180;

const snippetAroundFirstMatch = (
  text: string,
  term: string,
  span = SNIPPET_LENGTH,
): string => {
  if (text.length <= span) return text;
  const firstWord = term.split(/\s+/).filter(Boolean)[0] || "";
  const at = firstWord
    ? text.toLowerCase().indexOf(firstWord.toLowerCase())
    : -1;
  if (at <= span / 2) return `${text.slice(0, span)}…`;
  const start = Math.max(0, at - Math.floor(span / 2));
  const end = Math.min(text.length, start + span);
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
};

export const VerseSnippet = ({
  text,
  term,
  matchClassName = "text-primary",
}: {
  text: string;
  term: string;
  matchClassName?: string;
}) => {
  const snippet = snippetAroundFirstMatch(text, term);
  const words = term
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => escapeStringRegexp(word));
  if (words.length === 0) return <>{snippet}</>;

  const splitter = new RegExp(`(${words.join("|")})`, "gi");
  const isMatch = new RegExp(`^(?:${words.join("|")})$`, "i");
  return (
    <>
      {snippet.split(splitter).map((part, index) =>
        isMatch.test(part) ? (
          <span key={index} className={cn("font-bold", matchClassName)}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
};
