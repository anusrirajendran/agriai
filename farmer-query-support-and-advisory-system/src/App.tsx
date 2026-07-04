import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  LANGUAGES,
  CATEGORIES,
  UI_STRINGS,
  Message,
  Category,
} from "./types";
import {
  Wheat,
  ShieldAlert,
  Cloud,
  Landmark,
  ShoppingCart,
  Droplets,
  Mic,
  MicOff,
  Image as ImageIcon,
  Send,
  RotateCcw,
  Languages,
  X,
  Sparkles,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

// Web Speech API type helpers
const SpeechRecognitionAPI =
  (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

export default function App() {
  const [currentLang, setCurrentLang] = useState<string>("en");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState<string>("");
  const [attachedImage, setAttachedImage] = useState<{
    mimeType: string;
    data: string;
    name: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [recognition, setRecognition] = useState<any>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Speech Recognition
  useEffect(() => {
    if (SpeechRecognitionAPI) {
      const rec = new SpeechRecognitionAPI();
      rec.continuous = false;
      rec.interimResults = false;

      rec.onstart = () => {
        setIsListening(true);
        setSpeechError(null);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputText((prev) => (prev ? prev + " " + transcript : transcript));
        }
      };

      rec.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        if (event.error === "not-allowed") {
          setSpeechError("Microphone permission denied.");
        } else {
          setSpeechError(`Speech error: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  // Update speech recognition language when current language changes
  useEffect(() => {
    if (recognition) {
      // Map app language code to speech recognition locale
      const localeMap: Record<string, string> = {
        en: "en-IN",
        hi: "hi-IN",
        ta: "ta-IN",
        te: "te-IN",
        kn: "kn-IN",
        mr: "mr-IN",
      };
      recognition.lang = localeMap[currentLang] || "en-IN";
    }
  }, [currentLang, recognition]);

  // Load welcome message on mount or when language changes (if chat is empty)
  useEffect(() => {
    if (messages.length === 0) {
      resetChat(currentLang);
    }
  }, [currentLang]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const resetChat = (lang: string) => {
    const welcome: Message = {
      id: "welcome",
      role: "assistant",
      text: UI_STRINGS.welcomeMessage[lang] || UI_STRINGS.welcomeMessage["en"],
      image: null,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages([welcome]);
    setInputText("");
    setAttachedImage(null);
    setSelectedCategory(null);
  };

  const handleLanguageChange = (langCode: string) => {
    setCurrentLang(langCode);
    // If the only message is the welcome message, replace it with the new language welcome
    if (messages.length === 1 && messages[0].id === "welcome") {
      const welcome: Message = {
        id: "welcome",
        role: "assistant",
        text: UI_STRINGS.welcomeMessage[langCode] || UI_STRINGS.welcomeMessage["en"],
        image: null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages([welcome]);
    }
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category.id);
    const sample = category.sampleQuestion[currentLang] || category.sampleQuestion["en"];
    setInputText(sample);
  };

  const toggleListening = () => {
    if (!recognition) {
      alert(UI_STRINGS.speechUnsupported[currentLang] || UI_STRINGS.speechUnsupported["en"]);
      return;
    }

    if (isListening) {
      recognition.stop();
    } else {
      setSpeechError(null);
      try {
        recognition.start();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAttachedImage({
        mimeType: file.type,
        data: reader.result as string,
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const triggerReset = () => {
    if (messages.length <= 1 && !inputText && !attachedImage) {
      resetChat(currentLang);
    } else {
      setShowResetConfirm(true);
    }
  };

  const confirmReset = () => {
    resetChat(currentLang);
    setShowResetConfirm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !attachedImage) return;

    // Save current states to send
    const textToSend = inputText;
    const imgToSend = attachedImage;
    const catToSend = selectedCategory;

    // Reset input states immediately for fast UI feedback
    setInputText("");
    setAttachedImage(null);
    setSelectedCategory(null);

    // Create user message
    const userMessageId = `user-${Date.now()}`;
    const userMsg: Message = {
      id: userMessageId,
      role: "user",
      text: textToSend,
      image: imgToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      category: catToSend || undefined,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const response = await fetch("/api/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            text: m.text,
            image: m.image
              ? { mimeType: m.image.mimeType, data: m.image.data }
              : null,
          })),
          selectedLanguage: currentLang,
          category: catToSend,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to receive response from advisory server.");
      }

      const data = await response.json();

      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        text: data.text,
        image: null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sources: data.sources,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error(error);
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: "assistant",
        text: `${UI_STRINGS.errorOccurred[currentLang] || "An error occurred."}\n\n*Error details: ${error.message || "Unknown error"}*`,
        image: null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Helper for Lucide icons mapping
  const renderCategoryIcon = (iconName: string, className = "w-4 h-4") => {
    switch (iconName) {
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

  return (
    <div className="flex flex-col h-screen w-full bg-[#F5F5F0] text-[#1B4332] font-sans overflow-hidden" id="main-container">
      {/* HEADER */}
      <header className="bg-[#1B4332] text-white px-4 py-4 md:px-6 md:py-5 flex justify-between items-center shadow-md shrink-0 border-b-4 border-[#FFD700]" id="app-header">
        <div className="flex items-center gap-2 md:gap-3">
          <div className="w-10 h-10 bg-[#FFD700] rounded-full flex items-center justify-center shadow-inner" id="logo-badge">
            <Wheat className="w-6 h-6 text-[#1B4332]" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-black tracking-tight uppercase leading-none" id="app-title">
              {UI_STRINGS.title[currentLang]}
            </h1>
            <p className="text-[10px] md:text-xs font-medium text-emerald-100 mt-1 opacity-90 hidden xs:block" id="app-subtitle">
              Kisan Sahayak AI Advisory
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3" id="header-actions">
          {/* Language trigger dropdown */}
          <div className="relative flex items-center" id="lang-select-wrapper">
            <Languages className="w-4 h-4 text-emerald-200 absolute left-2.5 pointer-events-none" />
            <select
              value={currentLang}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-[#2D5A47] text-white border-none rounded-xl pl-9 pr-3 py-2 text-xs md:text-sm font-semibold focus:ring-2 focus:ring-emerald-400 focus:outline-none cursor-pointer appearance-none shadow"
              id="header-lang-select"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.name})
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={triggerReset}
            className="bg-[#D14343] hover:bg-red-700 text-white font-bold text-xs md:text-sm px-3 py-2 rounded-xl uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
            id="btn-reset-chat"
            title="Reset Chat"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{UI_STRINGS.newQuery[currentLang]}</span>
          </button>
        </div>
      </header>

      {/* CORE FRAME LAYOUT */}
      <div className="flex flex-1 overflow-hidden w-full max-w-7xl mx-auto" id="app-body-container">
        {/* SIDEBAR (Desktop / Large screen view) */}
        <aside className="w-80 bg-white border-r border-[#E0E0D5] p-5 hidden md:flex flex-col gap-5 overflow-y-auto shrink-0" id="desktop-sidebar">
          <div className="space-y-4">
            <p className="text-[10px] font-bold text-[#5A5A40] uppercase tracking-[0.2em]" id="sidebar-label">
              {UI_STRINGS.quickTips[currentLang]}
            </p>
            <div className="grid grid-cols-1 gap-2.5" id="sidebar-categories">
              {CATEGORIES.map((cat) => {
                const label = cat.label[currentLang] || cat.label["en"];
                const isSelected = selectedCategory === cat.id;
                
                // Color mapping
                let colorBg = "bg-[#F5F5F0] border-[#DEDECB] hover:bg-[#E0E0D5]";
                let colorText = "text-[#1B4332]";
                if (isSelected) {
                  colorBg = "bg-[#1B4332] border-[#1B4332]";
                  colorText = "text-white";
                }

                return (
                  <button
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all font-medium ${colorBg} ${colorText} shadow-sm active:scale-98 cursor-pointer`}
                    id={`sidebar-cat-${cat.id}`}
                  >
                    <span className={`p-1.5 rounded-lg ${isSelected ? "bg-[#2D5A47] text-white" : "bg-[#1B4332]/10 text-[#1B4332]"}`}>
                      {renderCategoryIcon(cat.iconName, "w-5 h-5")}
                    </span>
                    <span className="font-semibold text-sm leading-snug">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-auto bg-[#E8F0E8] border border-[#B8C6B8] rounded-2xl p-4 text-[#1B4332] shadow-sm" id="sidebar-info-box">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-[#1B4332]" />
              <span className="text-xs font-bold uppercase tracking-wider">AI Powered Grounding</span>
            </div>
            <p className="text-xs leading-relaxed text-[#5A5A40]">
              Every query leverages Google Search technology to check verified sources, agricultural boards, and universities for correct advice.
            </p>
          </div>
        </aside>

        {/* MAIN CHAT AREA */}
        <section className="flex-1 flex flex-col min-w-0 bg-[#F5F5F0] relative" id="chat-viewport">
          
          {/* Top Quick Category select for mobile screens */}
          <div className="md:hidden bg-white border-b border-[#E0E0D5] px-4 py-2.5 overflow-x-auto whitespace-nowrap flex gap-2 scrollbar-none" id="mobile-categories-bar">
            {CATEGORIES.map((cat) => {
              const label = cat.label[currentLang] || cat.label["en"];
              const isSelected = selectedCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  onClick={() => handleCategorySelect(cat)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                    isSelected
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-[#F5F5F0] text-[#1B4332] border-[#DEDECB] hover:bg-[#E0E0D5]"
                  } cursor-pointer`}
                  id={`mobile-cat-${cat.id}`}
                >
                  {renderCategoryIcon(cat.iconName, "w-3.5 h-3.5")}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* MESSAGES LIST */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4" id="chat-messages-container">
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    id={`msg-wrapper-${msg.id}`}
                  >
                    {/* Role Pill label */}
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <span className={`text-[9px] font-bold tracking-widest uppercase ${isUser ? "text-stone-500" : "text-[#1B4332]"}`}>
                        {isUser ? "Farmer" : "AI Agriculture Advisor"}
                      </span>
                      <span className="text-[9px] text-stone-400 font-mono">{msg.timestamp}</span>
                    </div>

                    {/* Chat Bubble Container */}
                    <div
                      className={`p-4 md:p-5 rounded-2xl max-w-[85%] md:max-w-[80%] border shadow-sm transition-all ${
                        isUser
                          ? "bg-white text-[#1B4332] border-[#DEDECB] rounded-tr-none"
                          : msg.id === "welcome"
                          ? "bg-[#EAF4EC] text-[#1B4332] border-[#B2D8BC] rounded-tl-none font-medium"
                          : "bg-[#E8F0E8] text-[#1B4332] border-[#B8C6B8] rounded-tl-none"
                      }`}
                      id={`msg-bubble-${msg.id}`}
                    >
                      {/* Attached leaf/crop photo inside bubble */}
                      {msg.image && (
                        <div className="mb-3 max-w-sm rounded-xl overflow-hidden border border-[#DEDECB] bg-stone-100" id={`msg-img-container-${msg.id}`}>
                          <img
                            src={msg.image.data}
                            alt="Uploaded crop diagnostic"
                            className="w-full max-h-56 object-cover"
                            id={`msg-img-${msg.id}`}
                          />
                          <p className="text-[10px] text-stone-500 px-3 py-1 bg-stone-50/90 font-medium italic border-t border-stone-200">
                            {UI_STRINGS.imageUploaded[currentLang]} {msg.image.name}
                          </p>
                        </div>
                      )}

                      {/* Message Text with markdown rendering */}
                      <div className="prose prose-sm max-w-none text-stone-950 font-medium leading-relaxed" id={`msg-text-${msg.id}`}>
                        <ReactMarkdown
                          components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0 text-sm md:text-base">{children}</p>,
                            ol: ({ children }) => <ol className="list-decimal pl-4.5 mb-2.5 space-y-1.5 text-sm md:text-base">{children}</ol>,
                            ul: ({ children }) => <ul className="list-disc pl-4.5 mb-2.5 space-y-1.5 text-sm md:text-base">{children}</ul>,
                            li: ({ children }) => <li className="text-sm md:text-base">{children}</li>,
                            strong: ({ children }) => <strong className="font-bold text-[#1B4332]">{children}</strong>,
                            code: ({ children }) => <code className="bg-stone-100 px-1 py-0.5 rounded text-xs font-mono border border-stone-200 text-[#D14343]">{children}</code>,
                          }}
                        >
                          {msg.text}
                        </ReactMarkdown>
                      </div>

                      {/* Grounding Sources References */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-3 pt-2 border-t border-[#B8C6B8]/60" id={`grounding-sources-${msg.id}`}>
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#1B4332] mb-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{UI_STRINGS.sourcesTitle[currentLang]}</span>
                          </div>
                          <div className="flex flex-col gap-1">
                            {msg.sources.map((src, sIdx) => (
                              <a
                                key={sIdx}
                                href={src.uri}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#D5E5D5]/60 hover:bg-[#C9DCC9] rounded-lg text-[11px] text-[#1B4332] font-semibold transition-all border border-[#B8C6B8]/50"
                              >
                                <span className="truncate max-w-[90%]">{src.title}</span>
                                <ExternalLink className="w-3 h-3 text-[#5A5A40] shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* LOADING INDICATOR */}
              {isLoading && (
                <div className="flex flex-col items-start" id="loading-advisor-indicator">
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className="text-[9px] font-bold tracking-widest uppercase text-[#1B4332]">
                      AI Advisor
                    </span>
                  </div>
                  <div className="p-5 rounded-2xl rounded-tl-none bg-[#E8F0E8] text-[#1B4332] border border-[#B8C6B8] max-w-[80%] shadow-sm flex items-center gap-3">
                    <div className="flex space-x-1.5">
                      <div className="w-2.5 h-2.5 bg-[#1B4332] rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                      <div className="w-2.5 h-2.5 bg-[#1B4332] rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                      <div className="w-2.5 h-2.5 bg-[#1B4332] rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                    </div>
                    <span className="text-xs font-bold text-[#5A5A40]">
                      {UI_STRINGS.loadingText[currentLang]}
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* ACTION TOOLBAR ABOVE FOOTER */}
          <div className="p-3 bg-white border-t border-[#E0E0D5] shadow-inner" id="chat-input-controls">
            <div className="max-w-3xl mx-auto">
              
              {/* Image attachment preview drawer */}
              {attachedImage && (
                <div className="flex items-center justify-between p-2.5 bg-[#F5F5F0] border border-[#DEDECB] rounded-xl mb-3" id="attachment-preview-drawer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={attachedImage.data}
                      alt="Crop thumbnail"
                      className="w-12 h-12 rounded-lg object-cover border border-[#DEDECB]"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1B4332] truncate">
                        {attachedImage.name}
                      </p>
                      <p className="text-[10px] text-[#5A5A40]">
                        Image uploaded ready for disease & pest analysis
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setAttachedImage(null)}
                    className="p-1.5 hover:bg-stone-200 rounded-full text-stone-500 hover:text-stone-800 transition-colors cursor-pointer"
                    id="btn-remove-attachment"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* INPUT FORM */}
              <form onSubmit={handleSubmit} className="flex items-center gap-2 md:gap-3" id="chat-form">
                
                {/* Camera / Photo upload button */}
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-input"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-14 h-14 rounded-full flex items-center justify-center border-2 transition-all shrink-0 cursor-pointer ${
                    attachedImage
                      ? "bg-[#FFD700] border-[#FFD700] text-[#1B4332]"
                      : "bg-[#F5F5F0] border-[#DEDECB] text-[#1B4332] hover:bg-[#E0E0D5]"
                  }`}
                  id="btn-attach-image"
                  title="Upload pest or leaf image"
                >
                  <ImageIcon className="w-6 h-6" />
                </button>

                {/* Question Text Field */}
                <div className="flex-1 relative" id="text-input-container">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={UI_STRINGS.inputPlaceholder[currentLang]}
                    disabled={isLoading}
                    className="w-full bg-[#F5F5F0] border-2 border-[#DEDECB] rounded-full px-5 py-4 pr-14 text-sm md:text-base font-medium text-stone-950 placeholder-stone-500 focus:outline-none focus:border-[#1B4332] focus:ring-1 focus:ring-[#1B4332] transition-all"
                    id="user-query-input"
                  />
                  
                  {/* Send Button */}
                  <button
                    type="submit"
                    disabled={isLoading || (!inputText.trim() && !attachedImage)}
                    className={`absolute right-3.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                      inputText.trim() || attachedImage
                        ? "bg-[#1B4332] text-white hover:bg-[#2D5A47]"
                        : "bg-stone-200 text-stone-400 cursor-not-allowed"
                    }`}
                    id="btn-send-message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

                {/* Voice speech recording button */}
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`w-14 h-14 rounded-full flex items-center justify-center shadow-md active:scale-95 transition-all shrink-0 cursor-pointer ${
                    isListening
                      ? "bg-red-600 text-white animate-pulse"
                      : "bg-[#1B4332] text-white hover:bg-[#2D5A47]"
                  }`}
                  id="btn-voice-input"
                  title="Speak in your language"
                >
                  {isListening ? (
                    <MicOff className="w-6 h-6 animate-pulse" />
                  ) : (
                    <Mic className="w-6 h-6" />
                  )}
                </button>
              </form>

              {/* Microphone speech feedback notice */}
              <div className="text-center mt-2.5 flex items-center justify-center gap-1.5" id="speech-tips-indicator">
                {isListening ? (
                  <span className="text-xs font-bold text-red-600 animate-pulse flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-600 inline-block"></span>
                    {UI_STRINGS.listening[currentLang]}
                  </span>
                ) : speechError ? (
                  <span className="text-xs font-bold text-[#D14343] flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    {speechError}
                  </span>
                ) : (
                  <p className="text-[10px] text-[#5A5A40] uppercase tracking-widest font-black" id="speech-prompt-footer">
                    Tap the Mic to Speak in your Language ({LANGUAGES.find((l) => l.code === currentLang)?.nativeName})
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* BOTTOM DISCLAIMER (Always visible) */}
          <footer className="bg-white px-4 py-2 text-center text-[10px] font-bold text-[#5A5A40] tracking-wide border-t border-[#E0E0D5]" id="app-footer-disclaimer">
            <div className="max-w-3xl mx-auto flex items-center justify-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
              <span>{UI_STRINGS.disclaimer[currentLang]}</span>
            </div>
          </footer>
        </section>
      </div>

      {/* CONFIRM RESET MODAL */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-[#1B4332]/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn" id="reset-confirm-modal">
          <div className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full border-4 border-[#FFD700] shadow-2xl space-y-5">
            <div className="flex items-center gap-3 text-red-700" id="modal-title-wrapper">
              <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-black uppercase tracking-tight">
                {UI_STRINGS.newQuery[currentLang]}
              </h2>
            </div>
            
            <p className="text-sm font-semibold text-stone-700 leading-relaxed" id="modal-body-text">
              {UI_STRINGS.resetConfirm[currentLang]}
            </p>

            <div className="flex gap-3 justify-end pt-2" id="modal-actions">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 rounded-xl text-stone-600 bg-stone-100 hover:bg-stone-200 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                id="btn-cancel-reset"
              >
                No, Go Back
              </button>
              <button
                onClick={confirmReset}
                className="px-5 py-2.5 rounded-xl text-white bg-[#D14343] hover:bg-red-700 font-bold text-xs uppercase tracking-wider shadow-sm transition-all active:scale-95 cursor-pointer"
                id="btn-confirm-reset"
              >
                Yes, Start Fresh
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
