import React, { useState, useMemo } from 'react';
import {
  HelpCircle,
  Video,
  Newspaper,
  Image,
  BarChart2,
  HelpCircle as QuizIcon,
  Search,
  CheckCircle2,
  Layers,
  Calendar,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Lightbulb,
  Zap,
  Trash2,
  Sliders,
  Compass,
  AlertOctagon,
  AlertTriangle,
  Code2,
  Eye,
  FileCode,
  FileText,
  Info,
  ArrowUpRight,
  Copy,
  Check,
  Hash,
  ExternalLink,
  Terminal,
  Github,
  GitBranch,
  Wrench,
  RefreshCw,
  Cpu,
  MessageSquareCode,
  Sparkles,
  Globe,
  Play,
  WifiOff,
  Tag,
  ShoppingCart,
  Film,
  HardDrive
} from 'lucide-react';
import { triggerOfflineSimulation } from './OfflineToast';
import { ViewCodeModal, CodeLanguage, FeatureScope } from './ViewCodeModal';
import { TaggingGuidelinesSection } from './TaggingGuidelinesSection';
import {
  ALL_HTTP_STATUS_CODES,
  HttpStatusCodeItem,
  HttpStatusClass
} from '../data/httpStatusCodes';
import {
  ALL_GEMINI_ERRORS,
  GeminiErrorItem,
  GeminiErrorCategory
} from '../data/geminiErrors';
import {
  ALL_CONSOLE_ERRORS,
  ConsoleErrorItem,
  ConsoleErrorCategory
} from '../data/consoleErrors';
import { SoloParentIcon, ParentsIcon } from './ErrorIcons';

interface HelpViewProps {
  onStartTour?: () => void;
}

export type HelpCategory =
  | 'All'
  | 'Videos'
  | 'Shorts'
  | 'News'
  | 'Photos'
  | 'Polls'
  | 'Quiz'
  | 'Products'
  | 'Pages'
  | 'Events'
  | 'Tagging Guidelines'
  | 'Delete'
  | 'Quota'
  | 'Upgrade'
  | 'Internal Storage'
  | 'Status Codes'
  | 'Issues'
  | 'Gemini Errors'
  | 'Console Errors'
  | 'Try Catch';

