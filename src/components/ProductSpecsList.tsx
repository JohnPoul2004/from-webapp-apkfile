import React from 'react';
import {
  Cpu,
  Layers,
  Server,
  HardDrive,
  CreditCard,
  Wifi,
  Maximize2,
  BatteryCharging,
  Camera,
  Video,
  Monitor,
  Smartphone,
  Laptop,
  Tablet,
  CheckCircle2,
  Sparkles,
  FileText
} from 'lucide-react';

export type DeviceCategory = 'mobile' | 'laptop' | 'tablet' | null;

export interface ProductSpecItem {
  id: string;
  name: string;
  value: string;
  icon: React.ReactNode;
  bgColor: string;
  fromDescription: boolean;
}

export interface ProductSpecsData {
  processor: { value: string; fromDescription: boolean };
  dmmOs: { value: string; fromDescription: boolean };
  ram: { value: string; fromDescription: boolean };
  storage: { value: string; fromDescription: boolean };
  simCard: { value: string; fromDescription: boolean };
  network: { value: string; fromDescription: boolean };
  widthAndHeight: { value: string; fromDescription: boolean };
  battery: { value: string; fromDescription: boolean };
  camera: { value: string; fromDescription: boolean };
  videoResolution: { value: string; fromDescription: boolean };
  display: { value: string; fromDescription: boolean };
  totalFromDescription: number;
}

/**
 * Detects whether a product belongs to Mobile/Phone, Laptop, or Tablet categories.
 * Returns 'mobile', 'laptop', 'tablet', or null for non-device products.
 */
export function detectDeviceCategory(product: any): DeviceCategory {
  if (!product) return null;

  const combined = [
    product.title || '',
    product.tag || '',
    Array.isArray(product.tags) ? product.tags.join(' ') : '',
    product.category || '',
    product.deviceType || '',
    product.description || ''
  ]
    .join(' ')
    .toLowerCase();

  // 1. Laptop Detection
  if (
    /\b(laptop|macbook|notebook|ultrabook|thinkpad|chromebook|zenbook|gaming laptop|surface laptop|laptop computer)\b/i.test(
      combined
    )
  ) {
    return 'laptop';
  }

  // 2. Tablet Detection
  if (
    /\b(tablet|ipad|galaxy tab|surface pro|android tablet|drawing tablet|graphic tablet|slate)\b/i.test(
      combined
    ) ||
    /\btab\s+[a-z0-9]+/i.test(combined)
  ) {
    return 'tablet';
  }

  // 3. Mobile / Phone Detection
  if (
    /\b(phone|smartphone|mobile|cellphone|iphone|galaxy\s+s\d+|galaxy\s+z|pixel\s+\d+|android phone|handset|mobile phone|cellular)\b/i.test(
      combined
    ) ||
    /\b(xiaomi|oppo|vivo|realme|oneplus|infinix|tecno)\s+(phone|mobile|pro|ultra|5g)\b/i.test(
      combined
    )
  ) {
    return 'mobile';
  }

  return null;
}

/**
 * Robust case-preserving extraction for a technical specification line from text.
 * Handles bullets (-|*|•), colons, hyphens, equals signs, decimals, commas, and unit suffixes.
 */
export function extractSpecFromText(rawText: string, specKeys: string[]): string | null {
  if (!rawText || typeof rawText !== 'string') return null;

  for (const key of specKeys) {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match line or phrase beginning with optional bullet/separator and key, followed by separator, then value
    const pattern = new RegExp(
      `(?:^|[\\n\\r•*\\-–|;])\\s*(?:[-*•–]\\s*)?${escapedKey}\\s*[:=–\\-]([^\n\r;]+)`,
      'i'
    );
    const match = rawText.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1]
        .trim()
        .replace(/^[-*•–:=]\s*/, '')
        .replace(/[,;]$/, '')
        .trim();
      if (cleaned.length > 0) {
        return cleaned;
      }
    }
  }
  return null;
}

/**
 * Returns a ready-to-use template of specifications formatted for the product description.
 */
