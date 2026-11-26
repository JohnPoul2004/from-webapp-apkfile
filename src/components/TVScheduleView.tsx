import React, { useState, useEffect } from 'react';
import {
  Tv,
  Calendar,
  Clock,
  User,
  Search,
  Radio,
  Info,
  Play,
  Sparkles,
  ChevronRight,
  Bell,
  BellRing,
  Check,
  X,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Star,
  Users,
  Repeat,
  UserPlus,
  Clapperboard,
  Film,
  Sparkle,
  Layers,
  HeartHandshake,
  LayoutGrid,
  List,
  Copy,
  CheckCircle2,
  Share2,
  FileText
} from 'lucide-react';

export type ParentalRating = 'G' | 'PG' | 'SPG';

export interface CastMember {
  actor: string;
  character: string;
  roleType?: 'Lead' | 'Supporting' | 'Recurring' | 'Guest';
  notes?: string;
}

export interface TVProgram {
  id: string;
  title: string;
  time: string;
  week: string;
  hostOrStar: string;
  description: string;
  coverPhoto: string;
  category: 'News' | 'Entertainment' | 'Drama' | 'Comedy' | 'Public Affairs' | 'Lifestyle' | 'Movie' | 'Shopping';
  days: ('Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday')[];
  rating?: ParentalRating;
  // Drama Cast Tiers
  cast?: CastMember[];           // Main / Lead Cast
  supportingCast?: CastMember[]; // Supporting Cast
  recurringCast?: CastMember[];  // Recurring Cast
  guestCast?: CastMember[];      // Guest Cast
}