export interface HelpTopic {
  id: string;
  category: HelpCategory;
  title: string;
  badge: string;
  icon: React.FC<{ size?: number; className?: string }>;
  description: string;
  targetSection?: string;
  createLabel?: string;
  steps: string[];
  tips: string[];
  faqs: { q: string; a: string }[];
  capacityTable?: {
    header: string[];
    rows: string[][];
  };
  fileTypesTable?: {
    header: string[];
    rows: string[][];
  };
  networkTable?: {
    title?: string;
    header: string[];
    rows: string[][];
  };
  expandableStorageTable?: {
    title?: string;
    header: string[];
    rows: string[][];
  };
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'videos-help',
    category: 'Videos',
    title: 'Videos Help & Embedding Guide',
    badge: 'Videos',
    icon: Video,
    targetSection: 'Entertainment',
    createLabel: 'Video',
    description:
      'Learn how to embed video content from major platforms (YouTube, Facebook, Instagram, Threads, Dailymotion) or generate Slideshow Videos from custom photo galleries.',
    steps: [
      'Navigate to any media category in the sidebar (e.g. Entertainment, Coding, Tech) and ensure the "Videos" sub-tab is active.',
      'Click the "Create Video" button located at the top right of the toolbar.',
      'Select your Embed Platform: choose from YouTube, Facebook, Instagram, Threads, Dailymotion, or Slideshow Photos.',
      'Paste the full video URL or configure your slideshow photos and timing intervals.',
      'Enter a clear, descriptive title for the video and optionally add formatted notes or transcripts in the document editor.',
      'Select the Page Location or Event Location to automatically cross-link this video to relevant Pages and Events.',
      'Choose Visibility ("Public" or "Private") and click "Create Video" to save.'
    ],
    tips: [
      'Ensure YouTube URLs are public or unlisted. Shorts, standard watch links, and embed URLs are all automatically parsed.',
      'For Slideshow Photos, upload high-resolution images to produce clear HD slideshow sequences.',
      'Cross-linked videos automatically appear inside the "View Page" or "View Event" detail modal under the Videos sub-tab.'
    ],
    faqs: [
      {
        q: 'Which video platforms are supported?',
        a: 'We support YouTube, Facebook Watch & Reels, Instagram Reels & Videos, Threads video links, Dailymotion, and custom Slideshow Photo compilations.'
      },
      {
        q: 'How does linking videos to Pages or Events work?',
        a: 'When creating a video, select an existing Page or Event from the Location dropdown. The video will be indexed so visitors viewing that specific Page or Event will see it directly in the linked media tab.'
      },
      {
        q: 'Can I edit or delete a video later?',
        a: 'Yes! Click on any video card to open its detail view, or click the menu (⋮) to edit details or delete the video. Deleted items are safely preserved in the Trash with 100-day recovery.'
      }
    ]
  },
  {
    id: 'news-help',
    category: 'News',
    title: 'News & Showbiz Articles Help',
    badge: 'Showbiz News',
    icon: Newspaper,
    targetSection: 'News',
    createLabel: 'Showbiz News',
    description:
      'Publish breaking stories, celebrity news, industry updates, and editorials with cover images and rich document formatting.',
    steps: [
      'Select any dashboard section from the sidebar and switch to the "Showbiz News" (or News) sub-tab.',
      'Click the "Create Showbiz News" button at the top of the screen.',
      'Upload or provide a high-impact Cover Photo URL representing the headline story.',
      'Enter an engaging article title and compose your story using the rich document formatting editor.',
      'Tag the news item with Page Location or Event Location if the story covers a specific entity or live occurrence.',
      'Set the publication status (Published, Draft, or Public) and submit to save.'
    ],
    tips: [
      'Use catchy, informative titles under 80 characters for optimal visibility across card grids.',
      'Add formatting such as bold text, bullet points, and headers in the article editor to improve readability.',
      'Linked news articles will automatically display in the corresponding Page or Event detail tabs.'
    ],
    faqs: [
      {
        q: 'Can I include hyperlinks and formatting in news articles?',
        a: 'Yes, the document editor supports rich formatting, headers, paragraphs, and lists.'
      },
      {
        q: 'What image format is best for news cover photos?',
        a: 'JPG, PNG, and WebP images formatted in 16:9 or 4:3 aspect ratios work best for news preview cards.'
      },
      {
        q: 'How do I organize news by category?',
        a: 'Navigate to the relevant sidebar section (e.g. Entertainment, Music, Sports, Tech) before clicking Create to automatically categorize your story.'
      }
    ]
  },
  {
    id: 'photos-help',
    category: 'Photos',
    title: 'Photos & Gallery Management Help',
    badge: 'Photos',
    icon: Image,
    targetSection: 'Entertainment',
    createLabel: 'Photos',
    description:
      'Upload, organize, and showcase photo albums, multi-image galleries, captions, and interactive slideshow viewports.',
    steps: [
      'Navigate to your desired category and select the "Photos" sub-tab.',
      'Click "Create Photos" in the top toolbar.',
      'Specify the primary Cover Photo which serves as the preview thumbnail.',
      'Add secondary gallery pictures using the "Other Photos" field to build a multi-image album.',
      'Add individual photo captions and descriptions to provide context for each slide.',
      'Attach the photo album to a Page or Event if applicable, then save.'
    ],
    tips: [
      'You can add multiple additional photos to create rich multi-photo slideshow experiences.',
      'Click on any photo card to open the interactive photo slideshow player with fullscreen and navigation controls.',
      'Photos linked to Pages or Events appear automatically inside their dedicated detail popups.'
    ],
    faqs: [
      {
        q: 'How many photos can I include in a single photo post?',
        a: 'You can add a cover photo plus multiple gallery images within your account quota limits.'
      },
      {
        q: 'How does the Slideshow Player work?',
        a: 'When opening a photo item, the built-in Slideshow Player lets viewers navigate through images with keyboard arrow keys or touch swipe gestures.'
      },
      {
        q: 'Can I delete individual pictures?',
        a: 'Yes, while editing a photo album you can add or remove individual photos from the gallery list.'
      }
    ]
  },
  {
    id: 'polls-help',
    category: 'Polls',
    title: 'Interactive Polls & Voting Help',
    badge: 'Polls',
    icon: BarChart2,
    targetSection: 'Entertainment',
    createLabel: 'Polls',
    description:
      'Engage your audience with interactive multiple-choice polls, real-time voting percentages, question customization, and community feedback.',
    steps: [
      'Select any sidebar category and switch to the "Polls" sub-tab.',
      'Click the "Create Polls" button.',
      'Enter your Poll Question in the title/question field.',
      'Add 2 to 10 response options for participants to vote on.',
      'Optionally upload a Cover Image to make the poll visually distinctive in the feed.',
      'Add background context or instructions in the document description field.',
      'Select linked Pages or Events if this poll is part of a specific show or gathering, then publish.'
    ],
    tips: [
      'Keep options concise and distinct to encourage maximum participant response.',
      'Use the live preview on the card to inspect how the percentage bars and vote totals will render.',
      'Link polls to live Events to collect instant audience feedback during streams or broadcasts.'
    ],
    faqs: [
      {
        q: 'How are poll percentages calculated?',
        a: 'Percentages are computed dynamically based on the total number of votes cast across all available options.'
      },
      {
        q: 'Can users change their vote?',
        a: 'Poll options update seamlessly upon user interaction, recording one selection per session.'
      },
      {
        q: 'Can I add more than two options to a poll?',
        a: 'Yes! You can add multiple options using the "+ Add Option" button in the Create Poll modal.'
      }
    ]
  },
  {
    id: 'quiz-help',
    category: 'Quiz',
    title: 'Interactive Quiz & Trivia Help',
    badge: 'Quizzes',
    icon: QuizIcon,
    targetSection: 'Entertainment',
    createLabel: 'Quiz',
    description:
      'Create engaging trivia tests, knowledge quizzes, multi-question challenges, and educational assessments with instant scoring feedback.',
    steps: [
      'Choose a sidebar category and click on the "Quiz" (Quizzes) sub-tab.',
      'Click "Create Quiz" at the top right of the toolbar.',
      'Enter the Quiz Title and an introductory description or instructions.',
      'Add one or more questions. For each question, provide 2 to 4 answer choices.',
      'Mark the Correct Answer radio button for each question so the quiz engine can evaluate scores.',
      'Optionally upload a Cover Graphic to give your trivia quiz an attractive banner.',
      'Link to relevant Pages or Events and click "Create Quiz".'
    ],
    tips: [
      'Create 3 to 10 questions for ideal participant engagement and completion rates.',
      'Test your quiz after publishing by clicking on the quiz card in the dashboard grid.',
      'Quizzes linked to a Page or Event can be directly accessed from the View Page/Event modal.'
    ],
    faqs: [
      {
        q: 'How does quiz scoring work?',
        a: 'When users submit their answers, the quiz engine tallies correct responses and displays immediate percentage and score summaries.'
      },
      {
        q: 'Can I have multiple questions in one quiz?',
        a: 'Yes! You can add unlimited questions per quiz, each with its own set of customized multiple-choice options.'
      },
      {
        q: 'How do I edit existing quiz questions?',
        a: 'Open the quiz card, click the Edit button (or ⋮ menu), modify the questions/answers, and save your changes.'
      }
    ]
  },
  {
    id: 'shorts-help',
    category: 'Shorts',
    title: 'Shorts & Vertical Video Help & Publishing Guide',
    badge: 'Shorts',
    icon: Film,
    targetSection: 'Entertainment',
    createLabel: 'Short',
    description:
      'Learn how to publish vertical videos, TikTok-style short clips, and reel embeds with duration badges and mobile grid views.',
    steps: [
      'Navigate to any media category in the sidebar and select the "Shorts" sub-tab.',
      'Click the "+ Create Short" button at the top right of the toolbar.',
      'Provide the vertical video embed URL or video source link.',
      'Enter a snappy title and description, and set the duration indicator.',
      'Select Page Location or Event Location for cross-platform content aggregation.',
      'Choose visibility and click "Create Short" to publish.'
    ],
    tips: [
      'Shorts render in a mobile-optimized vertical card layout and compact multi-column grid views.',
      'Keep titles concise for quick viewing on mobile screens.',
      'Cross-link shorts to Events for live broadcast highlights.'
    ],
    faqs: [
      {
        q: 'What aspect ratio is best for Shorts?',
        a: 'Vertical 9:16 aspect ratio videos look best in the Shorts feed and grid views.'
      },
      {
        q: 'How do I edit or delete shorts?',
        a: 'Click on any short card or use the more options (⋮) menu to edit or move to trash.'
      }
    ]
  },
  {
    id: 'products-help',
    category: 'Products',
    title: 'Products, E-Commerce & Shopping Cart Help',
    badge: 'Products',
    icon: ShoppingCart,
    targetSection: 'Entertainment',
    createLabel: 'Product',
    description:
      'Learn how to list products with pricing, stock levels, add items to your shopping cart, place orders, and sort by price (low-to-high or high-to-low).',
    steps: [
      'Switch to the "Products" sub-tab in any media category.',
      'Click "+ Create Product" in the header toolbar.',
      'Enter the Product Name, price (in ₱), stock count, and upload product cover photos.',
      'Describe product specifications and features in the document editor.',
      'Save the product to display it instantly in Card View, Grid View, and List View with pricing badges in the footer.'
    ],
    tips: [
      'Use the Sort dropdown in the Products section to sort items by Date, Time, Name, Pricing (Low to High), or Pricing (High to Low).',
      'Buyers can click "Add to Cart" directly from the product card or detail modal.',
      'Access your active cart or past orders via the top header modal buttons.'
    ],
    faqs: [
      {
        q: 'How do I sort products by price?',
        a: 'Use the sort selector in the Products toolbar to select "Pricing: Low to High" or "Pricing: High to Low".'
      },
      {
        q: 'Where does product pricing appear?',
        a: 'Pricing is prominently displayed on product cards, headers, and in the footer meta bar for Grid View.'
      }
    ]
  },
  {
    id: 'pages-help',
    category: 'Pages',
    title: 'Page Creation & Location Management Help',
    badge: 'Pages & Hubs',
    icon: Layers,
    targetSection: 'Pages',
    createLabel: 'Page',
    description:
      'Build hub pages, brand profiles, and topic collections, customize cover banners, and automatically aggregate all linked videos, news, photos, polls, and quizzes using Page Locations.',
    steps: [
      'Click on "Pages" in the left sidebar navigation to enter the Pages Hub.',
      'Click the "+ Create Page" button at the top right of the header.',
      'Enter the Page Title (e.g., "Marvel Cinematic Universe", "Tech Hub", "Daily Vlog").',
      'Assign a unique Page Location tag (e.g., "Hollywood", "Studio A", "Silicon Valley") which links media items across all sections.',
      'Upload or input a high-resolution Cover Photo and provide a detailed page bio or description in the document editor.',
      'Click "Create Page" to publish.',
      'Click on any page card to open the View Page modal and explore all media linked to that page across Videos, News, Photos, Polls, and Quizzes.'
    ],
    tips: [
      'Use memorable, standardized Page Location names to make cross-tagging media seamless across all dashboard categories.',
      'Inside the View Page modal, use the sub-tabs (Videos, Showbiz News, Photos, Polls, Quizzes) and search bar to filter all attached media.',
      'You can edit or update a page anytime by clicking the Edit button on the page card.'
    ],
    faqs: [
      {
        q: 'How do videos, news, shorts, and products appear on my page?',
        a: 'When creating videos, news, shorts, products, photos, polls, or quizzes, select your page in the Page Location dropdown. They will automatically appear inside that Page’s detail popup.'
      },
      {
        q: 'Can I change the cover photo or title later?',
        a: 'Yes, clicking "Edit Page" allows you to modify all attributes without losing any linked media connections.'
      },
      {
        q: 'What happens if I delete a page?',
        a: 'Deleting a page moves it to the Deleted Pages trash. Linked media items remain intact and can be re-linked to other pages.'
      }
    ]
  },
  {
    id: 'internal-storage-help',
    category: 'Internal Storage',
    title: 'Internal Storage & Data Management Help',
    badge: 'Internal Storage',
    icon: HardDrive,
    targetSection: 'Home',
    description:
      'Manage your application internal storage, local cached data, temporary files, and device-side assets. Below are the supported capacity tiers for local data caching.',
    steps: [
      'This section is currently under development.',
      'Internal storage management tools will allow you to view cache size, clear temporary app data, and manage local assets.'
    ],
    capacityTable: {
      header: [
        'Capacity',
        'Image',
        'Video (240p)',
        'Video (360p)',
        'Video (480p)',
        'Video (720p)',
        'Video (1080p)',
        'Video (1440p)',
        'Video (2160p)',
        'Audio',
        'Document',
        'Presentation',
        'Spreadsheet',
        'PDF',
        'Text',
        'Archive',
        'Other File',
        'RTF/Pages',
        'Applications'
      ],
      rows: [
        ['2GB', '~500 photos', '~13 hrs', '~6.5 hrs', '~4 hrs', '~2 hrs', '~1 hr', '~25 mins', '~10 mins', '~400 tracks', '~4,000 files', '~200 decks', '~2,000 sheets', '~1,000 files', '~40,000 files', '~40 archives', '~2,000 files', '~2,000 files', '~20 apps'],
        ['4GB', '~1,000 photos', '~26 hrs', '~13 hrs', '~8 hrs', '~4 hrs', '~2 hrs', '~50 mins', '~20 mins', '~800 tracks', '~8,000 files', '~400 decks', '~4,000 sheets', '~2,000 files', '~80,000 files', '~80 archives', '~4,000 files', '~4,000 files', '~40 apps'],
        ['8GB', '~2,000 photos', '~52 hrs', '~26 hrs', '~16 hrs', '~8 hrs', '~4 hrs', '~1.8 hrs', '~40 mins', '~1,600 tracks', '~16,000 files', '~800 decks', '~8,000 sheets', '~4,000 files', '~160,000 files', '~160 archives', '~8,000 files', '~8,000 files', '~80 apps'],
        ['16GB', '~4,000 photos', '~105 hrs', '~52 hrs', '~32 hrs', '~16 hrs', '~8 hrs', '~3.5 hrs', '~1.5 hrs', '~3,200 tracks', '~32,000 files', '~1,600 decks', '~16,000 sheets', '~8,000 files', '~320,000 files', '~320 archives', '~16,000 files', '~16,000 files', '~160 apps'],
        ['32GB', '~8,000 photos', '~210 hrs', '~105 hrs', '~64 hrs', '~32 hrs', '~16 hrs', '~7 hrs', '~3 hrs', '~6,400 tracks', '~64,000 files', '~3,200 decks', '~32,000 sheets', '~16,000 files', '~640,000 files', '~640 archives', '~32,000 files', '~32,000 files', '~320 apps'],
        ['64GB', '~16,000 photos', '~400 hrs', '~200 hrs', '~120 hrs', '~60 hrs', '~32 hrs', '~14 hrs', '~6 hrs', '~12,800 tracks', '~128,000 files', '~6,400 decks', '~64,000 sheets', '~32,000 files', '~1.2M files', '~1,280 archives', '~64,000 files', '~64,000 files', '~640 apps'],
        ['128GB', '~32,000 photos', '~800 hrs', '~400 hrs', '~240 hrs', '~120 hrs', '~64 hrs', '~24 hrs', '~12 hrs', '~25,600 tracks', '~256,000 files', '~12,800 decks', '~128,000 sheets', '~64,000 files', '~2.5M files', '~2,560 archives', '~128,000 files', '~128,000 files', '~1,280 apps'],
        ['256GB', '~64,000 photos', '~1,680 hrs', '~840 hrs', '~512 hrs', '~256 hrs', '~128 hrs', '~56 hrs', '~24 hrs', '~51,200 tracks', '~512,000 files', '~25,600 decks', '~256,000 files', '~128,000 files', '~5M files', '~5,120 archives', '~256,000 files', '~256,000 files', '~2,560 apps'],
        ['512GB', '~128,000 photos', '~3,200 hrs', '~1,600 hrs', '~960 hrs', '~480 hrs', '~256 hrs', '~96 hrs', '~48 hrs', '~102,400 tracks', '~1M files', '~51,200 decks', '~512,000 sheets', '~256,000 files', '~10M files', '~10,240 archives', '~512,000 files', '~512,000 files', '~5,120 apps'],
        ['1TB', '~256,000 photos', '~6,400 hrs', '~3,200 hrs', '~1,920 hrs', '~960 hrs', '~512 hrs', '~192 hrs', '~96 hrs', '~204,800 tracks', '~2M files', '~102,400 decks', '~1M sheets', '~512,000 files', '~20M files', '~20,480 archives', '~1M files', '~1M files', '~10,240 apps'],
        ['2TB', '~512,000 photos', '~12,800 hrs', '~6,400 hrs', '~3,840 hrs', '~1,920 hrs', '~1,024 hrs', '~384 hrs', '~192 hrs', '~409,600 tracks', '~4M files', '~204,800 decks', '~2M sheets', '~1M files', '~40M files', '~40,960 archives', '~2M files', '~2M files', '~20,480 apps'],
        ['4TB', '~1M photos', '~25,600 hrs', '~12,800 hrs', '~7,680 hrs', '~3,840 hrs', '~2,048 hrs', '~768 hrs', '~384 hrs', '~819,200 tracks', '~8M files', '~409,600 decks', '~4M files', '~2M files', '~80M files', '~80,000 archives', '~4M files', '~4M files', '~40,960 apps']
      ],
    },
    expandableStorageTable: {
      title: 'Expandable Storage (MicroSD, USB OTG, Portable SSD & Cloud Drive)',
      header: [
        'Expandable Capacity',
        'Supported Media Format',
        'Speed Class & Bus Rating',
        'Read / Write Speed',
        'Compatible File System',
        'Ideal Content & Workloads'
      ],
      rows: [
        ['32GB', 'MicroSDHC / USB 2.0 Flash', 'Class 10 / UHS-I (U1) / A1', 'Up to 90 MB/s', 'FAT32', 'Standard photos, MP3 audio, offline documents & spreadsheets'],
        ['64GB', 'MicroSDXC / USB 3.2 Gen 1 Flash', 'UHS-I (U3) / V30 / A1', 'Up to 130 MB/s', 'exFAT', 'Full HD 1080p video, app storage, music collections, PDF archives'],
        ['128GB', 'MicroSDXC / Portable Drive', 'UHS-I (U3) / V30 / A2', 'Up to 160 MB/s', 'exFAT', '4K UHD video recording, high-res photo albums, podcast caches'],
        ['256GB', 'MicroSDXC / USB-C OTG SSD', 'UHS-I (U3) / V30 / A2', 'Up to 180 MB/s (SD) / 450 MB/s (OTG)', 'exFAT / NTFS', 'High-bitrate 4K footage, media archives, gaming installations'],
        ['512GB', 'MicroSDXC / External Portable SSD', 'UHS-I (U3) / V30 / A2 / USB 3.2', 'Up to 200 MB/s (SD) / 540 MB/s (SSD)', 'exFAT / NTFS', 'Pro 4K/60fps video, expansive offline multimedia & database backups'],
        ['1TB', 'MicroSDXC / USB 3.2 Gen 2 SSD', 'SD Express / USB 3.2 Gen 2', 'Up to 900 MB/s (SD Express) / 1,050 MB/s (SSD)', 'exFAT', 'Full system device backups, RAW photo galleries, video editing projects'],
        ['2TB', 'MicroSDXC (SD Express) / NVMe SSD', 'PCIe Gen 3x1 / Thunderbolt 3', 'Up to 985 MB/s (SD) / 2,000 MB/s (NVMe)', 'exFAT', 'High-resolution multicam video editing, complete system images & virtual disks'],
        ['4TB+', 'External USB4 NVMe / Cloud Storage', 'PCIe Gen 4 / Thunderbolt 4 / Cloud Object', 'Up to 2,800+ MB/s', 'exFAT / Cloud Storage', 'Enterprise archives, multi-camera RAW streams, master cold backups']
      ]
    },
    networkTable: {
      title: 'Network Generations (2G, 3G, 4G, 5G, 6G) Cache & Transfer Benchmark',
      header: [
        'Storage & Network Tier',
        '2G',
        '3G',
        '4G',
        '5G',
        '6G'
      ],
      rows: [
        ['Download Bandwidth', '40 - 384 Kbps', '2 - 42 Mbps', '100 - 1,000 Mbps (1 Gbps)', '1 - 20 Gbps', '100 Gbps - 1 Tbps'],
        ['Latency / Ping', '300 - 1,000 ms', '100 - 200 ms', '30 - 50 ms', '1 - 5 ms', '< 0.1 ms (Sub-ms)'],
        ['Technology Standard', 'GSM / GPRS / EDGE', 'UMTS / HSPA+', 'LTE / LTE-Advanced', '5G NR (Sub-6 / mmWave)', 'Terahertz (THz) & AI Native'],
        ['Supported Video Stream', 'Audio / Low Text Only', '240p - 360p Standard', '720p - 1080p Full HD', '4K UHD / 8K VR 60fps', '16K Immersive & Holographic'],
        ['2GB Cache Sync Time', '~24 - 48 Hours', '~12 - 20 Minutes', '~25 - 45 Seconds', '~2 - 5 Seconds', '< 0.05 Seconds (Instant)'],
        ['4GB Cache Sync Time', '~48 - 96 Hours', '~25 - 40 Minutes', '~50 - 90 Seconds', '~4 - 10 Seconds', '< 0.1 Seconds (Instant)'],
        ['8GB Cache Sync Time', '~4 - 8 Days', '~50 - 80 Minutes', '~1.5 - 3 Minutes', '~8 - 20 Seconds', '< 0.2 Seconds (Instant)'],
        ['16GB Cache Sync Time', '~8 - 16 Days', '~1.5 - 3 Hours', '~3 - 6 Minutes', '~15 - 40 Seconds', '< 0.5 Seconds (Instant)'],
        ['32GB Cache Sync Time', '~16 - 32 Days', '~3 - 6 Hours', '~6 - 12 Minutes', '~30 - 80 Seconds', '< 1 Second (Instant)'],
        ['64GB Cache Sync Time', '~1 - 2 Months', '~6 - 12 Hours', '~12 - 25 Minutes', '~1 - 3 Minutes', '~1 - 2 Seconds'],
        ['128GB Cache Sync Time', '~2 - 4 Months', '~12 - 24 Hours', '~25 - 50 Minutes', '~2 - 6 Minutes', '~2 - 4 Seconds'],
        ['256GB Cache Sync Time', '~4 - 8 Months', '~1 - 2 Days', '~50 - 100 Minutes', '~4 - 12 Minutes', '~4 - 8 Seconds'],
        ['512GB Cache Sync Time', '~8 - 16 Months', '~2 - 4 Days', '~1.5 - 3 Hours', '~8 - 25 Minutes', '~8 - 16 Seconds'],
        ['1TB Cloud Sync Time', '~1.5 - 3 Years', '~4 - 8 Days', '~3 - 6 Hours', '~15 - 50 Minutes', '~15 - 30 Seconds'],
        ['2TB Cloud Sync Time', '~3 - 6 Years', '~8 - 16 Days', '~6 - 12 Hours', '~30 - 100 Minutes', '~30 - 60 Seconds'],
        ['4TB Cloud Sync Time', '~6 - 12 Years', '~16 - 32 Days', '~12 - 24 Hours', '~1 - 3 Hours', '~1 - 2 Minutes'],
        ['App Offline Sync Mode', 'Strict Offline Mode Only', 'Text & Thumbnail Mode', 'Standard Cloud Sync', 'Ultra-Fast Direct Stream', 'Instant Holographic Cloud']
      ]
    },
    tips: [
      'Check back soon for advanced storage cleanup utilities.',
      'Local storage helps maintain performance while offline.'
    ],
    faqs: [
      {
        q: 'When will storage management tools be available?',
        a: 'We are actively developing utilities to help you manage and optimize local storage.'
      }
    ]
  },
  {
    id: 'events-help',
    category: 'Events',
    title: 'Event Scheduling & Live Coverage Help',
    badge: 'Events & Live',
    icon: Calendar,
    targetSection: 'Events',
    createLabel: 'Event',
    description:
      'Master event scheduling, start/end dates, timezone management, physical/virtual Event Locations, live coverage status, and media aggregation for festivals, conferences, and streams.',
    steps: [
      'Click "Events" in the sidebar navigation.',
      'Click "+ Create Event" in the top header.',
      'Enter the Event Name and select its Start Date/Time and End Date/Time.',
      'Set the Event Location (e.g., "Madison Square Garden", "Online Stream", "Main Stage") to link event-specific broadcasts and content.',
      'Upload a Cover Banner image and provide the event agenda, ticket info, or stream notes in the document editor.',
      'Select the event status (Scheduled, Live, Completed, or Draft) and save.'
    ],
    tips: [
      'Set events to "Live" during broadcasts to highlight active sessions in the dashboard.',
      'Link live stream videos, photo galleries, and real-time polls to the event location so attendees have a unified live hub.',
      'Use the search and date filters in the Events manager to quickly locate upcoming or archived events.'
    ],
    faqs: [
      {
        q: 'How does event media linking work?',
        a: 'Any media item created with this Event’s Location tag will automatically populate the Videos, News, Photos, Polls, and Quizzes tabs inside the View Event detail modal.'
      },
      {
        q: 'Can I schedule multi-day events?',
        a: 'Yes, set distinct Start and End dates to cover single-day or multi-day conventions.'
      },
      {
        q: 'Can I restore an event if deleted accidentally?',
        a: 'Yes, deleted events are safely held in the Deleted Events trash for 100 days.'
      }
    ]
  },
  {
    id: 'delete-help',
    category: 'Delete',
    title: 'Delete & Trash Recovery Help (100-Day Safe Retention)',
    badge: 'Trash & Recovery',
    icon: Trash2,
    targetSection: 'Home',
    description:
      'Understand the trash workflow, 100-day safe retention policy, one-click restoration, permanent cleanup, and search filters for deleted videos, news, photos, polls, quizzes, pages, and events.',
    steps: [
      'To delete any active item, click the menu (⋮) on its card or detail modal and choose "Delete". Confirm the prompt.',
      'The item is safely moved to the Deleted Trash bin and immediately removed from public feeds.',
      'To view deleted content, click the "Deleted [Type]" button on the top toolbar or header in any section.',
      'Inside the Deleted Modal, browse all deleted items with their deletion timestamp, original location, and days remaining.',
      'Click "Restore" to instantly return an item to active status with all linked content preserved.',
      'Click "Permanently Delete" to irrevocably remove the item and free up quota storage.'
    ],
    tips: [
      'All deleted items are retained for 100 full days before automatic expiration, preventing accidental data loss.',
      'Restoring an item restores all its metadata, views, comments, options, and location tags without corruption.',
      'Use the search bar inside the Deleted Modal to find deleted content quickly by title or ID.'
    ],
    faqs: [
      {
        q: 'How long do items stay in the trash before being permanently erased?',
        a: 'Items remain recoverable for 100 days from their deletion date.'
      },
      {
        q: 'Does deleting an item free up my quota immediately?',
        a: 'Soft-deleted items count toward quota until permanently deleted or restored. Use "Permanently Delete" in the Trash modal to instantly reclaim capacity.'
      },
      {
        q: 'Can I restore multiple items at once?',
        a: 'You can individually review and restore any item with a single click from the Deleted Modal.'
      }
    ]
  },
  {
    id: 'quota-help',
    category: 'Quota',
    title: 'Quota & Storage Management Help',
    badge: 'Quota & Limits',
    icon: Sliders,
    targetSection: 'Quota',
    description:
      'Monitor your real-time resource consumption, understand tier allowances across all media types, track cloud database limits, and avoid quota overages.',
    steps: [
      'Click "Quota" in the sidebar navigation to open the Resource Monitor.',
      'Review the overall Storage Meter showing used capacity vs total storage allowance.',
      'Inspect individual breakdown gauges for Videos, News Articles, Photo Albums, Polls, Quizzes, Pages, and Events.',
      'Check the Daily API and Generation limits to ensure uninterrupted AI and slideshow processing.',
      'If your quota approaches 80% or 100%, consider archiving/permanently deleting old trash or upgrading to a higher plan.'
    ],
    tips: [
      'Regularly empty items from the Deleted Trash to free up storage space.',
      'Use optimized image formats (WebP/JPG) for cover photos to stay well within photo storage ceilings.',
      'The Quota dashboard refreshes in real-time as you create or delete content.'
    ],
    faqs: [
      {
        q: 'What happens when I reach 100% of my quota limit?',
        a: 'You will be notified to either clean up unused items in your Trash or upgrade your plan to unlock expanded limits.'
      },
      {
        q: 'How often do daily quotas reset?',
        a: 'Daily request and processing quotas reset automatically every 24 hours at midnight UTC.'
      },
      {
        q: 'Do deleted items consume quota?',
        a: 'Soft-deleted items in the 100-day trash retain their slot until permanently deleted or restored.'
      }
    ]
  },
  {
    id: 'upgrade-help',
    category: 'Upgrade',
    title: 'Upgrade & Subscription Plans Help',
    badge: 'Upgrade Plans',
    icon: Zap,
    targetSection: 'Upgrade',
    description:
      'Compare plan tiers (Free Starter, Creator Pro, Enterprise VIP), discover premium capabilities (unlimited items, priority cloud storage, custom branding, HD export), and manage billing.',
    steps: [
      'Click "Upgrade" in the sidebar to open the pricing and plan comparison dashboard.',
      'Compare the feature matrix across Starter (Free), Creator Pro, and Enterprise tiers.',
      'Select your preferred billing cycle (Monthly or Annual with 20% discount).',
      'Click "Upgrade to Pro" or "Get Enterprise" to initiate the upgrade flow.',
      'Once activated, your quota limits increase instantly without any downtime or data migration needed.'
    ],
    tips: [
      'Annual billing saves 20% compared to monthly subscriptions.',
      'Creator Pro is ideal for active content creators needing unlimited video embeds, news articles, and custom page locations.',
      'Enterprise tier includes dedicated support, custom domain mapping, and white-label branding options.'
    ],
    faqs: [
      {
        q: 'Can I switch plans or cancel at any time?',
        a: 'Yes, you can upgrade, downgrade, or cancel your subscription at any time with prorated adjustments.'
      },
      {
        q: 'Will my existing content be affected when I upgrade?',
        a: 'No, all existing pages, events, shopping products, videos, news, photos, polls, and quizzes are automatically preserved with higher quotas.'
      },
      {
        q: 'What payment methods are supported?',
        a: 'We accept all major credit cards, debit cards, PayPal, and Google Pay through secure checkout.'
      }
    ]
  },
  {
    id: 'status-codes-help',
    category: 'Status Codes',
    title: 'HTTP Status Codes Directory (1xx, 2xx, 3xx, 4xx, 5xx, 6xx, 7xx, 8xx)',
    badge: 'Status Codes (1xx–8xx)',
    icon: AlertOctagon,
    targetSection: 'Status Codes',
    description:
      'Complete RFC reference directory for HTTP status codes across all standard classes: 1xx Informational, 2xx Success, 3xx Redirection, 4xx Client Errors (Solo Parent Icon), 5xx Server Errors (Parents Icon), 6xx Edge, 7xx Dev, and 8xx Service Mesh.',
    steps: [
      'Navigate to "Status Codes" in the Help Center to access the interactive status code directory.',
      'Filter by category pills: "1xx Informational", "2xx Success", "3xx Redirection", "4xx Client Errors", "5xx Server Errors", "6xx Edge", "7xx Dev", or "8xx Mesh".',
      'Use the live search bar to quickly locate any status code by number (e.g., 200, 301, 404, 500, 600, 701, 800) or by descriptive name.',
      'Review RFC technical specifications, status code meanings, and family icon badges (Solo Parent Icon for 4xx, Parents Icon for 5xx).',
      'Click "View Popup" on any status code card to launch the modal popup with "View Details" and "Preview Code" sub-tabs.',
      'Click the "Copy" button on any status code card to quickly copy code numbers and standard names for API documentation and debugging.'
    ],
    tips: [
      '1xx Informational (100–103): Provisional responses indicating request receipt; client continues sending data.',
      '2xx Success (200–226): Confirms request was received, understood, and successfully processed by the server.',
      '3xx Redirection (300–308): Further action required; client must follow new URI location headers to complete request.',
      '4xx Client Error (400–451): Client-side faults (bad syntax, missing auth, not found) badged with the Solo Parent Icon.',
      '5xx Server Error (500–511): Origin server failures (internal crash, gateway timeouts) badged with the Parents Icon.',
      'Use 301 for permanent URL changes to preserve SEO ranking, and 302/307 for temporary URL diversions.'
    ],
    faqs: [
      {
        q: 'What are the 5 standard classes of HTTP status codes (1xx, 2xx, 3xx, 4xx, 5xx)?',
        a: 'HTTP response status codes are grouped into five standard classes: 1xx Informational (request received, continuing process), 2xx Success (action successfully received and accepted), 3xx Redirection (further action must be taken to complete request), 4xx Client Error (request contains bad syntax or cannot be fulfilled), and 5xx Server Error (server failed to fulfill an apparently valid request).'
      },
      {
        q: 'What status codes are in the 1xx Informational class?',
        a: 'The 1xx class includes 100 Continue (proceed with body), 101 Switching Protocols (e.g. HTTP to WebSocket), 102 Processing (WebDAV in-flight), and 103 Early Hints (preloading critical link headers before final response).'
      },
      {
        q: 'What status codes are in the 2xx Success class?',
        a: 'The 2xx class includes 200 OK (standard success), 201 Created (new resource created), 202 Accepted (queued for asynchronous processing), 203 Non-Authoritative Information, 204 No Content, 205 Reset Content, 206 Partial Content, 207 Multi-Status (WebDAV), 208 Already Reported (WebDAV), and 226 IM Used.'
      },
      {
        q: 'What status codes are in the 3xx Redirection class?',
        a: 'The 3xx class includes 300 Multiple Choices, 301 Moved Permanently (permanent redirect), 302 Found (temporary redirect), 303 See Other (redirect to GET), 304 Not Modified (cached copy valid), 305 Use Proxy, 307 Temporary Redirect (preserves HTTP method), and 308 Permanent Redirect (preserves HTTP method).'
      },
      {
        q: 'Which error codes have the Solo Parent Icon?',
        a: 'All 29 standard 4xx Client Error codes are badged with the Solo Parent Icon: 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 421, 422, 423, 424, 425, 426, 428, 429, 431, and 451.'
      },
      {
        q: 'Which error codes have the Parents Icon?',
        a: 'All 11 standard 5xx Server Error codes are badged with the Parents Icon: 500, 501, 502, 503, 504, 505, 506, 507, 508, 510, and 511.'
      },
      {
        q: 'Can I preview what an error page looks like?',
        a: 'Yes, clicking "View Error Page" in the Errors section renders the exact responsive error layout with custom headers, diagnostic recommendations, and return actions.'
      }
    ]
  },
  {
    id: 'issues-help',
    category: 'Issues',
    title: 'How to Fix Process Completed with Exit Code 1 (GitHub & Google AI Studio)',
    badge: 'GitHub & Google AI Studio Fix',
    icon: AlertTriangle,
    targetSection: 'Issues',
    description:
      'Complete developer guide for diagnosing and fixing "Process completed with exit code 1." across Google AI Studio build environments, GitHub Actions CI/CD workflows, and local TypeScript/npm runners—including Prompt Start and End text formatting.',
    steps: [
      'Locate the failing command in stderr: In Google AI Studio, look at the terminal output logs of "compile_applet" or "lint_applet". In GitHub Actions, expand the failed step in the Workflow Run Summary.',
      'Diagnose the root cause: Check for TypeScript compiler errors (e.g. "error TS2304: Cannot find name \'Mail\' or \'Plus\'"), uninstalled npm packages, or missing environment variables.',
      'Format bug-fix prompts with Prompt Start and End text: When asking an AI model or writing issue reports, encapsulate the error context between explicit boundary delimiters (e.g., <PROMPT_START> and <PROMPT_END> or --- BEGIN PROMPT --- and --- END PROMPT ---) to prevent prompt injection and truncation.',
      'Fix in Google AI Studio: Add missing symbol imports to the top of your TSX/JSX file (e.g. import { Mail, Plus } from "lucide-react";), install missing dependencies with install_applet_package, and re-run "npm run lint".',
      'Fix in GitHub Actions: Ensure node-version in .github/workflows/*.yml matches your runtime (Node 20.x), add missing repository secrets under Settings -> Secrets and variables -> Actions, and commit an updated package-lock.json so "npm ci" succeeds.',
      'Verify clean exit code 0: Run "npm run lint && npm run build" locally or in AI Studio. When the command executes without assertion errors, check "echo $?" to confirm it returns 0 (Success).',
      'Test live in View Code: Click "Inspect in View Code (Exit Code 1)" and toggle "Preview Code" to test the interactive terminal auto-fix simulation.'
    ],
    tips: [
      'Exit Code 0 means Success (No Errors), while Exit Code 1 signals an unhandled POSIX fatal execution failure.',
      'Always frame issue prompts with Prompt Start and End text (e.g., <PROMPT_START> ... <PROMPT_END>) to instruct models to only produce targeted code replacements without placeholders.',
      'In GitHub Actions, CI=true turns linter warnings into blocking errors. Always run "npm run lint" before pushing commits.',
      'Never commit package.json modifications without running "npm install" to synchronize package-lock.json, otherwise GitHub Actions "npm ci" will abort with exit code 1.',
      'In Google AI Studio, use the 4th dropdown menu ("4. Issues") in View Code to inspect the full ProcessCompletedWithExitCode1.log diagnostic template.',
      'For missing icons or UI helpers, inspect line and column numbers reported in the tsc error trace (e.g., ViewCodeModal.tsx:2428:20).'
    ],
    faqs: [
      {
        q: 'What is Prompt Start and End Text and why should I use it for Issues Help?',
        a: 'Prompt Start and End Text are explicit boundary markers (such as <PROMPT_START> ... <PROMPT_END> or --- BEGIN PROMPT --- ... --- END PROMPT ---) that encapsulate user instructions, diagnostic logs, and error traces. They prevent prompt truncation, block prompt injection, and clearly instruct AI coding models where the issue context starts and where output constraints end.'
      },
      {
        q: 'How do I fix "Process completed with exit code 1." in Google AI Studio?',
        a: 'In Google AI Studio, this error typically occurs during compile_applet or lint_applet when tsc --noEmit detects TypeScript errors (such as error TS2304 for undeclared identifiers like Mail or Plus). To fix it: 1) Open the file referenced in the error log, 2) Add the missing imports at the top of the file, 3) If an external package is missing, install it with install_applet_package, 4) Re-run the applet build to verify that the exit code transitions from 1 to 0.'
      },
      {
        q: 'How do I fix "Process completed with exit code 1." in GitHub Actions?',
        a: 'In GitHub Actions, a step fails with exit code 1 if any script command in your workflow exits with non-zero status. Fix it by: 1) Clicking on the failed workflow run in the "Actions" tab and expanding the red step to see the exact error, 2) Ensuring your workflow uses the correct Node version (actions/setup-node@v4 with node-version: 20), 3) Making sure package-lock.json is committed and synced with package.json so "npm ci" does not fail, 4) Configuring missing secrets in GitHub Repository Settings -> Secrets and variables -> Actions.'
      },
      {
        q: 'What are the recommended Prompt Start and End Text templates for debugging?',
        a: 'Popular formats include: 1) XML tag format (<PROMPT_START> and <PROMPT_END>), 2) Markdown horizontal rules (--- BEGIN ISSUE FIX PROMPT --- and --- END ISSUE FIX PROMPT ---), and 3) Custom delimiters. You can generate, customize, and copy these directly using the "Prompt Start & End Text" tab in Issues Help.'
      },
      {
        q: 'How do I resolve "error TS2304: Cannot find name \'Mail\' or \'Plus\'"?',
        a: 'This error happens when JSX references component or icon identifiers without importing them. Resolve it by updating your import statement at line 1-50 of the component: import { Mail, Plus } from "lucide-react"; and then running npm run lint to confirm all references resolve cleanly.'
      },
      {
        q: 'Why does a build succeed locally but fail with exit code 1 in GitHub Actions?',
        a: 'GitHub Actions runners execute in a pristine environment with CI=true, strict case-sensitive file systems (Ubuntu Linux), and use "npm ci" instead of "npm install". Discrepancies usually come from: 1) File path capitalization differences (e.g. Component.tsx vs component.tsx), 2) Diverged package-lock.json, 3) Missing environment variables not defined in GitHub repository secrets, or 4) Linter warnings treated as errors in CI mode.'
      },
      {
        q: 'How can I check the exit code in my terminal?',
        a: 'In bash or zsh, run "echo $?" immediately after running a command. A return value of 0 means the command completed successfully. Any value of 1 or greater indicates a failure that will trigger "Process completed with exit code 1" in CI runners.'
      }
    ]
  },
  {
    id: 'gemini-errors-help',
    category: 'Gemini Errors',
    title: 'List of Gemini Errors & AI Troubleshooting Directory',
    badge: 'Gemini AI Errors',
    icon: Sparkles,
    targetSection: 'Gemini',
    description:
      'Complete diagnostic directory for Google Gemini and multimodal image generation errors—including 429 Resource Exhausted (Image Tokens quota), 503 Model Overloaded, 403 Vertex AI method restrictions, content safety filters, and model deprecation fixes.',
    steps: [
      'Locate the Gemini error code or message received during AI Chat or AI Image Generation (e.g. 429 RESOURCE_EXHAUSTED, 503 UNAVAILABLE, or FINISH_REASON_SAFETY).',
      'Filter the Gemini Errors Directory below by category: "Rate Limit & Quota", "Server & Capacity", "Auth & Permissions", "Safety & Policy", or "Input & Syntax".',
      'If you encounter "429 RESOURCE_EXHAUSTED" or "Image tokens quota reached", check your active tier allocation in the Quota view or upgrade to increase monthly image tokens and prompts.',
      'If you encounter "503 UNAVAILABLE / Model Overloaded", the Google neural cluster is under heavy demand; wait 5 seconds and click "Try Again" or switch to gemini-3.1-flash-lite-image.',
      'If you encounter "403 PERMISSION_DENIED (Vertex AI only method)", ensure you are invoking the Interactions API (ai.interactions.create) rather than enterprise-only generateImages methods.',
      'If you receive "FINISH_REASON_SAFETY", revise sensitive prompt keywords into neutral descriptive terms without disallowed themes.',
      'Click the "Copy" button on any error card to quickly copy error codes, causes, and recommended solutions for debugging.'
    ],
    tips: [
      'Monthly Image Tokens and Gemini prompts reset automatically with your monthly billing cycle.',
      'Always use official recommended models: gemini-3.8-flash for chat, gemini-3.1-flash-image for visual generation, and gemini-3.1-pro-preview for advanced coding and reasoning.',
      'Never hardcode API keys in frontend code; all Gemini SDK calls run securely through backend /api/gemini routes.',
      'The Gemini Image Generator includes automated fallback to ensure high availability during traffic surges.',
      'Use the Interactive Gemini Errors Directory below to search and copy any error details.'
    ],
    faqs: [
      {
        q: 'What causes "429 RESOURCE_EXHAUSTED" or "Image tokens quota reached"?',
        a: 'This occurs when your plan\'s monthly allowance of Gemini chat prompts or Image Tokens has been reached (10 tokens for Free, 50 for Bronze, 100 for Silver, 250 for Ruby, 500 for Gold, 1,000 for Diamond, and unlimited for Platinum & above). Upgrading your plan immediately restores capacity.'
      },
      {
        q: 'How do I resolve "503 UNAVAILABLE / The model is overloaded"?',
        a: 'This is a transient server capacity message from Google AI Studio when global demand spikes. The app automatically retries with secondary image engines, or you can click "Try Again" in the error popup after a few seconds.'
      },
      {
        q: 'Why did I receive "This method is only supported by the Gemini Enterprise Agent Platform"?',
        a: 'The ai.models.generateImages method is exclusively available on Vertex AI Enterprise. For Google AI Studio Developer API keys, use the native Interactions API: ai.interactions.create with models like gemini-3.1-flash-image.'
      },
      {
        q: 'What should I do if my prompt triggers "FINISH_REASON_SAFETY"?',
        a: 'Gemini has strict safety filters for harassment, hate speech, dangerous activities, and adult visual content. Reframe your prompt with creative artistic descriptions (lighting, composition, colors, cartoon or cinematic styles) and avoid sensitive keywords.'
      },
      {
        q: 'Which models are deprecated and should not be used?',
        a: 'Never use gemini-1.5-flash, gemini-1.5-pro, or legacy gemini-pro. Instead, use gemini-3.8-flash (General Chat), gemini-3.1-pro-preview (Complex STEM/Code), and gemini-3.1-flash-image (High-Quality Images).'
      }
    ]
  },
  {
    id: 'console-errors-help',
    category: 'Console Errors',
    title: 'Browser Console Errors & Developer Runtime Directory',
    badge: 'Console & Runtime',
    icon: Terminal,
    targetSection: 'Console Errors',
    description:
      'Complete diagnostic directory for browser JavaScript exceptions, React runtime errors, CORS policy blocks, unhandled promise rejections, network failures, and Firebase auth/permission console errors.',
    steps: [
      'Open Browser Developer Tools: Press F12 or right-click anywhere on the page and select "Inspect", then switch to the "Console" tab.',
      'Locate the red error message entry in the console output stream (e.g. "Uncaught TypeError", "CORS policy block", "FirebaseError: permission-denied").',
      'Match your error against the Console Errors Directory below to inspect root causes, stack traces, and recommended code fixes.',
      'For React Component exceptions ("Minified React error #31" or "Cannot update a component while rendering"), inspect the line number listed in the stack trace.',
      'For CORS or Network errors ("Access to XMLHttpRequest blocked by CORS policy"), verify server-side CORS headers or API proxy configurations.',
      'For Firebase errors ("FirebaseError: [auth/user-not-found]"), check user authentication state and Firestore security rules.',
      'Use the "Copy Error & Fix" button on any console error card to copy the code solution directly.'
    ],
    tips: [
      'Filter browser console logs by clicking "Errors" in DevTools to hide verbose log and debug messages.',
      'Preserve log history across page refreshes by enabling "Preserve log" in Chrome or Firefox DevTools settings.',
      'Never ignore React unique key warnings ("Warning: Each child in a list should have a unique key prop") as they impact DOM rendering performance.',
      'Use the Interactive Console Errors Explorer below to filter and search solutions for any runtime exception.'
    ],
    faqs: [
      {
        q: 'What causes "Uncaught TypeError: Cannot read properties of undefined"?',
        a: 'This happens when trying to access a property or method on a variable that evaluates to undefined or null. Use optional chaining (e.g., user?.profile?.name) or nullish coalescing to safely access nested properties.'
      },
      {
        q: 'How do I fix "Access to XMLHttpRequest at ... from origin ... blocked by CORS policy"?',
        a: 'Cross-Origin Resource Sharing (CORS) blocks requests when the API server does not include "Access-Control-Allow-Origin" headers for the client domain. Resolve it by configuring backend CORS middleware or using local Vite server-side proxy routes (/api/*).'
      },
      {
        q: 'Why am I getting "FirebaseError: Missing or insufficient permissions"?',
        a: 'Firestore security rules reject the read or write request because the user is not authenticated or lacks required document ownership/RBAC roles. Update firestore.rules or verify currentUser authentication state.'
      },
      {
        q: 'How do I resolve "Warning: Each child in a list should have a unique key prop"?',
        a: 'In React, every element rendered inside an array mapping (.map()) must have a unique "key" prop (e.g., key={item.id}). Avoid using index as key if items can be reordered or deleted.'
      },
      {
        q: 'What does "Unhandled Promise Rejection" mean?',
        a: 'An async function or Promise threw an error that was not caught with a .catch() block or try/catch statement. Wrap async calls in try/catch blocks to gracefully handle network or API failures.'
      }
    ]
  },
  {
    id: 'try-catch-help',
    category: 'Try Catch',
    title: 'Try Catch Blocks & Exception Handling Guide (fetch async, .then() & catch (e) with console.log, console.warn & console.error)',
    badge: 'fetch async .then() & catch (e)',
    icon: Code2,
    targetSection: 'Try Catch',
    description:
      'Master modern asynchronous and synchronous error handling in JavaScript, TypeScript, and React: fetch async/await with try...catch...finally, Promise-based .then().catch(e) chaining, hybrid inline fallback recovery, HTTP response.ok validation guards, TypeScript unknown error narrowing, and three-tier diagnostic logging (console.log, console.warn, console.error).',
    steps: [
      'Basic Try-Catch Syntax: Enclose statements that might throw runtime exceptions inside the "try" block. If any error occurs, execution immediately shifts to the "catch (e)" block without crashing the page.',
      'The Fetch Async Promise Lifecycle: When using fetch(url) in an async function, execution yields a Promise. Error handling requires three checkpoints: network connectivity, HTTP response status validation, and JSON payload deserialization.',
      'The HTTP Status Trap (Why fetch() Doesn\'t Auto-Reject): Unlike Axios or jQuery, standard browser fetch() will NEVER reject a Promise on HTTP 404, 500, 401, or 503 errors! A fetch() Promise ONLY rejects on network disconnects, DNS failures, or CORS blocks.',
      'Bridge fetch() to catch (e) with response.ok: To ensure HTTP errors enter your catch (e) or .catch(e) handler, you MUST validate: "if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);".',
      'Pattern 1 — Async / Await with try...catch(e): Use linear async/await for readability: "try { const res = await fetch(url); if (!res.ok) throw new Error(...); const data = await res.json(); return data; } catch (e: unknown) { console.error(e); } finally { setLoading(false); }".',
      'Pattern 2 — Promise-Based fetch().then().catch(e): Use chain composition when piping asynchronous transforms: "fetch(url).then(res => { if (!res.ok) throw new Error(...); return res.json(); }).then(data => setData(data)).catch(e => setError(e));". All errors in any .then() step cascade down to the terminal .catch(e).',
      'Pattern 3 — Hybrid Async with Inline .catch(e) Fallback: Provide zero-crash defaults without breaking the outer async routine: "const stories = await fetch(\'/api/stories\').then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))).catch(e => { console.warn(e); return fallbackCache; });".',
      'Three-Tier Logging in catch (e): Structure your error handling using console.log for diagnostic context & recovery info, console.warn for non-fatal/recoverable fallback states, and console.error for unhandled/critical exceptions with stack traces.',
      'Use console.log(e) for Diagnostics & Recovery: In catch (e), record operational parameters, execution duration, and fallback recovery messages (e.g. "Restored state from IndexedDB") without triggering noisy alert monitors.',
      'Use console.warn(e) for Graceful Degradation: Log non-fatal issues (like temporary network timeouts, missing non-critical assets, or corrupted local cache reset) using console.warn to flag attention in DevTools without logging a fatal error.',
      'Use console.error(e) for Fatal & Unrecoverable Failures: Log critical faults (like server 500 crashes, failed database transactions, or unhandled exceptions) using console.error and include e.stack to capture full call traces for telemetry.',
      'Prevent Hanging Requests with AbortController: Always pass an AbortController signal to fetch: "const ctrl = new AbortController(); const id = setTimeout(() => ctrl.abort(), 8000); fetch(url, { signal: ctrl.signal })". In catch (e), detect timeouts with "if (e instanceof DOMException && e.name === \'AbortError\')".',
      'Safely Parse JSON Data: Wrap all JSON.parse() and localStorage.getItem() operations inside a try-catch block to prevent fatal "SyntaxError: Unexpected token" exceptions on malformed strings.',
      'Type-Safe Error Handling in TypeScript: In modern TypeScript, catch parameter (e) is typed as "unknown". Narrow it safely using "if (e instanceof Error) { ... }" or type guards before accessing "e.message" or "e.stack".',
      'Always Use the "finally" Block for Cleanup: Use "finally" for operations that MUST execute regardless of whether the try block succeeds or throws (such as setLoading(false), clearing timers, or releasing locks).',
      'Test in the Interactive Try-Catch Blocks Playground below: Switch between real-world architectural code patterns (fetch async then catch (e), catch (e) Logging Tiers, Async Fetch, JSON Parse, Firebase Rules, State Spinners) and run the live simulation.'
    ],
    tips: [
      'Remember the golden rule of fetch: 404 Not Found and 500 Server Error resolve successfully in fetch()! Always check "if (!response.ok) throw new Error(...)" so catch (e) or .catch(e) triggers.',
      'Differentiate console.log, console.warn, and console.error inside catch (e) to prevent alert fatigue: console.log for telemetry, console.warn for graceful fallbacks, and console.error for fatal disruptions.',
      'When combining fetch with async/await, unhandled promise rejections occur if you omit "await" inside try { ... } — write "const data = await response.json();" rather than returning the raw promise.',
      'Inline .catch(e) returns fallback values: "const profile = await fetchProfile().catch(() => defaultProfile);". This avoids nesting full try-catch blocks for non-essential calls.',
      'Pass timeout signals with AbortController: "const signal = AbortSignal.timeout(5000);" in modern browsers simplifies timeout error handling in fetch.',
      'When logging in catch (e), pass an explanatory label and context object: console.error("[StorySync Failure]:", { storyId, timestamp }, e);',
      'Always log e.stack with console.error so production telemetry and DevTools show the exact file, function, and line number where the exception originated.',
      'Always pair loading state setters with finally: try { setLoading(true); ... } finally { setLoading(false); } ensures spinners never get permanently stuck.',
      'In browser DevTools, filter console streams by clicking "Info" (for console.log), "Warnings" (for console.warn), and "Errors" (for console.error) to debug efficiently.'
    ],
    faqs: [
      {
        q: 'How does "fetch async then catch (e)" work in modern JavaScript and TypeScript?',
        a: 'The "fetch async then catch (e)" paradigm encompasses both async/await and Promise chaining patterns. In async/await, you write "try { const res = await fetch(url); if (!res.ok) throw new Error(`HTTP ${res.status}`); const data = await res.json(); return data; } catch (e: unknown) { console.error(e); }". In Promise chaining, you write "fetch(url).then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); }).then(data => setData(data)).catch(e => setError(e));". In both patterns, any network failure, HTTP status assertion, or JSON parsing syntax error is captured by catch (e).'
      },
      {
        q: 'Why doesn\'t fetch() throw or trigger .catch(e) on HTTP 404 or 500 status codes?',
        a: 'By design in the W3C Fetch specification, fetch() only rejects the Promise if the request cannot be completed at the transport layer (e.g. offline, DNS failure, aborted connection, or CORS violation). An HTTP 404 or 500 response is considered a valid HTTP transaction by the browser, so the Promise resolves with "response.ok === false". To route 4xx and 5xx errors into catch (e) or .catch(e), you must manually throw: "if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);".'
      },
      {
        q: 'Should I use "async/await with try-catch" or "Promise .then().catch(e)" for fetch?',
        a: 'Both are first-class patterns: 1) Async/Await with try-catch is preferred for linear, step-by-step logic, React event handlers, and operations requiring shared local variables and "finally" blocks; 2) .then().catch(e) is ideal for pure functional pipelines, lightweight transforms, and fire-and-forget background analytics. You can also mix them: using "await fetch(...).then(...).catch(e => fallback)" gives you the readability of async/await with an inline fallback.'
      },
      {
        q: 'How can I combine async/await with an inline .catch(e) for graceful fallback defaults?',
        a: 'You can attach an inline .catch(e) directly to an awaited Promise expression: "const config = await fetch(\'/api/config\').then(r => r.ok ? r.json() : Promise.reject(new Error(\'Config missing\'))).catch(e => { console.warn(\'[Config Fallback]:\', e); return DEFAULT_CONFIG; });". If the request or JSON parsing fails, the inline .catch(e) captures the error, logs a non-fatal warning, and returns the fallback object without crashing the surrounding function.'
      },
      {
        q: 'How should I log fetch errors inside catch (e) using console.log, console.warn, and console.error?',
        a: 'Structure your catch (e) block with three distinct logging levels: 1) console.log: Log diagnostic context, execution time, and recovery notifications (e.g., console.log("[Recovery] Story restored from offline cache", { id })); 2) console.warn: Log non-fatal degradations or soft warnings where the app successfully self-heals or switches to fallback mode without crashing (e.g., console.warn("[Offline Warning] Network unavailable, saving draft locally:", e)); 3) console.error: Log unrecoverable exceptions, fatal API errors, and permission failures, passing both the error message and full stack trace (e.g., console.error("[Fatal Error] Failed to update user profile:", e.message, e.stack)).'
      },
      {
        q: 'Why shouldn\'t I log every caught error with console.error?',
        a: 'Using console.error for every benign issue causes "alert fatigue" and trips false alarms in automated error monitoring tools (like Sentry, Datadog, or GCP Cloud Logging). For expected, gracefully-handled scenarios (such as an AbortController cancellation or a fallback to default settings), use console.warn or console.log instead.'
      },
      {
        q: 'How do console.log, console.warn, and console.error appear differently in browser DevTools?',
        a: 'In Chrome, Edge, Safari, and Firefox DevTools: 1) console.log produces standard neutral text; 2) console.warn displays a yellow highlight with an alert triangle icon and is filterable via the "Warnings" checkbox; 3) console.error renders an eye-catching red block with an error badge and increments the red error counter in the top-right corner of DevTools.'
      },
      {
        q: 'What is the exact anatomy of a Try-Catch-Finally block?',
        a: 'The statement consists of three parts: 1) "try" contains code that may fail; 2) "catch (e)" receives the thrown exception and executes recovery and logging logic; 3) "finally" always executes regardless of whether an exception was thrown or caught (even if try or catch returns).'
      },
      {
        q: 'Why does try-catch fail to catch errors inside setTimeout or standard unawaited Promises?',
        a: 'Because JavaScript execution is asynchronous and event-loop driven. The try-catch block exits synchronously before the timer or promise callback executes on the microtask queue. To catch them: either place the try-catch inside the timer callback, use "await" before the Promise, or chain ".catch()".'
      },
      {
        q: 'How do I handle errors safely in TypeScript with "e: unknown"?',
        a: 'In modern TypeScript, the caught error (e) has the type "unknown". You should check "if (e instanceof Error) { console.error(e.message, e.stack); }" or check "typeof e === \'string\'" rather than blindly casting to "any".'
      },
      {
        q: 'What is the difference between Try-Catch and a React Error Boundary?',
        a: 'Try-catch catches errors in imperative code like event handlers (onClick), asynchronous calls (fetch, async/await), and utility functions. It does NOT catch errors that occur during the declarative React render lifecycle (JSX rendering). For render errors, you must use a React Error Boundary.'
      },
      {
        q: 'Why should I always wrap JSON.parse() and localStorage in try-catch?',
        a: 'If a user has invalid JSON stored in localStorage or an API returns an HTML error page (like a 502/503 Nginx page) instead of JSON, JSON.parse() throws a synchronous SyntaxError. Without try-catch, this will crash the entire React application.'
      },
      {
        q: 'When should I re-throw an error inside the catch block?',
        a: 'Re-throw an error using "throw e;" when the catch block logs or performs a partial recovery, but the calling function still needs to know that the operation failed (for example, in a data-fetching hook that needs to inform a parent component).'
      }
    ]
  },
  {
    id: 'tagging-help',
    category: 'Tagging Guidelines',
    title: 'Tagging Guidelines & Discovery Best Practices',
    badge: 'Discovery & Taxonomy',
    icon: Tag,
    targetSection: 'Help',
    createLabel: 'Tags',
    description:
      'Learn how to use structured tagging patterns to dramatically improve content discovery, organize media archives, power instant search filters, and manage bulk tags effectively.',
    steps: [
      'Identify the broad domain category of your content (e.g. #coding, #news, #photos, #travel).',
      'Add a specific subtopic, brand, or technique tag (e.g. #react, #solar-energy, #boracay, #gaming).',
      'Optionally specify the content format or target audience (e.g. #tutorial, #breaking, #solo-parent).',
      'Type your tag in the Tags & Custom Labels input or click from suggested presets, pressing Enter or comma to create the chip.',
      'Test your tags against the Tag Filter Bar in the media feed to verify that users can filter your item with a single click.',
      'Use the Bulk Edit toolbar to select multiple items and append or replace tags across your entire archive.'
    ],
    tips: [
      'Use 2 to 5 targeted tags per item for optimal search indexing without clutter.',
      'Keep tags lowercase or kebab-case (e.g. #clean-energy) to ensure seamless URL and filter matching.',
      'Use established presets (#trending, #featured, #tutorial) for unified cross-section discovery.',
      'Bulk Edit mode allows you to apply batch tags to dozens of videos or articles in seconds.'
    ],
    faqs: [
      {
        q: 'How do tags improve content discovery across the app?',
        a: 'Tags appear as interactive pills on content cards, detail popups, and the top Tag Filter Bar. When users click a tag pill or search a term, the platform filters content in real time across the current view.'
      },
      {
        q: 'What is the recommended number of tags per content item?',
        a: 'We recommend 2 to 5 specific tags per item. Over-tagging (tag stuffing) degrades search relevance, while 2-5 carefully chosen tags create strong signals for both broad browsing and high-intent searches.'
      },
      {
        q: 'Can I add or update tags on multiple items at the same time?',
        a: 'Yes! Switch to "Bulk Edit" mode using the toolbar Select button, choose the items you wish to tag, and click "Batch Tag" in the bottom action bar. You can either append new tags or replace all existing tags in one batch.'
      },
      {
        q: 'What naming conventions should I follow for multi-word tags?',
        a: 'Always use lowercase words separated by hyphens (kebab-case), such as #solar-energy or #budget-meals. Avoid special characters, commas, and punctuation which can break search string matching.'
      }
    ]
  }
];

