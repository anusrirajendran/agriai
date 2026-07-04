import { Search, ExternalLink } from "lucide-react";
import { UI_STRINGS } from "../types";

interface GroundingSourcesProps {
  sources: Array<{ title: string; uri: string }>;
  currentLang: string;
}

export default function GroundingSources({ sources, currentLang }: GroundingSourcesProps) {
  if (!sources || sources.length === 0) return null;

  const titleText = UI_STRINGS.sourcesTitle[currentLang] || "Verified Search Sources:";

  return (
    <div className="mt-3 pt-2.5 border-t border-stone-200/60" id="grounding-sources-container">
      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800 mb-2" id="grounding-sources-header">
        <Search className="w-3.5 h-3.5" />
        <span>{titleText}</span>
      </div>
      <div className="flex flex-col gap-1.5" id="grounding-sources-list">
        {sources.map((source, index) => (
          <a
            key={index}
            href={source.uri}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-emerald-800 hover:underline transition-colors bg-stone-50 hover:bg-stone-100/80 px-2.5 py-1.5 rounded-lg border border-stone-200 w-full justify-between"
            id={`source-link-${index}`}
          >
            <span className="truncate font-medium max-w-[85%]">{source.title}</span>
            <ExternalLink className="w-3 h-3 text-stone-400 shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
}