const MONDAY_FRIDAY_PROGRAMS: TVProgram[] = [
  {
    id: 'mf-m1',
    title: 'Tanghalan ng Kampeon',
    time: '05:30 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Pokwang & Ruru Madrid',
    description: 'Early morning vocal showdown celebrating aspiring Filipino singing champions competing with powerhouse performances and inspiring personal stories.',
    coverPhoto: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=600&auto=format&fit=crop&q=80',
    category: 'Entertainment',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'G'
  },
  {
    id: 'mf-m2',
    title: 'Imbestigador',
    time: '06:00 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Mike Enriquez & Emil Sumangil',
    description: 'Hard-hitting morning investigative documentary series uncovering public grievances, consumer scams, and real-life justice cases across the nation.',
    coverPhoto: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'SPG'
  },
  {
    id: 'mf-m3',
    title: 'Karelasyon',
    time: '06:45 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Carla Abellana',
    description: 'Morning drama anthology exploring intricate love stories, family struggles, betrayal, and emotional resilience drawn from real-life relationships.',
    coverPhoto: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'SPG',
    cast: [
      { actor: 'Carla Abellana', character: 'Series Host & Storyteller', roleType: 'Lead', notes: 'Anthology Presenter' },
      { actor: 'Glaiza de Castro', character: 'Featured Episode Lead', roleType: 'Lead', notes: 'Dramatic Anthology Star' }
    ],
    supportingCast: [
      { actor: 'Martin del Rosario', character: 'Featured Romantic Co-Star', roleType: 'Supporting', notes: 'Drama Anthology Regular' },
      { actor: 'Katrina Halili', character: 'Featured Dramatic Antagonist', roleType: 'Supporting', notes: 'Character Actress' }
    ]
  },
  {
    id: 'mf-m4',
    title: 'Balita Pambansang sa Umaga',
    time: '07:30 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Ivan Mayrina & Susan Enriquez',
    description: 'Comprehensive morning national newscast delivering breaking headlines, weather forecasts, traffic advisories, and public service updates.',
    coverPhoto: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'PG'
  },
  {
    id: 'mf-m5',
    title: 'Facebook Violation Abnormal',
    time: '08:00 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Digital Safety & Community Desk',
    description: 'Morning digital awareness and tech-advocacy show examining unusual social media policy violations, account flags, scam alerts, and creator defense.',
    coverPhoto: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'PG'
  },
  {
    id: 'mf-m6',
    title: 'Facebook Account Health Check-up',
    time: '09:00 AM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Digital Creator Support Team',
    description: 'Practical morning clinic guiding creators and everyday users through page quality reviews, two-factor security, monetization eligibility, and account recovery.',
    coverPhoto: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    rating: 'G'
  },
  {
    id: 'mf-m7',
    title: 'DMM Morning Cinema',
    time: '10:00 AM',
    week: 'Monday - Saturday',
    hostOrStar: 'Starring Classic & Family Cinema Ensembles',
    description: 'A mid-morning movie showcase from Monday to Saturday presenting feel-good classics, family-friendly adventures, and beloved feature films.',
    coverPhoto: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=600&auto=format&fit=crop&q=80',
    category: 'Movie',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    rating: 'G'
  },
  {
    id: 'mf-1',
    title: 'Balita Pambansang sa Tanghali',
    time: '12:00 NN',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Arnold Clavio & Connie Sison',
    description: 'The flagship midday national newscast bringing live breaking updates, top headlines, and regional reports across the Philippines.',
    coverPhoto: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-2',
    title: 'Dear SV',
    time: '12:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Sam Verzosa',
    description: 'Heartwarming public service program featuring inspirational stories of hope, community outreach, and life-changing aid for Filipinos.',
    coverPhoto: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb0?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-3',
    title: 'DMM Mobile Fiesta',
    time: '01:00 PM',
    week: 'Monday - Saturday',
    hostOrStar: 'Starring Classic & Blockbuster Cinema Casts',
    description: 'An afternoon movie showcase bringing timeless local and international blockbuster films directly to your television screen.',
    coverPhoto: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&auto=format&fit=crop&q=80',
    category: 'Movie',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  },
  {
    id: 'mf-4',
    title: 'Heart World',
    time: '02:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Heart Evangelista',
    description: 'A captivating lifestyle and drama show highlighting fashion, inspiring personal journeys, heartwarming family stories, and global culture.',
    coverPhoto: 'https://images.unsplash.com/photo-1511895426328-dc8714191300?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Heart Evangelista', character: 'Self / Series Host & Drama Protagonist', roleType: 'Lead', notes: 'Global Fashion Icon & Actress' },
      { actor: 'Chiz Escudero', character: 'Special Featured Co-Star', roleType: 'Lead', notes: 'Public Servant & Partner' }
    ],
    supportingCast: [
      { actor: 'Katrina Halili', character: 'Featured Dramatic Guest Star', roleType: 'Supporting', notes: 'Frequent Drama Collaborator' },
      { actor: 'Mark Herras', character: 'Throwback Romantic Co-Star', roleType: 'Supporting', notes: 'Screen Partner Special Guest' },
      { actor: 'Camille Prats', character: 'Lifestyle & Drama Contributor', roleType: 'Supporting', notes: 'Actress & TV Host' }
    ],
    recurringCast: [
      { actor: 'Jeck Aguilar', character: 'Creative Style Director', roleType: 'Recurring', notes: 'High Fashion Coordinator' },
      { actor: 'Justine Soriano', character: 'Lead Beauty Artist', roleType: 'Recurring', notes: 'Editorial Glam Squad' },
      { actor: 'Resty Del Rosario', character: 'Wardrobe & Set Stylist', roleType: 'Recurring', notes: 'Visual Production Lead' }
    ],
    guestCast: [
      { actor: 'Michael Leyva', character: 'Guest Haute Couture Designer', roleType: 'Guest', notes: 'Runway Gala Feature' },
      { actor: 'Albert Kurniawan', character: 'Guest Celebrity Beauty Consultant', roleType: 'Guest', notes: 'International Glam Masterclass' },
      { actor: 'Pia Wurtzbach', character: 'Special Red Carpet Companion', roleType: 'Guest', notes: 'Miss Universe & Media Star' }
    ]
  },
  {
    id: 'mf-5',
    title: 'Hanggang Makita Kang Muli',
    time: '03:10 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Bea Binene, Derrick Monasterio, Angelika dela Cruz & Raymart Santiago',
    description: 'A dramatic tale of a feral child raised in isolation and her journey back to humanity, family, and true emotional recovery.',
    coverPhoto: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Bea Binene', character: 'Ana Medrano / Angela (The Feral Child)', roleType: 'Lead', notes: 'Central Protagonist' },
      { actor: 'Derrick Monasterio', character: 'Calvin Manalo', roleType: 'Lead', notes: 'Psychology Student & Ana’s Champion' }
    ],
    supportingCast: [
      { actor: 'Angelika dela Cruz', character: 'Evelyn Esguerra-Medrano', roleType: 'Supporting', notes: 'Ana’s Grieving Biological Mother' },
      { actor: 'Raymart Santiago', character: 'Larry Medrano', roleType: 'Supporting', notes: 'Ana’s Loving Architect Father' },
      { actor: 'Ina Feleo', character: 'Odessa Rivera / Margaret', roleType: 'Supporting', notes: 'The Vengeful Captor & Primary Antagonist' },
      { actor: 'Kim Rodriguez', character: 'Claire Sandoval', roleType: 'Supporting', notes: 'Calvin’s Jealous Socialite Fiancée' },
      { actor: 'Rita Avila', character: 'Glenda Manalo', roleType: 'Supporting', notes: 'Calvin’s Compassionate Mother' },
      { actor: 'Ramon Christopher', character: 'Francis Manalo', roleType: 'Supporting', notes: 'Calvin’s Stern Father' }
    ],
    recurringCast: [
      { actor: 'Luz Valdez', character: 'Lola Conching Manalo', roleType: 'Recurring', notes: 'Family Matriarch & Peacemaker' },
      { actor: 'Shyr Valdez', character: 'Helen', roleType: 'Recurring', notes: 'Evelyn’s Trusted Confidante' },
      { actor: 'Marco Alcaraz', character: 'Dominic', roleType: 'Recurring', notes: 'Larry’s Firm Architectural Partner' },
      { actor: 'Jak Roberto', character: 'Elvin', roleType: 'Recurring', notes: 'Calvin’s Loyal College Companion' }
    ],
    guestCast: [
      { actor: 'Phytos Ramirez', character: 'Young Calvin Manalo', roleType: 'Guest', notes: 'Childhood Flashback Sequences' },
      { actor: 'Barbara Miguel', character: 'Young Claire Sandoval', roleType: 'Guest', notes: 'Early Episode Child Star' },
      { actor: 'Dex Quindoza', character: 'Special Investigator Santos', roleType: 'Guest', notes: 'Police Search & Rescue Lead' }
    ]
  },
  {
    id: 'mf-6',
    title: 'Dragon Lady',
    time: '03:50 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Janine Gutierrez, Tom Rodriguez & Joyce Ching',
    description: 'A fantasy drama centered on a mysterious dragon statue, family secrets, and a woman claiming power over her destiny.',
    coverPhoto: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Janine Gutierrez', character: 'Celestina Sanchez / Scarlet Atienza', roleType: 'Lead', notes: 'The Resilient Dragon Lady' },
      { actor: 'Tom Rodriguez', character: 'Michael Chan', roleType: 'Lead', notes: 'Chinatown Business Successor' },
      { actor: 'Joyce Ching', character: 'Astrid Chua', roleType: 'Lead', notes: 'Ambitious & Ruthless Corporate Heiress' }
    ],
    supportingCast: [
      { actor: 'Edgar Mortiz', character: 'Charles Atienza', roleType: 'Supporting', notes: 'Celestina’s Wealthy Foster Father' },
      { actor: 'Diana Zubiri', character: 'Almira Sanchez', roleType: 'Supporting', notes: 'Celestina’s Loving Biological Mother' },
      { actor: 'James Blanco', character: 'Bryan Atienza', roleType: 'Supporting', notes: 'Charles’ Fiercely Competitive Son' },
      { actor: 'Maricar de Mesa', character: 'Vera Lim-Chua', roleType: 'Supporting', notes: 'Scheming Triad Matriarch' },
      { actor: 'DJ Durano', character: 'James Chua Sr.', roleType: 'Supporting', notes: 'Chua Conglomerate Chairman' },
      { actor: 'Lovely Abella', character: 'Ginger Garcia', roleType: 'Supporting', notes: 'Celestina’s Loyal Sidekick & Confidante' },
      { actor: 'EA Guzman', character: 'Young Adult Bryan', roleType: 'Supporting', notes: 'Atienza Heritage Arc' }
    ],
    recurringCast: [
      { actor: 'Raquel Monteza', character: 'Lucia Sanchez', roleType: 'Recurring', notes: 'Celestina’s Traditional Grandmother' },
      { actor: 'Dex Quindoza', character: 'Arman', roleType: 'Recurring', notes: 'Atienza Corporate Security Officer' },
      { actor: 'Lorenz Martinez', character: 'Wilson Lim', roleType: 'Recurring', notes: 'Rival Shipping Merchant' },
      { actor: 'Julia Lee', character: 'Shiela', roleType: 'Recurring', notes: 'Astrid’s Scheming Accomplice' },
      { actor: 'Carlene Aguilar', character: 'Young Vera Lim', roleType: 'Recurring', notes: 'Chua Dynasty Backstory' }
    ],
    guestCast: [
      { actor: 'Bea Binene', character: 'Young Almira Sanchez', roleType: 'Guest', notes: 'Origin Tale Episode Star' },
      { actor: 'Derrick Monasterio', character: 'Young Charles Atienza', roleType: 'Guest', notes: 'Prologue Flashback Star' },
      { actor: 'Isabelle de Leon', character: 'Young Vera Lim', roleType: 'Guest', notes: 'Early Dynasty Arc' },
      { actor: 'Leo Martinez', character: 'Master George', roleType: 'Guest', notes: 'Mystical Feng Shui Elder' }
    ]
  },
  {
    id: 'mf-7',
    title: 'Balita Pambansang sa Hapon',
    time: '04:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Ivan Mayrina & Connie Sison',
    description: 'Comprehensive afternoon news edition with real-time field reports, weather alerts, and nationwide traffic updates.',
    coverPhoto: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-8',
    title: 'Alisto',
    time: '05:00 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Arnold Clavio',
    description: 'An investigative crime and public safety series exposing modus operandi, traffic hazards, and disaster preparedness.',
    coverPhoto: 'https://images.unsplash.com/photo-1508873696983-2df515122519?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-9',
    title: 'Daig Kayo ng Lola Ko',
    time: '05:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Gloria Romero, Jillian Ward & David Licauco',
    description: 'An anthology fantasy series sharing magical fables, traditional Filipino folklore, and moral stories for young audiences.',
    coverPhoto: 'https://images.unsplash.com/photo-1514533450685-4493e01d1fdc?w=600&auto=format&fit=crop&q=80',
    category: 'Entertainment',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Gloria Romero', character: 'Lola Goreng (Series Storyteller & Fairy Matriarch)', roleType: 'Lead', notes: 'Revered Storyteller of Magical Tales' },
      { actor: 'Jillian Ward', character: 'Alice (Enchanted Heroine)', roleType: 'Lead', notes: 'Curious & Kind Granddaughter' },
      { actor: 'David Licauco', character: 'Prince Robin / Featured Fantasy Hero', roleType: 'Lead', notes: 'Magical Kingdom Champion' },
      { actor: 'Ken Chan', character: 'Fairy Tale Hero Protagonist', roleType: 'Lead', notes: 'Featured Anthology Lead' }
    ],
    supportingCast: [
      { actor: 'Chanda Romero', character: 'Madam Fairy / Fairy Godmother', roleType: 'Supporting', notes: 'Enchanted Realm Counselor' },
      { actor: 'Frances Makil-Ignacio', character: 'Metang', roleType: 'Supporting', notes: 'Household Confidante & Elder' },
      { actor: 'Julius Erasga', character: 'Moi-Moi', roleType: 'Supporting', notes: 'Energetic Playful Companion' },
      { actor: 'Pen Medina', character: 'Lolo Berting', roleType: 'Supporting', notes: 'Wise Village Elder & Guide' },
      { actor: 'Tart Carlos', character: 'Yaya Belen', roleType: 'Supporting', notes: 'Loyal Household Nanny' }
    ],
    recurringCast: [
      { actor: 'Miggs Cuaderno', character: 'Brix', roleType: 'Recurring', notes: 'Campus Classmate & Magic Ally' },
      { actor: 'Caprice Cayetano', character: 'Young Princess', roleType: 'Recurring', notes: 'Fantasy Realm Regular' },
      { actor: 'Yuan Francisco', character: 'Paopao', roleType: 'Recurring', notes: 'Whimsical Little Helper' }
    ],
    guestCast: [
      { actor: 'Marian Rivera', character: 'Guest Fairy Queen Titania', roleType: 'Guest', notes: 'Magical Grand Special' },
      { actor: 'Dingdong Dantes', character: 'Knight Commander Valiant', roleType: 'Guest', notes: 'Kingdom Anniversary Cameo' },
      { actor: 'Barbie Forteza', character: 'Sprite of the Golden Woods', roleType: 'Guest', notes: 'Special Holiday Episode' }
    ]
  },
  {
    id: 'mf-10',
    title: 'Fast Talk with Boy Abunda',
    time: '06:10 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Boy Abunda',
    description: 'Exclusive celebrity talk show delivering candid one-on-one interviews, showbiz news analysis, and rapid-fire quiz rounds.',
    coverPhoto: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
    category: 'Entertainment',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-11',
    title: 'Balitang XP',
    time: '06:40 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Atom Araullo & Kara David',
    description: 'In-depth prime evening news delivering critical national stories, investigative reports, and economic commentary.',
    coverPhoto: 'https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-12',
    title: 'Tayong Dalawa',
    time: '07:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Jake Cuenca, Gerald Anderson, Kim Chiu & Coco Martin',
    description: 'An acclaimed Philippine military action and family drama tracing the intertwined fates of fraternal twin brothers Dave and JR, who share the same name, enter the Philippine Military Academy together, and find their brotherhood tested by family secrets, military duty, and their love for Audrey.',
    coverPhoto: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Jake Cuenca', character: 'David "Dave" M. Garcia Jr.', roleType: 'Lead', notes: 'Top Philippine Military Academy Officer & Passionate Soldier' },
      { actor: 'Gerald Anderson', character: 'David "JR" D. Garcia Jr.', roleType: 'Lead', notes: 'Dedicated Soldier & Resilient Protagonist' },
      { actor: 'Kim Chiu', character: 'Audrey King-Garcia', roleType: 'Lead', notes: 'The Gentle Heroine Caught Between Two Brothers' },
      { actor: 'Coco Martin', character: 'Ramon S. Lecumberri', roleType: 'Lead', notes: 'Street-Smart Rebel & Complicated Half-Brother' }
    ],
    supportingCast: [
      { actor: 'Cherry Pie Picache', character: 'Marlene Dionisio-Garcia', roleType: 'Supporting', notes: 'JR’s Compassionate & Devoted Mother' },
      { actor: 'Agot Isidro', character: 'Angela "Ingrid" Martinez-Garcia', roleType: 'Supporting', notes: 'Dave’s High-Society & Protective Mother' },
      { actor: 'Gina Pareño', character: 'Rita "Lola Gets" Dionisio', roleType: 'Supporting', notes: 'Loving Grandmother & Moral Anchor of the Family' },
      { actor: 'Anita Linda', character: 'Lilibeth "Lola Beth" Martinez', roleType: 'Supporting', notes: 'Ingrid’s Traditional Matriarchal Grandmother' },
      { actor: 'Helen Gamboa', character: 'Elizabeth "Doña Beth" Martinez', roleType: 'Supporting', notes: 'Formidable High-Society Matriarch' },
      { actor: 'Baron Geisler', character: 'Leo Cardenas', roleType: 'Supporting', notes: 'Military Academy Rival & Antagonist' },
      { actor: 'Alessandra de Rossi', character: 'Greta Romano', roleType: 'Supporting', notes: 'Ramon’s Sharp-Witted & Loyal Confidante' }
    ],
    recurringCast: [
      { actor: 'Mylene Dizon', character: 'Loreta King', roleType: 'Recurring', notes: 'Audrey’s Loving Mother' },
      { actor: 'Ping Medina', character: 'Nicolas "Nico" Valencia', roleType: 'Recurring', notes: 'Loyal PMA Cadet & Comrade' },
      { actor: 'Neil Ryan Sese', character: 'Atty. Sandoval', roleType: 'Recurring', notes: 'Garcia Family Legal Counsel' },
      { actor: 'Regine Angeles', character: 'Sheila', roleType: 'Recurring', notes: 'Dave’s Former Society Paramour' },
      { actor: 'Ketchup Eusebio', character: 'Bernard', roleType: 'Recurring', notes: 'PMA Squadmate & Comrade' },
      { actor: 'Beauty Gonzalez', character: 'Dolores', roleType: 'Recurring', notes: 'Barangay Friend & Supporter' }
    ],
    guestCast: [
      { actor: 'Tonton Gutierrez', character: 'David Garcia Sr.', roleType: 'Guest', notes: 'Flashback Military Officer' },
      { actor: 'Carlo Aquino', character: 'Young David Garcia', roleType: 'Guest', notes: 'Special Flashback Lead' },
      { actor: 'Sharlene San Pedro', character: 'Young Audrey King', roleType: 'Guest', notes: 'Childhood Flashback Arc' },
      { actor: 'Celine Lim', character: 'Young Ingrid', roleType: 'Guest', notes: 'Prologue Episode Star' }
    ]
  },
  {
    id: 'mf-13',
    title: 'A Love to Last',
    time: '08:10 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Bea Alonzo, Ian Veneracion & Iza Calzado',
    description: 'A heartwarming romantic family drama centered on Andeng and Anton as they navigate blended family dynamics, past heartbreaks, and second chances at love.',
    coverPhoto: 'https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Bea Alonzo', character: 'Andrea "Andeng" Agoncillo-Noble', roleType: 'Lead', notes: 'Loving Event Planner & Devoted Stepmother' },
      { actor: 'Ian Veneracion', character: 'Antonio "Anton" Noble IV', roleType: 'Lead', notes: 'Charismatic CEO & Devoted Father' },
      { actor: 'Iza Calzado', character: 'Grace Silverio', roleType: 'Lead', notes: 'Anton’s Ambitious Ex-Wife & International Musician' }
    ],
    supportingCast: [
      { actor: 'Enchong Dee', character: 'Andrew Agoncillo', roleType: 'Supporting', notes: 'Andeng’s Protective Half-Brother' },
      { actor: 'Julia Barretto', character: 'Chloe Noble', roleType: 'Supporting', notes: 'Anton’s Spirited Eldest Daughter' },
      { actor: 'Ronnie Alonte', character: 'Christopher "Tupe" Dimayuga', roleType: 'Supporting', notes: 'Chloe’s Loyal Best Friend & Suitor' },
      { actor: 'JK Labajo', character: 'Lucas Noble', roleType: 'Supporting', notes: 'Anton’s Sensitive Musical Son' },
      { actor: 'Hannah Vito', character: 'Kitty Noble', roleType: 'Supporting', notes: 'Anton’s Sweet Youngest Daughter' },
      { actor: 'Tirso Cruz III', character: 'Antonio "Tony" Noble III', roleType: 'Supporting', notes: 'Anton’s Strict Traditional Father' },
      { actor: 'Perla Bautista', character: 'Mameng Agoncillo', roleType: 'Supporting', notes: 'Andeng’s Wise & Loving Grandmother' },
      { actor: 'Irma Adlawan', character: 'Virginia "Baby" Custodio-Agoncillo', roleType: 'Supporting', notes: 'Andeng’s Hardworking Mother' },
      { actor: 'Melanie Marquez', character: 'Miriam "Mimi" Stuart', roleType: 'Supporting', notes: 'Anton’s Flamboyant High-Society Aunt' }
    ],
    recurringCast: [
      { actor: 'Bernard Palanca', character: 'Tom Gonzales', roleType: 'Recurring', notes: 'Anton’s Executive Best Friend & Confidant' },
      { actor: 'Justin Cuyugan', character: 'Gerard', roleType: 'Recurring', notes: 'Corporate Partner at Celba Group' },
      { actor: 'Matet de Leon', character: 'Tracy Buenaventura', roleType: 'Recurring', notes: 'Andeng’s Vivacious Events Co-Organizer' },
      { actor: 'Arlene Muhlach', character: 'Noemi Manalo', roleType: 'Recurring', notes: 'Agoncillo Family Friend & Caterer' },
      { actor: 'Anna Marin', character: 'Cecilia Silverio', roleType: 'Recurring', notes: 'Grace’s Supportive Mother' },
      { actor: 'Jenine Desiderio', character: 'Betty', roleType: 'Recurring', notes: 'Noble Family Household Manager' }
    ],
    guestCast: [
      { actor: 'Xian Lim', character: 'Sebastian "Totoy" Cruz', roleType: 'Guest', notes: 'Andeng’s Childhood Sweetheart & Suitor' },
      { actor: 'Victor Silayan', character: 'Jerold Flores', roleType: 'Guest', notes: 'Grace’s Former Paramour' },
      { actor: 'Denise Joaquin', character: 'Maggie', roleType: 'Guest', notes: 'VIP Event Planning Client' },
      { actor: 'Carla Martinez', character: 'Dra. Villar', roleType: 'Guest', notes: 'Family Counselor & Therapist' }
    ]
  },
  {
    id: 'mf-14',
    title: 'Magdalena',
    time: '08:50 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Bela Padilla, Dion Ignacio & Pancho Magno',
    description: 'A powerful drama chronicling the plight of an innocent woman forced into the shadows of the city who bravely fights to reclaim her dignity, love, and redemption.',
    coverPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Bela Padilla', character: 'Magdalena "Lena" Fuentebella / Angela', roleType: 'Lead', notes: 'Resilient Heroine fighting for Redemption and Dignity' },
      { actor: 'Dion Ignacio', character: 'Abel Soriano', roleType: 'Lead', notes: 'Devoted Lover & Protective Champion' },
      { actor: 'Pancho Magno', character: 'Jetro', roleType: 'Lead', notes: 'Loyal Friend and Protector' },
      { actor: 'Ryan Eigenmann', character: 'Baron De Jesus', roleType: 'Lead', notes: 'Ruthless Syndicate Boss and Antagonist' }
    ],
    supportingCast: [
      { actor: 'Pauleen Luna', character: 'Carol Fuentebella', roleType: 'Supporting', notes: 'Ambitious Sister & Formidable Rival' },
      { actor: 'Irma Adlawan', character: 'Ludivina "Luding" Fuentebella', roleType: 'Supporting', notes: 'Devoted Mother Seeking Her Lost Daughter' },
      { actor: 'Alan Paule', character: 'Dolfo Fuentebella', roleType: 'Supporting', notes: 'Strict Patriarch with High Expectations' },
      { actor: 'Sharmaine Arnaiz', character: 'Charito Fuentebella', roleType: 'Supporting', notes: 'Complex Stepmother with Veiled Motives' },
      { actor: 'Chariz Solomon', character: 'Roxy', roleType: 'Supporting', notes: 'Lena’s Loyal Confidante & Club Ally' },
      { actor: 'Lexi Fernandez', character: 'Fatima', roleType: 'Supporting', notes: 'Young Protégée in Search of Hope' }
    ],
    recurringCast: [
      { actor: 'Mercedes Cabral', character: 'Kimberly', roleType: 'Recurring', notes: 'Streetwise Club Veteran & Survivor' },
      { actor: 'Prince Stefan', character: 'Ice', roleType: 'Recurring', notes: 'Club Stylist & Trusted Friend' },
      { actor: 'Vivo Ouano', character: 'Chris', roleType: 'Recurring', notes: 'Baron’s Enforcement Associate' },
      { actor: 'Bodie Cruz', character: 'Dennis', roleType: 'Recurring', notes: 'Abel’s Reliable Confidant' },
      { actor: 'Deborah Sun', character: 'Siony', roleType: 'Recurring', notes: 'Neighborhood Safehouse Matron' }
    ],
    guestCast: [
      { actor: 'Joko Diaz', character: 'Mayor Ronald', roleType: 'Guest', notes: 'Influential Politician with Secret Ties' },
      { actor: 'Victor Aliwalas', character: 'Norman', roleType: 'Guest', notes: 'Wealthy Patron Entangled in Intrigue' },
      { actor: 'Maybelyn dela Cruz', character: 'Sister Grace', roleType: 'Guest', notes: 'Sanctuary Sister Providing Refuge' },
      { actor: 'Spanky Manikan', character: 'Don Amado', roleType: 'Guest', notes: 'Elder Patriarch of the Clan' }
    ]
  },
  {
    id: 'mf-15',
    title: 'Walang Hanggan',
    time: '09:30 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Coco Martin, Julia Montes, Dawn Zulueta & Richard Gomez',
    description: 'An epic generational drama spanning three generations of love, betrayal, rivalry, and timeless romance between Daniel and Katerina.',
    coverPhoto: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Coco Martin', character: 'Daniel Guidotti-Montenegro', roleType: 'Lead', notes: 'Passionate Vineyard Master & Devoted Hero' },
      { actor: 'Julia Montes', character: 'Katerina Alcantara-Montenegro', roleType: 'Lead', notes: 'The Love of Daniel’s Life & Virtuous Heroine' },
      { actor: 'Dawn Zulueta', character: 'Emiliana "Emily" Cardenas-Guidotti', roleType: 'Lead', notes: 'Daniel’s Long-Suffering Resilient Mother' },
      { actor: 'Richard Gomez', character: 'Marco Montenegro', roleType: 'Lead', notes: 'Emily’s True Love & Vineyard Magnate' }
    ],
    supportingCast: [
      { actor: 'Susan Roces', character: 'Manang Henya Cruz', roleType: 'Supporting', notes: 'Loving Matriarch & Daniel’s Guiding Light' },
      { actor: 'Helen Gamboa', character: 'Doña Margaret Montenegro', roleType: 'Supporting', notes: 'Ruthless Matriarch of Montenegro Estate' },
      { actor: 'Paulo Avelino', character: 'Nathan Montenegro', roleType: 'Supporting', notes: 'Daniel’s Volatile Half-Brother & Obsessive Rival' },
      { actor: 'Melissa Ricks', character: 'Patricia Bonifacio', roleType: 'Supporting', notes: 'Loyal Confidante & Advocate' },
      { actor: 'Joem Bascon', character: 'Tomas Alcantara', roleType: 'Supporting', notes: 'Katerina’s Greedy & Scheming Brother' },
      { actor: 'Rita Avila', character: 'Jane Bonifacio', roleType: 'Supporting', notes: 'Supportive Wine Connoisseur Ally' },
      { actor: 'Nonie Buencamino', character: 'Miguel Ramos', roleType: 'Supporting', notes: 'Montenegro Winery General Manager' }
    ],
    recurringCast: [
      { actor: 'Shamaine Buencamino', character: 'Luisa Alcantara', roleType: 'Recurring', notes: 'Katerina’s Compassionate Mother' },
      { actor: 'Eda Nolan', character: 'Margarette "Megan"', roleType: 'Recurring', notes: 'Winery Marketing Specialist' },
      { actor: 'John Medina', character: 'James', roleType: 'Recurring', notes: 'Montenegro Chief of Security' },
      { actor: 'Fred Payawal', character: 'Lucas', roleType: 'Recurring', notes: 'Vineyard Farm Foreman' },
      { actor: 'Froilan Sales', character: 'Gabriel', roleType: 'Recurring', notes: 'Legal Counsel to the Montenegro Clan' }
    ],
    guestCast: [
      { actor: 'Eddie Gutierrez', character: 'Don William Alcantara', roleType: 'Guest', notes: 'Founding Patriarch of Hacienda Alcantara' },
      { actor: 'Joel Torre', character: 'William Alcantara', roleType: 'Guest', notes: 'Flashback Prologue Star' },
      { actor: 'Spanky Manikan', character: 'Hernan Cardenas', roleType: 'Guest', notes: 'Emily’s Hardworking Father' },
      { actor: 'Baron Geisler', character: 'Underworld Associate', roleType: 'Guest', notes: 'Flashback Syndicate Figure' }
    ]
  },
  {
    id: 'mf-16',
    title: 'Wagas',
    time: '10:10 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Starring Mike Tan, Sunshine Dizon, Glaiza de Castro & Dingdong Dantes',
    description: 'An award-winning romance drama anthology series featuring extraordinary real-life love stories, inspiring relationships, enduring marriages, and profound human devotion across the Philippines.',
    coverPhoto: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=800&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    cast: [
      { actor: 'Mike Tan', character: 'Featured Anthology Hero / Devoted Husband', roleType: 'Lead', notes: 'Award-Winning Actor & Real-Life Story Lead' },
      { actor: 'Sunshine Dizon', character: 'Featured Anthology Heroine', roleType: 'Lead', notes: 'Acclaimed Dramatic Actress & Emotional Lead' },
      { actor: 'Glaiza de Castro', character: 'Inspiring Survivor & Romantic Protagonist', roleType: 'Lead', notes: 'Dramatic Chameleon & Anthology Star' },
      { actor: 'Benjamin Alves', character: 'Romantic Lead Partner', roleType: 'Lead', notes: 'Charming Dramatic Actor' }
    ],
    supportingCast: [
      { actor: 'Jaclyn Jose', character: 'Loving Mother & Traditional Matriarch', roleType: 'Supporting', notes: 'Cannes Best Actress & Emotion Anchor' },
      { actor: 'Bembol Roco', character: 'Sacrificing Father', roleType: 'Supporting', notes: 'Veteran Dramatic Stalwart' },
      { actor: 'Chanda Romero', character: 'Wise Grandmother & Love Mentor', roleType: 'Supporting', notes: 'Veteran Character Actress' },
      { actor: 'Rita Avila', character: 'Caring Godmother & Confidante', roleType: 'Supporting', notes: 'Acclaimed Drama Star' },
      { actor: 'Nonie Buencamino', character: 'Respected Elder Counselor', roleType: 'Supporting', notes: 'Award-Winning Thespian' },
      { actor: 'Snooky Serna', character: 'Endearing Aunt & Family Peacemaker', roleType: 'Supporting', notes: 'Classic Screen Legend' }
    ],
    recurringCast: [
      { actor: 'Dion Ignacio', character: 'Reliable Brother & Loyal Wingman', roleType: 'Recurring', notes: 'Anthology Ensemble Regular' },
      { actor: 'Max Collins', character: 'Best Friend & Maid of Honor', roleType: 'Recurring', notes: 'Dramatic Performer' },
      { actor: 'Rodjun Cruz', character: 'Supportive Brother', roleType: 'Recurring', notes: 'Dynamic Character Actor' },
      { actor: 'Diva Montelaba', character: 'Joyful Bridesmaid & Confidante', roleType: 'Recurring', notes: 'TV Personality & Actress' }
    ],
    guestCast: [
      { actor: 'Dingdong Dantes', character: 'Special Anniversary Story Lead', roleType: 'Guest', notes: 'Primetime King Guest Star' },
      { actor: 'Marian Rivera', character: 'Special Valentine Episode Star', roleType: 'Guest', notes: 'Primetime Queen Guest Star' },
      { actor: 'Dennis Trillo', character: 'Landmark Drama Protagonist', roleType: 'Guest', notes: 'International Award-Winning Actor' },
      { actor: 'Barbie Forteza', character: 'Young Sweetheart', roleType: 'Guest', notes: 'Special Guest Performer' }
    ]
  },
  {
    id: 'mf-17',
    title: 'Palakasang Balita',
    time: '11:00 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Chito Rivera & Mark Reyes',
    description: 'The ultimate late-night sports highlights show covering PBA basketball, boxing champions, international leagues, and athletic rivalries.',
    coverPhoto: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'mf-18-a',
    title: 'Tunay na Buhay',
    time: '11:20 PM',
    week: 'Monday - Thursday',
    hostOrStar: 'Hosted by Pia Arcangel',
    description: 'A deep-dive biographical documentary series profiling notable personalities, celebrities, public servants, and ordinary heroes.',
    coverPhoto: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday']
  },
  {
    id: 'mf-18-b',
    title: 'Powerhouse',
    time: '11:20 PM',
    week: 'Friday',
    hostOrStar: 'Hosted by Kara David',
    description: 'Exclusive home interviews with influential leaders, captains of industry, artists, and prominent figures inside their private residences.',
    coverPhoto: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Friday']
  },
  {
    id: 'mf-19',
    title: 'Frontrow',
    time: '11:50 PM',
    week: 'Monday - Friday',
    hostOrStar: 'Hosted by Award-winning Documentary Directors',
    description: 'An acclaimed cinema-verite documentary series capturing raw human stories, cultural subcultures, and pressing social realities.',
    coverPhoto: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  },
  {
    id: 'ez-shop-mon',
    title: 'EZ Shop',
    time: '01:35 AM',
    week: 'Monday',
    hostOrStar: 'Hosted by EZ Shop Product Presenters',
    description: 'Late-night home shopping broadcast showcasing innovative home appliances, wellness gadgets, kitchenware, and lifestyle items.',
    coverPhoto: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600&auto=format&fit=crop&q=80',
    category: 'Shopping',
    days: ['Monday']
  },
  {
    id: 'ez-shop-tue-sat',
    title: 'EZ Shop',
    time: '12:20 AM',
    week: 'Tuesday - Saturday',
    hostOrStar: 'Hosted by EZ Shop Product Presenters',
    description: 'Late-night home shopping broadcast showcasing innovative home appliances, wellness gadgets, kitchenware, and lifestyle items.',
    coverPhoto: 'https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a?w=600&auto=format&fit=crop&q=80',
    category: 'Shopping',
    days: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  },
  {
    id: 'shoptv-mon',
    title: 'Shop TV Philippines',
    time: '02:35 AM - 03:35 AM',
    week: 'Monday',
    hostOrStar: 'Hosted by Shop TV Host Ambassadors',
    description: 'Overnight teleshopping segment offering exclusive promotional discounts on health products, fitness gear, and gadgets.',
    coverPhoto: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=600&auto=format&fit=crop&q=80',
    category: 'Shopping',
    days: ['Monday']
  },
  {
    id: 'shoptv-tue-sat',
    title: 'Shop TV Philippines',
    time: '01:20 AM - 02:20 AM',
    week: 'Tuesday - Saturday',
    hostOrStar: 'Hosted by Shop TV Host Ambassadors',
    description: 'Overnight teleshopping segment offering exclusive promotional discounts on health products, fitness gear, and gadgets.',
    coverPhoto: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=600&auto=format&fit=crop&q=80',
    category: 'Shopping',
    days: ['Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  }
];

const SATURDAY_PROGRAMS: TVProgram[] = [
  {
    id: 'sat-1',
    title: 'Jesus the Healer',
    time: '05:15 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Bishop Bro. Eddie Villanueva',
    description: 'Early morning inspirational message and prayer broadcast bringing spiritual healing, worship songs, and religious sermons.',
    coverPhoto: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Saturday']
  },
  {
    id: 'sat-2',
    title: 'Biyahe ni Drew',
    time: '06:00 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Drew Arellano',
    description: 'Award-winning travel and adventure program exploring scenic destinations, budget-friendly itineraries, rich heritage, and authentic local delicacies across the Philippines and beyond.',
    coverPhoto: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    days: ['Saturday'],
    rating: 'G'
  },
  {
    id: 'sat-3',
    title: 'Agripreneur',
    time: '06:45 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Jiggy Manicad',
    description: 'Groundbreaking agribusiness and agricultural program empowering Filipino farmers and agripreneurs with modern farming innovations, agribusiness opportunities, and livelihood success stories.',
    coverPhoto: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=800&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Saturday'],
    rating: 'G'
  },
  {
    id: 'sat-4',
    title: 'Kapwa Ko, Mahal Ko',
    time: '07:15 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Connie Angeles & Orly Mercado',
    description: 'The Philippines’ pioneering and longest-running public service broadcast delivering free healthcare assistance, charitable medical outreach, emergency surgical missions, and community support.',
    coverPhoto: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?w=800&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Saturday'],
    rating: 'G'
  },
  {
    id: 'sat-5',
    title: 'Pinas Sarap',
    time: '07:45 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Kara David',
    description: 'Award-winning gastronomic documentary and culinary journey uncovering indigenous cooking traditions, historical origins, and mouthwatering regional dishes across the Philippine islands.',
    coverPhoto: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    days: ['Saturday'],
    rating: 'G'
  },
  {
    id: 'sat-6',
    title: 'Good News',
    time: '08:30 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Vicky Morales',
    description: 'Uplifting magazine show highlighting heartwarming positive news, life hacks, affordable recipe ideas, and eco-friendly tips.',
    coverPhoto: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=600&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    days: ['Saturday']
  },
  {
    id: 'sat-7',
    title: 'iJuander',
    time: '09:15 AM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Susan Enriquez & Mark Salazar',
    description: 'Cultural investigative program examining Filipino superstitions, heritage traditions, urban legends, and popular culture.',
    coverPhoto: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Saturday']
  },
  {
    id: 'sat-9',
    title: 'Ang Dami Mong Alam, Kuya Kim',
    time: '12:00 NN',
    week: 'Saturday',
    hostOrStar: 'Hosted by Kim Atienza (Kuya Kim)',
    description: 'An educational science, wildlife, and trivia show filled with exciting experiments, animal encounters, and mind-blowing facts.',
    coverPhoto: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=600&auto=format&fit=crop&q=80',
    category: 'Entertainment',
    days: ['Saturday']
  },
  {
    id: 'sat-10',
    title: 'Rosalinda (Mexico TV Series)',
    time: '12:30 PM',
    week: 'Saturday',
    hostOrStar: 'Starring Thalía & Fernando Carrillo',
    description: 'The iconic 1999 Mexican telenovela sensation produced by Televisa. Follows Rosalinda (Thalía), an enchanting flower vendor who falls deeply in love with wealthy concert pianist Fernando José (Fernando Carrillo), navigating devastating family secrets, wrongful imprisonment, and personal triumph as singing star Paloma Dorantes.',
    coverPhoto: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Saturday'],
    rating: 'PG',
    cast: [
      { actor: 'Thalía', character: 'Rosalinda Pérez Romero / Paloma Dorantes', roleType: 'Lead', notes: 'The Flower Vendor turned Singing Sensation' },
      { actor: 'Fernando Carrillo', character: 'Fernando José Altamirano del Castillo', roleType: 'Lead', notes: 'Concert Pianist & Altamirano Dynasty Heir' }
    ],
    supportingCast: [
      { actor: 'Angélica María', character: 'Soledad Martha Romero de Del Castillo', roleType: 'Supporting', notes: 'Rosalinda’s Loving, Wrongfully Imprisoned Real Mother' },
      { actor: 'Lupita Ferrer', character: 'Doña Valeria Del Castillo de Altamirano', roleType: 'Supporting', notes: 'Ruthless High Society Matriarch & Antagonist' },
      { actor: 'Nora Salinas', character: 'Fedra Pérez Romero', roleType: 'Supporting', notes: 'Rosalinda’s Ambitious & Envious Sister' },
      { actor: 'Adriana Fonseca', character: 'Lucía Pérez Romero', roleType: 'Supporting', notes: 'Rosalinda’s Kind & Loyal Younger Sister' },
      { actor: 'Laura Zapata', character: 'Verónica Del Castillo de Altamirano', roleType: 'Supporting', notes: 'Fernando José’s Estranged Biological Mother' },
      { actor: 'Elvira Monsell', character: 'Bertha Álvarez', roleType: 'Supporting', notes: 'Soledad’s Devoted Confidante & Secret Keeper' }
    ],
    recurringCast: [
      { actor: 'René Muñoz', character: 'Florentino Rosas', roleType: 'Recurring', notes: 'Warm-Hearted Flower Shop Owner & Father Figure' },
      { actor: 'Jorge De Silva', character: 'Roberto "Beto" Pérez Romero', roleType: 'Recurring', notes: 'Rosalinda’s Protective, Impulsive Brother' },
      { actor: 'Eduardo Luna', character: 'Aníbal Rivera Pacheco', roleType: 'Recurring', notes: 'Fernando José’s Trusted Lawyer & Confidant' },
      { actor: 'Paty Díaz', character: 'Clarita Martínez', roleType: 'Recurring', notes: 'Rosalinda’s Lifelong Best Friend & Supporter' },
      { actor: 'Anastasia', character: 'Alcira Ordóñez', roleType: 'Recurring', notes: 'Doña Valeria’s Cunning Housekeeper' },
      { actor: 'Ninón Sevilla', character: 'Asunción', roleType: 'Recurring', notes: 'Compassionate Women’s Prison Matron' }
    ],
    guestCast: [
      { actor: 'Guillermo García Cantú', character: 'José Fernando Altamirano', roleType: 'Guest', notes: 'Fernando José’s Murdered Father (Flashbacks)' },
      { actor: 'Tina Romero', character: 'Dolores Romero', roleType: 'Guest', notes: 'Soledad’s Caring Sister' },
      { actor: 'Queta Lavat', character: 'Directora de la Prisión', roleType: 'Guest', notes: 'Penitentiary Warden' },
      { actor: 'Salvador Mejía Alejandre', character: 'Executive Producer', roleType: 'Guest', notes: 'Televisa Mexico Production Lead' }
    ]
  },
  {
    id: 'sat-11',
    title: 'DMM Pinoy Cinema',
    time: '02:30 PM',
    week: 'Saturday',
    hostOrStar: 'Starring Legendary Philippine Cinema Actors',
    description: 'An afternoon movie showcase celebrating iconic Tagalog drama classics, action hero blockbusters, and award-winning films.',
    coverPhoto: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=600&auto=format&fit=crop&q=80',
    category: 'Movie',
    days: ['Saturday']
  },
  {
    id: 'sat-12',
    title: 'Tadhana',
    time: '04:15 PM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Marian Rivera',
    description: 'Weekly drama anthology sharing emotional stories of Overseas Filipino Workers (OFWs) sacrificing for their families back home.',
    coverPhoto: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Saturday'],
    cast: [
      { actor: 'Marian Rivera', character: 'Series Host & Drama Presenter', roleType: 'Lead', notes: 'Primetime Queen & Storyteller' },
      { actor: 'Glaiza de Castro', character: 'Weekly Featured OFW Heroine', roleType: 'Lead', notes: 'Dramatic Overseas Lead' },
      { actor: 'Dennis Trillo', character: 'Weekly Featured OFW Protagonist', roleType: 'Lead', notes: 'Dramatic Seafarer Lead' },
      { actor: 'Rhian Ramos', character: 'Middle East Caregiver Lead', roleType: 'Lead', notes: 'Dramatic Lead' },
      { actor: 'Rocco Nacino', character: 'Cargo Ship Officer Lead', roleType: 'Lead', notes: 'Dramatic Maritime Lead' }
    ],
    supportingCast: [
      { actor: 'Jaclyn Jose', character: 'Devoted Mother in the Province', roleType: 'Supporting', notes: 'Cannes Best Actress Winner' },
      { actor: 'Gina Alajar', character: 'Overseas Employment Recruiter', roleType: 'Supporting', notes: 'Veteran Dramatic Director & Star' },
      { actor: 'Elizabeth Oropesa', character: 'Lola Waiting for Remittance', roleType: 'Supporting', notes: 'Award-Winning Dramatic Actress' },
      { actor: 'Tommy Abuel', character: 'Sacrificing Retired Father', roleType: 'Supporting', notes: 'Veteran Character Actor' },
      { actor: 'Allan Paule', character: 'Barangay Community Counselor', roleType: 'Supporting', notes: 'Regional Representative' },
      { actor: 'Teresa Loyzaga', character: 'Foreign Employer & Sponsor', roleType: 'Supporting', notes: 'Overseas Host Family Lead' }
    ],
    recurringCast: [
      { actor: 'Prince Clemente', character: 'Young Seaman Trainee', roleType: 'Recurring', notes: 'Maritime Academy Regular' },
      { actor: 'Faye Lorenzo', character: 'Embassy Welfare Attaché', roleType: 'Recurring', notes: 'Consular Assistance Staff' },
      { actor: 'Brent Valdez', character: 'OFW Roommate in Dubai', roleType: 'Recurring', notes: 'Overseas Camp Friend' },
      { actor: 'Anthony Rosaldo', character: 'Overseas Musician & Performer', roleType: 'Recurring', notes: 'Community Singer' }
    ],
    guestCast: [
      { actor: 'Dingdong Dantes', character: 'Special Anniversary Story Lead', roleType: 'Guest', notes: 'Anniversary Landmark Star' },
      { actor: 'Alden Richards', character: 'Heroic Engineer Guest Cameo', roleType: 'Guest', notes: 'Special Holiday Feature' },
      { actor: 'Michael de Mesa', character: 'Philippine Ambassador Extraordinary', roleType: 'Guest', notes: 'Diplomatic Mission Guest' },
      { actor: 'Kylie Padilla', character: 'Foreign Aid Emergency Nurse', roleType: 'Guest', notes: 'Middle East Special Cameo' }
    ]
  },
  {
    id: 'sat-13',
    title: 'Barangay Love Stories',
    time: '05:00 PM - 05:45 PM',
    week: 'Saturday',
    hostOrStar: 'Hosted by Papa Dudut',
    description: 'Popular radio-to-television drama anthology presenting real-life romantic journeys, relationship advice, and emotional letters from listeners.',
    coverPhoto: 'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=600&auto=format&fit=crop&q=80',
    category: 'Entertainment',
    days: ['Saturday']
  }
];

const SUNDAY_PROGRAMS: TVProgram[] = [
  {
    id: 'sun-1',
    title: 'DMM Hollywood Cinema',
    time: '02:30 PM',
    week: 'Sunday',
    hostOrStar: 'Starring Hollywood Legends & International Blockbuster Ensembles',
    description: 'A premier Sunday afternoon cinema presentation featuring critically acclaimed Hollywood hits, blockbuster action films, and world-class cinematic favorites.',
    coverPhoto: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&auto=format&fit=crop&q=80',
    category: 'Movie',
    days: ['Sunday']
  },
  {
    id: 'sun-2',
    title: 'Regal Studio Presents',
    time: '04:00 PM',
    week: 'Sunday',
    hostOrStar: 'Starring Next-Gen Stars & Regal Entertainment Casts',
    description: 'Weekly anthology presenting romantic comedy specials, teen dramas, and heartwarming coming-of-age stories.',
    coverPhoto: 'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?w=600&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Sunday'],
    cast: [
      { actor: 'Sofia Pablo', character: 'Featured Romance & Teen Drama Lead', roleType: 'Lead', notes: 'Regal Next-Gen Star' },
      { actor: 'Allen Ansay', character: 'Featured Leading Man & Romantic Hero', roleType: 'Lead', notes: 'Regal Next-Gen Star' },
      { actor: 'Shayne Sava', character: 'Featured Youth Drama Star', roleType: 'Lead', notes: 'StarStruck Grand Winner' },
      { actor: 'Abdul Raman', character: 'Featured Co-Lead Actor', roleType: 'Lead', notes: 'Youth Drama Protagonist' },
      { actor: 'Althea Ablan', character: 'Feisty Campus Rival turned Ally', roleType: 'Lead', notes: 'Dramatic Youth Actress' }
    ],
    supportingCast: [
      { actor: 'Bernadette Allyson', character: 'Modern Encouraging Mom', roleType: 'Supporting', notes: 'Veteran Movie Actress' },
      { actor: 'Bobby Andrews', character: 'Strict Career-Focused Father', roleType: 'Supporting', notes: 'Youth Drama Icon' },
      { actor: 'Gilleth Sandico', character: 'High School Guidance Counselor', roleType: 'Supporting', notes: 'Campus Advisor' },
      { actor: 'Carlo San Juan', character: 'College Varsity Team Captain', roleType: 'Supporting', notes: 'Campus Co-Star' },
      { actor: 'Mosang', character: 'Warmhearted Canteen Matron', roleType: 'Supporting', notes: 'Comic Relief & Confidante' }
    ],
    recurringCast: [
      { actor: 'Saviour Ramos', character: 'Track & Field Athlete Comrade', roleType: 'Recurring', notes: 'Athletic Squad Regular' },
      { actor: 'Lexi Gonzales', character: 'Art Club Student Leader', roleType: 'Recurring', notes: 'Campus Colleague' },
      { actor: 'Kim Perez', character: 'Tech-Savvy Best Friend', roleType: 'Recurring', notes: 'Humorous Roommate' },
      { actor: 'Bryce Eusebio', character: 'Energetic Younger Brother', roleType: 'Recurring', notes: 'Family Regular' }
    ],
    guestCast: [
      { actor: 'Joey Marquez', character: 'Veteran Uncle & Comedy Mentor', roleType: 'Guest', notes: 'Special Anthology Star' },
      { actor: 'Maricel Morales', character: 'University Dean of Student Affairs', roleType: 'Guest', notes: 'Guest Authority' },
      { actor: 'Teejay Marquez', character: 'Visiting Foreign Exchange Student', roleType: 'Guest', notes: 'Romantic Twist Cameo' },
      { actor: 'Sunshine Cruz', character: 'Accomplished Celebrity Mother', roleType: 'Guest', notes: 'Heartwarming Guest Cameo' }
    ]
  },
  {
    id: 'sun-3',
    title: 'Pera Paraan',
    time: '04:45 PM',
    week: 'Sunday',
    hostOrStar: 'Hosted by Susan Enriquez',
    description: 'Practical financial advice and micro-business show showcasing inspirational Filipino entrepreneurs, home-based businesses, and savings hacks.',
    coverPhoto: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=600&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    days: ['Sunday']
  },
  {
    id: 'sun-4',
    title: 'Balita Pambansang Sunday',
    time: '05:30 PM',
    week: 'Sunday',
    hostOrStar: 'Hosted by Mariz Umali & Raffy Tima',
    description: 'Comprehensive Sunday evening news roundup summarizing weekend national developments, disaster monitoring, and sports results.',
    coverPhoto: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=600&auto=format&fit=crop&q=80',
    category: 'News',
    days: ['Sunday']
  },
  {
    id: 'sun-5',
    title: 'Pepito Manaloto',
    time: '06:00 PM',
    week: 'Sunday',
    hostOrStar: 'Starring Michael V., Manilyn Reynes, Jake Vargas & Angel Satsumi',
    description: 'Award-winning situational comedy about a lottery winner and his family coping with overnight wealth with humor, moral lessons, and heart.',
    coverPhoto: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?w=600&auto=format&fit=crop&q=80',
    category: 'Comedy',
    days: ['Sunday']
  },
  {
    id: 'sun-6',
    title: 'Wagas',
    time: '07:00 PM',
    week: 'Sunday',
    hostOrStar: 'Starring Mike Tan, Sunshine Dizon, Glaiza de Castro & Dingdong Dantes',
    description: 'Sunday primetime romance drama anthology presenting inspiring real-life love stories, touching tales of devotion, and true romantic journeys that triumph over adversity.',
    coverPhoto: 'https://images.unsplash.com/photo-1518895949257-7621c3c786d7?w=800&auto=format&fit=crop&q=80',
    category: 'Drama',
    days: ['Sunday'],
    cast: [
      { actor: 'Mike Tan', character: 'Featured Anthology Hero / Devoted Husband', roleType: 'Lead', notes: 'Award-Winning Actor & Real-Life Story Lead' },
      { actor: 'Sunshine Dizon', character: 'Featured Anthology Heroine', roleType: 'Lead', notes: 'Acclaimed Dramatic Actress & Emotional Lead' },
      { actor: 'Glaiza de Castro', character: 'Inspiring Survivor & Romantic Protagonist', roleType: 'Lead', notes: 'Dramatic Chameleon & Anthology Star' },
      { actor: 'Benjamin Alves', character: 'Romantic Lead Partner', roleType: 'Lead', notes: 'Charming Dramatic Actor' }
    ],
    supportingCast: [
      { actor: 'Jaclyn Jose', character: 'Loving Mother & Traditional Matriarch', roleType: 'Supporting', notes: 'Cannes Best Actress & Emotion Anchor' },
      { actor: 'Bembol Roco', character: 'Sacrificing Father', roleType: 'Supporting', notes: 'Veteran Dramatic Stalwart' },
      { actor: 'Chanda Romero', character: 'Wise Grandmother & Love Mentor', roleType: 'Supporting', notes: 'Veteran Character Actress' },
      { actor: 'Rita Avila', character: 'Caring Godmother & Confidante', roleType: 'Supporting', notes: 'Acclaimed Drama Star' },
      { actor: 'Nonie Buencamino', character: 'Respected Elder Counselor', roleType: 'Supporting', notes: 'Award-Winning Thespian' },
      { actor: 'Snooky Serna', character: 'Endearing Aunt & Family Peacemaker', roleType: 'Supporting', notes: 'Classic Screen Legend' }
    ],
    recurringCast: [
      { actor: 'Dion Ignacio', character: 'Reliable Brother & Loyal Wingman', roleType: 'Recurring', notes: 'Anthology Ensemble Regular' },
      { actor: 'Max Collins', character: 'Best Friend & Maid of Honor', roleType: 'Recurring', notes: 'Dramatic Performer' },
      { actor: 'Rodjun Cruz', character: 'Supportive Brother', roleType: 'Recurring', notes: 'Dynamic Character Actor' },
      { actor: 'Diva Montelaba', character: 'Joyful Bridesmaid & Confidante', roleType: 'Recurring', notes: 'TV Personality & Actress' }
    ],
    guestCast: [
      { actor: 'Dingdong Dantes', character: 'Special Anniversary Story Lead', roleType: 'Guest', notes: 'Primetime King Guest Star' },
      { actor: 'Marian Rivera', character: 'Special Valentine Episode Star', roleType: 'Guest', notes: 'Primetime Queen Guest Star' },
      { actor: 'Dennis Trillo', character: 'Landmark Drama Protagonist', roleType: 'Guest', notes: 'International Award-Winning Actor' },
      { actor: 'Barbie Forteza', character: 'Young Sweetheart', roleType: 'Guest', notes: 'Special Guest Performer' }
    ]
  },
  {
    id: 'sun-7',
    title: 'Resibo: Walang Lusot ang May Atraso',
    time: '08:00 PM',
    week: 'Sunday',
    hostOrStar: 'Hosted by Emil Sumangil',
    description: 'Hard-hitting investigative public advocacy program addressing grievances, scam complaints, consumer protection, and government accountability.',
    coverPhoto: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Sunday']
  },
  {
    id: 'sun-8',
    title: 'Farm to Table',
    time: '08:30 PM',
    week: 'Sunday',
    hostOrStar: 'Hosted by Chef JR Royol',
    description: 'A farm-fresh cooking adventure showcasing organic produce, sustainable culinary recipes, and farm tours across Philippine provinces.',
    coverPhoto: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=600&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    days: ['Sunday']
  },
  {
    id: 'sun-9',
    title: 'Bubble Gang',
    time: '09:15 PM',
    week: 'Sunday',
    hostOrStar: 'Starring Michael V., Paolo Contis, Chariz Solomon & Betong Sumaya',
    description: 'The Philippines longest-running gag show delivering iconic parody sketches, commercial spoofing, viral memes, and hilarious character comedy.',
    coverPhoto: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    category: 'Comedy',
    days: ['Sunday']
  },
  {
    id: 'sun-10',
    title: 'Kapuso Mo Jessica Soho',
    time: '10:15 PM - 12:00 MN',
    week: 'Sunday',
    hostOrStar: 'Hosted by Jessica Soho',
    description: 'The top-rated news magazine show featuring viral internet sensations, human interest features, paranormal investigations, and food trips.',
    coverPhoto: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
    category: 'Public Affairs',
    days: ['Sunday']
  }
];

