import React, { useState } from 'react';
import {
  Tag,
  Hash,
  Sparkles,
  Check,
  Copy,
  Lightbulb,
  Search,
  Filter,
  Layers,
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  BarChart2,
  Video,
  Newspaper,
  Image as ImageIcon,
  ShoppingCart,
  HelpCircle
} from 'lucide-react';
import { getTagStyle } from '../utils/tagHelper';

interface TagPattern {
  id: string;
  name: string;
  badge: string;
  formula: string;
  description: string;
  examples: {
    title: string;
    type: 'Video' | 'News' | 'Photo' | 'Poll' | 'Product';
    tags: string[];
    rationale: string;
  }[];
}

const TAG_PATTERNS: TagPattern[] = [
  {
    id: 'pyramid',
    name: 'The Pyramid Discovery Pattern',
    badge: 'Recommended',
    formula: 'Broad Domain + Specific Topic + Content Format',
    description:
      'The gold standard for multi-level discovery. Anchors your content in a major category while capturing high-intent niche searches and users looking for a specific format.',
    examples: [
      {
        title: 'Full-Stack React & Node.js Authentication Tutorial',
        type: 'Video',
        tags: ['coding', 'react', 'authentication', 'tutorial'],
        rationale: 'Allows users searching for "coding", "react", or specifically "tutorial" to find the item effortlessly.'
      },
      {
        title: 'Breaking: New Solar Energy Farm Opens in Luzon',
        type: 'News',
        tags: ['news', 'clean-energy', 'luzon', 'breaking'],
        rationale: 'Combines the general news topic with geographic focus and urgency.'
      },
      {
        title: 'Sunset Over Boracay White Beach Aerial Shots',
        type: 'Photo',
        tags: ['photos', 'travel', 'boracay', 'drone-shots'],
        rationale: 'Captures travel explorers, destination queries, and photography enthusiasts.'
      }
    ]
  },
  {
    id: 'audience',
    name: 'Audience & Intent Formula',
    badge: 'High Engagement',
    formula: 'Target Persona + Core Problem/Need + Solution Level',
    description:
      'Directly targets who the content is created for. This pattern boosts viewer retention and helps users in specific life stages quickly find relevant guidance.',
    examples: [
      {
        title: 'Budget Meal Planning Guide for Solo Parents',
        type: 'News',
        tags: ['solo-parent', 'budget-meals', 'parenting-tips', 'family'],
        rationale: 'Enables single parents filtering by their identity tag to discover community-tailored resources.'
      },
      {
        title: 'Beginner Mobility Exercises for Active Seniors',
        type: 'Video',
        tags: ['seniors', 'mobility', 'health', 'beginner-friendly'],
        rationale: 'Signals appropriate intensity and audience group clearly before viewing.'
      }
    ]
  },
  {
    id: 'commerce',
    name: 'Product & Commerce Taxonomy',
    badge: 'E-Commerce',
    formula: 'Product Category + Key Hardware Spec/Brand + Deal Status',
    description:
      'Optimized for shopping and product catalogs. Helps buyers filter by exact device type, technical tier, and special pricing promotions.',
    examples: [
      {
        title: 'Ultra-Slim 15.6" Gaming Laptop 16GB RAM',
        type: 'Product',
        tags: ['laptop', 'gaming', 'high-performance', 'flash-sale'],
        rationale: 'Matches shoppers browsing by device type (laptop) and buying intent (gaming/flash-sale).'
      },
      {
        title: 'Noise-Cancelling Wireless Earbuds with Mic',
        type: 'Product',
        tags: ['audio', 'earbuds', 'wireless', 'accessories'],
        rationale: 'Directly powers the shopping filter bar so customers can isolate audio gear with one tap.'
      }
    ]
  },
  {
    id: 'events',
    name: 'Event, Season & Temporal Formula',
    badge: 'Timely',
    formula: 'Event Name + Year/Quarter + Session/Topic',
    description:
      'Ideal for live streams, recurring community events, festivals, webinars, and seasonal highlights. Makes historical re-discovery simple.',
    examples: [
      {
        title: 'Global Developer Conference 2026 Keynote Replay',
        type: 'Video',
        tags: ['devcon2026', 'keynote', 'livestream-replay', 'ai-future'],
        rationale: 'Creates an event archive that users can revisit by typing the official event hashtag.'
      },
      {
        title: 'Paskong Pinoy Weekend Market & Food Bazaar',
        type: 'Photo',
        tags: ['events', 'christmas2026', 'bazaar', 'foodie'],
        rationale: 'Ties seasonal festivities to visual photo albums for community reminiscing.'
      }
    ]
  },
  {
    id: 'interactive',
    name: 'Interactive & Community Formula',
    badge: 'Community',
    formula: 'Interaction Mode + Topic Theme + Call-to-Action',
    description:
      'Specially designed for Polls and Quizzes. Helps community members discover interactive participation opportunities based on their interests.',
    examples: [
      {
        title: 'Which Mobile Operating System Do You Prefer for Coding?',
        type: 'Poll',
        tags: ['community-poll', 'mobile-dev', 'developer-choice'],
        rationale: 'Invites quick voting from developers filtering for community opinion polls.'
      },
      {
        title: 'How Well Do You Know Philippine History? 10-Question Trivia',
        type: 'Poll',
        tags: ['quiz', 'history', 'trivia-challenge', 'education'],
        rationale: 'Signals a challenge format that motivates quizzes and self-testing.'
      }
    ]
  }
];