export function getSpecsTemplate(category: DeviceCategory): string {
  if (category === 'laptop') {
    return `Processor: DMM M-Series Pro 12-Core Silicon (Up to 4.2 GHz)
DMM Os: DMM OS Desktop Pro 2026 Edition
RAM: 16GB LPDDR5X High-Speed Unified RAM
Storage: 512GB PCIe Gen4 NVMe Ultra-Fast SSD
SIM Card: Integrated eSIM Cellular Slot (Optional 5G Data)
Network: Wi-Fi 7 Tri-Band (802.11be), Bluetooth 5.4, Gigabit LAN
Width and Height: 312.6 mm (W) × 221.2 mm (H) × 15.5 mm (Thickness)
Battery: 75Wh Lithium-Polymer (Up to 18 hrs, 100W USB-C Fast Charge)
Camera: 1080p FHD Studio HDR WebCam with Spatial Audio Mic
Video Resolution: 4K UHD @ 60fps External Display & 1080p 60fps Recording
Display: 15.6" Liquid Retina QHD+ (2560 × 1600), 165Hz IPS Anti-Glare`;
  }

  if (category === 'tablet') {
    return `Processor: DMM Octa-Core Bionic Tab Processor (3.2 GHz)
DMM Os: DMM OS Tablet Touch v5.0 with Split-Screen AI
RAM: 8GB LPDDR5 High-Speed RAM
Storage: 256GB High-Speed Flash Storage (Expandable MicroSD up to 1TB)
SIM Card: Nano-SIM + eSIM 5G Cellular Connectivity
Network: 5G Sub-6GHz, Wi-Fi 6E (802.11ax), Bluetooth 5.3, GPS
Width and Height: 247.6 mm (H) × 178.5 mm (W) × 6.1 mm (Ultra-Thin)
Battery: 8,800 mAh Long-Life Battery (45W Fast Charging)
Camera: 13MP Ultra Clear Rear Camera + 12MP Ultra-Wide Front with Center Stage
Video Resolution: 4K UHD @ 30fps Video Recording & 1080p HD Video Calls
Display: 11.0" Ultra Retina OLED (2388 × 1668), 120Hz ProMotion Multi-Touch`;
  }

  // mobile / phone default template
  return `Processor: DMM Octa-Core 3.4GHz Ultra Bionic 5G Chipset
DMM Os: DMM OS Mobile 16 (Pro Edition)
RAM: 12GB LPDDR5X Ultra-Fast RAM
Storage: 256GB UFS 4.0 High-Speed Internal Storage
SIM Card: Dual Nano-SIM + Dual eSIM 5G Standby
Network: 5G Ultra-Wideband, Wi-Fi 7, Bluetooth 5.4, NFC, Dual-Band GPS
Width and Height: 147.6 mm (Height) × 71.6 mm (Width) × 7.8 mm (Depth)
Battery: 5,000 mAh All-Day Battery (67W Super Fast Charging)
Camera: 50MP OIS Main + 12MP Ultra-Wide + 12MP Front AI Selfie Camera
Video Resolution: 4K UHD @ 60fps Video Recording & 1080p Slo-Mo @ 240fps
Display: 6.7" Dynamic AMOLED 2X Display (120Hz Adaptive Refresh Rate)`;
}

/**
 * Generates or extracts the 11 technical specifications tailored to the device category.
 * Dynamically prioritizes whatever the user entered in the description!
 */