const ALL_PROGRAMS: TVProgram[] = [
  ...MONDAY_FRIDAY_PROGRAMS,
  ...SATURDAY_PROGRAMS,
  ...SUNDAY_PROGRAMS
];

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday'
] as const;

type DayType = (typeof DAYS_OF_WEEK)[number];

function parseTimeToMinutes(t: string): number {
  if (!t) return 0;
  const clean = t.trim().toUpperCase();
  if (clean.includes('MN') || clean.includes('MIDNIGHT')) return 1440;
  if (clean.includes('NN') || clean.includes('NOON')) {
    const match = clean.match(/(\d+):(\d+)/);
    if (match) return 12 * 60 + parseInt(match[2], 10);
    return 12 * 60;
  }
  const isPM = clean.includes('PM');
  const isAM = clean.includes('AM');
  const match = clean.match(/(\d+):(\d+)/);
  if (!match) return 0;
  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  if (isPM && hours < 12) hours += 12;
  if (isAM && hours === 12) hours = 0;
  return hours * 60 + minutes;
}

function getProgramStartEnd(timeStr: string): { startMinutes: number; endMinutes: number } {
  if (timeStr.includes('-')) {
    const parts = timeStr.split('-');
    const start = parseTimeToMinutes(parts[0]);
    let end = parseTimeToMinutes(parts[1]);
    if (end <= start) end = start + 60;
    return { startMinutes: start, endMinutes: end };
  } else {
    const start = parseTimeToMinutes(timeStr);
    return { startMinutes: start, endMinutes: start + 40 };
  }
}