export const HelpView: React.FC<HelpViewProps> = ({ onStartTour }) => {
  const [activeCategory, setActiveCategory] = useState<HelpCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [isViewCodeOpen, setIsViewCodeOpen] = useState(false);
  const [viewCodeInitialLang, setViewCodeInitialLang] = useState<CodeLanguage>('TypeScript');
  const [viewCodeInitialFeature, setViewCodeInitialFeature] = useState<FeatureScope>('Home');

  const handleOpenViewCode = (
    lang: CodeLanguage = 'TypeScript',
    feature: FeatureScope = 'Home'
  ) => {
    setViewCodeInitialLang(lang);
    setViewCodeInitialFeature(feature);
    setIsViewCodeOpen(true);
  };

  // State for 1xx, 2xx, 3xx, 4xx, 5xx Status Code Directory in Errors Help
  const [httpStatusTab, setHttpStatusTab] = useState<'All' | HttpStatusClass>('All');
  const [httpStatusQuery, setHttpStatusQuery] = useState('');
  const [copiedStatusCode, setCopiedStatusCode] = useState<number | null>(null);
  const [selectedStatusPopup, setSelectedStatusPopup] = useState<HttpStatusCodeItem | null>(null);
  const [selectedGeminiErrorPopup, setSelectedGeminiErrorPopup] = useState<GeminiErrorItem | null>(null);
  const [selectedConsoleErrorPopup, setSelectedConsoleErrorPopup] = useState<ConsoleErrorItem | null>(null);
  const [popupSubTab, setPopupSubTab] = useState<'view' | 'code'>('view');
  const [copiedPopupInfo, setCopiedPopupInfo] = useState<string | null>(null);

  const handleCopyPopupDetails = (type: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPopupInfo(type);
    setTimeout(() => setCopiedPopupInfo(null), 2000);
  };

  const handleCopyStatus = (code: number, name: string) => {
    navigator.clipboard.writeText(`${code} ${name}`);
    setCopiedStatusCode(code);
    setTimeout(() => setCopiedStatusCode(null), 2000);
  };

  // State for GitHub & Google AI Studio Exit Code 1 Troubleshooter in Issues Help
  const [issuesPlatformTab, setIssuesPlatformTab] = useState<'aistudio' | 'github' | 'prompt' | 'terminal'>('aistudio');
  const [isSimulatedResolved, setIsSimulatedResolved] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopyCommand = (cmd: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 2000);
  };

  // State for Prompt Start and End Text in Issues Help
  const [promptStyle, setPromptStyle] = useState<'tags' | 'markdown' | 'xml' | 'custom'>('tags');
  const [customPromptStart, setCustomPromptStart] = useState('<PROMPT_START>');
  const [customPromptEnd, setCustomPromptEnd] = useState('<PROMPT_END>');
  const [promptIssueTarget, setPromptIssueTarget] = useState<'exitCode1' | 'missingImports' | 'githubCI'>('exitCode1');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const getPromptStartText = () => {
    switch (promptStyle) {
      case 'tags':
        return '<PROMPT_START>';
      case 'markdown':
        return '--- BEGIN ISSUE FIX PROMPT ---';
      case 'xml':
        return '<prompt type="issue_diagnostic">';
      case 'custom':
        return customPromptStart;
    }
  };

  const getPromptEndText = () => {
    switch (promptStyle) {
      case 'tags':
        return '<PROMPT_END>';
      case 'markdown':
        return '--- END ISSUE FIX PROMPT ---';
      case 'xml':
        return '</prompt>';
      case 'custom':
        return customPromptEnd;
    }
  };

  const generatedPromptContent = useMemo(() => {
    const startText = getPromptStartText();
    const endText = getPromptEndText();

    let body = '';
    if (promptIssueTarget === 'exitCode1') {
      body = `[TARGET ENVIRONMENT]: Google AI Studio & GitHub Actions
[TASK]: Fix "Process completed with exit code 1." in build verification.
[ERROR LOG]:
> react-example@0.0.0 lint
> tsc --noEmit
src/components/ViewCodeModal.tsx(2428,20): error TS2304: Cannot find name 'Mail'.
src/components/ViewCodeModal.tsx(2659,18): error TS2304: Cannot find name 'Plus'.
Process completed with exit code 1.

[DIAGNOSTIC INSTRUCTIONS]:
1. Identify missing symbol imports in src/components/ViewCodeModal.tsx.
2. Add "import { Mail, Plus } from 'lucide-react';" to top-level imports.
3. Verify that running "npm run lint" yields zero errors and returns exit code 0.
[REQUIRED OUTPUT]: Return precise, clean drop-in code edits without placeholders.`;
    } else if (promptIssueTarget === 'missingImports') {
      body = `[TASK]: Resolve TypeScript TS2304 Undeclared Identifiers.
[TARGET FILE]: src/components/ViewCodeModal.tsx
[SYMBOLS]: Mail, Plus from 'lucide-react'
[RESOLUTION]: Update Lucide icon imports at line 1-50. Ensure no circular dependencies.
[VERIFICATION]: Run "tsc --noEmit" to confirm exit status 0.`;
    } else {
      body = `[TARGET ENVIRONMENT]: GitHub Actions CI/CD Runner
[WORKFLOW FAILURE]: Process completed with exit code 1 in step "Run npm run build"
[RUNNER OS]: ubuntu-latest (Node.js 20.x)
[ACTIONS NEEDED]:
1. Check .github/workflows/*.yml for node-version compatibility.
2. Ensure package-lock.json is synchronized with package.json for "npm ci".
3. Verify all VITE_* repository secrets are passed to runner env.`;
    }

    return `${startText}\n${body}\n${endText}`;
  }, [promptStyle, customPromptStart, customPromptEnd, promptIssueTarget]);

  const handleCopyFullPrompt = () => {
    navigator.clipboard.writeText(generatedPromptContent);
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 2500);
  };

  // Filter HTTP Status Codes based on active category tab & search keyword
  const filteredHttpStatusCodes = useMemo(() => {
    return ALL_HTTP_STATUS_CODES.filter((item) => {
      const matchesTab = httpStatusTab === 'All' || item.category === httpStatusTab;
      if (!matchesTab) return false;
      if (!httpStatusQuery.trim()) return true;
      const q = httpStatusQuery.toLowerCase();
      return (
        item.code.toString().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.rfc.toLowerCase().includes(q)
      );
    });
  }, [httpStatusTab, httpStatusQuery]);

  // State for List of Gemini Errors & AI Troubleshooting Directory
  const [geminiErrorTab, setGeminiErrorTab] = useState<'All' | GeminiErrorCategory>('All');
  const [geminiErrorQuery, setGeminiErrorQuery] = useState('');
  const [copiedGeminiErrorId, setCopiedGeminiErrorId] = useState<string | null>(null);

  const handleCopyGeminiError = (item: GeminiErrorItem) => {
    navigator.clipboard.writeText(`${item.code}: ${item.name}\nCause: ${item.cause}\nResolution: ${item.resolution}`);
    setCopiedGeminiErrorId(item.id);
    setTimeout(() => setCopiedGeminiErrorId(null), 2000);
  };

  const filteredGeminiErrors = useMemo(() => {
    return ALL_GEMINI_ERRORS.filter((item) => {
      const matchesCategory =
        geminiErrorTab === 'All' || item.category === geminiErrorTab;
      if (!matchesCategory) return false;

      if (!geminiErrorQuery.trim()) return true;
      const q = geminiErrorQuery.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.cause.toLowerCase().includes(q) ||
        item.resolution.toLowerCase().includes(q) ||
        item.sampleMessage.toLowerCase().includes(q) ||
        item.affectedFeatures.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [geminiErrorTab, geminiErrorQuery]);

  // State for Browser Console Errors & Runtime Directory
  const [consoleErrorTab, setConsoleErrorTab] = useState<'All' | ConsoleErrorCategory>('All');
  const [consoleErrorQuery, setConsoleErrorQuery] = useState('');
  const [copiedConsoleErrorId, setCopiedConsoleErrorId] = useState<string | null>(null);

  const handleCopyConsoleError = (item: ConsoleErrorItem) => {
    navigator.clipboard.writeText(`${item.code}: ${item.name}\nCause: ${item.cause}\nResolution: ${item.resolution}`);
    setCopiedConsoleErrorId(item.id);
    setTimeout(() => setCopiedConsoleErrorId(null), 2000);
  };

  const filteredConsoleErrors = useMemo(() => {
    return ALL_CONSOLE_ERRORS.filter((item) => {
      const matchesCategory =
        consoleErrorTab === 'All' || item.category === consoleErrorTab;
      if (!matchesCategory) return false;

      if (!consoleErrorQuery.trim()) return true;
      const q = consoleErrorQuery.toLowerCase();
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.cause.toLowerCase().includes(q) ||
        item.resolution.toLowerCase().includes(q) ||
        item.sampleTrace.toLowerCase().includes(q)
      );
    });
  }, [consoleErrorTab, consoleErrorQuery]);

  // State for Try Catch Blocks Playground in Help
  const [tryCatchPatternTab, setTryCatchPatternTab] = useState<'catchLogging' | 'fetchAsyncThenCatch' | 'asyncFetch' | 'jsonParse' | 'firebase' | 'tsNarrow' | 'reactForm'>('catchLogging');
  const [simulateErrorThrow, setSimulateErrorThrow] = useState(true);
  const [simulationLogs, setSimulationLogs] = useState<string[]>([
    'Click "Run Try-Catch Block" to execute this exception handling pattern in real time.'
  ]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [copiedTryCatchCode, setCopiedTryCatchCode] = useState(false);
  const [copiedLogSnippet, setCopiedLogSnippet] = useState<string | null>(null);
  const [copiedFetchSnippet, setCopiedFetchSnippet] = useState<string | null>(null);

  const handleCopyLogSnippet = (level: string, snippet: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedLogSnippet(level);
    setTimeout(() => setCopiedLogSnippet(null), 2000);
  };

  const handleCopyFetchSnippet = (pattern: string, snippet: string) => {
    navigator.clipboard.writeText(snippet);
    setCopiedFetchSnippet(pattern);
    setTimeout(() => setCopiedFetchSnippet(null), 2000);
  };

  const TRY_CATCH_CODE_TEMPLATES: Record<'catchLogging' | 'fetchAsyncThenCatch' | 'asyncFetch' | 'jsonParse' | 'firebase' | 'tsNarrow' | 'reactForm', { title: string; filename: string; code: string; explanation: string }> = {
    catchLogging: {
      title: 'catch (e) with console.log, console.warn and console.error',
      filename: 'catchLoggingTiers.ts',
      explanation: 'Three-tier diagnostic logging inside catch (e): console.log for telemetry and context snapshots, console.warn for non-fatal/recoverable fallback states, and console.error for unrecoverable crashes with full stack traces.',
      code: `// 1. catch (e) with console.log, console.warn and console.error
async function syncStoryData(storyId: string, payload: { title: string; content: string }) {
  const startTime = performance.now();
  setLoading(true);

  try {
    // Info log: Start tracking operation
    console.log(\`[START] Syncing story "\${storyId}" to cloud...\`, { timestamp: new Date().toISOString() });

    const response = await fetch(\`/api/stories/\${storyId}/sync\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
    }

    const data = await response.json();
    console.log(\`[SUCCESS] Story "\${storyId}" synced successfully in \${Math.round(performance.now() - startTime)}ms\`);
    return data;
  } catch (e: unknown) {
    const elapsed = Math.round(performance.now() - startTime);

    // TIER 1: console.log — Operational telemetry, execution duration & context metadata
    console.log(\`[DIAGNOSTIC] catch (e) triggered for "\${storyId}" after \${elapsed}ms:\`, {
      storyId,
      payloadSize: JSON.stringify(payload).length,
      isOnline: navigator.onLine,
      timestamp: new Date().toISOString()
    });

    // Check if error is a recoverable non-fatal event (e.g. offline, timeout, abort)
    const isNetworkAbort = e instanceof DOMException && e.name === 'AbortError';
    const isOffline = !navigator.onLine;

    if (isNetworkAbort || isOffline) {
      // TIER 2: console.warn — Non-fatal warnings & graceful fallback activation
      console.warn(
        \`[WARNING] Non-fatal transient network issue for story "\${storyId}". Activating offline LocalStorage cache:\`,
        e instanceof Error ? e.message : e
      );
      // Recover seamlessly by saving local draft
      localStorage.setItem(\`draft_story_\${storyId}\`, JSON.stringify(payload));
      showToast('Offline mode: Story draft saved safely on your device.', 'warning');
      return { id: storyId, ...payload, isOfflineDraft: true };
    } else {
      // TIER 3: console.error — Critical runtime failure, unexpected crash, with full stack trace
      console.error(
        \`[FATAL ERROR] Failed to sync story "\${storyId}" to backend server:\`,
        e instanceof Error ? e.message : e,
        e instanceof Error ? e.stack : ''
      );
      // Report critical exception to monitoring telemetry (Sentry / Datadog)
      reportErrorToTelemetry(e, { storyId, elapsed });
      showToast('Failed to sync story. Please check your connection and retry.', 'error');
      throw e; // Re-throw if calling component needs to display form error
    }
  } finally {
    // Finally block always executes to cleanup UI state
    setLoading(false);
    console.log(\`[FINALLY] Sync routine cleanup completed for story "\${storyId}".\`);
  }
}`
    },
    fetchAsyncThenCatch: {
      title: 'fetch() with async/await, .then() and catch (e)',
      filename: 'fetchAsyncThenCatch.ts',
      explanation: 'Complete guide for modern fetch error handling: async/await with try-catch, Promise .then().catch(e) chaining, response.ok HTTP validation guards (since fetch does not auto-reject on 404/500), and inline .catch(e) fallback recovery.',
      code: `// 2. fetch() with async/await, .then() & catch (e) Patterns
// -------------------------------------------------------------
// PATTERN A: Modern async/await with try ... catch (e) ... finally
// Recommended for readable, linear asynchronous workflows.
export async function fetchStoriesAsync(category: string) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  const startTime = performance.now();

  try {
    console.log(\`[fetch async] Requesting /api/stories?category=\${category}...\`);

    const response = await fetch(\`/api/stories?category=\${category}\`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    // CRUCIAL: fetch() only rejects on network failures!
    // 404 Not Found and 500 Server Error resolve with response.ok === false.
    if (!response.ok) {
      throw new Error(\`HTTP \${response.status} (\${response.statusText}): Failed to load \${category} stories\`);
    }

    const stories = await response.json();
    console.log(\`[fetch async] Received \${stories.length} stories in \${Math.round(performance.now() - startTime)}ms\`);
    return stories;
  } catch (e: unknown) {
    // Diagnose timeout vs network vs HTTP assertion
    if (e instanceof DOMException && e.name === 'AbortError') {
      console.warn('[fetch async] Request timed out after 8s. Activating fallback cache.');
      return getCachedStories(category);
    }

    console.error('[fetch async catch (e)] Request failed:', e instanceof Error ? e.message : e);
    // Non-fatal fallback recovery
    return getCachedStories(category);
  } finally {
    clearTimeout(timeoutId);
    console.log('[fetch async finally] Request routine cleanup finished.');
  }
}

// -------------------------------------------------------------
// PATTERN B: Promise-based fetch().then().catch (e) Chaining
// Recommended for functional transforms and piping responses.
export function fetchStoriesWithPromiseChain(category: string) {
  return fetch(\`/api/stories?category=\${category}\`)
    .then((response) => {
      // Validate HTTP status in the first .then() step
      if (!response.ok) {
        throw new Error(\`HTTP \${response.status}: Failed to retrieve stories\`);
      }
      return response.json();
    })
    .then((stories) => {
      console.log(\`[.then() step 2] Processed \${stories.length} items successfully.\`);
      return stories;
    })
    .catch((e: unknown) => {
      // Captures any error from fetch(), response.ok check, or response.json()
      console.error('[.catch(e)] Caught rejected Promise in pipeline:', e instanceof Error ? e.message : e);
      // Gracefully recover by returning default offline collection
      return [
        { id: 'offline-1', title: 'Cached Story (Offline Backup)', category }
      ];
    });
}

// -------------------------------------------------------------
// PATTERN C: Hybrid async/await with Inline .catch (e) Fallback
// Provides zero-crash defaults without breaking outer async functions.
export async function fetchWithInlineCatchFallback(endpoint: string, fallbackData: any) {
  // Inline .catch(e) absorbs rejection right at the call site
  const result = await fetch(endpoint)
    .then((res) => {
      if (!res.ok) throw new Error(\`HTTP \${res.status} on \${endpoint}\`);
      return res.json();
    })
    .catch((e: unknown) => {
      console.warn(\`[Inline .catch(e) Fallback] Endpoint "\${endpoint}" unavailable:\`, e);
      return fallbackData; // Clean, zero-throw fallback
    });

  return result;
}`
    },
    asyncFetch: {
      title: 'Async/Await API Request with Timeout & Fallback',
      filename: 'fetchWithFallback.ts',
      explanation: 'Wraps network fetch in try-catch. If server returns non-200 or network disconnects, catch block safely recovers using fallback cache without crashing the UI, and finally ensures the spinner stops.',
      code: `// 2. Async / Await Fetch with Timeout & Fallback
async function loadUserData(userId: string) {
  setLoading(true);
  setError(null);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(\`/api/users/\${userId}\`, {
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' }
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(\`HTTP \${response.status}: \${response.statusText}\`);
    }

    const data = await response.json();
    setUser(data);
    return data;
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      setError('Request timed out after 8 seconds. Please retry.');
    } else if (error instanceof Error) {
      console.error('[API Failure]:', error.message);
      setError(error.message);
    } else {
      setError('An unexpected network error occurred.');
    }
    // Return safe fallback data so UI remains interactive
    return { id: userId, name: 'Offline User', isCached: true };
  } finally {
    // Always reset loading state whether succeeded or threw
    setLoading(false);
  }
}`
    },
    jsonParse: {
      title: 'Safe JSON Parsing & LocalStorage Guard',
      filename: 'storageHelper.ts',
      explanation: 'Malformed JSON or corrupted localStorage will immediately throw SyntaxError. Wrapping JSON.parse in try-catch guarantees that your app will never crash on corrupted browser storage.',
      code: `// 2. Safe JSON Parsing & LocalStorage Guard
function getStoredItemSafe<T>(key: string, defaultValue: T): T {
  try {
    const rawData = localStorage.getItem(key);
    if (!rawData) {
      return defaultValue;
    }
    // JSON.parse throws a fatal SyntaxError if data is corrupt
    return JSON.parse(rawData) as T;
  } catch (err: unknown) {
    console.warn(\`[Storage Warning]: Corrupted data for key "\${key}". Resetting to default.\`, err);
    // Optionally clean up corrupted entry to self-heal
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore secondary storage access errors
    }
    return defaultValue;
  }
}`
    },
    firebase: {
      title: 'Firebase Firestore Write & Offline Recovery',
      filename: 'firestoreWriter.ts',
      explanation: 'Cloud database operations can throw permission-denied or unavailable errors. Handling them in try-catch lets you switch to local device persistence or show actionable permission alerts.',
      code: `// 3. Firebase Firestore Write with Role & Offline Handling
async function saveStoryDraft(userId: string, storyData: any) {
  try {
    const docRef = doc(db, 'users', userId, 'stories', storyData.id);
    await setDoc(docRef, {
      ...storyData,
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    notifySuccess('Story saved to cloud database!');
  } catch (error: any) {
    // Inspect Firebase Error Code
    if (error?.code === 'permission-denied') {
      notifyError('Access Denied: Insufficient permissions to modify this story.');
    } else if (error?.code === 'unavailable') {
      console.warn('Network offline, caching draft to LocalStorage...');
      saveToLocalDraft(storyData);
      notifyWarning('Offline: Story saved locally on your device.');
    } else {
      console.error('Unhandled Firestore exception:', error);
      notifyError(\`Failed to save story: \${error?.message || 'Unknown error'}\`);
    }
  }
}`
    },
    tsNarrow: {
      title: 'Safe TypeScript Error Narrowing (useUnknownInCatchVariables)',
      filename: 'validateMedia.ts',
      explanation: 'In modern TypeScript, caught errors are of type "unknown". You must use "instanceof Error" or custom error classes to access .message safely without unsafe type casting.',
      code: `// 4. Safe TypeScript Error Narrowing (useUnknownInCatchVariables)
function processMediaUpload(file: File) {
  try {
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('File exceeds maximum allowed 50MB allocation');
    }
    if (!['video/mp4', 'image/jpeg', 'image/png'].includes(file.type)) {
      throw new Error('Unsupported MIME format: ' + file.type);
    }
    uploadFile(file);
  } catch (err: unknown) {
    // In TypeScript, 'err' is 'unknown'. Narrow safely:
    if (err instanceof Error) {
      console.error('[Handled Error]:', err.name, err.message);
      alert(\`Upload failed: \${err.message}\`);
    } else {
      console.error('[Unknown Non-Error Thrown]:', String(err));
      alert('An unexpected error occurred during file upload.');
    }
  }
}`
    },
    reactForm: {
      title: 'React Event Handler with UI Loading & Error Banner',
      filename: 'CreateStoryForm.tsx',
      explanation: 'React components require careful state orchestration. Try-catch with finally guarantees that submitting spinners stop and informative error banners display upon failure.',
      code: `// 5. React Event Handler with UI Loading & Error Banner
export function CreateStoryForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (!title.trim()) {
        throw new Error('Please enter a Story Title before publishing.');
      }
      await submitCatchNowStory({ title, story });
      setSuccessNotice('Story published successfully!');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An error occurred during submission.';
      setErrorMsg(message);
    } finally {
      setIsSubmitting(false); // Spinner stops whether successful or failed
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {errorMsg && <div className="alert-error">{errorMsg}</div>}
      {/* ... inputs ... */}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving...' : 'Publish Story'}
      </button>
    </form>
  );
}`
    }
  };

  const handleCopyTryCatchCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTryCatchCode(true);
    setTimeout(() => setCopiedTryCatchCode(false), 2000);
  };

  const handleRunSimulation = () => {
    setIsSimulating(true);
    setSimulationLogs(['[START] Initializing function execution...']);

    setTimeout(() => {
      const now = new Date().toLocaleTimeString();
      if (simulateErrorThrow) {
        if (tryCatchPatternTab === 'catchLogging') {
          setSimulationLogs([
            `[${now}] [TRY]: Execution started inside try { ... } for syncStoryData("story-901")`,
            `[${now}] [console.log] [INFO]: Tracking operation: { storyId: "story-901", isOnline: true }`,
            `[${now}] [THROW]: An exception occurred: "TypeError: Failed to fetch (503 Service Unavailable)"`,
            `[${now}] [CATCH]: Exception safely captured by catch (e: unknown) block!`,
            `[${now}] [console.log] [DIAGNOSTIC]: Context metadata captured: { storyId: "story-901", durationMs: 42, timestamp: "${now}" }`,
            `[${now}] [console.warn] [WARNING]: Non-fatal server downtime detected. Activating offline fallback cache to LocalStorage!`,
            `[${now}] [console.error] [FATAL ERROR]: Stack trace captured: FetchError: 503 at syncStoryData (catchLoggingTiers.ts:18)`,
            `[${now}] [RECOVERY]: Degradation gracefully absorbed; UI rendered from cached state without crashing.`,
            `[${now}] [FINALLY]: Cleanup executed inside finally { ... }. Loading spinner reset to false.`
          ]);
        } else if (tryCatchPatternTab === 'fetchAsyncThenCatch') {
          setSimulationLogs([
            `[${now}] [TRY]: Dispatched async fetch request: await fetch('/api/stories?category=news')`,
            `[${now}] [FETCH]: Network socket opened; awaiting HTTP response headers & payload stream...`,
            `[${now}] [RESPONSE]: Received HTTP 404 Not Found (response.ok === false)`,
            `[${now}] [CHECK]: Validating if (!response.ok) — fetch() DOES NOT auto-reject on 404/500!`,
            `[${now}] [THROW]: Explicitly thrown: Error("HTTP 404: Failed to load news stories")`,
            `[${now}] [CATCH]: Exception cleanly intercepted by catch (e: unknown) / .catch(e)!`,
            `[${now}] [console.log] [DIAGNOSTIC]: Request telemetry captured: { url: "/api/stories", status: 404, durationMs: 54 }`,
            `[${now}] [console.warn] [WARNING]: Non-fatal degradation: switching to localStorage offline stories cache.`,
            `[${now}] [console.error] [FATAL ERROR]: Stack trace captured: Error: HTTP 404 at fetchStoriesAsync (fetchAsyncThenCatch.ts:24)`,
            `[${now}] [RECOVERY]: Fallback cached stories returned to caller. Application did not crash!`,
            `[${now}] [FINALLY]: Cleanup executed inside finally { ... }. AbortController timer cleared & spinner stopped.`
          ]);
        } else {
          setSimulationLogs([
            `[${now}] [TRY]: Execution started inside try { ... }`,
            `[${now}] [TRY]: Preparing risky operation (${tryCatchPatternTab})...`,
            `[${now}] [THROW]: An exception was thrown: "${
              tryCatchPatternTab === 'asyncFetch'
                ? 'TypeError: Failed to fetch (503 Service Unavailable)'
                : tryCatchPatternTab === 'jsonParse'
                ? 'SyntaxError: Unexpected token < in JSON at position 0'
                : tryCatchPatternTab === 'firebase'
                ? 'FirebaseError: [permission-denied] Missing role claims'
                : tryCatchPatternTab === 'tsNarrow'
                ? 'FileSizeError: File exceeds maximum allowed 50MB allocation'
                : 'Error: Story Title cannot be empty'
            }"`,
            `[${now}] [CATCH]: Exception safely captured by catch (e: unknown) block!`,
            `[${now}] [console.warn] [WARNING]: Non-fatal fallback activated in catch block: UI remain interactive.`,
            `[${now}] [console.error] [FATAL ERROR]: Error instance captured: ${
              tryCatchPatternTab === 'asyncFetch'
                ? 'TypeError: Failed to fetch (503)'
                : tryCatchPatternTab === 'jsonParse'
                ? 'SyntaxError: Corrupted localStorage string'
                : tryCatchPatternTab === 'firebase'
                ? 'FirebaseError: permission-denied'
                : tryCatchPatternTab === 'tsNarrow'
                ? 'FileSizeError: >50MB limit'
                : 'ValidationError: Missing title'
            }`,
            `[${now}] [RECOVERY]: Fallback executed without crashing application! Status: RECOVERED.`,
            `[${now}] [FINALLY]: Cleanup executed inside finally { ... }. Loading spinner reset to false.`
          ]);
        }
      } else {
        setSimulationLogs([
          `[${now}] [TRY]: Execution started inside try { ... }`,
          `[${now}] [console.log] [INFO]: Operation (${tryCatchPatternTab}) completed successfully without exceptions.`,
          `[${now}] [SUCCESS]: Operation finished with status 200 OK. State updated with clean payload.`,
          `[${now}] [FINALLY]: Cleanup executed inside finally { ... }. Resources released.`
        ]);
      }
      setIsSimulating(false);
    }, 400);
  };

  // Filter topics based on category and search query
  const filteredTopics = HELP_TOPICS.filter((topic) => {
    const matchesCategory =
      activeCategory === 'All' || topic.category === activeCategory;
    if (!matchesCategory) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchesTitle = topic.title.toLowerCase().includes(q);
    const matchesDesc = topic.description.toLowerCase().includes(q);
    const matchesFaq = topic.faqs.some(
      (f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)
    );
    const matchesSteps = topic.steps.some((s) => s.toLowerCase().includes(q));
    const matchesBadge = topic.badge.toLowerCase().includes(q);
    return matchesTitle || matchesDesc || matchesFaq || matchesSteps || matchesBadge;
  });

  const toggleFaq = (key: string) => {
    setExpandedFaq(expandedFaq === key ? null : key);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-6 py-3 sm:py-6 px-3 sm:px-4 md:px-6 w-full">
      {/* Header Banner */}
      <div className="bg-zinc-950 text-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 md:p-8 relative overflow-hidden shadow-xl border border-zinc-800">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-800/90 text-zinc-300 text-xs font-semibold border border-zinc-700/60">
                <HelpCircle size={14} className="text-amber-400" />
                <span>Help Center & Documentation</span>
              </div>
              
              {/* View Code Button */}
              <button
                type="button"
                onClick={() => handleOpenViewCode('TypeScript')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-bold border border-emerald-500/40 transition-colors cursor-pointer shadow-2xs group min-h-[36px]"
                title="View Source Code with TypeScript, HTML, CSS & JavaScript tabs"
              >
                <Code2 size={13} className="text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>View Code</span>
              </button>

              {onStartTour && (
                <button
                  type="button"
                  onClick={onStartTour}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs font-bold border border-indigo-500/40 transition-colors cursor-pointer shadow-2xs min-h-[36px]"
                >
                  <Compass size={13} className="text-indigo-400" />
                  <span>Start Get Started Tour</span>
                </button>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white">
              Help Center &amp; Creator Guides
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Complete guides, step-by-step walkthroughs, and FAQs for{' '}
              <span className="text-zinc-200 font-semibold">Videos</span>,{' '}
              <span className="text-zinc-200 font-semibold">News</span>,{' '}
              <span className="text-zinc-200 font-semibold">Photos</span>,{' '}
              <span className="text-zinc-200 font-semibold">Polls</span>,{' '}
              <span className="text-zinc-200 font-semibold">Quizzes</span>,{' '}
              <span className="text-zinc-200 font-semibold">Pages</span>,{' '}
              <span className="text-zinc-200 font-semibold">Events</span>,{' '}
              <span className="text-zinc-200 font-semibold">Trash & Delete</span>,{' '}
              <span className="text-zinc-200 font-semibold">Quota</span>,{' '}
              <span className="text-zinc-200 font-semibold">Upgrade</span>,{' '}
              <span className="text-zinc-200 font-semibold">Status Codes</span>,{' '}
              <span className="text-zinc-200 font-semibold">Issues</span>,{' '}
              <span className="text-zinc-200 font-semibold">Try Catch Blocks</span>, and{' '}
              <span className="text-zinc-200 font-semibold">Tagging Guidelines</span>.
            </p>
          </div>

          {/* Search bar inside header */}
          <div className="relative w-full md:w-72 shrink-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search help guides, topics & FAQs..."
              className="w-full pl-9 pr-9 py-2.5 sm:py-3 bg-zinc-900 border border-zinc-700/80 rounded-xl sm:rounded-2xl text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/50 shadow-inner min-h-[42px]"
            />
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Developer Source Code Quick Bar */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
            <Code2 size={18} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-zinc-900 dark:text-white">Developer Source Code &amp; Architecture</h3>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Inspect application architecture, components, and implementation logic
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => handleOpenViewCode('TypeScript', 'Home')}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 dark:bg-emerald-600 dark:hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-2xs shrink-0 min-h-[42px]"
          >
            <Code2 size={14} />
            <span>Open View Code</span>
          </button>
        </div>
      </div>

      {/* Category Dropdown Menu */}
      <div className="flex items-center gap-3 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3.5 sm:p-4 shadow-xs">
        <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 shrink-0">
          Help Category:
        </div>
        <div className="relative flex-1 max-w-sm">
          <select
            value={activeCategory}
            onChange={(e) => setActiveCategory(e.target.value as HelpCategory)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs sm:text-sm font-bold text-zinc-900 dark:text-white shadow-2xs cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-[#3895CF]"
            aria-label="Select help category"
          >
            <option value="All">All Topics ({HELP_TOPICS.length})</option>
            <option value="Videos">Videos Help & Embedding</option>
            <option value="Shorts">Shorts & Vertical Video</option>
            <option value="News">News & Articles Help</option>
            <option value="Photos">Photos & Gallery Help</option>
            <option value="Polls">Polls & Voting Help</option>
            <option value="Quiz">Quiz & Trivia Help</option>
            <option value="Products">Products & Shopping Help</option>
            <option value="Pages">Page Hubs & Location Help</option>
            <option value="Events">Event Scheduling Help</option>
            <option value="Tagging Guidelines">Tagging Guidelines</option>
            <option value="Delete">Delete & Trash Recovery</option>
            <option value="Quota">Quota & Storage Management</option>
            <option value="Internal Storage">Internal Storage Help</option>
            <option value="Upgrade">Upgrade & Subscription Plans</option>
            <option value="Status Codes">HTTP Status Codes (1xx–8xx)</option>
            <option value="Issues">Exit Code 1 & Diagnostics</option>
            <option value="Gemini Errors">Gemini API Errors</option>
            <option value="Console Errors">Console & JS Exceptions</option>
            <option value="Try Catch">Try-Catch Blocks Playground</option>
          </select>
        </div>
      </div>

      {/* Main Content Sections */}
      {filteredTopics.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-dashed border-zinc-300 p-8 sm:p-12 text-center flex flex-col items-center justify-center shadow-xs">
          <Search size={32} className="text-zinc-400 mb-2" />
          <h3 className="text-sm font-bold text-zinc-800">No help guides found</h3>
          <p className="text-xs text-zinc-500 mt-1 max-w-sm">
            We couldn't find any guides matching "{searchQuery}". Try searching for
            "Videos", "News", "Photos", "Polls", "Quiz", "Pages", "Events", "Shopping", "Delete", "Quota", "Upgrade", "Errors", "Issues", or "Try Catch".
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveCategory('All');
            }}
            className="mt-4 px-4 py-2.5 text-xs font-bold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer min-h-[40px]"
          >
            Clear Search & Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-6">
          {filteredTopics.map((topic) => {
            const Icon = topic.icon;
            return (
              <div
                key={topic.id}
                id={topic.id}
                className="bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 shadow-xs overflow-hidden transition-all"
              >
                {/* Topic Header */}
                <div className="p-4 sm:p-5 md:p-6 border-b border-zinc-100 bg-linear-to-r from-zinc-50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-3.5">
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-zinc-900 text-white flex items-center justify-center shadow-xs shrink-0">
                      <Icon size={20} className="text-amber-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-base sm:text-lg font-black text-zinc-900">
                          {topic.title}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-zinc-100 text-zinc-700 border border-zinc-200">
                          {topic.badge}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 mt-1 max-w-2xl leading-relaxed">
                        {topic.description}
                      </p>
                    </div>
                  </div>

                  {topic.category === 'Issues' && (
                    <button
                      type="button"
                      onClick={() => handleOpenViewCode('TypeScript', 'Issues')}
                      className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 min-h-[40px]"
                    >
                      <Code2 size={14} />
                      <span>Inspect in View Code (Exit Code 1)</span>
                    </button>
                  )}
                </div>

                {/* Topic Content: Steps & Pro Tips */}
                <div className="p-4 sm:p-5 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                  {/* Step-by-Step Instructions */}
                  <div className="lg:col-span-2 space-y-3">
                    <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-wider flex items-center gap-1.5">
                      <BookOpen size={14} className="text-zinc-600" />
                      <span>Step-by-Step Instructions</span>
                    </h3>
                    <div className="space-y-2">
                      {topic.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-zinc-50/80 border border-zinc-100 text-xs text-zinc-700"
                        >
                          <div className="w-5 h-5 rounded-full bg-zinc-900 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </div>
                          <p className="leading-relaxed flex-1">{step}</p>
                        </div>
                      ))}
                      {topic.capacityTable && (
                        <div className="mt-5 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                              <HardDrive size={14} className="text-indigo-500" />
                              <span>Internal Storage Capacity &amp; File Estimates</span>
                            </h4>
                            <span className="text-[10px] text-zinc-500 font-mono">Fixed Device Storage</span>
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700/80 shadow-xs">
                          <table className="w-full text-left text-xs border-collapse min-w-[1700px]">
                            <thead>
                              <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                                {topic.capacityTable.header.map((h, i) => (
                                  <th
                                    key={i}
                                    className={`p-3 font-bold whitespace-nowrap ${
                                      i === 0
                                        ? 'sticky left-0 bg-zinc-100 dark:bg-zinc-800 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                        : ''
                                    }`}
                                  >
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {topic.capacityTable.rows.map((row, i) => (
                                <tr
                                  key={i}
                                  className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                                >
                                  {row.map((cell, j) => (
                                    <td
                                      key={j}
                                      className={`p-2.5 sm:p-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap ${
                                        j === 0
                                          ? 'font-bold font-mono text-zinc-900 dark:text-zinc-100 sticky left-0 bg-white dark:bg-zinc-900 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                          : ''
                                      }`}
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        </div>
                      )}
                      {topic.expandableStorageTable && (
                        <div className="mt-6 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                              <HardDrive size={14} className="text-emerald-500" />
                              <span>{topic.expandableStorageTable.title || 'Expandable Storage (MicroSD, USB OTG, Portable SSD & Cloud Drive)'}</span>
                            </h4>
                            <span className="text-[10px] text-zinc-500 font-mono">External &bull; Removable &bull; Cloud</span>
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700/80 shadow-xs">
                            <table className="w-full text-left text-xs border-collapse min-w-[950px]">
                              <thead>
                                <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                                  {topic.expandableStorageTable.header.map((h, i) => (
                                    <th
                                      key={i}
                                      className={`p-3 font-bold whitespace-nowrap ${
                                        i === 0
                                          ? 'sticky left-0 bg-zinc-100 dark:bg-zinc-800 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                          : ''
                                      }`}
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {topic.expandableStorageTable.rows.map((row, i) => (
                                  <tr
                                    key={i}
                                    className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                                  >
                                    {row.map((cell, j) => (
                                      <td
                                        key={j}
                                        className={`p-2.5 sm:p-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap ${
                                          j === 0
                                            ? 'font-bold font-mono text-zinc-900 dark:text-zinc-100 sticky left-0 bg-white dark:bg-zinc-900 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                            : ''
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                      {topic.networkTable && (
                        <div className="mt-6 space-y-2">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200 uppercase tracking-wider flex items-center gap-1.5">
                              <Globe size={14} className="text-sky-500" />
                              <span>{topic.networkTable.title || 'Network Generations (2G, 3G, 4G, 5G, 6G) Benchmark'}</span>
                            </h4>
                            <span className="text-[10px] text-zinc-500 font-mono">Transfer Rates &amp; Bandwidth</span>
                          </div>
                          <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-700/80 shadow-xs">
                            <table className="w-full text-left text-xs border-collapse min-w-[900px]">
                              <thead>
                                <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100">
                                  {topic.networkTable.header.map((h, i) => (
                                    <th
                                      key={i}
                                      className={`p-3 font-bold whitespace-nowrap ${
                                        i === 0
                                          ? 'sticky left-0 bg-zinc-100 dark:bg-zinc-800 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                          : ''
                                      }`}
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {topic.networkTable.rows.map((row, i) => (
                                  <tr
                                    key={i}
                                    className="border-t border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                                  >
                                    {row.map((cell, j) => (
                                      <td
                                        key={j}
                                        className={`p-2.5 sm:p-3 text-zinc-700 dark:text-zinc-300 whitespace-nowrap ${
                                          j === 0
                                            ? 'font-bold font-medium text-zinc-900 dark:text-zinc-100 sticky left-0 bg-white dark:bg-zinc-900 z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]'
                                            : ''
                                        }`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Pro Tips Box */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Lightbulb size={14} className="text-amber-600" />
                      <span>Pro Tips &amp; Best Practices</span>
                    </h3>
                    <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/60 border border-amber-200/70 space-y-2.5 sm:space-y-3">
                      {topic.tips.map((tip, tipIdx) => (
                        <div key={tipIdx} className="flex items-start gap-2.5 text-xs text-amber-950">
                          <CheckCircle2
                            size={14}
                            className="text-amber-600 shrink-0 mt-0.5"
                          />
                          <p className="leading-relaxed">{tip}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dedicated Interactive Tagging Guidelines Helper Section */}
                {topic.category === 'Tagging Guidelines' && (
                  <div className="px-4 sm:px-6 pb-6 pt-1">
                    <TaggingGuidelinesSection />
                  </div>
                )}

                {/* Dedicated Interactive 1xx–8xx Status Code Explorer for Status Codes Help */}
                {topic.category === 'Status Codes' && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-zinc-100 space-y-4">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-yellow-100 text-yellow-800">
                            <AlertOctagon size={16} />
                          </span>
                          <h3 className="text-sm font-black text-zinc-900">
                            Comprehensive List of HTTP Status Codes (1xx, 2xx, 3xx, 4xx, 5xx)
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Standard RFC specifications across all 5 HTTP response categories. 4xx codes feature the Solo Parent Icon; 5xx codes feature the Parents Icon.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                        <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-full border border-zinc-200">
                          {filteredHttpStatusCodes.length} of {ALL_HTTP_STATUS_CODES.length} Codes
                        </span>
                      </div>
                    </div>

                    {/* Class Summary Badges Banner */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-2 text-xs">
                      <div className="p-2.5 rounded-2xl bg-sky-50 border border-sky-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-sky-800">
                          <span>1xx Info</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '1xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-sky-600 truncate">100 &ndash; 103</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800">
                          <span>2xx Success</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '2xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-emerald-600 truncate">200 &ndash; 226</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-purple-50 border border-purple-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-purple-800">
                          <span>3xx Redirect</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '3xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-purple-600 truncate">300 &ndash; 308</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-800">
                          <span className="flex items-center gap-1">
                            <SoloParentIcon size={12} className="text-amber-700" />
                            <span>4xx Client</span>
                          </span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '4xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-amber-600 truncate">Solo Parent Icon</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-rose-800">
                          <span className="flex items-center gap-1">
                            <ParentsIcon size={12} className="text-rose-700" />
                            <span>5xx Server</span>
                          </span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '5xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-rose-600 truncate">Parents Icon</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-indigo-50 border border-indigo-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-indigo-800">
                          <span>6xx Edge</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '6xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-indigo-600 truncate">Proxy & WAF</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-teal-50 border border-teal-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-teal-800">
                          <span>7xx Dev</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '7xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-teal-600 truncate">Runtime & AST</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-cyan-50 border border-cyan-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-cyan-800">
                          <span>8xx Enterprise</span>
                          <span className="font-mono">
                            {ALL_HTTP_STATUS_CODES.filter(c => c.category === '8xx').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-cyan-600 truncate">Mesh & Quota</div>
                      </div>
                    </div>

                    {/* Filters and Search Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-zinc-50 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border border-zinc-200">
                      {/* Filter Tabs */}
                      <div className="flex items-center gap-1 overflow-x-auto pb-1.5 sm:pb-0 no-scrollbar touch-pan-x">
                        {(
                          [
                            { id: 'All', label: 'All Codes', count: ALL_HTTP_STATUS_CODES.length },
                            { id: '1xx', label: '1xx Info', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '1xx').length },
                            { id: '2xx', label: '2xx Success', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '2xx').length },
                            { id: '3xx', label: '3xx Redirect', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '3xx').length },
                            { id: '4xx', label: '4xx Client', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '4xx').length, icon: SoloParentIcon },
                            { id: '5xx', label: '5xx Server', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '5xx').length, icon: ParentsIcon },
                            { id: '6xx', label: '6xx Edge', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '6xx').length },
                            { id: '7xx', label: '7xx Dev', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '7xx').length },
                            { id: '8xx', label: '8xx Enterprise', count: ALL_HTTP_STATUS_CODES.filter(c => c.category === '8xx').length }
                          ] as { id: 'All' | HttpStatusClass; label: string; count: number; icon?: any }[]
                        ).map((tab) => {
                          const isSelected = httpStatusTab === tab.id;
                          const IconComp = tab.icon;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setHttpStatusTab(tab.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 min-h-[34px] ${
                                isSelected
                                  ? 'bg-zinc-900 text-white shadow-xs'
                                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/70'
                              }`}
                            >
                              {IconComp && <IconComp size={13} className={isSelected ? 'text-white' : 'text-zinc-500'} />}
                              <span>{tab.label}</span>
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                                isSelected ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-600'
                              }`}>
                                {tab.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Search Input */}
                      <div className="relative w-full sm:w-56 shrink-0">
                        <Search size={14} className="absolute left-3 top-3 text-zinc-400" />
                        <input
                          type="text"
                          value={httpStatusQuery}
                          onChange={(e) => setHttpStatusQuery(e.target.value)}
                          placeholder="Search code or name..."
                          className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 min-h-[38px]"
                        />
                        {httpStatusQuery && (
                          <button
                            type="button"
                            onClick={() => setHttpStatusQuery('')}
                            className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 text-xs font-bold cursor-pointer w-5 h-5 flex items-center justify-center rounded-full hover:bg-zinc-100"
                            aria-label="Clear search"
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Status Codes Cards List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[520px] overflow-y-auto pr-1">
                      {filteredHttpStatusCodes.map((item) => {
                        const isCopied = copiedStatusCode === item.code;
                        return (
                          <div
                            key={item.code}
                            className="p-3.5 rounded-2xl border border-zinc-200/90 bg-white hover:border-zinc-300 hover:shadow-xs transition space-y-2 flex flex-col justify-between"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className={`px-2 py-0.5 rounded-lg font-mono font-black text-xs border ${item.badgeColor}`}>
                                    {item.code}
                                  </span>
                                  <span className="font-bold text-xs text-zinc-900">
                                    {item.name}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {item.category === '4xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300" title="Solo Parent Icon">
                                      <SoloParentIcon size={12} className="text-amber-800" />
                                      <span>Solo Parent</span>
                                    </span>
                                  )}
                                  {item.category === '5xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-900 border border-rose-300" title="Parents Icon">
                                      <ParentsIcon size={12} className="text-rose-800" />
                                      <span>Parents</span>
                                    </span>
                                  )}
                                  {item.category === '1xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
                                      <Info size={11} className="text-sky-700" />
                                      <span>Info</span>
                                    </span>
                                  )}
                                  {item.category === '2xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                      <CheckCircle2 size={11} className="text-emerald-700" />
                                      <span>Success</span>
                                    </span>
                                  )}
                                  {item.category === '3xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
                                      <ArrowUpRight size={11} className="text-purple-700" />
                                      <span>Redirect</span>
                                    </span>
                                  )}
                                  {item.category === '6xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                                      <Zap size={11} className="text-indigo-700" />
                                      <span>6xx Edge</span>
                                    </span>
                                  )}
                                  {item.category === '7xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800 border border-teal-300">
                                      <Code2 size={11} className="text-teal-700" />
                                      <span>7xx Dev</span>
                                    </span>
                                  )}
                                  {item.category === '8xx' && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-100 text-cyan-800 border border-cyan-300">
                                      <Layers size={11} className="text-cyan-700" />
                                      <span>8xx Mesh</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              <p className="text-xs text-zinc-600 leading-relaxed">
                                {item.summary}
                              </p>
                            </div>

                             <div className="pt-2 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-zinc-500">
                              <span className="font-mono text-[10px] text-zinc-400">
                                {item.rfc}
                              </span>
                              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStatusPopup(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer shadow-2xs min-h-[36px]"
                                  title="View Popup Details"
                                >
                                  <ExternalLink size={12} />
                                  <span>View Popup</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyStatus(item.code, item.name)}
                                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer min-h-[36px]"
                                  title="Copy code number and name"
                                >
                                  {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {filteredHttpStatusCodes.length === 0 && (
                        <div className="col-span-full py-8 text-center bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">
                          <p className="text-xs font-bold text-zinc-600">
                            No status codes matching "{httpStatusQuery}"
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setHttpStatusTab('All');
                              setHttpStatusQuery('');
                            }}
                            className="mt-2 text-xs text-amber-600 font-bold hover:underline cursor-pointer"
                          >
                            Reset filters
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Dedicated Interactive GitHub & Google AI Studio Exit Code 1 Troubleshooter */}
                {topic.category === 'Issues' && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-zinc-100 space-y-5">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-rose-100 text-rose-800">
                            <AlertTriangle size={16} />
                          </span>
                          <h3 className="text-sm font-black text-zinc-900">
                            How to Fix "Process completed with exit code 1." (GitHub & Google AI Studio)
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Select your platform to view verified fix procedures, terminal diagnostics, and common compiler assertions.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenViewCode('TypeScript', 'Issues')}
                        className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold transition flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer shadow-xs"
                      >
                        <Code2 size={13} className="text-amber-400" />
                        <span>Inspect ProcessCompletedWithExitCode1.log</span>
                      </button>
                    </div>

                    {/* Platform Selector Tabs */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-zinc-100 rounded-2xl border border-zinc-200">
                      <button
                        type="button"
                        onClick={() => setIssuesPlatformTab('aistudio')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                          issuesPlatformTab === 'aistudio'
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        <Cpu size={14} className={issuesPlatformTab === 'aistudio' ? 'text-amber-500' : 'text-zinc-400'} />
                        <span className="truncate">Google AI Studio</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIssuesPlatformTab('github')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                          issuesPlatformTab === 'github'
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        <Github size={14} className={issuesPlatformTab === 'github' ? 'text-indigo-600' : 'text-zinc-400'} />
                        <span className="truncate">GitHub Actions</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIssuesPlatformTab('prompt')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                          issuesPlatformTab === 'prompt'
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        <MessageSquareCode size={14} className={issuesPlatformTab === 'prompt' ? 'text-violet-600' : 'text-zinc-400'} />
                        <span className="truncate">Prompt Start & End</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIssuesPlatformTab('terminal')}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                          issuesPlatformTab === 'terminal'
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        <Terminal size={14} className={issuesPlatformTab === 'terminal' ? 'text-emerald-600' : 'text-zinc-400'} />
                        <span className="truncate">Terminal Simulator</span>
                      </button>
                    </div>

                    {/* 1. GOOGLE AI STUDIO FIX GUIDE */}
                    {issuesPlatformTab === 'aistudio' && (
                      <div className="space-y-4 animate-in fade-in-50 duration-150">
                        <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-amber-950 text-xs flex items-start gap-3">
                          <Cpu size={18} className="text-amber-600 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="font-bold text-amber-900">Why does Exit Code 1 happen in Google AI Studio?</div>
                            <p className="text-amber-800 leading-relaxed">
                              When executing automated tools like <code className="font-mono bg-amber-100 px-1 py-0.5 rounded text-[11px]">compile_applet</code> or <code className="font-mono bg-amber-100 px-1 py-0.5 rounded text-[11px]">lint_applet</code>, the TypeScript compiler (<code className="font-mono bg-amber-100 px-1 py-0.5 rounded text-[11px]">tsc --noEmit</code>) halts execution if undeclared components or icons are referenced in JSX.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-black flex items-center justify-center">1</span>
                              <h4 className="font-bold text-xs text-zinc-900">Inspect Stderr & Line Numbers</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              Look at the compiler log output to locate the exact file and line number:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-zinc-300 font-mono text-[11px] overflow-x-auto">
                              src/components/ViewCodeModal.tsx(2428,20): error TS2304: Cannot find name 'Mail'.
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-black flex items-center justify-center">2</span>
                              <h4 className="font-bold text-xs text-zinc-900">Add Missing Top-Level Imports</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              Add the identifier to your Lucide or component imports at the top of the file:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-emerald-400 font-mono text-[11px] overflow-x-auto">
                              import &#123; Mail, Plus &#125; from 'lucide-react';
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-amber-500 text-zinc-950 text-[11px] font-black flex items-center justify-center">3</span>
                              <h4 className="font-bold text-xs text-zinc-900">Install Missing Packages</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              If an external npm library is missing, install it with the platform package tool:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-amber-300 font-mono text-[11px] overflow-x-auto">
                              install_applet_package(['lucide-react'])
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-emerald-500 text-white text-[11px] font-black flex items-center justify-center">4</span>
                              <h4 className="font-bold text-xs text-zinc-900">Verify Exit Code 0 Transition</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              Run the linter. Zero errors confirms the exit code successfully returned 0:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-emerald-400 font-mono text-[11px] overflow-x-auto">
                              Linting completed successfully. (exit status: 0)
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 2. GITHUB ACTIONS FIX GUIDE */}
                    {issuesPlatformTab === 'github' && (
                      <div className="space-y-4 animate-in fade-in-50 duration-150">
                        <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 text-indigo-950 text-xs flex items-start gap-3">
                          <Github size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="font-bold text-indigo-900">Why does Exit Code 1 happen in GitHub Actions?</div>
                            <p className="text-indigo-800 leading-relaxed">
                              In GitHub Actions, any non-zero exit status aborts the runner job immediately. Common reasons include lockfile divergence during <code className="font-mono bg-indigo-100 px-1 py-0.5 rounded text-[11px]">npm ci</code>, Node version incompatibilities, missing repository secrets, or strict linter rules under <code className="font-mono bg-indigo-100 px-1 py-0.5 rounded text-[11px]">CI=true</code>.
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">1</span>
                              <h4 className="font-bold text-xs text-zinc-900">Examine the Failing Workflow Step</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              Go to your GitHub repo &rarr; <strong>Actions</strong> tab &rarr; click the failed workflow run &rarr; expand the red step (e.g. "Run npm run build") to see the failure log.
                            </p>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">2</span>
                              <h4 className="font-bold text-xs text-zinc-900">Align Node.js Runner Version</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              In <code className="font-mono text-[11px]">.github/workflows/deploy.yml</code>, ensure the node version matches your project:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-zinc-300 font-mono text-[11px] overflow-x-auto">
                              - uses: actions/setup-node@v4<br />
                              &nbsp;&nbsp;with:<br />
                              &nbsp;&nbsp;&nbsp;&nbsp;node-version: '20.x'<br />
                              &nbsp;&nbsp;&nbsp;&nbsp;cache: 'npm'
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">3</span>
                              <h4 className="font-bold text-xs text-zinc-900">Sync package-lock.json (Fix npm ci)</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              If <code className="font-mono text-[11px]">package-lock.json</code> is out of sync with <code className="font-mono text-[11px]">package.json</code>, <code className="font-mono text-[11px]">npm ci</code> fails with exit 1. Re-sync locally:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-amber-300 font-mono text-[11px] overflow-x-auto">
                              npm install && git add package-lock.json && git commit -m "fix: sync lockfile"
                            </div>
                          </div>

                          <div className="p-4 rounded-2xl bg-white border border-zinc-200 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center">4</span>
                              <h4 className="font-bold text-xs text-zinc-900">Inject Missing Repository Secrets</h4>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed">
                              Under <strong>Repo Settings &rarr; Secrets and variables &rarr; Actions</strong>, add environment secrets and bind them to steps:
                            </p>
                            <div className="p-2.5 rounded-xl bg-zinc-900 text-zinc-300 font-mono text-[11px] overflow-x-auto">
                              env:<br />
                              &nbsp;&nbsp;VITE_FIREBASE_API_KEY: $&#123;&#123; secrets.VITE_FIREBASE_API_KEY &#125;&#125;
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 3. PROMPT START AND END TEXT BUILDER & GUIDE */}
                    {issuesPlatformTab === 'prompt' && (
                      <div className="space-y-4 animate-in fade-in-50 duration-150">
                        {/* Concept Banner */}
                        <div className="p-4 rounded-2xl bg-violet-50/80 border border-violet-200/80 text-violet-950 text-xs flex items-start gap-3">
                          <MessageSquareCode size={18} className="text-violet-600 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <div className="font-bold text-violet-900">What is Prompt Start and End Text?</div>
                            <p className="text-violet-800 leading-relaxed">
                              Prompt Start and End Text are explicit boundary markers that wrap AI instructions and raw error traces. In developer workflows, they prevent prompt truncation, block prompt injection from untrusted logs, and instruct models to produce clean, isolated code solutions without verbose conversational filler.
                            </p>
                          </div>
                        </div>

                        {/* Interactive Delimiter Configurator */}
                        <div className="p-4 rounded-3xl bg-white border border-zinc-200 shadow-2xs space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                            <div>
                              <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                                <Sparkles size={14} className="text-amber-500" />
                                <span>Prompt Delimiter Format & Issue Preset</span>
                              </h4>
                              <p className="text-[11px] text-zinc-500">
                                Select delimiter style and issue context to generate a standard prompt with explicit Start & End text.
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={handleCopyFullPrompt}
                              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs min-h-[38px]"
                            >
                              {copiedPrompt ? <Check size={13} /> : <Copy size={13} />}
                              <span>{copiedPrompt ? 'Copied Prompt!' : 'Copy Formatted Prompt'}</span>
                            </button>
                          </div>

                          {/* Style & Issue Options */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {/* Delimiter Presets */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                                1. Delimiter Syntax Style
                              </label>
                              <div className="grid grid-cols-2 gap-1.5">
                                {[
                                  { id: 'tags', label: '<PROMPT_START>', sub: 'Tag Delimiters' },
                                  { id: 'markdown', label: '--- BEGIN ---', sub: 'Markdown Rules' },
                                  { id: 'xml', label: '<prompt>', sub: 'XML Wrapper' },
                                  { id: 'custom', label: 'Custom Text', sub: 'User Defined' }
                                ].map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setPromptStyle(item.id as any)}
                                    className={`p-2.5 rounded-xl text-left border transition cursor-pointer text-xs min-h-[44px] flex flex-col justify-center ${
                                      promptStyle === item.id
                                        ? 'bg-violet-50 border-violet-400 text-violet-900 font-bold shadow-2xs'
                                        : 'bg-zinc-50/80 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                                    }`}
                                  >
                                    <div className="font-mono text-[11px] truncate">{item.label}</div>
                                    <div className="text-[10px] text-zinc-500 font-normal">{item.sub}</div>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Issue Preset */}
                            <div className="space-y-1.5">
                              <label className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                                2. Issue Troubleshooting Preset
                              </label>
                              <div className="space-y-1.5">
                                {[
                                  { id: 'exitCode1', label: 'Process Completed with Exit Code 1', desc: 'Compiler stderr with tsc --noEmit' },
                                  { id: 'missingImports', label: 'TS2304: Missing Symbol Imports', desc: 'Lucide React undeclared JSX components' },
                                  { id: 'githubCI', label: 'GitHub Actions Runner Job Failure', desc: 'CI npm ci & node version mismatch' }
                                ].map((preset) => (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => setPromptIssueTarget(preset.id as any)}
                                    className={`w-full p-2.5 rounded-xl text-left border transition cursor-pointer text-xs min-h-[42px] flex flex-col justify-center ${
                                      promptIssueTarget === preset.id
                                        ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold shadow-2xs'
                                        : 'bg-zinc-50/80 border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                                    }`}
                                  >
                                    <div className="font-bold truncate">{preset.label}</div>
                                    <div className="text-[10px] text-zinc-500 font-normal truncate">{preset.desc}</div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Custom Text Inputs if custom is selected */}
                          {promptStyle === 'custom' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 animate-in fade-in-50">
                              <div className="space-y-1">
                                <label className="text-[10px] uppercase font-bold text-zinc-500">Custom Prompt Start Text</label>
                                <input
                                  type="text"
                                  value={customPromptStart}
                                  onChange={(e) => setCustomPromptStart(e.target.value)}
                                  placeholder="e.g. <<<START_PROMPT>>>"
                                  className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 border border-zinc-300 rounded-xl text-zinc-900 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] uppercase font-bold text-zinc-500">Custom Prompt End Text</label>
                                <input
                                  type="text"
                                  value={customPromptEnd}
                                  onChange={(e) => setCustomPromptEnd(e.target.value)}
                                  placeholder="e.g. <<<END_PROMPT>>>"
                                  className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 border border-zinc-300 rounded-xl text-zinc-900 focus:outline-none focus:ring-1 focus:ring-violet-500"
                                />
                              </div>
                            </div>
                          )}

                          {/* Visual Prompt Preview with Boundary Highlighting */}
                          <div className="space-y-2 pt-2">
                            <div className="flex items-center justify-between text-xs text-zinc-500">
                              <span className="font-bold text-zinc-700">Live Prompt Construction with Boundary Markers:</span>
                              <span className="text-[10px] font-mono text-zinc-400">Ready to paste into AI Studio or GitHub</span>
                            </div>

                            <div className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 font-mono text-xs overflow-x-auto space-y-2 select-text">
                              {/* Highlighted Prompt Start Text */}
                              <div className="flex items-center gap-2">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 font-sans">
                                  Prompt Start Text
                                </span>
                                <span className="text-amber-400 font-bold">{getPromptStartText()}</span>
                              </div>

                              {/* Prompt Body */}
                              <div className="text-zinc-300 pl-3 border-l-2 border-zinc-800 space-y-1 py-1 text-[11px] leading-relaxed whitespace-pre-wrap">
                                {promptIssueTarget === 'exitCode1' && (
                                  <>
                                    <span className="text-zinc-500">[TARGET ENVIRONMENT]:</span> Google AI Studio & GitHub Actions<br />
                                    <span className="text-zinc-500">[TASK]:</span> Fix "Process completed with exit code 1." in build verification.<br />
                                    <span className="text-zinc-500">[ERROR LOG]:</span><br />
                                    <span className="text-rose-400">&gt; react-example@0.0.0 lint<br />&gt; tsc --noEmit<br />src/components/ViewCodeModal.tsx(2428,20): error TS2304: Cannot find name 'Mail'.<br />src/components/ViewCodeModal.tsx(2659,18): error TS2304: Cannot find name 'Plus'.<br />Process completed with exit code 1.</span><br /><br />
                                    <span className="text-zinc-500">[DIAGNOSTIC INSTRUCTIONS]:</span><br />
                                    1. Identify missing symbol imports in src/components/ViewCodeModal.tsx.<br />
                                    2. Add "import &#123; Mail, Plus &#125; from 'lucide-react';" to top-level imports.<br />
                                    3. Verify that running "npm run lint" yields zero errors and returns exit code 0.<br />
                                    <span className="text-zinc-500">[REQUIRED OUTPUT]:</span> Return precise, clean drop-in code edits without placeholders.
                                  </>
                                )}
                                {promptIssueTarget === 'missingImports' && (
                                  <>
                                    <span className="text-zinc-500">[TASK]:</span> Resolve TypeScript TS2304 Undeclared Identifiers.<br />
                                    <span className="text-zinc-500">[TARGET FILE]:</span> src/components/ViewCodeModal.tsx<br />
                                    <span className="text-zinc-500">[SYMBOLS]:</span> Mail, Plus from 'lucide-react'<br />
                                    <span className="text-zinc-500">[RESOLUTION]:</span> Update Lucide icon imports at line 1-50. Ensure no circular dependencies.<br />
                                    <span className="text-zinc-500">[VERIFICATION]:</span> Run "tsc --noEmit" to confirm exit status 0.
                                  </>
                                )}
                                {promptIssueTarget === 'githubCI' && (
                                  <>
                                    <span className="text-zinc-500">[TARGET ENVIRONMENT]:</span> GitHub Actions CI/CD Runner<br />
                                    <span className="text-zinc-500">[WORKFLOW FAILURE]:</span> Process completed with exit code 1 in step "Run npm run build"<br />
                                    <span className="text-zinc-500">[RUNNER OS]:</span> ubuntu-latest (Node.js 20.x)<br />
                                    <span className="text-zinc-500">[ACTIONS NEEDED]:</span><br />
                                    1. Check .github/workflows/*.yml for node-version compatibility.<br />
                                    2. Ensure package-lock.json is synchronized with package.json for "npm ci".<br />
                                    3. Verify all VITE_* repository secrets are passed to runner env.
                                  </>
                                )}
                              </div>

                              {/* Highlighted Prompt End Text */}
                              <div className="flex items-center gap-2 pt-1">
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-sans">
                                  Prompt End Text
                                </span>
                                <span className="text-emerald-400 font-bold">{getPromptEndText()}</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Best Practices Cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
                            <div className="text-[10px] font-bold uppercase text-zinc-500">Anti-Truncation</div>
                            <div className="text-xs font-bold text-zinc-900">Prevents Incomplete Edits</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Closing with Prompt End Text signals to the model that all instructions are delivered, preventing cut-off answers.
                            </p>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
                            <div className="text-[10px] font-bold uppercase text-zinc-500">Security Boundary</div>
                            <div className="text-xs font-bold text-zinc-900">Blocks Injection Attacks</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Delimiter tags isolate untrusted compiler stderr or terminal crash traces from actual instructions.
                            </p>
                          </div>

                          <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200 space-y-1">
                            <div className="text-[10px] font-bold uppercase text-zinc-500">Clean Code Output</div>
                            <div className="text-xs font-bold text-zinc-900">Zero-Placeholder Delivery</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              End text mandates complete drop-in TSX/TS replacements, avoiding comments like "// rest of code remains the same".
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 4. TERMINAL COMMANDS & CLI SIMULATOR */}
                    {issuesPlatformTab === 'terminal' && (
                      <div className="space-y-4 animate-in fade-in-50 duration-150">
                        {/* Copyable CLI Commands Table */}
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider">
                            Essential Diagnostic Terminal Commands
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {[
                              { cmd: 'npm run lint', desc: 'Runs tsc --noEmit to check TypeScript errors without generating output' },
                              { cmd: 'echo $?', desc: 'Prints the exit status code of the preceding command (0 = success, 1 = failure)' },
                              { cmd: 'npm run build', desc: 'Compiles full production bundle with Vite/Next.js to catch packaging errors' },
                              { cmd: 'npm ci', desc: 'Runs pristine dependency install matching GitHub Actions CI runner behavior' }
                            ].map((item) => {
                              const isCopied = copiedCmd === item.cmd;
                              return (
                                <div key={item.cmd} className="p-3 rounded-2xl bg-white border border-zinc-200 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="font-mono text-xs font-bold text-zinc-900 truncate">{item.cmd}</div>
                                    <div className="text-[11px] text-zinc-500 line-clamp-1">{item.desc}</div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCommand(item.cmd)}
                                    className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer shrink-0 flex items-center gap-1"
                                  >
                                    {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Interactive Simulator Card */}
                        <div className="p-4 rounded-3xl bg-zinc-950 text-white border border-zinc-800 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                            <div className="flex items-center gap-2">
                              <Terminal size={16} className="text-amber-400" />
                              <span className="font-mono text-xs font-bold">Interactive CLI Exit Status Simulator</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => setIsSimulatedResolved(!isSimulatedResolved)}
                              className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                                isSimulatedResolved
                                  ? 'bg-emerald-500 text-zinc-950 font-black'
                                  : 'bg-rose-600 text-white'
                              }`}
                            >
                              <RefreshCw size={12} />
                              <span>{isSimulatedResolved ? 'Simulated Status: Exit 0 (Success)' : 'Simulated Status: Exit 1 (Failed)'}</span>
                            </button>
                          </div>

                          <div className="font-mono text-xs space-y-1.5 bg-black/60 p-3.5 rounded-2xl select-text overflow-x-auto">
                            <div className="text-zinc-500">$ npm run lint && echo "Exit code: $?"</div>
                            <div className="text-zinc-400">&gt; react-example@0.0.0 lint</div>
                            <div className="text-zinc-400">&gt; tsc --noEmit</div>

                            {!isSimulatedResolved ? (
                              <>
                                <div className="text-rose-400 pt-1">
                                  src/components/ViewCodeModal.tsx(2428,20): error TS2304: Cannot find name 'Mail'.
                                </div>
                                <div className="text-rose-400">
                                  src/components/ViewCodeModal.tsx(2659,18): error TS2304: Cannot find name 'Plus'.
                                </div>
                                <div className="text-zinc-400 pt-1">Found 2 errors in 1 file.</div>
                                <div className="text-rose-400 font-bold bg-rose-950/80 p-2 rounded-xl mt-1 border border-rose-800/80">
                                  npm error Lifecycle script `lint` failed with error code 1.<br />
                                  Process completed with exit code 1.
                                </div>
                              </>
                            ) : (
                              <div className="text-emerald-400 pt-2 flex items-center gap-2 bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-800/50">
                                <CheckCircle2 size={16} />
                                <span>Linting completed successfully. Exit code: 0 [SUCCESS]</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Dedicated Interactive Gemini Errors & AI Troubleshooting Directory */}
                {topic.category === 'Gemini Errors' && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-zinc-100 space-y-4">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-amber-100 text-amber-900">
                            <Sparkles size={16} />
                          </span>
                          <h3 className="text-sm font-black text-zinc-900">
                            Comprehensive List of Gemini AI Errors & Codes
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Standard API response codes, finish reasons, causes, and recommended solutions for Google Gemini and multimodal image generation models.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                        <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-full border border-zinc-200">
                          {filteredGeminiErrors.length} of {ALL_GEMINI_ERRORS.length} Errors
                        </span>
                      </div>
                    </div>

                    {/* Category Summary Badges Banner */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                      <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
                          <span>Quota & Rate</span>
                          <span className="font-mono">
                            {ALL_GEMINI_ERRORS.filter(e => e.category === 'Rate Limit & Quota').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-amber-700 truncate">429 Quota &bull; RPM/TPM Limits</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-orange-50 border border-orange-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-orange-900">
                          <span>Capacity / Server</span>
                          <span className="font-mono">
                            {ALL_GEMINI_ERRORS.filter(e => e.category === 'Server & Capacity').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-orange-700 truncate">500, 502, 503, 504 &bull; Veo</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-rose-900">
                          <span>Auth & Vertex</span>
                          <span className="font-mono">
                            {ALL_GEMINI_ERRORS.filter(e => e.category === 'Auth & Permissions').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-rose-700 truncate">401 Key &bull; 403 Vertex &bull; ToS</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-purple-50 border border-purple-200/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-purple-900">
                          <span>Safety & Policy</span>
                          <span className="font-mono">
                            {ALL_GEMINI_ERRORS.filter(e => e.category === 'Safety & Policy').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-purple-700 truncate">Safety, Recitation, SPII</div>
                      </div>

                      <div className="p-2.5 rounded-2xl bg-yellow-50 border border-yellow-200/80 space-y-0.5 col-span-2 sm:col-span-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-yellow-900">
                          <span>Syntax & Models</span>
                          <span className="font-mono">
                            {ALL_GEMINI_ERRORS.filter(e => e.category === 'Input & Syntax').length}
                          </span>
                        </div>
                        <div className="text-[10px] text-yellow-700 truncate">400, 404, Live & Audio</div>
                      </div>
                    </div>

                    {/* Filters and Search Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-zinc-50 p-2 rounded-2xl border border-zinc-200">
                      {/* Filter Tabs */}
                      <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
                        {(
                          [
                            { id: 'All', label: 'All Errors', count: ALL_GEMINI_ERRORS.length },
                            { id: 'Rate Limit & Quota', label: 'Rate & Quota', count: ALL_GEMINI_ERRORS.filter(e => e.category === 'Rate Limit & Quota').length },
                            { id: 'Server & Capacity', label: 'Capacity (500-504)', count: ALL_GEMINI_ERRORS.filter(e => e.category === 'Server & Capacity').length },
                            { id: 'Auth & Permissions', label: 'Auth & Vertex (401/403)', count: ALL_GEMINI_ERRORS.filter(e => e.category === 'Auth & Permissions').length },
                            { id: 'Safety & Policy', label: 'Safety & Policy', count: ALL_GEMINI_ERRORS.filter(e => e.category === 'Safety & Policy').length },
                            { id: 'Input & Syntax', label: 'Syntax & Models', count: ALL_GEMINI_ERRORS.filter(e => e.category === 'Input & Syntax').length }
                          ] as { id: 'All' | GeminiErrorCategory; label: string; count: number }[]
                        ).map((tab) => {
                          const isSelected = geminiErrorTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setGeminiErrorTab(tab.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                                isSelected
                                  ? 'bg-zinc-900 text-white shadow-xs'
                                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/70'
                              }`}
                            >
                              <span>{tab.label}</span>
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                                isSelected ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-600'
                              }`}>
                                {tab.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Search Input */}
                      <div className="relative w-full sm:w-56 shrink-0">
                        <Search size={14} className="absolute left-3 top-2.5 text-zinc-400" />
                        <input
                          type="text"
                          value={geminiErrorQuery}
                          onChange={(e) => setGeminiErrorQuery(e.target.value)}
                          placeholder="Search error code or issue..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900"
                        />
                        {geminiErrorQuery && (
                          <button
                            type="button"
                            onClick={() => setGeminiErrorQuery('')}
                            className="absolute right-2.5 top-2 text-zinc-400 hover:text-zinc-600 text-xs font-bold cursor-pointer"
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Gemini Errors Cards List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
                      {filteredGeminiErrors.map((item) => {
                        const isCopied = copiedGeminiErrorId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl border border-zinc-200/90 bg-white hover:border-zinc-300 hover:shadow-xs transition space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                  <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${item.badgeColor}`}>
                                    {item.code}
                                  </span>
                                  {item.httpStatus && (
                                    <span className="px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600 font-mono text-[10px] font-bold">
                                      HTTP {item.httpStatus}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                  item.severity === 'Critical'
                                    ? 'bg-rose-100 text-rose-800'
                                    : item.severity === 'Policy'
                                    ? 'bg-purple-100 text-purple-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}>
                                  {item.category}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                                  {item.name}
                                </h4>
                              </div>

                              {/* Sample Raw Error Message */}
                              <div className="p-2 rounded-xl bg-zinc-900 text-amber-300 font-mono text-[10px] overflow-x-auto leading-relaxed border border-zinc-800">
                                {item.sampleMessage}
                              </div>

                              {/* Cause & Resolution */}
                              <div className="space-y-1.5 text-xs text-zinc-600 pt-1">
                                <p className="leading-relaxed">
                                  <strong className="text-zinc-900">Cause:</strong> {item.cause}
                                </p>
                                <p className="leading-relaxed text-zinc-700 bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                                  <strong className="text-emerald-700">How to Fix:</strong> {item.resolution}
                                </p>
                              </div>
                            </div>

                             <div className="pt-2 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {item.affectedFeatures.map((feat, fIdx) => (
                                  <span key={fIdx} className="text-[10px] bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded-md font-medium">
                                    {feat}
                                  </span>
                                ))}
                              </div>

                              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => setSelectedGeminiErrorPopup(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs min-h-[36px]"
                                  title="View Popup Details"
                                >
                                  <ExternalLink size={12} />
                                  <span>View Popup</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyGeminiError(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1 min-h-[36px]"
                                  title="Copy error details"
                                >
                                  {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                  <span>{isCopied ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Dedicated Interactive Console Errors Directory */}
                {topic.category === 'Console Errors' && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-zinc-100 space-y-4">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
                            <Terminal size={16} />
                          </span>
                          <h3 className="text-sm font-black text-zinc-900">
                            Browser Console Errors & Runtime Exceptions Directory
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Diagnostic catalog for JavaScript exceptions, React reconciliation warnings, CORS blocks, and Firebase Auth/Firestore errors.
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 self-start sm:self-auto shrink-0">
                        <span className="text-[11px] font-bold text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-full border border-zinc-200">
                          {filteredConsoleErrors.length} of {ALL_CONSOLE_ERRORS.length} Console Errors
                        </span>
                      </div>
                    </div>

                    {/* Category Filter Tabs & Search Bar */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-zinc-50 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border border-zinc-200">
                      <div className="flex items-center gap-1 overflow-x-auto pb-1.5 sm:pb-0 no-scrollbar touch-pan-x">
                        {(
                          [
                            { id: 'All', label: 'All Errors', count: ALL_CONSOLE_ERRORS.length },
                            { id: 'Google AI Studio & Build', label: 'Google AI Studio', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'Google AI Studio & Build').length },
                            { id: 'JavaScript Runtime', label: 'JS Runtime', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'JavaScript Runtime').length },
                            { id: 'Network & CORS', label: 'Network & CORS', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'Network & CORS').length },
                            { id: 'React & DOM', label: 'React & DOM', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'React & DOM').length },
                            { id: 'Firebase & Auth', label: 'Firebase & Auth', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'Firebase & Auth').length },
                            { id: 'Build & Bundler', label: 'Build & Bundler', count: ALL_CONSOLE_ERRORS.filter((e) => e.category === 'Build & Bundler').length }
                          ] as { id: 'All' | ConsoleErrorCategory; label: string; count: number }[]
                        ).map((tab) => {
                          const isSelected = consoleErrorTab === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setConsoleErrorTab(tab.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 min-h-[34px] ${
                                isSelected
                                  ? 'bg-zinc-900 text-white shadow-xs'
                                  : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/70'
                              }`}
                            >
                              <span>{tab.label}</span>
                              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                                isSelected ? 'bg-zinc-800 text-zinc-300' : 'bg-zinc-200/80 text-zinc-600'
                              }`}>
                                {tab.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="relative w-full sm:w-56 shrink-0">
                        <Search size={14} className="absolute left-3 top-3 text-zinc-400" />
                        <input
                          type="text"
                          value={consoleErrorQuery}
                          onChange={(e) => setConsoleErrorQuery(e.target.value)}
                          placeholder="Search error or stack trace..."
                          className="w-full pl-8 pr-7 py-2 text-xs bg-white border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-zinc-900 min-h-[38px]"
                        />
                        {consoleErrorQuery && (
                          <button
                            type="button"
                            onClick={() => setConsoleErrorQuery('')}
                            className="absolute right-2.5 top-2.5 text-zinc-400 hover:text-zinc-600 text-xs font-bold cursor-pointer w-5 h-5 flex items-center justify-center rounded-full hover:bg-zinc-100"
                            aria-label="Clear search"
                          >
                            &times;
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Console Errors List */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto pr-1">
                      {filteredConsoleErrors.map((item) => {
                        const isCopied = copiedConsoleErrorId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl border border-zinc-200/90 bg-white hover:border-zinc-300 hover:shadow-xs transition space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${item.badgeColor}`}>
                                  {item.code}
                                </span>
                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                  item.severity === 'Fatal'
                                    ? 'bg-rose-100 text-rose-800'
                                    : item.severity === 'Error'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-zinc-100 text-zinc-800'
                                }`}>
                                  {item.severity} &bull; {item.category}
                                </span>
                              </div>

                              <div>
                                <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                                  {item.name}
                                </h4>
                              </div>

                              {/* Terminal Sample Stack Trace */}
                              <div className="p-2.5 rounded-xl bg-zinc-950 text-rose-400 font-mono text-[10px] overflow-x-auto leading-relaxed border border-zinc-800">
                                {item.sampleTrace}
                              </div>

                              {/* Cause & Fix */}
                              <div className="space-y-1.5 text-xs text-zinc-600 pt-1">
                                <p className="leading-relaxed">
                                  <strong className="text-zinc-900">Cause:</strong> {item.cause}
                                </p>
                                <p className="leading-relaxed text-zinc-700 bg-zinc-50 p-2 rounded-xl border border-zinc-100">
                                  <strong className="text-emerald-700">How to Fix:</strong> {item.resolution}
                                </p>
                              </div>
                            </div>

                            <div className="pt-2 border-t border-zinc-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <span className="text-[10px] text-zinc-400 font-medium">
                                DevTools Console Log
                              </span>

                              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
                                <button
                                  type="button"
                                  onClick={() => setSelectedConsoleErrorPopup(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs min-h-[36px]"
                                  title="View Popup Details"
                                >
                                  <ExternalLink size={12} />
                                  <span>View Popup</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyConsoleError(item)}
                                  className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1 min-h-[36px]"
                                  title="Copy error details"
                                >
                                  {isCopied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                                  <span>{isCopied ? 'Copied' : 'Copy Fix'}</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Dedicated Interactive Try-Catch Blocks Playground for Try Catch Help */}
                {topic.category === 'Try Catch' && (
                  <div className="px-5 sm:px-6 pb-6 pt-1 border-t border-zinc-100 space-y-6">
                    {/* Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="p-1.5 rounded-lg bg-teal-100 text-teal-800">
                            <Code2 size={16} />
                          </span>
                          <h3 className="text-sm font-black text-zinc-900">
                            Interactive Try-Catch Blocks Code Playground &amp; Diagnostic Simulator
                          </h3>
                        </div>
                        <p className="text-xs text-zinc-500 mt-1">
                          Inspect verified exception handling patterns, test live error recovery simulation, and copy TypeScript templates.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenViewCode('TypeScript', 'Home')}
                        className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer self-start sm:self-center shrink-0 min-h-[36px]"
                      >
                        <Code2 size={13} />
                        <span>Inspect in View Code</span>
                      </button>
                    </div>

                    {/* Pattern Selector Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 no-scrollbar touch-pan-x">
                      {(
                        [
                          { id: 'catchLogging', label: '1. catch (e) Logging (log/warn/error)', icon: Terminal },
                          { id: 'fetchAsyncThenCatch', label: '2. fetch async, .then() & catch (e)', icon: RefreshCw },
                          { id: 'asyncFetch', label: '3. Timeout & Abort Fallback', icon: Globe },
                          { id: 'jsonParse', label: '4. JSON & LocalStorage', icon: FileText },
                          { id: 'firebase', label: '5. Firebase & Cloud DB', icon: Layers },
                          { id: 'tsNarrow', label: '6. TypeScript Narrowing', icon: Wrench },
                          { id: 'reactForm', label: '7. React State & Form', icon: Sparkles }
                        ] as const
                      ).map((tab) => {
                        const Icon = tab.icon;
                        const isSelected = tryCatchPatternTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setTryCatchPatternTab(tab.id)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer min-h-[36px] ${
                              isSelected
                                ? 'bg-zinc-900 text-white shadow-xs'
                                : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-700'
                            }`}
                          >
                            <Icon size={13} className={isSelected ? 'text-teal-400' : 'text-zinc-500'} />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Pattern Card */}
                    <div className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200/70 pb-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-teal-100 text-teal-900 font-mono text-[10px] font-bold border border-teal-200">
                              {TRY_CATCH_CODE_TEMPLATES[tryCatchPatternTab].filename}
                            </span>
                            <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                              {TRY_CATCH_CODE_TEMPLATES[tryCatchPatternTab].title}
                            </h4>
                          </div>
                          <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                            {TRY_CATCH_CODE_TEMPLATES[tryCatchPatternTab].explanation}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyTryCatchCode(TRY_CATCH_CODE_TEMPLATES[tryCatchPatternTab].code)}
                          className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer shrink-0 self-start sm:self-center min-h-[36px]"
                        >
                          {copiedTryCatchCode ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                          <span>{copiedTryCatchCode ? 'Copied Code!' : 'Copy Template'}</span>
                        </button>
                      </div>

                      {/* Code Block */}
                      <div className="relative rounded-2xl bg-zinc-950 p-3 sm:p-4 font-mono text-[10px] sm:text-[11px] leading-relaxed text-zinc-200 border border-zinc-800 overflow-x-auto shadow-inner">
                        <pre className="whitespace-pre">{TRY_CATCH_CODE_TEMPLATES[tryCatchPatternTab].code}</pre>
                      </div>
                    </div>

                    {/* Interactive Live Execution Sandbox */}
                    <div className="rounded-2xl border border-teal-200/80 bg-teal-50/40 p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded-lg bg-teal-200 text-teal-900 shrink-0">
                            <Play size={14} />
                          </span>
                          <div>
                            <h4 className="text-xs sm:text-sm font-black text-zinc-900">
                              Live Exception Handling Simulator
                            </h4>
                            <p className="text-[11px] text-zinc-600">
                              Test how try...catch prevents application crashes and logs with console.log, console.warn &amp; console.error in real time.
                            </p>
                          </div>
                        </div>

                        {/* Simulation Controls */}
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                          <div className="grid grid-cols-2 sm:flex items-center gap-1 bg-white p-1 rounded-xl border border-zinc-200 shadow-2xs text-[11px] font-bold">
                            <button
                              type="button"
                              onClick={() => setSimulateErrorThrow(true)}
                              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer text-center min-h-[34px] flex items-center justify-center ${
                                simulateErrorThrow
                                  ? 'bg-rose-500 text-white'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              Simulate Throw
                            </button>
                            <button
                              type="button"
                              onClick={() => setSimulateErrorThrow(false)}
                              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer text-center min-h-[34px] flex items-center justify-center ${
                                !simulateErrorThrow
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-zinc-600 hover:text-zinc-900'
                              }`}
                            >
                              Simulate Success
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={handleRunSimulation}
                            disabled={isSimulating}
                            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 active:scale-95 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer min-h-[38px]"
                          >
                            <Play size={13} className={isSimulating ? 'animate-spin' : ''} />
                            <span>{isSimulating ? 'Executing...' : 'Run Try-Catch Block'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => triggerOfflineSimulation()}
                            className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 active:scale-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer min-h-[38px]"
                            title="Trigger the Offline Mode Toast notification banner"
                          >
                            <WifiOff size={13} />
                            <span>Test Offline Toast</span>
                          </button>
                        </div>
                      </div>

                      {/* Live Output Terminal */}
                      <div className="rounded-2xl bg-zinc-950 p-4 border border-zinc-800 space-y-1.5 font-mono text-[11px]">
                        <div className="flex items-center justify-between border-b border-zinc-800 pb-2 text-[10px] text-zinc-400">
                          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-teal-400">
                            <Terminal size={12} />
                            <span>Diagnostic Execution Console</span>
                          </span>
                          <span className="flex items-center gap-2">
                            <span className="text-[10px] text-zinc-500 font-sans font-bold">Target:</span>
                            <span className="text-zinc-300 font-mono font-bold bg-zinc-800 px-2 py-0.5 rounded">{tryCatchPatternTab}</span>
                          </span>
                        </div>

                        <div className="space-y-1 pt-1 max-h-56 overflow-y-auto">
                          {simulationLogs.map((log, lIdx) => {
                            const isConsoleError = log.includes('[console.error]');
                            const isConsoleWarn = log.includes('[console.warn]');
                            const isConsoleLog = log.includes('[console.log]');
                            const isThrow = log.includes('[THROW]');
                            const isCatch = log.includes('[CATCH]');
                            const isRecovery = log.includes('[RECOVERY]');
                            const isSuccess = log.includes('[SUCCESS]');
                            const isFinally = log.includes('[FINALLY]');
                            const isTry = log.includes('[TRY]');

                            let colorClass = 'text-zinc-300';
                            if (isConsoleError) colorClass = 'text-rose-300 font-mono font-bold bg-rose-950/40 px-2 py-0.5 rounded border border-rose-800/60';
                            else if (isConsoleWarn) colorClass = 'text-amber-300 font-mono font-semibold bg-amber-950/40 px-2 py-0.5 rounded border border-amber-800/60';
                            else if (isConsoleLog) colorClass = 'text-sky-300 font-mono bg-sky-950/30 px-2 py-0.5 rounded border border-sky-800/50';
                            else if (isThrow) colorClass = 'text-rose-400 font-bold';
                            else if (isCatch) colorClass = 'text-amber-400 font-bold';
                            else if (isRecovery || isSuccess) colorClass = 'text-emerald-400 font-semibold';
                            else if (isFinally) colorClass = 'text-sky-300 font-semibold';
                            else if (isTry) colorClass = 'text-teal-300';

                            return (
                              <div key={lIdx} className={`${colorClass} leading-relaxed flex items-start gap-1`}>
                                <span>&gt;</span>
                                <span>{log}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Visual Guide: fetch async, .then() & catch (e) Architecture */}
                    <div className="rounded-2xl sm:rounded-3xl border border-zinc-200 bg-white p-4 sm:p-6 space-y-4 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-teal-100 text-teal-900">
                              <RefreshCw size={16} />
                            </span>
                            <h4 className="text-sm font-black text-zinc-900">
                              fetch() Async, .then() &amp; catch (e) Architecture Deep Dive
                            </h4>
                          </div>
                          <p className="text-xs text-zinc-500">
                            Master the 3 standard fetch paradigms: linear async/await with try-catch, Promise .then().catch(e) chaining, and hybrid inline .catch(e) fallbacks with HTTP response.ok validation guards.
                          </p>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 shrink-0 self-start sm:self-center">
                          3 Fetch Paradigms
                        </span>
                      </div>

                      {/* Golden Rule Callout: The Fetch HTTP Status Trap */}
                      <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-3 text-xs text-amber-950">
                        <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <div className="font-bold text-amber-900 flex items-center gap-1.5">
                            <span>The Fetch Trap: 404 &amp; 500 Responses NEVER Auto-Reject the Promise!</span>
                          </div>
                          <p className="text-amber-800 leading-relaxed text-[11px]">
                            Unlike Axios or XMLHttpRequest, browser <code>fetch()</code> only rejects on complete network disconnections (offline, DNS failures, CORS violations). An HTTP 404 or 500 response resolves with <code>response.ok === false</code>. You <strong>MUST</strong> write <code className="font-mono bg-amber-100 px-1 py-0.5 rounded text-amber-900 font-bold">if (!res.ok) throw new Error(...)</code> to route HTTP errors to your <code>catch (e)</code> or <code>.catch(e)</code> block!
                          </p>
                        </div>
                      </div>

                      {/* 3 Columns: Pattern Comparison */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* 1. async/await with try/catch */}
                        <div className="p-4 rounded-2xl bg-teal-50/50 border border-teal-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-300">
                                async/await + try/catch
                              </span>
                              <span className="text-[10px] uppercase font-bold text-teal-800 bg-teal-100/60 px-2 py-0.5 rounded">
                                Linear Flow
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Step-by-Step Readability</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Best for React event handlers, forms, and operations requiring shared local state and deterministic <code>finally</code> cleanup blocks.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-teal-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-teal-600" />
                                <span>Key Characteristics:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>Natural top-to-bottom procedural execution</li>
                                <li>Easy local variable scoping across steps</li>
                                <li>Guaranteed cleanup in <code>finally &#123; setLoading(false); &#125;</code></li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-teal-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-emerald-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <pre className="whitespace-pre"><code>{`try {
  const res = await fetch(url);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const data = await res.json();
} catch (e: unknown) {
  console.error('[Async Error]:', e);
} finally {
  setLoading(false);
}`}</code></pre>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyFetchSnippet('asyncAwait', `try {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n  const data = await res.json();\n} catch (e: unknown) {\n  console.error('[Async Error]:', e);\n} finally {\n  setLoading(false);\n}`)}
                              className="w-full py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[36px]"
                            >
                              {copiedFetchSnippet === 'asyncAwait' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedFetchSnippet === 'asyncAwait' ? 'Copied Snippet!' : 'Copy async/await'}</span>
                            </button>
                          </div>
                        </div>

                        {/* 2. Promise Chaining .then().catch(e) */}
                        <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                                .then().then().catch(e)
                              </span>
                              <span className="text-[10px] uppercase font-bold text-indigo-800 bg-indigo-100/60 px-2 py-0.5 rounded">
                                Chain Pipeline
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Functional Composition</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Best for data transformation pipelines and micro-services where each step pipes output into the next, cascading any failure to <code>.catch(e)</code>.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-indigo-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-indigo-600" />
                                <span>Key Characteristics:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>Functional immutability between stages</li>
                                <li>Centralized error handling in terminal <code>.catch(e)</code></li>
                                <li>No need to mark enclosing function as <code>async</code></li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-indigo-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-indigo-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <pre className="whitespace-pre"><code>{`fetch(url)
  .then(res => {
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  })
  .then(data => setData(data))
  .catch(e => {
    console.error('[Chain Error]:', e);
  });`}</code></pre>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyFetchSnippet('promiseChain', `fetch(url)\n  .then(res => {\n    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);\n    return res.json();\n  })\n  .then(data => setData(data))\n  .catch(e => {\n    console.error('[Chain Error]:', e);\n  });`)}
                              className="w-full py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[36px]"
                            >
                              {copiedFetchSnippet === 'promiseChain' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedFetchSnippet === 'promiseChain' ? 'Copied Snippet!' : 'Copy .then().catch(e)'}</span>
                            </button>
                          </div>
                        </div>

                        {/* 3. Hybrid Inline .catch(e) Fallback */}
                        <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                await fetch().catch(e)
                              </span>
                              <span className="text-[10px] uppercase font-bold text-amber-800 bg-amber-100/60 px-2 py-0.5 rounded">
                                Inline Fallback
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Zero-Crash Fallbacks</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Best for non-critical assets (theme, stats, avatars) where failure should gracefully resolve to default state without aborting the parent routine.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-amber-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-amber-600" />
                                <span>Key Characteristics:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>Inline error interception directly at call site</li>
                                <li>Returns safe fallback value without throwing</li>
                                <li>Uses <code>console.warn</code> to flag non-fatal recovery</li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-amber-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-amber-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <pre className="whitespace-pre"><code>{`const data = await fetch(url)
  .then(res => res.ok ? res.json() : Promise.reject(new Error(\`HTTP \${res.status}\`)))
  .catch(e => {
    console.warn('[Inline Fallback]:', e);
    return DEFAULT_FALLBACK;
  });`}</code></pre>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyFetchSnippet('inlineCatch', `const data = await fetch(url)\n  .then(res => res.ok ? res.json() : Promise.reject(new Error(\`HTTP \${res.status}\`)))\n  .catch(e => {\n    console.warn('[Inline Fallback]:', e);\n    return DEFAULT_FALLBACK;\n  });`)}
                              className="w-full py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer min-h-[36px]"
                            >
                              {copiedFetchSnippet === 'inlineCatch' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedFetchSnippet === 'inlineCatch' ? 'Copied Snippet!' : 'Copy Inline Fallback'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Dedicated Visual Guide: 3 Tiers of Logging inside catch (e) */}
                    <div className="rounded-3xl border border-zinc-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 pb-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-teal-100 text-teal-900">
                              <Terminal size={16} />
                            </span>
                            <h4 className="text-sm font-black text-zinc-900">
                              catch (e) Logging Architecture: console.log, console.warn &amp; console.error
                            </h4>
                          </div>
                          <p className="text-xs text-zinc-500">
                            Distinguish operational telemetry, soft warnings with graceful degradation, and critical runtime crashes for clean DevTools and production telemetry.
                          </p>
                        </div>
                        <span className="text-[11px] font-mono font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200 shrink-0 self-start sm:self-center">
                          3 Logging Tiers
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* 1. console.log */}
                        <div className="p-4 rounded-2xl bg-sky-50/60 border border-sky-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-300">
                                console.log(e)
                              </span>
                              <span className="text-[10px] uppercase font-bold text-sky-700 bg-sky-100/60 px-2 py-0.5 rounded">
                                Informational
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Operational &amp; Recovery Tracing</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Logs diagnostic telemetry, execution duration, payload snapshots, retry counters, and successful fallback recovery without triggering alert monitors.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-sky-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-sky-600" />
                                <span>Ideal Use Cases:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>State &amp; payload debugging snapshots</li>
                                <li>Retry attempt indicators (e.g. "Attempt 2/3")</li>
                                <li>Recovery notifications ("Restored from cache")</li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-sky-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-sky-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <code>console.log('[RECOVERY] Handled via fallback cache:', &#123; id, duration &#125;);</code>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyLogSnippet('log', "console.log('[RECOVERY] Handled via fallback cache:', { id, duration });")}
                              className="w-full py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {copiedLogSnippet === 'log' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedLogSnippet === 'log' ? 'Copied Snippet!' : 'Copy console.log'}</span>
                            </button>
                          </div>
                        </div>

                        {/* 2. console.warn */}
                        <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                                <AlertTriangle size={11} className="text-amber-700" />
                                <span>console.warn(e)</span>
                              </span>
                              <span className="text-[10px] uppercase font-bold text-amber-800 bg-amber-100/60 px-2 py-0.5 rounded">
                                Non-Fatal Warning
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Graceful Degradation &amp; Fallbacks</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Logs recoverable failures where the application gracefully degrades, switches to offline mode, cleans up corrupted cache, or encounters transient delays.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-amber-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-amber-600" />
                                <span>Ideal Use Cases:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>Offline network fallback to localStorage</li>
                                <li>Corrupted storage key auto-reset</li>
                                <li>Deprecated API usage or non-blocking timeouts</li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-amber-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-amber-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <code>console.warn('[OFFLINE] Network down. Saving draft to local device:', e);</code>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyLogSnippet('warn', "console.warn('[OFFLINE] Network down. Saving draft to local device:', e);")}
                              className="w-full py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {copiedLogSnippet === 'warn' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedLogSnippet === 'warn' ? 'Copied Snippet!' : 'Copy console.warn'}</span>
                            </button>
                          </div>
                        </div>

                        {/* 3. console.error */}
                        <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-3 flex flex-col justify-between">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2 py-0.5 rounded-md font-mono text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1">
                                <AlertOctagon size={11} className="text-rose-700" />
                                <span>console.error(e)</span>
                              </span>
                              <span className="text-[10px] uppercase font-bold text-rose-800 bg-rose-100/60 px-2 py-0.5 rounded">
                                Critical Error
                              </span>
                            </div>
                            <div className="text-xs font-black text-zinc-900">Fatal Crashes &amp; Telemetry</div>
                            <p className="text-[11px] text-zinc-600 leading-relaxed">
                              Logs unrecoverable exceptions, failed backend mutations, syntax errors, and permission blocks. Include <code className="font-mono text-zinc-800">e.stack</code> for file and line attribution.
                            </p>
                            <div className="space-y-1 pt-1 text-[10px] text-zinc-500 font-mono">
                              <div className="flex items-center gap-1.5 text-rose-900 font-sans font-bold text-[11px]">
                                <Check size={12} className="text-rose-600" />
                                <span>Ideal Use Cases:</span>
                              </div>
                              <ul className="list-disc list-inside space-y-0.5 text-zinc-600 font-sans text-[11px]">
                                <li>500 Internal Server / Database transaction failures</li>
                                <li>Unauthorized access / Firebase permission-denied</li>
                                <li>Forwarding to telemetry (Sentry, GCP Cloud Logging)</li>
                              </ul>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-rose-200/60 space-y-2">
                            <div className="p-2.5 rounded-xl bg-zinc-950 font-mono text-[10px] text-rose-300 overflow-x-auto leading-relaxed border border-zinc-800">
                              <code>console.error('[FATAL] Unrecoverable exception:', e instanceof Error ? e.message : e, e instanceof Error ? e.stack : '');</code>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyLogSnippet('error', "console.error('[FATAL] Unrecoverable exception:', e instanceof Error ? e.message : e, e instanceof Error ? e.stack : '');")}
                              className="w-full py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                            >
                              {copiedLogSnippet === 'error' ? <Check size={12} /> : <Copy size={12} />}
                              <span>{copiedLogSnippet === 'error' ? 'Copied Snippet!' : 'Copy console.error'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Four Pillars of Exception Handling Best Practices */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                      <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                          <CheckCircle2 size={14} className="text-teal-600" />
                          <span>1. Anticipate Throw Sites</span>
                        </div>
                        <p className="text-[11px] text-zinc-600 leading-relaxed">
                          Wrap network requests, JSON decoding, and external SDK methods where external variables can cause runtime failure.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                          <CheckCircle2 size={14} className="text-teal-600" />
                          <span>2. Clean Up in Finally</span>
                        </div>
                        <p className="text-[11px] text-zinc-600 leading-relaxed">
                          Put <code className="font-mono text-zinc-800">setLoading(false)</code> and timer clearings in finally so buttons and spinners never stay stuck.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                          <CheckCircle2 size={14} className="text-teal-600" />
                          <span>3. Type-Safe Narrowing</span>
                        </div>
                        <p className="text-[11px] text-zinc-600 leading-relaxed">
                          In TypeScript, treat catch error as unknown. Test <code className="font-mono text-zinc-800">error instanceof Error</code> before inspecting properties.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                          <CheckCircle2 size={14} className="text-teal-600" />
                          <span>4. Graceful User Feedback</span>
                        </div>
                        <p className="text-[11px] text-zinc-600 leading-relaxed">
                          Never swallow errors silently; provide informative UI error banners or fallback offline cached data for a seamless user experience.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* FAQs Accordion */}
                <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-zinc-100">
                  <h3 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-zinc-600" />
                    <span>Frequently Asked Questions</span>
                  </h3>
                  <div className="space-y-2">
                    {topic.faqs.map((faq, faqIdx) => {
                      const faqKey = `${topic.id}-faq-${faqIdx}`;
                      const isExpanded = expandedFaq === faqKey;
                      return (
                        <div
                          key={faqIdx}
                          className="border border-zinc-200/80 rounded-2xl overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFaq(faqKey)}
                            className="w-full px-4 py-3 bg-zinc-50 hover:bg-zinc-100/80 flex items-center justify-between text-left transition-colors cursor-pointer"
                          >
                            <span className="text-xs font-bold text-zinc-900 pr-2">
                              {faq.q}
                            </span>
                            {isExpanded ? (
                              <ChevronUp size={16} className="text-zinc-500 shrink-0" />
                            ) : (
                              <ChevronDown size={16} className="text-zinc-400 shrink-0" />
                            )}
                          </button>
                          {isExpanded && (
                            <div className="px-4 py-3 bg-white text-xs text-zinc-600 leading-relaxed border-t border-zinc-100">
                              {faq.a}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cross-linking & Location Linking Guide Card */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl sm:rounded-2xl bg-zinc-100 text-zinc-800 flex items-center justify-center font-bold shrink-0">
            <Layers size={20} />
          </div>
          <div>
            <h3 className="text-sm font-black text-zinc-900">
              How Pages &amp; Events Location Linking Works
            </h3>
            <p className="text-xs text-zinc-500">
              Connect your Videos, News, Photos, Polls, and Quizzes to specific Pages or Events
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs text-zinc-700 leading-relaxed pt-1">
          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-2">
            <h4 className="font-black text-zinc-900 flex items-center gap-1.5">
              <Layers size={14} className="text-zinc-700 shrink-0" />
              <span>Page Location Linking</span>
            </h4>
            <p className="leading-relaxed text-zinc-600">
              When creating or editing a Page, you can assign a Page Location tag. Any Videos, News, Photos, Polls, or Quizzes created with that same location tag will automatically appear inside the <strong>View Page</strong> detail modal under its corresponding content tab.
            </p>
          </div>

          <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-zinc-50 border border-zinc-200/70 space-y-2">
            <h4 className="font-black text-zinc-900 flex items-center gap-1.5">
              <Calendar size={14} className="text-zinc-700 shrink-0" />
              <span>Event Location Linking</span>
            </h4>
            <p className="leading-relaxed text-zinc-600">
              When organizing an Event, set its Event Location tag. All associated media tagged with that location will show up inside the <strong>View Event</strong> detail modal. You can also filter, preview, or delete linked media directly from within the event popup.
            </p>
          </div>
        </div>
      </div>

      {/* View Code Modal Dialog */}
      <ViewCodeModal
        isOpen={isViewCodeOpen}
        onClose={() => setIsViewCodeOpen(false)}
        initialLanguage={viewCodeInitialLang}
        initialFeature={viewCodeInitialFeature}
      />

      {/* 1. HTTP Status Code Popup Modal */}
      {selectedStatusPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in-50 duration-150">
          <div className="max-w-lg w-full max-h-[90vh] bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col p-4 sm:p-6 relative">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs sm:text-sm border ${selectedStatusPopup.badgeColor}`}>
                    HTTP {selectedStatusPopup.code}
                  </span>
                  <span className="text-[11px] sm:text-xs font-bold text-zinc-500 uppercase tracking-wider">
                    {selectedStatusPopup.categoryName}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-zinc-900 pt-0.5 truncate">
                  {selectedStatusPopup.name}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStatusPopup(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center text-lg font-bold transition cursor-pointer shrink-0"
                aria-label="Close popup"
              >
                &times;
              </button>
            </div>

            {/* View vs Preview Code Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl sm:rounded-2xl border border-zinc-200 my-3 shrink-0">
              <button
                type="button"
                onClick={() => setPopupSubTab('view')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'view'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Eye size={13} className={popupSubTab === 'view' ? 'text-amber-500' : 'text-zinc-400'} />
                <span>View Details</span>
              </button>

              <button
                type="button"
                onClick={() => setPopupSubTab('code')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'code'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Code2 size={13} className={popupSubTab === 'code' ? 'text-violet-600' : 'text-zinc-400'} />
                <span>Preview Code</span>
              </button>
            </div>

            {/* Scrollable Content Details Body */}
            <div className="overflow-y-auto flex-1 pr-1 space-y-3.5">
              {popupSubTab === 'view' ? (
                <div className="space-y-3.5 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  {/* Badge Icon Banner */}
                  <div className="p-3 rounded-xl sm:rounded-2xl bg-zinc-50 border border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="font-bold text-zinc-900 flex items-center gap-1.5 text-xs">
                      {selectedStatusPopup.category === '4xx' && (
                        <>
                          <SoloParentIcon size={16} className="text-amber-700 shrink-0" />
                          <span>4xx Client Error (Solo Parent Icon)</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '5xx' && (
                        <>
                          <ParentsIcon size={16} className="text-rose-700 shrink-0" />
                          <span>5xx Server Error (Parents Icon)</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '1xx' && (
                        <>
                          <Info size={16} className="text-sky-700 shrink-0" />
                          <span>1xx Informational Class</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '2xx' && (
                        <>
                          <CheckCircle2 size={16} className="text-emerald-700 shrink-0" />
                          <span>2xx Success Class</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '3xx' && (
                        <>
                          <ArrowUpRight size={16} className="text-purple-700 shrink-0" />
                          <span>3xx Redirection Class</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '6xx' && (
                        <>
                          <Zap size={16} className="text-indigo-700 shrink-0" />
                          <span>6xx Edge Proxy &amp; WAF Extension</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '7xx' && (
                        <>
                          <Code2 size={16} className="text-teal-700 shrink-0" />
                          <span>7xx Developer Runtime Extension</span>
                        </>
                      )}
                      {selectedStatusPopup.category === '8xx' && (
                        <>
                          <Layers size={16} className="text-cyan-700 shrink-0" />
                          <span>8xx Enterprise Service Mesh Extension</span>
                        </>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500 font-bold bg-white px-2 py-0.5 rounded-lg border border-zinc-200 self-start sm:self-auto shrink-0">
                      {selectedStatusPopup.rfc}
                    </span>
                  </div>

                  {/* Summary */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Diagnostic Summary
                    </h4>
                    <p className="leading-relaxed bg-zinc-50/80 p-3 rounded-xl sm:rounded-2xl border border-zinc-100 text-zinc-800 text-xs">
                      {selectedStatusPopup.summary}
                    </p>
                  </div>

                  {/* Sample Response Box */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Sample HTTP Payload Header
                    </h4>
                    <div className="p-3 rounded-xl sm:rounded-2xl bg-zinc-950 text-amber-300 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto">
                      HTTP/1.1 {selectedStatusPopup.code} {selectedStatusPopup.name}<br />
                      Content-Type: application/json<br />
                      Date: {new Date().toUTCString()}
                    </div>
                  </div>
                </div>
              ) : (
                /* Preview Code Tab */
                <div className="space-y-3 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
                      <Code2 size={14} />
                      <span>Express.js / Fetch API Code Implementation</span>
                    </h4>
                    <span className="text-[10px] font-mono text-zinc-400">
                      TypeScript / Express
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl sm:rounded-2xl bg-zinc-950 text-emerald-400 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto space-y-1">
                    <div className="text-zinc-500">// Express route handler producing HTTP {selectedStatusPopup.code}</div>
                    <div><span className="text-purple-400">app</span>.get(<span className="text-amber-300">'/api/resource'</span>, (<span className="text-sky-300">req</span>, <span className="text-sky-300">res</span>) =&gt; &#123;</div>
                    <div className="pl-4"><span className="text-purple-400">if</span> (isErrorCondition) &#123;</div>
                    <div className="pl-8"><span className="text-purple-400">return</span> res.status(<span className="text-amber-300">{selectedStatusPopup.code}</span>).json(&#123;</div>
                    <div className="pl-12">status: <span className="text-amber-300">{selectedStatusPopup.code}</span>,</div>
                    <div className="pl-12">error: <span className="text-amber-300">"{selectedStatusPopup.name}"</span>,</div>
                    <div className="pl-12">message: <span className="text-amber-300">"{selectedStatusPopup.summary}"</span>,</div>
                    <div className="pl-12">timestamp: <span className="text-purple-400">new</span> Date().toISOString()</div>
                    <div className="pl-8">&#125;);</div>
                    <div className="pl-4">&#125;</div>
                    <div className="pl-4">res.status(<span className="text-amber-300">200</span>).json(&#123; ok: <span className="text-purple-400">true</span> &#125;);</div>
                    <div>&#125;);</div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Toolbar */}
            <div className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyStatus(selectedStatusPopup.code, selectedStatusPopup.name)}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs min-h-[38px]"
              >
                {copiedStatusCode === selectedStatusPopup.code ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedStatusCode === selectedStatusPopup.code ? 'Copied Code & Name!' : 'Copy Code & Name'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedStatusPopup(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer min-h-[38px]"
              >
                Close Popup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Gemini Error Popup Modal */}
      {selectedGeminiErrorPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in-50 duration-150">
          <div className="max-w-lg w-full max-h-[90vh] bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col p-4 sm:p-6 relative">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${selectedGeminiErrorPopup.badgeColor}`}>
                    {selectedGeminiErrorPopup.code}
                  </span>
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    {selectedGeminiErrorPopup.category}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-zinc-900 pt-0.5 truncate">
                  {selectedGeminiErrorPopup.name}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedGeminiErrorPopup(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center text-lg font-bold transition cursor-pointer shrink-0"
                aria-label="Close popup"
              >
                &times;
              </button>
            </div>

            {/* View vs Preview Code Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl sm:rounded-2xl border border-zinc-200 my-3 shrink-0">
              <button
                type="button"
                onClick={() => setPopupSubTab('view')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'view'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Eye size={13} className={popupSubTab === 'view' ? 'text-amber-500' : 'text-zinc-400'} />
                <span>View Details</span>
              </button>

              <button
                type="button"
                onClick={() => setPopupSubTab('code')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'code'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Code2 size={13} className={popupSubTab === 'code' ? 'text-violet-600' : 'text-zinc-400'} />
                <span>Preview Code</span>
              </button>
            </div>

            {/* Scrollable Content Details Body */}
            <div className="overflow-y-auto flex-1 pr-1 space-y-3.5">
              {popupSubTab === 'view' ? (
                <div className="space-y-3.5 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  {/* Raw Error Sample */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Upstream Gemini API Error Payload
                    </h4>
                    <div className="p-3 rounded-xl sm:rounded-2xl bg-zinc-950 text-amber-300 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto">
                      {selectedGeminiErrorPopup.sampleMessage}
                    </div>
                  </div>

                  {/* Cause Analysis */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Root Cause Analysis
                    </h4>
                    <p className="leading-relaxed bg-zinc-50 p-3 rounded-xl sm:rounded-2xl border border-zinc-100 text-zinc-800 text-xs">
                      {selectedGeminiErrorPopup.cause}
                    </p>
                  </div>

                  {/* Fix Recommendation */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-emerald-700">
                      Recommended Solution &amp; Fix
                    </h4>
                    <p className="leading-relaxed bg-emerald-50/80 p-3 rounded-xl sm:rounded-2xl border border-emerald-200/80 text-emerald-950 font-medium text-xs">
                      {selectedGeminiErrorPopup.resolution}
                    </p>
                  </div>
                </div>
              ) : (
                /* Preview Code Tab */
                <div className="space-y-3 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
                      <Sparkles size={14} />
                      <span>Gemini SDK Retry &amp; Catch Handler Code</span>
                    </h4>
                    <span className="text-[10px] font-mono text-zinc-400">
                      @google/genai
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl sm:rounded-2xl bg-zinc-950 text-amber-300 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto space-y-1">
                    <div className="text-zinc-500">// Gemini API retry handler for {selectedGeminiErrorPopup.code}</div>
                    <div><span className="text-purple-400">import</span> &#123; GoogleGenAI &#125; <span className="text-purple-400">from</span> <span className="text-amber-300">'@google/genai'</span>;</div>
                    <div className="pt-1"><span className="text-purple-400">const</span> ai = <span className="text-purple-400">new</span> GoogleGenAI(&#123; apiKey: process.env.GEMINI_API_KEY &#125;);</div>
                    <div className="pt-1"><span className="text-purple-400">async function</span> callGeminiAPI(prompt: <span className="text-sky-300">string</span>) &#123;</div>
                    <div className="pl-4"><span className="text-purple-400">try</span> &#123;</div>
                    <div className="pl-8"><span className="text-purple-400">return await</span> ai.interactions.create(&#123; model: <span className="text-amber-300">'gemini-3.8-flash'</span>, input: prompt &#125;);</div>
                    <div className="pl-4">&#125; <span className="text-purple-400">catch</span> (err: <span className="text-sky-300">any</span>) &#123;</div>
                    <div className="pl-8 text-zinc-400">// Fix: {selectedGeminiErrorPopup.resolution}</div>
                    <div className="pl-8"><span className="text-purple-400">console</span>.error(<span className="text-amber-300">'[Gemini Error]'</span>, err.message);</div>
                    <div className="pl-4">&#125;</div>
                    <div>&#125;</div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Toolbar */}
            <div className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`Gemini Error: ${selectedGeminiErrorPopup.code}\nCause: ${selectedGeminiErrorPopup.cause}\nFix: ${selectedGeminiErrorPopup.resolution}`);
                  setCopiedPopupInfo('gemini');
                  setTimeout(() => setCopiedPopupInfo(null), 2500);
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs min-h-[38px]"
              >
                {copiedPopupInfo === 'gemini' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedPopupInfo === 'gemini' ? 'Copied Diagnostic!' : 'Copy Full Diagnostic'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedGeminiErrorPopup(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer min-h-[38px]"
              >
                Close Popup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Console Error Popup Modal */}
      {selectedConsoleErrorPopup && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 animate-in fade-in-50 duration-150">
          <div className="max-w-lg w-full max-h-[90vh] bg-white rounded-2xl sm:rounded-3xl border border-zinc-200 shadow-2xl overflow-hidden flex flex-col p-4 sm:p-6 relative">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-zinc-100 pb-3 shrink-0">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-lg font-mono font-black text-xs border ${selectedConsoleErrorPopup.badgeColor}`}>
                    {selectedConsoleErrorPopup.code}
                  </span>
                  <span className="text-xs font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                    {selectedConsoleErrorPopup.category}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-zinc-900 pt-0.5 truncate">
                  {selectedConsoleErrorPopup.name}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedConsoleErrorPopup(null)}
                className="w-8 h-8 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 flex items-center justify-center text-lg font-bold transition cursor-pointer shrink-0"
                aria-label="Close popup"
              >
                &times;
              </button>
            </div>

            {/* View vs Preview Code Sub-Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-xl sm:rounded-2xl border border-zinc-200 my-3 shrink-0">
              <button
                type="button"
                onClick={() => setPopupSubTab('view')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'view'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Eye size={13} className={popupSubTab === 'view' ? 'text-amber-500' : 'text-zinc-400'} />
                <span>View Details</span>
              </button>

              <button
                type="button"
                onClick={() => setPopupSubTab('code')}
                className={`py-1.5 px-3 rounded-lg sm:rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[36px] ${
                  popupSubTab === 'code'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Code2 size={13} className={popupSubTab === 'code' ? 'text-violet-600' : 'text-zinc-400'} />
                <span>Preview Code</span>
              </button>
            </div>

            {/* Scrollable Content Details Body */}
            <div className="overflow-y-auto flex-1 pr-1 space-y-3.5">
              {popupSubTab === 'view' ? (
                <div className="space-y-3.5 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  {/* Console Stack Trace */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Browser DevTools Stack Trace
                    </h4>
                    <div className="p-3 rounded-xl sm:rounded-2xl bg-zinc-950 text-rose-400 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto">
                      {selectedConsoleErrorPopup.sampleTrace}
                    </div>
                  </div>

                  {/* Cause */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-zinc-500">
                      Cause
                    </h4>
                    <p className="leading-relaxed bg-zinc-50 p-3 rounded-xl sm:rounded-2xl border border-zinc-100 text-zinc-800 text-xs">
                      {selectedConsoleErrorPopup.cause}
                    </p>
                  </div>

                  {/* Fix */}
                  <div className="space-y-1">
                    <h4 className="font-black text-xs uppercase tracking-wider text-emerald-700">
                      Resolution Procedure
                    </h4>
                    <p className="leading-relaxed bg-emerald-50/80 p-3 rounded-xl sm:rounded-2xl border border-emerald-200/80 text-emerald-950 font-medium text-xs">
                      {selectedConsoleErrorPopup.resolution}
                    </p>
                  </div>
                </div>
              ) : (
                /* Preview Code Tab */
                <div className="space-y-3 text-xs text-zinc-700 animate-in fade-in-50 duration-150">
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-xs uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
                      <Terminal size={14} />
                      <span>TypeScript Code Fix Preview</span>
                    </h4>
                    <span className="text-[10px] font-mono text-zinc-400">
                      TSX / React
                    </span>
                  </div>

                  <div className="p-3.5 rounded-xl sm:rounded-2xl bg-zinc-950 text-sky-300 font-mono text-[10px] sm:text-[11px] leading-relaxed border border-zinc-800 overflow-x-auto space-y-1">
                    <div className="text-zinc-500">// TypeScript resolution for {selectedConsoleErrorPopup.code}</div>
                    <div className="text-emerald-400">// Fix: {selectedConsoleErrorPopup.resolution}</div>
                    <div className="pt-1"><span className="text-purple-400">import</span> React, &#123; useEffect &#125; <span className="text-purple-400">from</span> <span className="text-amber-300">'react'</span>;</div>
                    <div className="pt-1"><span className="text-purple-400">export const</span> ErrorSafeComponent = () =&gt; &#123;</div>
                    <div className="pl-4">useEffect(() =&gt; &#123;</div>
                    <div className="pl-8"><span className="text-zinc-400">// Handled runtime state safely</span></div>
                    <div className="pl-4">&#125;, []);</div>
                    <div className="pl-4"><span className="text-purple-400">return</span> &lt;<span className="text-rose-400">div</span>&gt;Resolved: {selectedConsoleErrorPopup.name}&lt;/<span className="text-rose-400">div</span>&gt;;</div>
                    <div>&#125;;</div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Toolbar */}
            <div className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`Console Error: ${selectedConsoleErrorPopup.code}\nTrace: ${selectedConsoleErrorPopup.sampleTrace}\nFix: ${selectedConsoleErrorPopup.resolution}`);
                  setCopiedPopupInfo('console');
                  setTimeout(() => setCopiedPopupInfo(null), 2500);
                }}
                className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs min-h-[38px]"
              >
                {copiedPopupInfo === 'console' ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copiedPopupInfo === 'console' ? 'Copied Fix Details!' : 'Copy Fix Details'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedConsoleErrorPopup(null)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-bold text-xs transition cursor-pointer min-h-[38px]"
              >
                Close Popup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