export function getProductSpecs(
  product: any,
  category: DeviceCategory,
  overrideDesc?: string
): ProductSpecsData | null {
  if (!category) return null;

  const customSpecs = product?.specs || product?.productSpecs || {};
  const activeDescription = typeof overrideDesc === 'string' ? overrideDesc : product?.description || '';

  // Helper to extract a spec value from description
  const resolveSpec = (
    keys: string[],
    customKey: string,
    defaultFallback: string
  ): { value: string; fromDescription: boolean } => {
    // 1. First priority: What the user entered in the description
    const fromDesc = extractSpecFromText(activeDescription, keys);
    if (fromDesc) {
      return { value: fromDesc, fromDescription: true };
    }

    // 2. Second priority: Custom specs property if saved on the product
    if (customSpecs[customKey] && typeof customSpecs[customKey] === 'string' && customSpecs[customKey].trim()) {
      return { value: customSpecs[customKey].trim(), fromDescription: false };
    }

    // 3. Third priority: Form-factor tailored default
    return { value: defaultFallback, fromDescription: false };
  };

  let defaults: Record<string, string>;

  if (category === 'laptop') {
    defaults = {
      processor: 'DMM M-Series Pro 12-Core Silicon (Up to 4.2 GHz)',
      dmmOs: 'DMM OS Desktop Pro 2026 Edition',
      ram: '16GB LPDDR5X High-Speed Unified RAM',
      storage: '512GB PCIe Gen4 NVMe Ultra-Fast SSD',
      simCard: 'Integrated eSIM Cellular Slot (Optional 5G Data)',
      network: 'Wi-Fi 7 Tri-Band (802.11be), Bluetooth 5.4, Gigabit LAN',
      widthAndHeight: '312.6 mm (W) × 221.2 mm (H) × 15.5 mm (Thickness)',
      battery: '75Wh Lithium-Polymer (Up to 18 hrs, 100W USB-C Fast Charge)',
      camera: '1080p FHD Studio HDR WebCam with Spatial Audio Mic',
      videoResolution: '4K UHD @ 60fps External Display & 1080p 60fps Recording',
      display: '15.6" Liquid Retina QHD+ (2560 × 1600), 165Hz IPS Anti-Glare'
    };
  } else if (category === 'tablet') {
    defaults = {
      processor: 'DMM Octa-Core Bionic Tab Processor (3.2 GHz)',
      dmmOs: 'DMM OS Tablet Touch v5.0 with Split-Screen AI',
      ram: '8GB LPDDR5 High-Speed RAM',
      storage: '256GB High-Speed Flash Storage (Expandable MicroSD up to 1TB)',
      simCard: 'Nano-SIM + eSIM 5G Cellular Connectivity',
      network: '5G Sub-6GHz, Wi-Fi 6E (802.11ax), Bluetooth 5.3, GPS',
      widthAndHeight: '247.6 mm (H) × 178.5 mm (W) × 6.1 mm (Ultra-Thin)',
      battery: '8,800 mAh Long-Life Battery (45W Fast Charging)',
      camera: '13MP Ultra Clear Rear Camera + 12MP Ultra-Wide Front with Center Stage',
      videoResolution: '4K UHD @ 30fps Video Recording & 1080p HD Video Calls',
      display: '11.0" Ultra Retina OLED (2388 × 1668), 120Hz ProMotion Multi-Touch'
    };
  } else {
    // mobile / phone
    defaults = {
      processor: 'DMM Octa-Core 3.4GHz Ultra Bionic 5G Chipset',
      dmmOs: 'DMM OS Mobile 16 (Pro Edition)',
      ram: '12GB LPDDR5X Ultra-Fast RAM',
      storage: '256GB UFS 4.0 High-Speed Internal Storage',
      simCard: 'Dual Nano-SIM + Dual eSIM 5G Standby',
      network: '5G Ultra-Wideband, Wi-Fi 7, Bluetooth 5.4, NFC, Dual-Band GPS',
      widthAndHeight: '147.6 mm (Height) × 71.6 mm (Width) × 7.8 mm (Depth)',
      battery: '5,000 mAh All-Day Battery (67W Super Fast Charging)',
      camera: '50MP OIS Main + 12MP Ultra-Wide + 12MP Front AI Selfie Camera',
      videoResolution: '4K UHD @ 60fps Video Recording & 1080p Slo-Mo @ 240fps',
      display: '6.7" Dynamic AMOLED 2X Display (120Hz Adaptive Refresh Rate)'
    };
  }

  const processor = resolveSpec(['processor', 'cpu', 'chip', 'chipset'], 'processor', defaults.processor);
  const dmmOs = resolveSpec(['dmm os', 'dmm-os', 'operating system', 'os'], 'dmmOs', defaults.dmmOs);
  const ram = resolveSpec(['ram', 'memory', 'unified memory'], 'ram', defaults.ram);
  const storage = resolveSpec(['storage', 'internal storage', 'ssd', 'rom', 'hard drive', 'flash storage'], 'storage', defaults.storage);
  const simCard = resolveSpec(['sim card', 'sim-card', 'sims', 'sim'], 'simCard', defaults.simCard);
  const network = resolveSpec(['network', 'connectivity', 'wireless', 'wifi', 'wi-fi', 'cellular'], 'network', defaults.network);
  const widthAndHeight = resolveSpec(['width and height', 'width & height', 'dimensions', 'dimension', 'size', 'measurements'], 'widthAndHeight', defaults.widthAndHeight);
  const battery = resolveSpec(['battery', 'battery capacity', 'battery life'], 'battery', defaults.battery);
  const camera = resolveSpec(['camera', 'cameras', 'webcam', 'rear camera', 'front camera', 'main camera'], 'camera', defaults.camera);
  const videoResolution = resolveSpec(['video resolution', 'video recording', 'video quality', 'video'], 'videoResolution', defaults.videoResolution);
  const display = resolveSpec(['display', 'screen', 'screen size', 'monitor', 'panel'], 'display', defaults.display);

  const allItems = [
    processor,
    dmmOs,
    ram,
    storage,
    simCard,
    network,
    widthAndHeight,
    battery,
    camera,
    videoResolution,
    display
  ];
  const totalFromDescription = allItems.filter((i) => i.fromDescription).length;

  return {
    processor,
    dmmOs,
    ram,
    storage,
    simCard,
    network,
    widthAndHeight,
    battery,
    camera,
    videoResolution,
    display,
    totalFromDescription
  };
}