export function getFamilyTag(startMinutes: number, day: DayType, title?: string): { tag: string; sub: string; color: string; bgBadge: string } {
  if (title && title.toLowerCase().includes('daig kayo ng lola ko')) {
    return { tag: 'Mothers', sub: 'Primetime', color: 'text-rose-400 border-rose-500/40 bg-rose-950/60', bgBadge: 'bg-rose-600 text-white' };
  }
  if (startMinutes >= 720 && title && (title.toLowerCase().includes('dmm') || title.toLowerCase().includes('mobile fiesta') || title.toLowerCase().includes('movie fiesta'))) {
    return { tag: 'Sons', sub: 'Afternoon', color: 'text-blue-400 border-blue-500/40 bg-blue-950/60', bgBadge: 'bg-blue-600 text-white' };
  }

  if (day === 'Saturday') {
    if (startMinutes >= 300 && startMinutes < 720) {
      return { tag: 'Brothers', sub: 'Saturday Morning', color: 'text-teal-400 border-teal-500/40 bg-teal-950/60', bgBadge: 'bg-teal-600 text-white' };
    }
    if (startMinutes >= 720 && startMinutes < 780) {
      return { tag: 'Boyfriend', sub: 'Saturday Noontime', color: 'text-cyan-400 border-cyan-500/40 bg-cyan-950/60', bgBadge: 'bg-cyan-600 text-white' };
    }
    if (startMinutes >= 780 && startMinutes < 1080) {
      return { tag: 'Girlfriend', sub: 'Saturday Afternoon', color: 'text-pink-400 border-pink-500/40 bg-pink-950/60', bgBadge: 'bg-pink-600 text-white' };
    }
    if (startMinutes < 300) {
      return { tag: 'Grandfathers', sub: 'Tuesday to Saturday Midnight', color: 'text-purple-400 border-purple-500/40 bg-purple-950/60', bgBadge: 'bg-purple-600 text-white' };
    }
    return { tag: 'Mothers', sub: 'Saturday Primetime', color: 'text-rose-400 border-rose-500/40 bg-rose-950/60', bgBadge: 'bg-rose-600 text-white' };
  }

  if (day === 'Sunday') {
    if (startMinutes >= 720 && startMinutes < 1080) {
      return { tag: 'Wife', sub: 'Sunday Afternoon', color: 'text-emerald-400 border-emerald-500/40 bg-emerald-950/60', bgBadge: 'bg-emerald-600 text-white' };
    }
    if (startMinutes >= 1080) {
      return { tag: 'Husband', sub: 'Sunday Night', color: 'text-indigo-400 border-indigo-500/40 bg-indigo-950/60', bgBadge: 'bg-indigo-600 text-white' };
    }
    return { tag: 'Grandfathers', sub: 'Midnight', color: 'text-purple-400 border-purple-500/40 bg-purple-950/60', bgBadge: 'bg-purple-600 text-white' };
  }

  if (day === 'Monday') {
    if (startMinutes < 300) {
      return { tag: 'Uncle', sub: 'Monday Midnight', color: 'text-amber-400 border-amber-500/40 bg-amber-950/60', bgBadge: 'bg-amber-600 text-white' };
    }
    if (startMinutes >= 300 && startMinutes < 720) {
      return { tag: 'Sisters', sub: 'Morning', color: 'text-sky-400 border-sky-500/40 bg-sky-950/60', bgBadge: 'bg-sky-600 text-white' };
    }
    if (startMinutes >= 720 && startMinutes < 780) {
      return { tag: 'Sons', sub: 'Noontime', color: 'text-blue-400 border-blue-500/40 bg-blue-950/60', bgBadge: 'bg-blue-600 text-white' };
    }
    if (startMinutes >= 780 && startMinutes < 990) {
      return { tag: 'Daughters', sub: 'Afternoon', color: 'text-fuchsia-400 border-fuchsia-500/40 bg-fuchsia-950/60', bgBadge: 'bg-fuchsia-600 text-white' };
    }
    if (startMinutes >= 990 && startMinutes < 1080) {
      return { tag: 'Grandmothers', sub: 'Late Afternoon', color: 'text-orange-400 border-orange-500/40 bg-orange-950/60', bgBadge: 'bg-orange-600 text-white' };
    }
    if (startMinutes >= 1080 && startMinutes < 1350) {
      return { tag: 'Mothers', sub: 'Primetime', color: 'text-rose-400 border-rose-500/40 bg-rose-950/60', bgBadge: 'bg-rose-600 text-white' };
    }
    if (startMinutes >= 1350) {
      return { tag: 'Fathers', sub: 'Late Night', color: 'text-violet-400 border-violet-500/40 bg-violet-950/60', bgBadge: 'bg-violet-600 text-white' };
    }
  }

  // Tuesday to Friday
  if (startMinutes < 300) {
    return { tag: 'Grandfathers', sub: 'Tuesday to Saturday Midnight', color: 'text-purple-400 border-purple-500/40 bg-purple-950/60', bgBadge: 'bg-purple-600 text-white' };
  }
  if (startMinutes >= 300 && startMinutes < 720) {
    return { tag: 'Sisters', sub: 'Morning', color: 'text-sky-400 border-sky-500/40 bg-sky-950/60', bgBadge: 'bg-sky-600 text-white' };
  }
  if (startMinutes >= 720 && startMinutes < 780) {
    return { tag: 'Sons', sub: 'Noontime', color: 'text-blue-400 border-blue-500/40 bg-blue-950/60', bgBadge: 'bg-blue-600 text-white' };
  }
  if (startMinutes >= 780 && startMinutes < 990) {
    return { tag: 'Daughters', sub: 'Afternoon', color: 'text-fuchsia-400 border-fuchsia-500/40 bg-fuchsia-950/60', bgBadge: 'bg-fuchsia-600 text-white' };
  }
  if (startMinutes >= 990 && startMinutes < 1080) {
    return { tag: 'Grandmothers', sub: 'Late Afternoon', color: 'text-orange-400 border-orange-500/40 bg-orange-950/60', bgBadge: 'bg-orange-600 text-white' };
  }
  if (startMinutes >= 1080 && startMinutes < 1350) {
    return { tag: 'Mothers', sub: 'Primetime', color: 'text-rose-400 border-rose-500/40 bg-rose-950/60', bgBadge: 'bg-rose-600 text-white' };
  }
  return { tag: 'Fathers', sub: 'Late Night', color: 'text-violet-400 border-violet-500/40 bg-violet-950/60', bgBadge: 'bg-violet-600 text-white' };
}

