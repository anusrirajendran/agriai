import { LANGUAGES, Language, UI_STRINGS } from "../types";
import { Languages } from "lucide-react";

interface LanguageSelectorProps {
  currentLang: string;
  onLanguageChange: (langCode: string) => void;
}

export default function LanguageSelector({
  currentLang,
  onLanguageChange,
}: LanguageSelectorProps) {
  const label = UI_STRINGS.languageSelectLabel[currentLang] || "Change Language";

  return (
    <div className="bg-white border-b border-stone-200 px-4 py-3" id="lang-selector-container">
      <div className="max-w-md mx-auto flex flex-col gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500 uppercase tracking-wider" id="lang-selector-header">
          <Languages className="w-4 h-4 text-emerald-700" id="lang-icon" />
          <span>{label}</span>
        </div>
        <div className="flex flex-wrap gap-2" id="lang-buttons-grid">
          {LANGUAGES.map((lang: Language) => {
            const isSelected = currentLang === lang.code;
            return (
              <button
                key={lang.code}
                id={`lang-btn-${lang.code}`}
                onClick={() => onLanguageChange(lang.code)}
                className={`flex-1 min-w-[100px] text-center px-3 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                  isSelected
                    ? "bg-emerald-800 text-white border-emerald-800 shadow-sm font-semibold scale-102"
                    : "bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100 hover:border-stone-300"
                } focus:outline-none focus:ring-2 focus:ring-emerald-700 active:scale-98 cursor-pointer`}
              >
                <div className="text-sm font-semibold">{lang.nativeName}</div>
                <div className={`text-[10px] ${isSelected ? "text-emerald-100" : "text-stone-400"}`}>
                  {lang.name}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
