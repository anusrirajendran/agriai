import { CATEGORIES, Category, UI_STRINGS } from "../types";
import { Wheat, ShieldAlert, Cloud, Landmark, ShoppingCart, Droplets } from "lucide-react";

interface CategorySelectorProps {
  currentLang: string;
  onSelectCategory: (category: Category) => void;
}

// Map icon string to Lucide React component
const IconHelper = ({ name, className }: { name: string; className?: string }) => {
  switch (name) {
    case "Wheat":
      return <Wheat className={className} />;
    case "ShieldAlert":
      return <ShieldAlert className={className} />;
    case "Cloud":
      return <Cloud className={className} />;
    case "Landmark":
      return <Landmark className={className} />;
    case "ShoppingCart":
      return <ShoppingCart className={className} />;
    case "Droplets":
      return <Droplets className={className} />;
    default:
      return <Wheat className={className} />;
  }
};

export default function CategorySelector({
  currentLang,
  onSelectCategory,
}: CategorySelectorProps) {
  const headingText = UI_STRINGS.quickTips[currentLang] || "Quick Advisory Topics:";

  // Get color configurations
  const getColorClasses = (color: string) => {
    switch (color) {
      case "emerald":
        return {
          bg: "bg-emerald-50 hover:bg-emerald-100/80 border-emerald-100",
          icon: "text-emerald-800 bg-emerald-100/50",
          text: "text-emerald-950",
        };
      case "rose":
        return {
          bg: "bg-rose-50 hover:bg-rose-100/80 border-rose-100",
          icon: "text-rose-800 bg-rose-100/50",
          text: "text-rose-950",
        };
      case "sky":
        return {
          bg: "bg-sky-50 hover:bg-sky-100/80 border-sky-100",
          icon: "text-sky-800 bg-sky-100/50",
          text: "text-sky-950",
        };
      case "amber":
        return {
          bg: "bg-amber-50 hover:bg-amber-100/80 border-amber-100",
          icon: "text-amber-800 bg-amber-100/50",
          text: "text-amber-950",
        };
      case "indigo":
        return {
          bg: "bg-indigo-50 hover:bg-indigo-100/80 border-indigo-100",
          icon: "text-indigo-800 bg-indigo-100/50",
          text: "text-indigo-950",
        };
      case "teal":
        return {
          bg: "bg-teal-50 hover:bg-teal-100/80 border-teal-100",
          icon: "text-teal-800 bg-teal-100/50",
          text: "text-teal-950",
        };
      default:
        return {
          bg: "bg-stone-50 hover:bg-stone-100 border-stone-200",
          icon: "text-stone-700 bg-stone-200/50",
          text: "text-stone-900",
        };
    }
  };

  return (
    <div className="px-4 py-4" id="category-selector-container">
      <div className="max-w-md mx-auto">
        <h3 className="text-xs font-bold text-stone-600 uppercase tracking-wider mb-3" id="category-selector-heading">
          {headingText}
        </h3>
        <div className="grid grid-cols-2 gap-3" id="categories-grid">
          {CATEGORIES.map((cat: Category) => {
            const colors = getColorClasses(cat.color);
            const label = cat.label[currentLang] || cat.label["en"];
            
            return (
              <button
                key={cat.id}
                id={`cat-card-${cat.id}`}
                onClick={() => onSelectCategory(cat)}
                className={`flex flex-col items-start p-4 rounded-2xl border transition-all duration-200 ${colors.bg} hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-700 active:scale-98 cursor-pointer text-left w-full h-[115px] justify-between`}
              >
                <div className={`p-2 rounded-xl ${colors.icon}`} id={`cat-icon-container-${cat.id}`}>
                  <IconHelper name={cat.iconName} className="w-5 h-5" />
                </div>
                <div>
                  <span className={`block font-semibold text-sm ${colors.text} leading-tight`} id={`cat-label-${cat.id}`}>
                    {label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