export function getProgramRating(prog: { title: string; category: string; rating?: ParentalRating }): {
  rating: ParentalRating;
  label: string;
  description: string;
  style: string;
  badgeStyle: string;
} {
  let rating: ParentalRating = prog.rating || 'PG';

  if (!prog.rating) {
    const titleLower = prog.title.toLowerCase();
    if (
      titleLower.includes('imbestigador') ||
      titleLower.includes('resibo') ||
      titleLower.includes('karelasyon') ||
      titleLower.includes('i-witness') ||
      titleLower.includes('reporter')
    ) {
      rating = 'SPG';
    } else if (
      prog.category === 'Shopping' ||
      titleLower.includes('ez shop') ||
      titleLower.includes('shop tv') ||
      titleLower.includes('farm to table') ||
      titleLower.includes('tropang potchi') ||
      titleLower.includes('aha!') ||
      titleLower.includes('born to be wild') ||
      titleLower.includes('pinoy md') ||
      titleLower.includes('day off')
    ) {
      rating = 'G';
    } else {
      rating = 'PG';
    }
  }

  switch (rating) {
    case 'G':
      return {
        rating: 'G',
        label: 'G - General Patronage',
        description: 'General Patronage - Suitable for all ages',
        style: 'bg-emerald-600 text-white border-emerald-400/40 shadow-xs',
        badgeStyle: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
      };
    case 'SPG':
      return {
        rating: 'SPG',
        label: 'SPG - Strong Parental Guidance',
        description: 'Strong Parental Guidance - Sensitive themes & crime investigation scenes',
        style: 'bg-rose-700 text-white border-rose-500/40 shadow-xs',
        badgeStyle: 'bg-rose-500/20 text-rose-400 border-rose-500/30'
      };
    case 'PG':
    default:
      return {
        rating: 'PG',
        label: 'PG - Parental Guidance',
        description: 'Parental Guidance - Parental guidance recommended for young viewers',
        style: 'bg-amber-600 text-white border-amber-400/40 shadow-xs',
        badgeStyle: 'bg-amber-500/20 text-amber-400 border-amber-500/30'
      };
  }
}

export function getProgramProgress(
  startMinutes: number,
  endMinutes: number,
  activeDay: DayType,
  realCurrentDay: DayType,
  now: Date
): {
  percent: number;
  statusLabel: string;
  isLive: boolean;
  color: string;
} {
  if (activeDay !== realCurrentDay) {
    return {
      percent: 0,
      statusLabel: `Scheduled for ${activeDay}`,
      isLive: false,
      color: 'bg-zinc-300 dark:bg-zinc-700'
    };
  }

  const currentTotalMinutes = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

  if (currentTotalMinutes < startMinutes) {
    const minsUntil = Math.ceil(startMinutes - currentTotalMinutes);
    return {
      percent: 0,
      statusLabel: minsUntil > 60 ? 'Upcoming' : `Starts in ${minsUntil} min${minsUntil === 1 ? '' : 's'}`,
      isLive: false,
      color: 'bg-indigo-500/30'
    };
  }

  if (currentTotalMinutes >= endMinutes) {
    return {
      percent: 100,
      statusLabel: 'Finished',
      isLive: false,
      color: 'bg-zinc-400 dark:bg-zinc-600'
    };
  }

  const duration = Math.max(1, endMinutes - startMinutes);
  const elapsed = currentTotalMinutes - startMinutes;
  const percent = Math.min(100, Math.max(0, (elapsed / duration) * 100));
  const remainingMins = Math.ceil(endMinutes - currentTotalMinutes);

  return {
    percent,
    statusLabel: `${Math.round(percent)}% elapsed (${remainingMins}m left)`,
    isLive: true,
    color: 'bg-gradient-to-r from-rose-500 via-amber-500 to-indigo-500 shadow-xs shadow-rose-500/50'
  };
}

export interface ReminderItem {
  id: string;
  programId: string;
  programTitle: string;
  programTime: string;
  day: DayType;
  startMinutes: number;
  notifyAtMs: number;
  triggered?: boolean;
}