interface ProductSpecsListProps {
  product: any;
  liveDescription?: string;
  className?: string;
  uid?: string | null;
  onSpecsUpdated?: (updatedSpecs: any) => void;
  allowEdit?: boolean;
}

export const ProductSpecsList: React.FC<ProductSpecsListProps> = ({
  product,
  liveDescription,
  className = '',
  uid,
  onSpecsUpdated,
  allowEdit = true
}) => {
  const category = detectDeviceCategory({
    ...product,
    description: typeof liveDescription === 'string' ? liveDescription : product?.description
  });

  // Requirement: Mobile or Phone, Laptop and Tablet Products Only
  if (!category) {
    return null;
  }

  const specs = getProductSpecs(product, category, liveDescription);
  if (!specs) return null;

  const categoryLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
    mobile: {
      label: 'Mobile / Phone Specs',
      icon: <Smartphone size={16} className="text-indigo-500" />,
      color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
    },
    laptop: {
      label: 'Laptop Specs',
      icon: <Laptop size={16} className="text-amber-500" />,
      color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    },
    tablet: {
      label: 'Tablet Specs',
      icon: <Tablet size={16} className="text-emerald-500" />,
      color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    }
  };

  const currentCat = categoryLabels[category];

  // The 11 required specs with their matching icons and live extracted values
  const specItems: ProductSpecItem[] = [
    {
      id: 'processor',
      name: 'Processor',
      value: specs.processor.value,
      fromDescription: specs.processor.fromDescription,
      icon: <Cpu size={16} className="text-indigo-600 dark:text-indigo-400" />,
      bgColor: 'bg-indigo-50 dark:bg-indigo-950/50'
    },
    {
      id: 'dmm-os',
      name: 'DMM Os',
      value: specs.dmmOs.value,
      fromDescription: specs.dmmOs.fromDescription,
      icon: <Layers size={16} className="text-amber-600 dark:text-amber-400" />,
      bgColor: 'bg-amber-50 dark:bg-amber-950/50'
    },
    {
      id: 'ram',
      name: 'RAM',
      value: specs.ram.value,
      fromDescription: specs.ram.fromDescription,
      icon: <Server size={16} className="text-blue-600 dark:text-blue-400" />,
      bgColor: 'bg-blue-50 dark:bg-blue-950/50'
    },
    {
      id: 'storage',
      name: 'Storage',
      value: specs.storage.value,
      fromDescription: specs.storage.fromDescription,
      icon: <HardDrive size={16} className="text-emerald-600 dark:text-emerald-400" />,
      bgColor: 'bg-emerald-50 dark:bg-emerald-950/50'
    },
    {
      id: 'sim-card',
      name: 'SIM Card',
      value: specs.simCard.value,
      fromDescription: specs.simCard.fromDescription,
      icon: <CreditCard size={16} className="text-purple-600 dark:text-purple-400" />,
      bgColor: 'bg-purple-50 dark:bg-purple-950/50'
    },
    {
      id: 'network',
      name: 'Network',
      value: specs.network.value,
      fromDescription: specs.network.fromDescription,
      icon: <Wifi size={16} className="text-cyan-600 dark:text-cyan-400" />,
      bgColor: 'bg-cyan-50 dark:bg-cyan-950/50'
    },
    {
      id: 'width-and-height',
      name: 'Width and Height',
      value: specs.widthAndHeight.value,
      fromDescription: specs.widthAndHeight.fromDescription,
      icon: <Maximize2 size={16} className="text-teal-600 dark:text-teal-400" />,
      bgColor: 'bg-teal-50 dark:bg-teal-950/50'
    },
    {
      id: 'battery',
      name: 'Battery',
      value: specs.battery.value,
      fromDescription: specs.battery.fromDescription,
      icon: <BatteryCharging size={16} className="text-green-600 dark:text-green-400" />,
      bgColor: 'bg-green-50 dark:bg-green-950/50'
    },
    {
      id: 'camera',
      name: 'Camera',
      value: specs.camera.value,
      fromDescription: specs.camera.fromDescription,
      icon: <Camera size={16} className="text-rose-600 dark:text-rose-400" />,
      bgColor: 'bg-rose-50 dark:bg-rose-950/50'
    },
    {
      id: 'video-resolution',
      name: 'Video Resolution',
      value: specs.videoResolution.value,
      fromDescription: specs.videoResolution.fromDescription,
      icon: <Video size={16} className="text-orange-600 dark:text-orange-400" />,
      bgColor: 'bg-orange-50 dark:bg-orange-950/50'
    },
    {
      id: 'display',
      name: 'Display',
      value: specs.display.value,
      fromDescription: specs.display.fromDescription,
      icon: <Monitor size={16} className="text-fuchsia-600 dark:text-fuchsia-400" />,
      bgColor: 'bg-fuchsia-50 dark:bg-fuchsia-950/50'
    }
  ];

  return (
    <div
      id="product-specs-section"
      className={`rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-4 sm:p-5 shadow-sm space-y-3.5 ${className}`}
    >
      {/* Specs Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-amber-500 text-white flex items-center justify-center shadow-xs">
            <Sparkles size={16} />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-zinc-900 dark:text-zinc-50 uppercase tracking-wide">
              Technical Specifications
            </h4>
            <p className="text-[11px] text-zinc-400">
              Hardware, DMM Os, display &amp; connectivity details
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-2xs ${currentCat.color}`}
          >
            {currentCat.icon}
            <span>{currentCat.label}</span>
          </span>

          {specs.totalFromDescription > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              <FileText size={11} className="text-emerald-600" />
              <span>Synced with Description ({specs.totalFromDescription}/11)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              <CheckCircle2 size={11} />
              <span>DMM Os Verified</span>
            </span>
          )}
        </div>
      </div>

      {/* Sync Banner Info */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 text-[11px] text-zinc-600 dark:text-zinc-300">
        <div className="flex items-center gap-1.5">
          <Sparkles size={13} className="text-indigo-500 shrink-0" />
          <span>
            {specs.totalFromDescription > 0 ? (
              <span>
                <strong>{specs.totalFromDescription} specification(s)</strong> updated directly from your entered description!
              </span>
            ) : (
              <span>
                Enter specs in description (e.g. <code>RAM: 16GB</code>, <code>Storage: 512GB</code>) to customize these values anytime.
              </span>
            )}
          </span>
        </div>
      </div>

      {/* 11 Specs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {specItems.map((spec) => (
          <div
            key={spec.id}
            id={`spec-item-${spec.id}`}
            className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-all border ${
              spec.fromDescription
                ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/60 ring-1 ring-emerald-500/20'
                : 'bg-zinc-50/80 dark:bg-zinc-800/50 border-zinc-100 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-xl ${spec.bgColor} flex items-center justify-center shrink-0 shadow-2xs border border-black/5 dark:border-white/5 mt-0.5`}
            >
              {spec.icon}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 block leading-tight">
                  {spec.name}
                </span>
                {spec.fromDescription && (
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                    From Description
                  </span>
                )}
              </div>
              <p className="text-xs font-bold text-zinc-900 dark:text-white leading-snug mt-0.5 break-words">
                {spec.value || 'Standard specification supported'}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