export const TaggingGuidelinesSection: React.FC = () => {
  const [selectedPatternId, setSelectedPatternId] = useState<string>('pyramid');
  const [copiedGroupKey, setCopiedGroupKey] = useState<string | null>(null);

  // Interactive Live Tagging Sandbox State
  const [sandboxContentType, setSandboxContentType] = useState<'Video' | 'News' | 'Photo' | 'Poll' | 'Product'>('Video');
  const [sandboxTags, setSandboxTags] = useState<string[]>(['tech', 'ai', 'tutorial']);
  const [tagInputText, setTagInputText] = useState('');
  const [copiedSandbox, setCopiedSandbox] = useState(false);

  const activePattern = TAG_PATTERNS.find((p) => p.id === selectedPatternId) || TAG_PATTERNS[0];

  const handleCopyTags = (key: string, tags: string[]) => {
    navigator.clipboard.writeText(tags.join(', '));
    setCopiedGroupKey(key);
    setTimeout(() => setCopiedGroupKey(null), 2000);
  };

  const handleAddSandboxTag = () => {
    const clean = tagInputText.trim().toLowerCase().replace(/^#/, '').replace(/[^a-z0-9-_]/g, '');
    if (clean && !sandboxTags.includes(clean) && sandboxTags.length < 8) {
      setSandboxTags([...sandboxTags, clean]);
      setTagInputText('');
    }
  };

  const handleRemoveSandboxTag = (tagToRemove: string) => {
    setSandboxTags(sandboxTags.filter((t) => t !== tagToRemove));
  };

  // Calculate sandbox health score
  const calculateSandboxScore = () => {
    if (sandboxTags.length === 0) return { score: 0, label: 'No Tags', color: 'text-zinc-400', tip: 'Add 2–5 tags to optimize discovery.' };
    if (sandboxTags.length === 1) return { score: 45, label: 'Basic Discovery', color: 'text-amber-500', tip: 'Add 1 or 2 more specific subtopic tags.' };
    if (sandboxTags.length >= 2 && sandboxTags.length <= 5) return { score: 95, label: 'Optimal Discovery', color: 'text-emerald-500', tip: 'Perfect balance! Clear broad domain, niche topic, and format.' };
    return { score: 70, label: 'High Density', color: 'text-sky-500', tip: 'Consider keeping to the top 4–5 most relevant tags.' };
  };

  const scoreData = calculateSandboxScore();

  return (
    <div className="space-y-6 pt-4 border-t border-zinc-100">
      {/* Overview Card: Why Tagging Matters */}
      <div className="bg-linear-to-br from-zinc-900 via-zinc-950 to-zinc-900 text-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-zinc-800 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
            <Sparkles size={13} className="text-amber-400" />
            <span>Content Strategy &amp; Taxonomy</span>
          </div>

          <h3 className="text-lg sm:text-2xl font-black tracking-tight text-white">
            How Tags Supercharge Content Discovery &amp; Organization
          </h3>

          <p className="text-xs sm:text-sm text-zinc-300 max-w-3xl leading-relaxed font-normal">
            Tags are lightweight metadata keywords attached to your videos, articles, photo galleries, polls, and products. In this application, tags power <strong className="text-white">three crucial discovery channels</strong>:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-zinc-800/60 border border-zinc-700/60 space-y-1">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                <Filter size={14} />
                <span>Tag Filter Bar</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Clicking any tag in the horizontal filter strip instantly isolates all matching content with zero page reload.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-800/60 border border-zinc-700/60 space-y-1">
              <div className="flex items-center gap-2 text-sky-400 font-bold text-xs">
                <Search size={14} />
                <span>Instant Smart Search</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal">
                Searching words in the toolbar cross-references title, description, and tags simultaneously with live highlights.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-800/60 border border-zinc-700/60 space-y-1">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                <Layers size={14} />
                <span>Bulk Tagging Workflows</span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal">
                In Bulk Edit mode, you can select dozens of items and apply or append tags to organize entire archives at once.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Proven Tagging Formulas */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <Tag size={18} className="text-amber-500" />
              <h3 className="text-base sm:text-lg font-black text-zinc-900">
                5 Proven Tagging Formulas &amp; Real-World Patterns
              </h3>
            </div>
            <p className="text-xs text-zinc-500 mt-0.5">
              Select a formula below to view the structural breakdown, why it works, and copyable examples.
            </p>
          </div>
          <span className="text-[11px] font-bold text-zinc-400 self-start sm:self-auto">
            Click formula tab to inspect
          </span>
        </div>

        {/* Formula Switcher Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {TAG_PATTERNS.map((p) => {
            const isSelected = p.id === selectedPatternId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPatternId(p.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-zinc-900 text-white shadow-xs'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900'
                }`}
              >
                <span>{p.name.replace(' Formula', '').replace(' Pattern', '')}</span>
                <span
                  className={`text-[9px] px-1.5 py-0.2 rounded-md font-mono ${
                    isSelected ? 'bg-zinc-700 text-zinc-200' : 'bg-zinc-200 text-zinc-600'
                  }`}
                >
                  {p.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Pattern Details */}
        <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-200/60 pb-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="font-black text-sm text-zinc-900">{activePattern.name}</h4>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200">
                  {activePattern.badge}
                </span>
              </div>
              <p className="text-xs font-mono font-bold text-indigo-700 mt-1">
                Formula: {activePattern.formula}
              </p>
            </div>
            <p className="text-xs text-zinc-600 sm:max-w-md">{activePattern.description}</p>
          </div>

          {/* Pattern Examples List */}
          <div className="space-y-3">
            <h5 className="text-[11px] font-black uppercase tracking-wider text-zinc-500">
              Pattern Demonstrations &amp; Recommended Tags
            </h5>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activePattern.examples.map((ex, idx) => {
                const groupKey = `${activePattern.id}-${idx}`;
                const isCopied = copiedGroupKey === groupKey;
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white border border-zinc-200 shadow-2xs space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-100 text-zinc-700 border border-zinc-200">
                          {ex.type}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyTags(groupKey, ex.tags)}
                          className="text-[11px] font-bold text-zinc-500 hover:text-zinc-900 flex items-center gap-1 transition cursor-pointer"
                          title="Copy tags to clipboard"
                        >
                          {isCopied ? (
                            <>
                              <Check size={12} className="text-emerald-600" />
                              <span className="text-emerald-600">Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy size={12} />
                              <span>Copy Tags</span>
                            </>
                          )}
                        </button>
                      </div>

                      <h6 className="font-bold text-xs text-zinc-900 line-clamp-1">{ex.title}</h6>
                    </div>

                    {/* Tag Pills Display */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {ex.tags.map((t) => {
                        const style = getTagStyle(t);
                        return (
                          <span
                            key={t}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${style.bg} ${style.text} ${style.border}`}
                          >
                            #{t}
                          </span>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-zinc-500 leading-normal border-t border-zinc-100 pt-2 italic">
                      {ex.rationale}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Tagging Sandbox & Health Meter */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <BarChart2 size={16} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-zinc-900">
                Interactive Tagging Sandbox &amp; Discovery Score
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Experiment with real tag combinations and preview discovery effectiveness in real time.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-zinc-500">Discovery Health:</span>
            <span className={`text-xs font-black ${scoreData.color} flex items-center gap-1`}>
              <span>{scoreData.score}%</span>
              <span>•</span>
              <span>{scoreData.label}</span>
            </span>
          </div>
        </div>

        {/* Content Type Picker & Tag Input */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column: Form Simulator */}
          <div className="lg:col-span-2 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700">
                1. Select Content View
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Video', icon: Video },
                  { label: 'News', icon: Newspaper },
                  { label: 'Photo', icon: ImageIcon },
                  { label: 'Poll', icon: BarChart2 },
                  { label: 'Product', icon: ShoppingCart }
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = sandboxContentType === item.label;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setSandboxContentType(item.label as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-zinc-900 text-white shadow-xs'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      }`}
                    >
                      <Icon size={13} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tag Input Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-700">
                2. Test Your Tags (Press Enter or Add)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Hash size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={tagInputText}
                    onChange={(e) => setTagInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSandboxTag();
                      }
                    }}
                    placeholder="Type a tag (e.g. mobile, review, 2026)..."
                    className="w-full pl-8 pr-3 py-2 bg-zinc-50 border border-zinc-200 rounded-xl text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddSandboxTag}
                  className="px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-2xs"
                >
                  Add
                </button>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px] text-zinc-500">
                <span>Quick suggestions:</span>
                {['trending', 'exclusive', 'tutorial', 'breaking', 'featured', 'beginner'].map((suggested) => (
                  <button
                    key={suggested}
                    type="button"
                    onClick={() => {
                      if (!sandboxTags.includes(suggested) && sandboxTags.length < 8) {
                        setSandboxTags([...sandboxTags, suggested]);
                      }
                    }}
                    className="px-2 py-0.5 rounded-md bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-medium transition cursor-pointer text-[10px]"
                  >
                    +{suggested}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Active Sandbox Tags */}
            <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-zinc-600">
                  Attached Tags ({sandboxTags.length}/8 max)
                </span>
                {sandboxTags.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSandboxTags([])}
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {sandboxTags.length === 0 ? (
                <p className="text-xs text-zinc-400 italic">No tags attached yet. Add tags above to see preview.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {sandboxTags.map((tag) => {
                    const style = getTagStyle(tag);
                    return (
                      <span
                        key={tag}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border ${style.bg} ${style.text} ${style.border}`}
                      >
                        <span>#{tag}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSandboxTag(tag)}
                          className="hover:opacity-75 cursor-pointer ml-0.5"
                          title="Remove tag"
                        >
                          ✕
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Card Preview & Recommendation */}
          <div className="space-y-4 bg-zinc-50/80 p-4 rounded-2xl border border-zinc-200/80 flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-zinc-500 block">
                Item Card Pill Preview
              </span>

              {/* Simulated Card Snippet */}
              <div className="p-4 rounded-xl bg-zinc-950 text-white space-y-2 border border-zinc-800 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {sandboxContentType}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">1.2k views</span>
                </div>
                <h6 className="text-xs font-bold text-zinc-100 line-clamp-1">Sample {sandboxContentType} Title</h6>
                <div className="flex flex-wrap gap-1 pt-1">
                  {sandboxTags.length === 0 ? (
                    <span className="text-[10px] text-zinc-500 italic">No tags attached</span>
                  ) : (
                    sandboxTags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-md text-[9px] font-bold bg-zinc-800 text-zinc-300 border border-zinc-700/80"
                      >
                        #{t}
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Recommendation Note */}
              <div className="p-3 rounded-xl bg-white border border-zinc-200 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <Lightbulb size={13} className="text-amber-500 shrink-0" />
                  <span>Recommendation:</span>
                </div>
                <p className="text-[11px] text-zinc-600 leading-normal">{scoreData.tip}</p>
              </div>
            </div>

            {/* 1-Click Copy Result */}
            <button
              type="button"
              disabled={sandboxTags.length === 0}
              onClick={() => {
                navigator.clipboard.writeText(sandboxTags.join(', '));
                setCopiedSandbox(true);
                setTimeout(() => setCopiedSandbox(false), 2000);
              }}
              className="w-full py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs min-h-[38px]"
            >
              {copiedSandbox ? (
                <>
                  <Check size={13} className="text-emerald-400" />
                  <span>Copied {sandboxTags.length} Tags!</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Formatted Tag String</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Do's and Don'ts Best Practices Grid */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-100 pb-3">
          <CheckCircle2 size={18} className="text-emerald-600" />
          <h3 className="text-base sm:text-lg font-black text-zinc-900">
            Do's and Don'ts for High-Performing Tags
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Do's */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 space-y-3">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
              <CheckCircle2 size={16} className="text-emerald-600" />
              <span>Recommended Practices (Do's)</span>
            </div>

            <ul className="space-y-2.5 text-xs text-emerald-950">
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">•</span>
                <span>
                  <strong>Keep tags lowercase or kebab-case:</strong> Use <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#clean-energy</code> instead of mixed casing with spaces.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">•</span>
                <span>
                  <strong>Balance broad &amp; narrow terms:</strong> Pair an umbrella category (<code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#coding</code>) with an exact topic (<code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#typescript</code>).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">•</span>
                <span>
                  <strong>Aim for 2 to 5 targeted tags:</strong> Focus on relevance over quantity so user filters stay clean and accurate.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-emerald-700">•</span>
                <span>
                  <strong>Use established presets:</strong> Pick from suggestions like <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#featured</code> or <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#tutorial</code> for cohesive site-wide filtering.
                </span>
              </li>
            </ul>
          </div>

          {/* Don'ts */}
          <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/70 space-y-3">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-xs uppercase tracking-wider">
              <XCircle size={16} className="text-rose-600" />
              <span>Common Pitfalls to Avoid (Don'ts)</span>
            </div>

            <ul className="space-y-2.5 text-xs text-rose-950">
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-700">•</span>
                <span>
                  <strong>Avoid "Tag Stuffing":</strong> Don't add generic hype words like <code className="bg-rose-100 px-1 py-0.5 rounded font-mono text-[10px]">#viral</code>, <code className="bg-rose-100 px-1 py-0.5 rounded font-mono text-[10px]">#trending</code>, or <code className="bg-rose-100 px-1 py-0.5 rounded font-mono text-[10px]">#mustsee</code> if they don't describe the actual topic.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-700">•</span>
                <span>
                  <strong>Avoid punctuation and symbols:</strong> Characters like <code className="bg-rose-100 px-1 py-0.5 rounded font-mono text-[10px]">!?,.@#$%^&*</code> break URL and search matching. Stick to alphanumeric letters and hyphens.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-700">•</span>
                <span>
                  <strong>Don't duplicate the full title:</strong> If your title is "How to Bake Sourdough Bread", avoid creating a single 40-letter tag <code className="bg-rose-100 px-1 py-0.5 rounded font-mono text-[10px]">#howtobakesourdoughbread</code>. Use <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#baking</code> and <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#sourdough</code>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-rose-700">•</span>
                <span>
                  <strong>Don't create near-identical variations:</strong> Pick one form (e.g. <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#poll</code> or <code className="bg-emerald-100 px-1 py-0.5 rounded font-mono text-[10px]">#polls</code>) and remain consistent across your team.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaggingGuidelinesSection;