export const TVScheduleView: React.FC = () => {
  const [now, setNow] = useState<Date>(new Date());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Active reminders state loaded from localStorage
  const [reminders, setReminders] = useState<Record<string, ReminderItem>>(() => {
    try {
      const saved = localStorage.getItem('tv_schedule_reminders');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 5000);
  };

  // Real-time tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Interval checker to trigger browser notification 5 minutes before scheduled show
  useEffect(() => {
    const checkInterval = setInterval(() => {
      const nowMs = Date.now();
      let hasChange = false;
      const updatedReminders = { ...reminders };

      Object.values(updatedReminders).forEach((rem) => {
        if (!rem.triggered && nowMs >= rem.notifyAtMs) {
          // Trigger browser notification
          if ('Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification(`📺 ${rem.programTitle} Starts in 5 Minutes!`, {
                body: `Get ready! ${rem.programTitle} airs at ${rem.programTime} on ${rem.day}.`,
                icon: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=120&auto=format&fit=crop&q=80'
              });
            } catch (err) {
              console.error('Notification trigger error:', err);
            }
          }
          showToast(`🔔 SHOW REMINDER: ${rem.programTitle} starts in 5 minutes! (${rem.programTime})`);
          updatedReminders[rem.id] = { ...rem, triggered: true };
          hasChange = true;
        }
      });

      if (hasChange) {
        setReminders(updatedReminders);
        try {
          localStorage.setItem('tv_schedule_reminders', JSON.stringify(updatedReminders));
        } catch (e) {
          console.error(e);
        }
      }
    }, 5000);

    return () => clearInterval(checkInterval);
  }, [reminders]);

  const toggleReminder = async (prog: { id: string; title: string; time: string; startMinutes: number }, day: DayType) => {
    const reminderKey = `${prog.id}_${day}`;

    if (reminders[reminderKey]) {
      const newReminders = { ...reminders };
      delete newReminders[reminderKey];
      setReminders(newReminders);
      try {
        localStorage.setItem('tv_schedule_reminders', JSON.stringify(newReminders));
      } catch (e) {
        console.error(e);
      }
      showToast(`Reminder removed for "${prog.title}"`);
      return;
    }

    // Request browser notification permission if available
    let permissionGranted = false;
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        permissionGranted = true;
      } else if (Notification.permission !== 'denied') {
        const result = await Notification.requestPermission();
        permissionGranted = result === 'granted';
      }
    }

    // Calculate show start date and target notification time (5 minutes before)
    const currentDate = new Date();
    const daysOfWeekArr: DayType[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDayIdx = currentDate.getDay();
    const targetDayIdx = daysOfWeekArr.indexOf(day);

    let daysOffset = (targetDayIdx - currentDayIdx + 7) % 7;

    const showDate = new Date(currentDate);
    showDate.setDate(currentDate.getDate() + daysOffset);
    showDate.setHours(Math.floor(prog.startMinutes / 60), prog.startMinutes % 60, 0, 0);

    // 5 minutes before show start time
    let notifyAtMs = showDate.getTime() - 5 * 60 * 1000;

    // If the 5-minute reminder time for today has already passed, set for next week's occurrence
    if (notifyAtMs <= Date.now()) {
      showDate.setDate(showDate.getDate() + 7);
      notifyAtMs = showDate.getTime() - 5 * 60 * 1000;
    }

    const newReminder: ReminderItem = {
      id: reminderKey,
      programId: prog.id,
      programTitle: prog.title,
      programTime: prog.time,
      day,
      startMinutes: prog.startMinutes,
      notifyAtMs,
      triggered: false
    };

    const updated = { ...reminders, [reminderKey]: newReminder };
    setReminders(updated);
    try {
      localStorage.setItem('tv_schedule_reminders', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }

    const reminderTimeFormatted = new Date(notifyAtMs).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });

    if (permissionGranted) {
      try {
        new Notification(`⏰ Reminder Set: ${prog.title}`, {
          body: `You will get a browser notification 5 minutes before ${prog.title} (${prog.time} on ${day}).`,
          icon: 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=120&auto=format&fit=crop&q=80'
        });
      } catch (e) {
        console.error(e);
      }
      showToast(`⏰ Reminder active! Browser alert set for ${reminderTimeFormatted} (5 mins before ${prog.title}).`);
    } else {
      showToast(`⏰ In-app reminder set for ${reminderTimeFormatted}! (Enable browser notifications for system popups).`);
    }
  };

  const daysOfWeekArr: DayType[] = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const realCurrentDay = daysOfWeekArr[now.getDay()];

  // Active day selection defaulting to actual current day
  const [activeDay, setActiveDay] = useState<DayType>(() => {
    return daysOfWeekArr[new Date().getDay()];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTag, setSelectedTag] = useState<string>('All');
  const [selectedRating, setSelectedRating] = useState<string>('All');

  // Drama Cast Roster Modal State
  const [selectedDramaForCast, setSelectedDramaForCast] = useState<TVProgram | null>(null);
  const [castModalTab, setCastModalTab] = useState<'all' | 'cast' | 'supporting' | 'recurring' | 'guest'>('all');
  const [castModalSearch, setCastModalSearch] = useState<string>('');
  const [castModalViewMode, setCastModalViewMode] = useState<'grid' | 'table'>('grid');
  const [castCopiedNotice, setCastCopiedNotice] = useState<boolean>(false);

  const handleCopyCastRoster = (program: TVProgram) => {
    try {
      const lines: string[] = [];
      lines.push(`🎭 ${program.title} - FULL DRAMA CAST ROSTER`);
      lines.push(`⏰ Airtime: ${program.time} (${program.week})`);
      lines.push(`----------------------------------------`);
      
      if (program.cast && program.cast.length > 0) {
        lines.push(`\n⭐ FULL CAST / LEAD:`);
        program.cast.forEach(c => lines.push(` • ${c.actor} as ${c.character}${c.notes ? ` (${c.notes})` : ''}`));
      }
      
      if (program.supportingCast && program.supportingCast.length > 0) {
        lines.push(`\n👥 FULL SUPPORTING CAST:`);
        program.supportingCast.forEach(c => lines.push(` • ${c.actor} as ${c.character}${c.notes ? ` (${c.notes})` : ''}`));
      }

      if (program.recurringCast && program.recurringCast.length > 0) {
        lines.push(`\n🔄 FULL RECURRING CAST:`);
        program.recurringCast.forEach(c => lines.push(` • ${c.actor} as ${c.character}${c.notes ? ` (${c.notes})` : ''}`));
      }

      if (program.guestCast && program.guestCast.length > 0) {
        lines.push(`\n🎭 FULL GUEST CAST:`);
        program.guestCast.forEach(c => lines.push(` • ${c.actor} as ${c.character}${c.notes ? ` (${c.notes})` : ''}`));
      }

      navigator.clipboard.writeText(lines.join('\n'));
      setCastCopiedNotice(true);
      setTimeout(() => setCastCopiedNotice(false), 2500);
    } catch (e) {
      console.error('Failed to copy cast list', e);
    }
  };

  // Convert real current time to total minutes from midnight
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // Get raw programs for selected day
  const dayPrograms = ALL_PROGRAMS.filter((prog) => prog.days.includes(activeDay));

  // Sort programs chronologically by start time and attach family tag, rating & live progress info
  const sortedDayPrograms = [...dayPrograms]
    .map((prog) => ({ prog, ...getProgramStartEnd(prog.time) }))
    .sort((a, b) => a.startMinutes - b.startMinutes)
    .map((item, idx, arr) => {
      const next = arr[idx + 1];
      let endMinutes = item.endMinutes;
      if (!item.prog.time.includes('-') && next && next.startMinutes > item.startMinutes && next.startMinutes - item.startMinutes <= 180) {
        endMinutes = next.startMinutes;
      }
      const familyTag = getFamilyTag(item.startMinutes, activeDay, item.prog.title);
      const ratingInfo = getProgramRating(item.prog);
      const progress = getProgramProgress(item.startMinutes, endMinutes, activeDay, realCurrentDay, now);
      return { ...item.prog, startMinutes: item.startMinutes, endMinutes, familyTag, ratingInfo, progress };
    });

  // Filter sorted programs based on user search query, category, family tag & parental rating
  const filteredPrograms = sortedDayPrograms.filter((program) => {
    const searchLower = searchQuery.toLowerCase();
    
    // Check main program fields
    const matchesMain =
      program.title.toLowerCase().includes(searchLower) ||
      program.hostOrStar.toLowerCase().includes(searchLower) ||
      program.description.toLowerCase().includes(searchLower) ||
      program.familyTag.tag.toLowerCase().includes(searchLower) ||
      program.familyTag.sub.toLowerCase().includes(searchLower) ||
      program.ratingInfo.rating.toLowerCase().includes(searchLower) ||
      program.ratingInfo.label.toLowerCase().includes(searchLower);

    // Check Drama Cast, Supporting Cast, Recurring Cast, and Guest Cast
    const matchesCast =
      (program.cast && program.cast.some((c) => `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(searchLower))) ||
      (program.supportingCast && program.supportingCast.some((c) => `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(searchLower))) ||
      (program.recurringCast && program.recurringCast.some((c) => `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(searchLower))) ||
      (program.guestCast && program.guestCast.some((c) => `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(searchLower)));

    const matchesSearch = matchesMain || matchesCast;

    const matchesCategory =
      selectedCategory === 'All' || program.category === selectedCategory;

    const matchesTag =
      selectedTag === 'All' || program.familyTag.tag === selectedTag;

    const matchesRating =
      selectedRating === 'All' || program.ratingInfo.rating === selectedRating;

    return matchesSearch && matchesCategory && matchesTag && matchesRating;
  });

  // Dynamically calculate NOW SHOWING, UP NEXT, and LATER based on active date & time
  let nowIndex = -1;

  if (activeDay === realCurrentDay) {
    nowIndex = sortedDayPrograms.findIndex(
      (prog) => currentMinutes >= prog.startMinutes && currentMinutes < prog.endMinutes
    );
    if (nowIndex === -1) {
      // Find closest program coming up or just passed
      const nextIdx = sortedDayPrograms.findIndex((prog) => prog.startMinutes > currentMinutes);
      if (nextIdx > 0) nowIndex = nextIdx - 1;
      else if (nextIdx === -1 && sortedDayPrograms.length > 0) {
        nowIndex = sortedDayPrograms.length - 1;
      } else {
        nowIndex = 0;
      }
    }
  } else {
    nowIndex = 0;
  }

  if (nowIndex < 0 && sortedDayPrograms.length > 0) {
    nowIndex = 0;
  }

  const nowProgram = sortedDayPrograms[nowIndex] || null;
  const upNextProgram = sortedDayPrograms[nowIndex + 1] || sortedDayPrograms[0] || null;
  const laterProgram = sortedDayPrograms[nowIndex + 2] || sortedDayPrograms[1] || null;

  const getStatusBadge = (programId: string) => {
    if (nowProgram && programId === nowProgram.id) {
      return {
        label: 'NOW SHOWING',
        style: 'bg-rose-600 text-white animate-pulse shadow-rose-600/30 font-black'
      };
    }
    if (upNextProgram && programId === upNextProgram.id) {
      return {
        label: 'UP NEXT',
        style: 'bg-amber-500 text-zinc-950 font-black'
      };
    }
    if (laterProgram && programId === laterProgram.id) {
      return {
        label: 'LATER',
        style: 'bg-indigo-600 text-white font-bold'
      };
    }
    return {
      label: 'SCHEDULED',
      style: 'bg-zinc-800 text-zinc-300 font-medium'
    };
  };

  const formattedActiveDateTime = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }) + ' • ' + now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-6 space-y-6 text-zinc-900 dark:text-white relative">
      {/* Floating Toast Notification Alert Banner */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 max-w-md bg-zinc-900 text-white p-4 rounded-2xl border border-amber-500/50 shadow-2xl flex items-start gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <BellRing size={20} className="text-amber-400 shrink-0 mt-0.5 animate-bounce" />
          <div className="flex-1 text-xs font-medium text-zinc-200 leading-snug">
            {toastMessage}
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Header Banner with Real-time Active Date & Time Clock */}
      <div className="bg-gradient-to-r from-zinc-900 via-indigo-950 to-zinc-900 text-white p-6 sm:p-8 rounded-3xl border border-zinc-800 shadow-xl relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none">
          <Tv size={260} />
        </div>
        <div className="relative z-10 space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 dark:bg-zinc-800/80 backdrop-blur-md rounded-full text-xs font-semibold text-indigo-300 border border-white/10">
              <Radio size={14} className="text-emerald-400 animate-pulse" />
              <span>Official Network Broadcast Grid</span>
            </div>

            {/* Active Real-Time Date & Clock Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/20 text-emerald-300 backdrop-blur-md rounded-full text-xs font-mono font-bold border border-emerald-500/30">
              <Clock size={13} className="text-emerald-400" />
              <span>Active Date & Time: {formattedActiveDateTime}</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight">
            TV Program Schedule
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-medium">
            Explore daily broadcast lineups, airtimes, starring casts, news anchors, and show descriptions across Monday through Sunday.
          </p>
        </div>
      </div>

      {/* Day Selector Tabs */}
      <div className="bg-white dark:bg-zinc-900 p-2 sm:p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
          {DAYS_OF_WEEK.map((day) => {
            const isSelected = activeDay === day;
            const isToday = realCurrentDay === day;
            return (
              <button
                key={day}
                onClick={() => setActiveDay(day)}
                className={`flex-1 min-w-[100px] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 relative ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                <Calendar size={14} className={isSelected ? 'text-white' : 'text-zinc-400'} />
                <span>{day}</span>
                {isToday && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-xs absolute top-1.5 right-1.5" title="Active Today" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured LIVE Schedule Status Bar: NOW, UP NEXT, and LATER dynamically calculated based on Active Date & Time */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
            <Sparkles size={16} className="text-amber-500" />
            <span>{activeDay} Real-Time Lineup Status</span>
          </h2>
          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Active Clock Synced</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* NOW SHOWING CARD */}
          {nowProgram && (
            <div className="bg-gradient-to-br from-rose-950/90 via-zinc-900 to-zinc-950 text-white p-4 sm:p-5 rounded-3xl border border-rose-500/40 shadow-xl relative overflow-hidden flex flex-col justify-between group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />
              
              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-lg animate-pulse">
                    <Radio size={12} />
                    <span>Now Showing</span>
                  </span>
                  <span className="text-xs font-bold text-rose-300 flex items-center gap-1">
                    <Clock size={13} />
                    <span>{nowProgram.time}</span>
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <img
                    src={nowProgram.coverPhoto}
                    alt={nowProgram.title}
                    className="w-16 h-16 rounded-2xl object-cover border border-rose-500/30 shrink-0 shadow-md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-rose-300 transition-colors truncate">
                      {nowProgram.title}
                    </h3>
                    <p className="text-[11px] text-zinc-300 font-medium line-clamp-1 mt-0.5">
                      {nowProgram.cast && nowProgram.cast.length > 0
                        ? `Leads: ${nowProgram.cast.map(c => c.actor).slice(0, 2).join(' & ')}`
                        : nowProgram.hostOrStar.startsWith('Starring')
                        ? nowProgram.hostOrStar.replace(/^Starring\s*/i, '')
                        : nowProgram.hostOrStar}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-rose-200 font-bold">
                        {nowProgram.category}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border flex items-center gap-1 ${nowProgram.ratingInfo.badgeStyle}`}>
                        <Shield size={10} />
                        <span>{nowProgram.ratingInfo.rating}</span>
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${nowProgram.familyTag.color}`}>
                        🏷️ {nowProgram.familyTag.tag}
                      </span>
                    </div>

                    {/* Mini Progress Bar for Now Showing */}
                    <div className="pt-2 space-y-1">
                      <div className="flex justify-between text-[10px] text-rose-200 font-medium">
                        <span>Elapsed Progress</span>
                        <span className="font-extrabold text-rose-300">{nowProgram.progress.statusLabel}</span>
                      </div>
                      <div className="w-full h-1.5 bg-rose-950/80 rounded-full overflow-hidden border border-rose-500/30">
                        <div
                          className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-rose-400 rounded-full transition-all duration-500 shadow-xs"
                          style={{ width: `${nowProgram.progress.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-rose-500/20 flex items-center justify-between text-[11px] text-rose-200">
                <span className="flex items-center gap-1">
                  <Play size={13} className="text-rose-400 fill-rose-400" />
                  <span>Airing Now</span>
                </span>
                <button
                  onClick={() => toggleReminder({ id: nowProgram.id, title: nowProgram.title, time: nowProgram.time, startMinutes: nowProgram.startMinutes }, activeDay)}
                  className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-[10px] text-rose-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {reminders[`${nowProgram.id}_${activeDay}`] ? (
                    <>
                      <BellRing size={12} className="text-amber-400 animate-bounce" />
                      <span>Reminder On</span>
                    </>
                  ) : (
                    <>
                      <Bell size={12} />
                      <span>Remind Me</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* UP NEXT CARD */}
          {upNextProgram && (
            <div className="bg-gradient-to-br from-amber-950/80 via-zinc-900 to-zinc-950 text-white p-4 sm:p-5 rounded-3xl border border-amber-500/40 shadow-xl relative overflow-hidden flex flex-col justify-between group">
              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500 text-zinc-950 rounded-lg text-[10px] font-black uppercase tracking-wider shadow-md">
                    <Clock size={12} />
                    <span>Up Next</span>
                  </span>
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1">
                    <Clock size={13} />
                    <span>{upNextProgram.time}</span>
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <img
                    src={upNextProgram.coverPhoto}
                    alt={upNextProgram.title}
                    className="w-16 h-16 rounded-2xl object-cover border border-amber-500/30 shrink-0 shadow-md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors truncate">
                      {upNextProgram.title}
                    </h3>
                    <p className="text-[11px] text-zinc-300 font-medium line-clamp-1 mt-0.5">
                      {upNextProgram.cast && upNextProgram.cast.length > 0
                        ? `Leads: ${upNextProgram.cast.map(c => c.actor).slice(0, 2).join(' & ')}`
                        : upNextProgram.hostOrStar.startsWith('Starring')
                        ? upNextProgram.hostOrStar.replace(/^Starring\s*/i, '')
                        : upNextProgram.hostOrStar}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-amber-200 font-bold">
                        {upNextProgram.category}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border flex items-center gap-1 ${upNextProgram.ratingInfo.badgeStyle}`}>
                        <Shield size={10} />
                        <span>{upNextProgram.ratingInfo.rating}</span>
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${upNextProgram.familyTag.color}`}>
                        🏷️ {upNextProgram.familyTag.tag}
                      </span>
                    </div>

                    {/* Mini Progress Bar for Up Next */}
                    <div className="pt-2 space-y-1">
                      <div className="flex justify-between text-[10px] text-amber-200 font-medium">
                        <span>Airing Status</span>
                        <span className="font-extrabold text-amber-300">{upNextProgram.progress.statusLabel}</span>
                      </div>
                      <div className="w-full h-1.5 bg-amber-950/80 rounded-full overflow-hidden border border-amber-500/30">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-500"
                          style={{ width: `${upNextProgram.progress.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-amber-500/20 flex items-center justify-between text-[11px] text-amber-200">
                <span className="flex items-center gap-1">
                  <ChevronRight size={14} className="text-amber-400" />
                  <span>Up Next</span>
                </span>
                <button
                  onClick={() => toggleReminder({ id: upNextProgram.id, title: upNextProgram.title, time: upNextProgram.time, startMinutes: upNextProgram.startMinutes }, activeDay)}
                  className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-[10px] text-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {reminders[`${upNextProgram.id}_${activeDay}`] ? (
                    <>
                      <BellRing size={12} className="text-amber-400 animate-bounce" />
                      <span>Reminder On</span>
                    </>
                  ) : (
                    <>
                      <Bell size={12} />
                      <span>Remind Me</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* LATER CARD */}
          {laterProgram && (
            <div className="bg-gradient-to-br from-indigo-950/80 via-zinc-900 to-zinc-950 text-white p-4 sm:p-5 rounded-3xl border border-indigo-500/40 shadow-xl relative overflow-hidden flex flex-col justify-between group">
              <div className="space-y-3 relative z-10">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-wider shadow-md">
                    <Calendar size={12} />
                    <span>Later Today</span>
                  </span>
                  <span className="text-xs font-bold text-indigo-300 flex items-center gap-1">
                    <Clock size={13} />
                    <span>{laterProgram.time}</span>
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <img
                    src={laterProgram.coverPhoto}
                    alt={laterProgram.title}
                    className="w-16 h-16 rounded-2xl object-cover border border-indigo-500/30 shrink-0 shadow-md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors truncate">
                      {laterProgram.title}
                    </h3>
                    <p className="text-[11px] text-zinc-300 font-medium line-clamp-1 mt-0.5">
                      {laterProgram.cast && laterProgram.cast.length > 0
                        ? `Leads: ${laterProgram.cast.map(c => c.actor).slice(0, 2).join(' & ')}`
                        : laterProgram.hostOrStar.startsWith('Starring')
                        ? laterProgram.hostOrStar.replace(/^Starring\s*/i, '')
                        : laterProgram.hostOrStar}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="text-[9px] px-1.5 py-0.5 bg-white/10 rounded text-indigo-200 font-bold">
                        {laterProgram.category}
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border flex items-center gap-1 ${laterProgram.ratingInfo.badgeStyle}`}>
                        <Shield size={10} />
                        <span>{laterProgram.ratingInfo.rating}</span>
                      </span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-black border ${laterProgram.familyTag.color}`}>
                        🏷️ {laterProgram.familyTag.tag}
                      </span>
                    </div>

                    {/* Mini Progress Bar for Later */}
                    <div className="pt-2 space-y-1">
                      <div className="flex justify-between text-[10px] text-indigo-200 font-medium">
                        <span>Airing Status</span>
                        <span className="font-extrabold text-indigo-300">{laterProgram.progress.statusLabel}</span>
                      </div>
                      <div className="w-full h-1.5 bg-indigo-950/80 rounded-full overflow-hidden border border-indigo-500/30">
                        <div
                          className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${laterProgram.progress.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-indigo-500/20 flex items-center justify-between text-[11px] text-indigo-200">
                <span className="flex items-center gap-1">
                  <ChevronRight size={14} className="text-indigo-400" />
                  <span>Later Today</span>
                </span>
                <button
                  onClick={() => toggleReminder({ id: laterProgram.id, title: laterProgram.title, time: laterProgram.time, startMinutes: laterProgram.startMinutes }, activeDay)}
                  className="px-2 py-1 bg-white/10 hover:bg-white/20 rounded-lg font-bold text-[10px] text-indigo-200 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  {reminders[`${laterProgram.id}_${activeDay}`] ? (
                    <>
                      <BellRing size={12} className="text-amber-400 animate-bounce" />
                      <span>Reminder On</span>
                    </>
                  ) : (
                    <>
                      <Bell size={12} />
                      <span>Remind Me</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls: Search, Category Filter & Family Slot Tag Filter */}
      <div className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <div className="space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between gap-4">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeDay}'s schedule by show, star, or tag (e.g. Sisters, Sons, Mothers, Uncle)...`}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700/80 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-zinc-900 dark:text-white font-medium"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {['All', 'News', 'Drama', 'Comedy', 'Public Affairs', 'Lifestyle', 'Entertainment', 'Movie', 'Shopping'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Family Slot Tag Filter Pills */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-black uppercase text-zinc-400 shrink-0 mr-1">Time Slot Tags:</span>
          {[
            'All',
            'Sisters',
            'Sons',
            'Daughters',
            'Grandmothers',
            'Mothers',
            'Fathers',
            'Grandfathers',
            'Brothers',
            'Boyfriend',
            'Girlfriend',
            'Wife',
            'Husband',
            'Uncle'
          ].map((tagItem) => {
            const isSelected = selectedTag === tagItem;
            return (
              <button
                key={tagItem}
                onClick={() => setSelectedTag(tagItem)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/60 hover:border-indigo-500/50'
                }`}
              >
                🏷️ {tagItem}
              </button>
            );
          })}
        </div>

        {/* Parental Rating Filter Pills */}
        <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          <span className="text-[11px] font-black uppercase text-zinc-400 shrink-0 mr-1 flex items-center gap-1">
            <Shield size={12} className="text-amber-500" />
            <span>Parental Rating:</span>
          </span>
          {[
            { id: 'All', label: 'All Ratings' },
            { id: 'G', label: 'G (General Patronage)' },
            { id: 'PG', label: 'PG (Parental Guidance)' },
            { id: 'SPG', label: 'SPG (Strong Guidance)' }
          ].map((rateItem) => {
            const isSelected = selectedRating === rateItem.id;
            return (
              <button
                key={rateItem.id}
                onClick={() => setSelectedRating(rateItem.id)}
                className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 border-zinc-900 dark:border-white shadow-xs'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/60 hover:border-amber-500/50'
                }`}
              >
                {rateItem.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Program Grid Cards */}
      {filteredPrograms.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-3">
          <Info size={36} className="mx-auto text-zinc-400" />
          <h3 className="text-base font-bold text-zinc-800 dark:text-zinc-200">No TV programs found for {activeDay}</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
            Try adjusting your search terms or clearing tag and rating filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPrograms.map((prog) => {
            const status = getStatusBadge(prog.id);
            return (
              <div
                key={`${prog.id}-${activeDay}`}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                {/* Cover Photo */}
                <div className="relative w-full aspect-video overflow-hidden bg-zinc-950">
                  <img
                    src={prog.coverPhoto}
                    alt={prog.title}
                    className="w-full h-full aspect-video object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                  
                  {/* Status Badge (NOW SHOWING, UP NEXT, LATER, SCHEDULED) */}
                  <span className={`absolute top-3 left-3 px-2.5 py-1 text-[10px] rounded-lg border border-white/20 shadow-md ${status.style}`}>
                    {status.label}
                  </span>

                  {/* Parental Rating & Category Badges */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    <span
                      className={`px-2 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border shadow-md flex items-center gap-1 ${prog.ratingInfo.style}`}
                      title={prog.ratingInfo.description}
                    >
                      {prog.ratingInfo.rating === 'SPG' ? (
                        <ShieldAlert size={12} />
                      ) : prog.ratingInfo.rating === 'G' ? (
                        <ShieldCheck size={12} />
                      ) : (
                        <Shield size={12} />
                      )}
                      <span>{prog.ratingInfo.rating}</span>
                    </span>

                    <span className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider bg-black/60 backdrop-blur-md text-white rounded-lg border border-white/20">
                      {prog.category}
                    </span>
                  </div>

                  {/* Time Badge */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md">
                    <Clock size={13} />
                    <span>{prog.time}</span>
                  </div>

                  {/* Cover Photo Bottom Progress Bar Overlay */}
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/60 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${prog.progress.color}`}
                      style={{ width: `${prog.progress.percent}%` }}
                    />
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3.5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{prog.week}</span>
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {/* Parental Rating Badge */}
                        <span
                          className={`px-2 py-0.5 text-[10px] font-black rounded-md border backdrop-blur-md flex items-center gap-1 cursor-help ${prog.ratingInfo.badgeStyle}`}
                          title={prog.ratingInfo.description}
                        >
                          <Shield size={10} />
                          <span>{prog.ratingInfo.rating}</span>
                        </span>

                        {/* Family Slot Tag Badge */}
                        <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md border backdrop-blur-md ${prog.familyTag.color}`}>
                          🏷️ {prog.familyTag.tag} ({prog.familyTag.sub})
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-zinc-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors leading-snug">
                      {prog.title}
                    </h3>

                    <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed line-clamp-3">
                      {prog.description}
                    </p>

                    {/* Visual Broadcast Progress Bar */}
                    <div className="py-2.5 px-3 bg-zinc-50 dark:bg-zinc-800/60 rounded-2xl border border-zinc-200/80 dark:border-zinc-700/60 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="flex items-center gap-1.5 font-bold text-zinc-600 dark:text-zinc-300">
                          {prog.progress.isLive ? (
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                            </span>
                          ) : (
                            <Clock size={12} className="text-zinc-400" />
                          )}
                          <span className={prog.progress.isLive ? 'text-rose-600 dark:text-rose-400 font-extrabold uppercase tracking-wider' : 'text-zinc-500 dark:text-zinc-400'}>
                            {prog.progress.isLive ? 'LIVE ON AIR' : 'BROADCAST PROGRESS'}
                          </span>
                        </span>
                        <span className={`text-[10px] font-extrabold ${prog.progress.isLive ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-600 dark:text-zinc-400'}`}>
                          {prog.progress.statusLabel}
                        </span>
                      </div>

                      <div className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${prog.progress.color}`}
                          style={{ width: `${prog.progress.percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Drama Cast Tiers Showcase (Cast, Supporting Cast, Recurring Cast, Guest Cast) */}
                  {(prog.cast || prog.supportingCast || prog.recurringCast || prog.guestCast) && (
                    <div className="p-3 bg-gradient-to-br from-amber-500/10 via-zinc-50 to-indigo-500/10 dark:from-amber-950/30 dark:via-zinc-800/60 dark:to-indigo-950/30 rounded-2xl border border-amber-500/30 dark:border-amber-500/20 space-y-2.5 shadow-2xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-black text-amber-800 dark:text-amber-400 flex items-center gap-1.5 uppercase tracking-wider">
                          <Clapperboard size={13} className="text-amber-500" />
                          <span>Drama Cast Roster</span>
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-mono">
                          {(prog.cast?.length || 0) + (prog.supportingCast?.length || 0) + (prog.recurringCast?.length || 0) + (prog.guestCast?.length || 0)} Members
                        </span>
                      </div>

                      {/* Cast Tier Pills with Direct Category Quick-Launch */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        {/* Main Cast Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDramaForCast(prog);
                            setCastModalTab('cast');
                            setCastModalSearch('');
                            setCastModalViewMode('grid');
                          }}
                          className="px-2 py-1.5 bg-amber-100/80 hover:bg-amber-200/90 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 rounded-lg border border-amber-300 dark:border-amber-700/50 flex items-center justify-between gap-1 transition-all cursor-pointer text-left"
                          title="View Full Cast / Lead in Popup"
                        >
                          <span className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1 truncate">
                            <Star size={11} className="text-amber-600 fill-amber-500 shrink-0" />
                            <span>Full Cast / Lead:</span>
                          </span>
                          <span className="font-black font-mono text-amber-800 dark:text-amber-300">
                            {prog.cast?.length || 0}
                          </span>
                        </button>

                        {/* Supporting Cast Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDramaForCast(prog);
                            setCastModalTab('supporting');
                            setCastModalSearch('');
                            setCastModalViewMode('grid');
                          }}
                          className="px-2 py-1.5 bg-blue-100/80 hover:bg-blue-200/90 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 rounded-lg border border-blue-300 dark:border-blue-700/50 flex items-center justify-between gap-1 transition-all cursor-pointer text-left shadow-2xs"
                          title="View Full Supporting Cast in Popup"
                        >
                          <span className="font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1 truncate">
                            <Users size={11} className="text-blue-600 shrink-0" />
                            <span>Full Supporting Cast:</span>
                          </span>
                          <span className="font-black font-mono text-blue-800 dark:text-blue-300">
                            {prog.supportingCast?.length || 0}
                          </span>
                        </button>

                        {/* Recurring Cast Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDramaForCast(prog);
                            setCastModalTab('recurring');
                            setCastModalSearch('');
                            setCastModalViewMode('grid');
                          }}
                          className="px-2 py-1.5 bg-purple-100/80 hover:bg-purple-200/90 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 rounded-lg border border-purple-300 dark:border-purple-700/50 flex items-center justify-between gap-1 transition-all cursor-pointer text-left"
                          title="View Full Recurring Cast in Popup"
                        >
                          <span className="font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1 truncate">
                            <Layers size={11} className="text-purple-600 shrink-0" />
                            <span>Full Recurring:</span>
                          </span>
                          <span className="font-black font-mono text-purple-800 dark:text-purple-300">
                            {prog.recurringCast?.length || 0}
                          </span>
                        </button>

                        {/* Guest Cast Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDramaForCast(prog);
                            setCastModalTab('guest');
                            setCastModalSearch('');
                            setCastModalViewMode('grid');
                          }}
                          className="px-2 py-1.5 bg-emerald-100/80 hover:bg-emerald-200/90 dark:bg-emerald-900/30 dark:hover:bg-emerald-900/50 rounded-lg border border-emerald-300 dark:border-emerald-700/50 flex items-center justify-between gap-1 transition-all cursor-pointer text-left"
                          title="View Full Guest Cast in Popup"
                        >
                          <span className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1 truncate">
                            <UserPlus size={11} className="text-emerald-600 shrink-0" />
                            <span>Full Guest:</span>
                          </span>
                          <span className="font-black font-mono text-emerald-800 dark:text-emerald-300">
                            {prog.guestCast?.length || 0}
                          </span>
                        </button>
                      </div>

                      {/* Top Lead Cast Preview */}
                      {prog.cast && prog.cast.length > 0 && (
                        <div className="text-[11px] text-zinc-700 dark:text-zinc-300 font-medium line-clamp-1 flex items-center gap-1 pt-0.5">
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">Leads:</span>
                          <span className="truncate">
                            {prog.cast.map((c) => `${c.actor} (${c.character.split('(')[0].trim()})`).slice(0, 2).join(' • ')}
                          </span>
                        </div>
                      )}

                      {/* Interactive View Full Cast Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDramaForCast(prog);
                          setCastModalTab('all');
                          setCastModalSearch('');
                          setCastModalViewMode('grid');
                        }}
                        className="w-full py-2 px-3 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 dark:from-amber-600 dark:via-amber-500 dark:to-amber-600 text-zinc-950 font-black text-xs rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-98 border border-amber-400/50"
                      >
                        <Star size={13} className="fill-zinc-950" />
                        <span>View (Full Cast / Lead, Full Supporting, Full Recurring & Full Guest)</span>
                        <ChevronRight size={13} className="stroke-[3]" />
                      </button>
                    </div>
                  )}

                  {/* Hosted by Section for non-drama or hosted programs (Starring removed for Drama programs with cast) */}
                  <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
                    {(!prog.cast && !prog.supportingCast && !prog.recurringCast && !prog.guestCast && prog.category !== 'Drama') ? (
                      <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
                        <User size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <span className="font-bold block text-zinc-900 dark:text-white">
                            {prog.hostOrStar.startsWith('Hosted by') ? 'Hosted by:' : 'Starring:'}
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-400 font-medium leading-tight block">
                            {prog.hostOrStar.replace(/^(Hosted by|Starring)\s*/i, '')}
                          </span>
                        </div>
                      </div>
                    ) : (prog.hostOrStar.startsWith('Hosted by') && !prog.hostOrStar.toLowerCase().includes('starring')) ? (
                      <div className="flex items-start gap-2 text-zinc-700 dark:text-zinc-300">
                        <User size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <span className="font-bold block text-zinc-900 dark:text-white">
                            Hosted by:
                          </span>
                          <span className="text-zinc-600 dark:text-zinc-400 font-medium leading-tight block">
                            {prog.hostOrStar.replace(/^Hosted by\s*/i, '')}
                          </span>
                        </div>
                      </div>
                    ) : null}

                    {/* Set Reminder Button */}
                    <button
                      onClick={() => toggleReminder({ id: prog.id, title: prog.title, time: prog.time, startMinutes: prog.startMinutes }, activeDay)}
                      className={`w-full py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border cursor-pointer ${
                        reminders[`${prog.id}_${activeDay}`]
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 hover:bg-amber-500/25 shadow-xs'
                          : 'bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700/80 hover:bg-indigo-600 hover:text-white hover:border-indigo-600'
                      }`}
                    >
                      {reminders[`${prog.id}_${activeDay}`] ? (
                        <>
                          <BellRing size={14} className="text-amber-500 animate-bounce" />
                          <span>Reminder Set (-5 mins)</span>
                          <Check size={13} className="text-amber-500 ml-auto" />
                        </>
                      ) : (
                        <>
                          <Bell size={14} />
                          <span>Set Reminder (-5 mins)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* COMPREHENSIVE FULL DRAMA CAST MODAL (Full Cast / Lead, Full Supporting Cast, Full Recurring Cast, Full Guest Cast) */}
      {selectedDramaForCast && (() => {
        const castCount = selectedDramaForCast.cast?.length || 0;
        const suppCount = selectedDramaForCast.supportingCast?.length || 0;
        const recCount = selectedDramaForCast.recurringCast?.length || 0;
        const guestCount = selectedDramaForCast.guestCast?.length || 0;
        const totalCount = castCount + suppCount + recCount + guestCount;

        // Collect all cast with category metadata for search and filtering
        const allList: (CastMember & { tier: 'Full Cast / Lead' | 'Full Supporting Cast' | 'Full Recurring Cast' | 'Full Guest Cast'; tierKey: 'cast' | 'supporting' | 'recurring' | 'guest'; bgAccent: string; textAccent: string; badgeAccent: string; avatarBg: string; borderAccent: string })[] = [
          ...(selectedDramaForCast.cast || []).map(c => ({
            ...c,
            tier: 'Full Cast / Lead' as const,
            tierKey: 'cast' as const,
            bgAccent: 'from-amber-500/15 via-amber-500/5 to-transparent dark:from-amber-950/40 dark:via-zinc-800/80 dark:to-zinc-900',
            textAccent: 'text-amber-700 dark:text-amber-300',
            badgeAccent: 'bg-amber-500 text-zinc-950 font-black',
            avatarBg: 'bg-amber-500 text-zinc-950',
            borderAccent: 'border-amber-500/40 dark:border-amber-500/30 group-hover:border-amber-500'
          })),
          ...(selectedDramaForCast.supportingCast || []).map(c => ({
            ...c,
            tier: 'Full Supporting Cast' as const,
            tierKey: 'supporting' as const,
            bgAccent: 'from-blue-500/10 via-zinc-50 to-transparent dark:from-blue-950/30 dark:via-zinc-800/70 dark:to-zinc-900',
            textAccent: 'text-blue-700 dark:text-blue-300',
            badgeAccent: 'bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-300 border border-blue-300 dark:border-blue-700 font-bold',
            avatarBg: 'bg-blue-600 text-white',
            borderAccent: 'border-blue-300/50 dark:border-blue-700/40 group-hover:border-blue-500'
          })),
          ...(selectedDramaForCast.recurringCast || []).map(c => ({
            ...c,
            tier: 'Full Recurring Cast' as const,
            tierKey: 'recurring' as const,
            bgAccent: 'from-purple-500/10 via-zinc-50 to-transparent dark:from-purple-950/30 dark:via-zinc-800/70 dark:to-zinc-900',
            textAccent: 'text-purple-700 dark:text-purple-300',
            badgeAccent: 'bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-700 font-bold',
            avatarBg: 'bg-purple-600 text-white',
            borderAccent: 'border-purple-300/50 dark:border-purple-700/40 group-hover:border-purple-500'
          })),
          ...(selectedDramaForCast.guestCast || []).map(c => ({
            ...c,
            tier: 'Full Guest Cast' as const,
            tierKey: 'guest' as const,
            bgAccent: 'from-emerald-500/10 via-zinc-50 to-transparent dark:from-emerald-950/30 dark:via-zinc-800/70 dark:to-zinc-900',
            textAccent: 'text-emerald-700 dark:text-emerald-300',
            badgeAccent: 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 font-bold',
            avatarBg: 'bg-emerald-600 text-white',
            borderAccent: 'border-emerald-300/50 dark:border-emerald-700/40 group-hover:border-emerald-500'
          }))
        ];

        const filteredList = allList.filter(item => {
          if (castModalTab !== 'all' && item.tierKey !== castModalTab) return false;
          if (!castModalSearch) return true;
          const q = castModalSearch.toLowerCase();
          return (
            item.actor.toLowerCase().includes(q) ||
            item.character.toLowerCase().includes(q) ||
            item.tier.toLowerCase().includes(q) ||
            (item.notes && item.notes.toLowerCase().includes(q))
          );
        });

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
            <div
              className="fixed inset-0"
              onClick={() => setSelectedDramaForCast(null)}
            />

            <div className="relative z-10 w-full max-w-4xl max-h-[92vh] bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Header Banner with Cover Background */}
              <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-zinc-950 shrink-0">
                <img
                  src={selectedDramaForCast.coverPhoto}
                  alt={selectedDramaForCast.title}
                  className="w-full h-full object-cover opacity-35 filter blur-xs scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/70 to-transparent" />

                {/* Top Action Controls: Close Button & Copy Notice */}
                <div className="absolute top-3.5 right-3.5 flex items-center gap-2 z-20">
                  {castCopiedNotice && (
                    <span className="px-3 py-1 bg-emerald-500 text-zinc-950 font-bold text-xs rounded-full shadow-lg flex items-center gap-1.5 animate-in fade-in duration-200">
                      <CheckCircle2 size={14} />
                      <span>Cast Copied to Clipboard!</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyCastRoster(selectedDramaForCast)}
                    className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all cursor-pointer border border-white/20 shadow-md flex items-center gap-1"
                    title="Copy Full Cast Roster to Clipboard"
                  >
                    <Copy size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDramaForCast(null)}
                    className="p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-all cursor-pointer border border-white/20 shadow-md"
                    title="Close Full Cast Modal"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Header Details Overlay */}
                <div className="absolute bottom-4 left-4 right-4 flex items-end gap-4 z-10">
                  <img
                    src={selectedDramaForCast.coverPhoto}
                    alt={selectedDramaForCast.title}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-white/40 shadow-xl shrink-0"
                  />
                  <div className="min-w-0 space-y-1 text-white flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-md bg-amber-500 text-zinc-950 text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                        <Clapperboard size={11} />
                        <span>Full Drama Cast</span>
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-md text-white text-[10px] font-bold">
                        {selectedDramaForCast.time} • {selectedDramaForCast.week}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/80 backdrop-blur-md text-white text-[10px] font-bold font-mono">
                        {totalCount} Total Cast Members
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white truncate drop-shadow-md">
                      {selectedDramaForCast.title}
                    </h2>
                    <p className="text-xs text-zinc-200 line-clamp-1">
                      {selectedDramaForCast.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Modal Body & Cast Navigation Tabs */}
              <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 space-y-3 bg-zinc-50 dark:bg-zinc-900/60 shrink-0">
                {/* 4-Tier Interactive Stats Pill Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-zinc-800 dark:text-zinc-200 flex items-center gap-1 mr-1">
                      <Sparkles size={14} className="text-amber-500" />
                      <span>Full Cast Breakdown:</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setCastModalTab('cast')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all border cursor-pointer flex items-center gap-1 ${
                        castModalTab === 'cast'
                          ? 'bg-amber-500 text-zinc-950 border-amber-500 shadow-xs font-black'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/25'
                      }`}
                    >
                      <Star size={12} className={castModalTab === 'cast' ? 'fill-zinc-950' : 'text-amber-500 fill-amber-500'} />
                      <span>{castCount} Full Cast / Lead</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCastModalTab('supporting')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all border cursor-pointer flex items-center gap-1 ${
                        castModalTab === 'supporting'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs font-black'
                          : 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 hover:bg-blue-500/25'
                      }`}
                    >
                      <Users size={12} />
                      <span>{suppCount} Full Supporting Cast</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCastModalTab('recurring')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all border cursor-pointer flex items-center gap-1 ${
                        castModalTab === 'recurring'
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs font-black'
                          : 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 hover:bg-purple-500/25'
                      }`}
                    >
                      <Layers size={12} />
                      <span>{recCount} Full Recurring Cast</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCastModalTab('guest')}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl transition-all border cursor-pointer flex items-center gap-1 ${
                        castModalTab === 'guest'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs font-black'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25'
                      }`}
                    >
                      <UserPlus size={12} />
                      <span>{guestCount} Full Guest Cast</span>
                    </button>
                  </div>

                  {/* Top Right Action: Set Reminder */}
                  <button
                    onClick={() => toggleReminder({ id: selectedDramaForCast.id, title: selectedDramaForCast.title, time: selectedDramaForCast.time, startMinutes: parseTimeToMinutes(selectedDramaForCast.time) }, activeDay)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                      reminders[`${selectedDramaForCast.id}_${activeDay}`]
                        ? 'bg-amber-500 text-zinc-950 font-black shadow-md'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-indigo-600 hover:text-white'
                    }`}
                  >
                    <Bell size={13} />
                    <span>{reminders[`${selectedDramaForCast.id}_${activeDay}`] ? 'Reminder Set' : 'Set Show Reminder'}</span>
                  </button>
                </div>

                {/* Tab Selector, View Switcher & Live Search */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-1">
                  {/* 5 Filter Tabs */}
                  <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
                    {[
                      { id: 'all', label: 'All Cast (Full Roster)', count: totalCount, icon: Users },
                      { id: 'cast', label: 'Full Cast / Lead', count: castCount, icon: Star },
                      { id: 'supporting', label: 'Full Supporting Cast', count: suppCount, icon: Users },
                      { id: 'recurring', label: 'Full Recurring Cast', count: recCount, icon: Layers },
                      { id: 'guest', label: 'Full Guest Cast', count: guestCount, icon: UserPlus }
                    ].map((tab) => {
                      const isSelected = castModalTab === tab.id;
                      const TabIcon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCastModalTab(tab.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-sm'
                              : 'bg-white dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border border-zinc-200 dark:border-zinc-700'
                          }`}
                        >
                          <TabIcon size={13} className={isSelected ? 'text-amber-400 dark:text-amber-600' : 'text-zinc-400'} />
                          <span>{tab.label}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${isSelected ? 'bg-white/20 dark:bg-zinc-900/20 font-bold' : 'bg-zinc-100 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-300'}`}>
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* View Mode & Filter / Search */}
                  <div className="flex items-center gap-2">
                    {/* View Switcher: Grid vs Table */}
                    <div className="flex items-center bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCastModalViewMode('grid')}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          castModalViewMode === 'grid'
                            ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                        title="Grid Card View"
                      >
                        <LayoutGrid size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCastModalViewMode('table')}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          castModalViewMode === 'table'
                            ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 shadow-xs'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                        }`}
                        title="Table / Roster View"
                      >
                        <List size={14} />
                      </button>
                    </div>

                    {/* Filter / Search within Cast Modal */}
                    <div className="relative flex-1 sm:w-60">
                      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="text"
                        value={castModalSearch}
                        onChange={(e) => setCastModalSearch(e.target.value)}
                        placeholder="Search actor or character..."
                        className="w-full pl-8 pr-7 py-1.5 text-xs bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-zinc-900 dark:text-white"
                      />
                      {castModalSearch && (
                        <button
                          type="button"
                          onClick={() => setCastModalSearch('')}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-0.5 cursor-pointer"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Cast Members Content Area */}
              <div className="p-4 sm:p-6 overflow-y-auto max-h-[55vh] space-y-6">
                {/* Search Match Result Indicator */}
                {castModalSearch && (
                  <div className="text-xs text-zinc-600 dark:text-zinc-300 font-medium flex items-center justify-between pb-1">
                    <span>Showing {filteredList.length} of {totalCount} cast members matching "{castModalSearch}"</span>
                    <button
                      type="button"
                      onClick={() => setCastModalSearch('')}
                      className="text-amber-600 dark:text-amber-400 font-bold hover:underline cursor-pointer"
                    >
                      Clear search
                    </button>
                  </div>
                )}

                {/* Empty Search Result */}
                {filteredList.length === 0 && (
                  <div className="py-12 text-center space-y-2">
                    <Info size={32} className="mx-auto text-zinc-400" />
                    <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">No cast members found</h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      No results for "{castModalSearch}" in {castModalTab === 'all' ? 'All Cast' : `${castModalTab} Cast`}.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCastModalSearch('');
                        setCastModalTab('all');
                      }}
                      className="mt-2 px-3 py-1.5 text-xs bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 rounded-xl font-bold cursor-pointer transition-colors"
                    >
                      Reset Filter & Show All
                    </button>
                  </div>
                )}

                {/* TABLE / ROSTER VIEW */}
                {castModalViewMode === 'table' && filteredList.length > 0 && (
                  <div className="overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-bold border-b border-zinc-200 dark:border-zinc-700">
                          <th className="py-2.5 px-3">Role Category</th>
                          <th className="py-2.5 px-3">Actor / Performer</th>
                          <th className="py-2.5 px-3">Character / Role</th>
                          <th className="py-2.5 px-3">Character Arc & Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                        {filteredList.map((m, idx) => (
                          <tr key={`tbl-${idx}-${m.actor}`} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${m.badgeAccent}`}>
                                {m.tier}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-bold text-zinc-900 dark:text-white">
                              {m.actor}
                            </td>
                            <td className={`py-2.5 px-3 font-bold ${m.textAccent}`}>
                              {m.character}
                            </td>
                            <td className="py-2.5 px-3 text-zinc-600 dark:text-zinc-400">
                              {m.notes || '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* GRID VIEW: SECTIONS & CARDS */}
                {castModalViewMode === 'grid' && filteredList.length > 0 && (
                  <div className="space-y-6">
                    {/* SECTION 1: FULL CAST / LEAD */}
                    {(castModalTab === 'all' || castModalTab === 'cast') && selectedDramaForCast.cast && selectedDramaForCast.cast.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-amber-500/20 pb-2">
                          <h3 className="text-sm font-black text-amber-600 dark:text-amber-400 flex items-center gap-2">
                            <Star size={16} className="fill-amber-500 text-amber-500" />
                            <span>Full Cast / Lead (Central Protagonists & Main Leads)</span>
                          </h3>
                          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                            {selectedDramaForCast.cast.length} Full Cast / Lead {selectedDramaForCast.cast.length === 1 ? 'Star' : 'Stars'}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedDramaForCast.cast
                            .filter((c) =>
                              !castModalSearch ||
                              `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(castModalSearch.toLowerCase())
                            )
                            .map((member, idx) => (
                              <div
                                key={`main-${idx}-${member.actor}`}
                                className="p-3.5 bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent dark:from-amber-950/40 dark:via-zinc-800/80 dark:to-zinc-900 rounded-2xl border border-amber-500/35 dark:border-amber-500/20 flex items-start gap-3.5 shadow-xs group hover:border-amber-500 transition-all"
                              >
                                <div className="w-11 h-11 rounded-2xl bg-amber-500 text-zinc-950 font-black text-sm flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
                                  {member.actor.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                                      {member.actor}
                                    </h4>
                                    <span className="text-[9px] px-2 py-0.5 bg-amber-500 text-zinc-950 rounded-full font-black uppercase tracking-wider shrink-0">
                                      Full Cast / Lead
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-amber-700 dark:text-amber-300">
                                    as {member.character}
                                  </div>
                                  {member.notes && (
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                      {member.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* SECTION 2: FULL SUPPORTING CAST */}
                    {(castModalTab === 'all' || castModalTab === 'supporting') && selectedDramaForCast.supportingCast && selectedDramaForCast.supportingCast.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-blue-500/20 pb-2">
                          <h3 className="text-sm font-black text-blue-600 dark:text-blue-400 flex items-center gap-2">
                            <Users size={16} className="text-blue-500" />
                            <span>Full Supporting Cast</span>
                          </h3>
                          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                            {selectedDramaForCast.supportingCast.length} Full Supporting Cast Members
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedDramaForCast.supportingCast
                            .filter((c) =>
                              !castModalSearch ||
                              `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(castModalSearch.toLowerCase())
                            )
                            .map((member, idx) => (
                              <div
                                key={`supp-${idx}-${member.actor}`}
                                className="p-3.5 bg-zinc-50 dark:bg-zinc-800/70 rounded-2xl border border-blue-300/40 dark:border-blue-700/30 flex items-start gap-3.5 shadow-xs group hover:border-blue-500 transition-all"
                              >
                                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-md shadow-blue-600/20">
                                  {member.actor.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                      {member.actor}
                                    </h4>
                                    <span className="text-[9px] px-2 py-0.5 bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 rounded-full font-bold shrink-0 border border-blue-300 dark:border-blue-700">
                                      Full Supporting
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-blue-700 dark:text-blue-300">
                                    as {member.character}
                                  </div>
                                  {member.notes && (
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                      {member.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* SECTION 3: FULL RECURRING CAST */}
                    {(castModalTab === 'all' || castModalTab === 'recurring') && selectedDramaForCast.recurringCast && selectedDramaForCast.recurringCast.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
                          <h3 className="text-sm font-black text-purple-600 dark:text-purple-400 flex items-center gap-2">
                            <Layers size={16} className="text-purple-500" />
                            <span>Full Recurring Cast</span>
                          </h3>
                          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                            {selectedDramaForCast.recurringCast.length} Full Recurring Cast Members
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedDramaForCast.recurringCast
                            .filter((c) =>
                              !castModalSearch ||
                              `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(castModalSearch.toLowerCase())
                            )
                            .map((member, idx) => (
                              <div
                                key={`rec-${idx}-${member.actor}`}
                                className="p-3.5 bg-zinc-50 dark:bg-zinc-800/70 rounded-2xl border border-purple-300/40 dark:border-purple-700/30 flex items-start gap-3.5 shadow-xs group hover:border-purple-500 transition-all"
                              >
                                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-md shadow-purple-600/20">
                                  {member.actor.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white truncate group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                                      {member.actor}
                                    </h4>
                                    <span className="text-[9px] px-2 py-0.5 bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300 rounded-full font-bold shrink-0 border border-purple-300 dark:border-purple-700">
                                      Full Recurring
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-purple-700 dark:text-purple-300">
                                    as {member.character}
                                  </div>
                                  {member.notes && (
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                      {member.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* SECTION 4: FULL GUEST CAST */}
                    {(castModalTab === 'all' || castModalTab === 'guest') && selectedDramaForCast.guestCast && selectedDramaForCast.guestCast.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-emerald-500/20 pb-2">
                          <h3 className="text-sm font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                            <UserPlus size={16} className="text-emerald-500" />
                            <span>Full Guest Cast (Special Guest Stars & Cameos)</span>
                          </h3>
                          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                            {selectedDramaForCast.guestCast.length} Full Guest Cast Stars
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedDramaForCast.guestCast
                            .filter((c) =>
                              !castModalSearch ||
                              `${c.actor} ${c.character} ${c.notes || ''}`.toLowerCase().includes(castModalSearch.toLowerCase())
                            )
                            .map((member, idx) => (
                              <div
                                key={`guest-${idx}-${member.actor}`}
                                className="p-3.5 bg-zinc-50 dark:bg-zinc-800/70 rounded-2xl border border-emerald-300/40 dark:border-emerald-700/30 flex items-start gap-3.5 shadow-xs group hover:border-emerald-500 transition-all"
                              >
                                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
                                  {member.actor.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                                </div>
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <h4 className="text-sm font-bold text-zinc-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                      {member.actor}
                                    </h4>
                                    <span className="text-[9px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300 rounded-full font-bold shrink-0 border border-emerald-300 dark:border-emerald-700">
                                      Full Guest
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                                    as {member.character}
                                  </div>
                                  {member.notes && (
                                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2">
                                      {member.notes}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-zinc-100 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 shrink-0">
                <div className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                  <Radio size={14} className="text-emerald-500 animate-pulse" />
                  <span>Airs {selectedDramaForCast.time} on {selectedDramaForCast.week}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyCastRoster(selectedDramaForCast)}
                    className="px-3 py-2 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Copy size={13} />
                    <span>Copy Full Cast List</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDramaForCast(null)}
                    className="px-5 py-2 bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 font-bold text-xs rounded-xl hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                  >
                    Close Full Cast
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TVScheduleView;
