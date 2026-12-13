/** Ingredient highlighting for plain step titles and Markdown instructions. */

import { Children, memo, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import type { Recipe } from "@/lib/types";

/** Include prepared ingredients and short names used in headings. */
export function getIngredientPattern({ ingredients, prepTasks, cookSteps }: Pick<Recipe, "ingredients" | "prepTasks" | "cookSteps">) {
  const names = [
    ...ingredients.map(item => item.name),
    ...prepTasks.map(task => task.preparationName),
    ...[...prepTasks, ...cookSteps].flatMap(step => step.sourceIngredients)
  ];
  const terms = new Set(names.filter(Boolean));
  const titleWords = new Set(cookSteps.flatMap(step => step.instruction.toLowerCase().match(/\p{L}+/gu) ?? []));

  // A heading can shorten a longer ingredient name to its leading noun.
  for (const { name } of ingredients) {
    const firstWord = name.split(/\s+/)[0];
    if (firstWord.length >= 3 && titleWords.has(firstWord.toLowerCase())) terms.add(firstWord);
  }
  for (const name of names) {
    const lastWord = name.split(/\s+/).pop();
    if (lastWord && lastWord.length >= 3) terms.add(lastWord);
  }
  const alternatives = [...terms].sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return alternatives.length
    ? new RegExp(`(?<![\\p{L}\\p{N}])(${alternatives.join("|")})(?![\\p{L}\\p{N}])`, "giu")
    : null;
}

/** Match rendered text so links, formatting and ingredient quantities stay intact. */
export const StepText = memo(function StepText({ text, pattern, title = false }: {
  text: string;
  pattern: RegExp | null;
  title?: boolean;
}) {
  /** Leave existing Markdown elements to their own renderers. */
  function highlight(children: ReactNode) {
    return Children.map(children, child => {
      if (!pattern || typeof child !== "string") return child;
      return child.split(pattern).map((part, index) => index % 2 ? <span key={index}>{part}</span> : part);
    });
  }

  if (title) return highlight(text);
  return (
    <ReactMarkdown components={{
      p: ({ children }) => <p>{highlight(children)}</p>,
      li: ({ children }) => <li>{highlight(children)}</li>,
      a: ({ children, href }) => <a href={href}>{highlight(children)}</a>,
      em: ({ children }) => <em>{highlight(children)}</em>
    }}>{text}</ReactMarkdown>
  );
});
