package com.dmmnetwork.mediastudio.model

enum class DashboardSection(
    val title: String,
    val group: SectionGroup,
    val supportsContentTabs: Boolean = false
) {
    Home("Home", SectionGroup.Main),
    Pages("Pages", SectionGroup.Main),
    Events("Events", SectionGroup.Main),
    TVSchedule("TV Schedule", SectionGroup.Main),
    Entertainment("Entertainment", SectionGroup.ContentCategories, true),
    News("News", SectionGroup.ContentCategories, true),
    Coding("Coding", SectionGroup.ContentCategories, true),
    Tech("Tech", SectionGroup.ContentCategories, true),
    Food("Food", SectionGroup.ContentCategories, true),
    Music("Music", SectionGroup.ContentCategories, true),
    GameCategory("Game", SectionGroup.ContentCategories, true),
    Travel("Travel", SectionGroup.ContentCategories, true),
    Fitness("Fitness", SectionGroup.ContentCategories, true),
    Livestream("Livestream", SectionGroup.ContentCategories, true),
    Tags("Tags", SectionGroup.ContentCategories),
    Weather("Weather", SectionGroup.UtilitiesAndTools),
    CatchNow("Catch Now", SectionGroup.UtilitiesAndTools),
    Gemini("Gemini AI", SectionGroup.UtilitiesAndTools),
    GenerateImage("Generate AI Image", SectionGroup.UtilitiesAndTools),
    Games("Arcade Games", SectionGroup.UtilitiesAndTools),
    Timer("Timer & Stopwatch", SectionGroup.UtilitiesAndTools),
    SoloParent("Solo Parent", SectionGroup.UtilitiesAndTools),
    Quota("Quota & Limits", SectionGroup.Account),
    Upgrade("Upgrade Plan", SectionGroup.Account),
    ActivityLog("Activity Log", SectionGroup.Account),
    Settings("Settings", SectionGroup.Account),
    Help("Help Center", SectionGroup.InfoAndLegal),
    About("About Us", SectionGroup.InfoAndLegal),
    CommunityStandards("Community Standards", SectionGroup.InfoAndLegal),
    Terms("Terms of Service", SectionGroup.InfoAndLegal),
    Privacy("Privacy Policy", SectionGroup.InfoAndLegal)
}

enum class SectionGroup(val label: String) {
    Main("Main"),
    ContentCategories("Content Categories"),
    UtilitiesAndTools("Utilities & Tools"),
    Account("Account & Studio"),
    InfoAndLegal("Info & Legal")
}

enum class SubTab(val label: String) {
    Videos("Videos"),
    ShowbizNews("Showbiz News"),
    Photos("Photos"),
    Polls("Polls"),
    Quiz("Quiz"),
    Shorts("Shorts"),
    Products("Products"),
    NewsRtmp("News RTMP")
}

enum class ThemeMode(val label: String) {
    Light("Light"),
    Dark("Dark"),
    System("System")
}

enum class ThemeColorAccent(val label: String, val hexColor: Long) {
    None("Default Indigo", 0xFF2563EB),
    Blue("Ocean Blue", 0xFF0284C7),
    Yellow("Studio Amber", 0xFFD97706),
    Green("Emerald", 0xFF059669),
    Red("Crimson", 0xFFDC2626),
    Purple("Royal Purple", 0xFF7C3AED),
    Pink("Rose Pink", 0xFFDB2777),
    Orange("Vibrant Orange", 0xFFEA580C)
}

enum class AppLanguage(val code: String, val label: String) {
    English("en", "English"),
    Filipino("fil", "Filipino / Tagalog"),
    Spanish("es", "Español"),
    Japanese("ja", "日本語"),
    Korean("ko", "한국어"),
    Chinese("zh", "中文")
}

enum class ContentViewMode { Card, Grid, List }
enum class ContentSortBy(val label: String) {
    Newest("Newest"),
    Oldest("Oldest"),
    TitleAZ("Title (A-Z)"),
    PriceHigh("Price High-Low"),
    PriceLow("Price Low-High")
}

enum class QuotaTierName {
    Free,
    Bronze,
    Silver,
    Ruby,
    Gold,
    Diamond,
    Platinum,
    Sapphire,
    Emerald,
    Amethyst,
    Pearl,
    Obsidian,
    Titanium
}

enum class BillingCycle(val label: String, val suffix: String) {
    Weekly("Weekly", "/wk"),
    Monthly("Monthly", "/mo"),
    Yearly("Yearly", "/yr"),
    Lifetime("Lifetime", " once")
}

enum class PlanCategory(val label: String) {
    Starter("Starter"),
    Creator("Creator"),
    Studio("Studio"),
    Enterprise("Enterprise")
}

data class QuotaLimits(
    val videos: Int,
    val news: Int,
    val photos: Int,
    val polls: Int,
    val quiz: Int,
    val shorts: Int,
    val products: Int,
    val shopping: Int,
    val pages: Int,
    val events: Int,
    val tags: Int
)

data class QuotaTierConfig(
    val name: QuotaTierName,
    val tagline: String,
    val accentHex: Long,
    val totalStorageBytes: Long,
    val totalStorageLabel: String,
    val totalItemsLimit: Int,
    val limits: QuotaLimits,
    val priceWeekly: String,
    val priceMonthly: String,
    val priceAnnual: String,
    val priceYearly: String,
    val priceLifetime: String,
    val description: String,
    val isPopular: Boolean = false
)

data class BillingCycleState(
    val cycleId: String,
    val cycleStartAt: Long,
    val nextResetAt: Long,
    val lastResetAt: Long?,
    val timeZoneId: String,
    val anchorDay: Int,
    val baselineCounts: Map<String, Int> = emptyMap(),
    val baselineSizes: Map<String, Long> = emptyMap()
)

data class QuotaResetHistoryEntry(
    val id: String,
    val resetAt: Long,
    val cycleId: String,
    val tierName: String,
    val previousUsed: Int,
    val note: String
)

data class OtherPhotoItem(
    val id: String,
    val url: String,
    val title: String,
    val description: String
)

data class PollOption(
    val id: String,
    val text: String,
    val votes: Int = 0
)

data class PollData(
    val question: String,
    val options: List<PollOption>,
    val votedOptionId: String? = null
)

data class QuizQuestion(
    val id: String,
    val prompt: String,
    val choices: List<String>,
    val correctIndex: Int
)

data class QuizData(
    val questions: List<QuizQuestion>,
    val passingPercent: Int = 60,
    val lastScore: Int? = null
)

data class ProductData(
    val price: Double,
    val originalPrice: Double? = null,
    val stock: Int = 25,
    val currency: String = "₱",
    val sku: String = ""
)

data class CommentItem(
    val id: String,
    val authorName: String,
    val text: String,
    val createdAt: Long
)

data class ContentItem(
    val id: String,
    val section: DashboardSection,
    val subTab: SubTab,
    val title: String,
    val description: String,
    val mediaUrl: String = "",
    val coverPhoto: String = "",
    val status: String = "Published", // Published | Draft
    val visibility: String = "Public", // Public | Private
    val tags: List<String> = emptyList(),
    val pageId: String? = null,
    val eventId: String? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
    val deletedAt: Long? = null,
    val isArchived: Boolean = false,
    val authorName: String = "DMM Studio",
    val views: Int = 0,
    val likes: Int = 0,
    val isLiked: Boolean = false,
    val extraPhotos: List<OtherPhotoItem> = emptyList(),
    val pollData: PollData? = null,
    val quizData: QuizData? = null,
    val productData: ProductData? = null,
    val comments: List<CommentItem> = emptyList()
)

data class PageItem(
    val id: String,
    val name: String,
    val handle: String,
    val category: String,
    val description: String,
    val coverPhoto: String = "",
    val visibility: String = "Public",
    val followers: Int = 0,
    val isFollowing: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

data class EventItem(
    val id: String,
    val title: String,
    val date: String,
    val time: String,
    val location: String,
    val category: String,
    val description: String,
    val coverPhoto: String = "",
    val visibility: String = "Public",
    val attendees: Int = 0,
    val isGoing: Boolean = false,
    val isReminded: Boolean = false,
    val createdAt: Long = System.currentTimeMillis()
)

data class TVCastMember(
    val actor: String,
    val character: String,
    val roleType: String = "Lead",
    val notes: String = ""
)

enum class ParentalRating { G, PG, SPG }

data class TVProgram(
    val id: String,
    val title: String,
    val time: String,
    val week: String,
    val hostOrStar: String,
    val description: String,
    val category: String,
    val channel: String,
    val days: List<String>,
    val rating: ParentalRating = ParentalRating.G,
    val cast: List<TVCastMember> = emptyList(),
    val supportingCast: List<TVCastMember> = emptyList(),
    val isCustom: Boolean = false,
    val isReminded: Boolean = false
)

enum class ProgramTimingState { LIVE, NEXT, FINISHED, SCHEDULED }

data class TVProgramTimingInfo(
    val state: ProgramTimingState,
    val label: String,
    val detail: String,
    val progressFraction: Float = 0f
)

data class RtmpEndpoint(
    val id: String,
    val label: String,
    val value: String,
    val hasAnotherWidgetBadge: Boolean = false,
    val isPrimaryUrl: Boolean = false,
    val copiedMessage: String
)

data class CartItem(
    val id: String,
    val title: String,
    val price: Double,
    val image: String,
    val quantity: Int = 1,
    val currency: String = "₱"
)

enum class OrderStatus(val stepIndex: Int, val label: String) {
    Pending(0, "Order Placed"),
    Processing(1, "Processing"),
    InTransit(2, "In Transit"),
    Delivered(3, "Delivered")
}

data class OrderItem(
    val id: String,
    val trackingNumber: String,
    val items: List<CartItem>,
    val subtotal: Double,
    val tax: Double,
    val total: Double,
    val status: OrderStatus,
    val shippingAddress: String,
    val paymentLabel: String,
    val createdAt: Long
)

data class CatchNowTranslation(
    val id: String,
    val language: String,
    val title: String,
    val description: String
)

data class CatchNowOption(
    val id: String,
    val optionNumber: Int,
    val title: String,
    val description: String,
    val translations: List<CatchNowTranslation> = emptyList()
)

data class CatchNowItem(
    val id: String,
    val title: String,
    val story: String,
    val date: String,
    val time: String,
    val category: String,
    val coverPhoto: String = "",
    val options: List<CatchNowOption> = emptyList(),
    val likes: Int = 0,
    val isLiked: Boolean = false,
    val isReminded: Boolean = false,
    val authorName: String = "DMM Editorial Team",
    val createdAt: Long = System.currentTimeMillis()
)

data class ChatMessage(
    val id: String,
    val isUser: Boolean,
    val text: String,
    val timestamp: Long = System.currentTimeMillis()
)

data class SavedChatSession(
    val id: String,
    val name: String,
    val modelName: String,
    val messages: List<ChatMessage>,
    val updatedAt: Long = System.currentTimeMillis()
)

data class GeneratedImageItem(
    val id: String,
    val prompt: String,
    val style: String,
    val aspectRatio: String,
    val quality: String,
    val seed: Int,
    val remoteUrl: String? = null,
    val createdAt: Long = System.currentTimeMillis()
)

data class TimerSession(
    val id: String,
    val mode: String, // "Countdown" | "Stopwatch"
    val label: String,
    val durationSeconds: Long,
    val laps: List<String> = emptyList(),
    val completedAt: Long = System.currentTimeMillis()
)

data class ActivityLogEntry(
    val id: String,
    val timestamp: Long,
    val action: String, // CREATE, UPDATE, DELETE, RESTORE, SETTINGS, SECURITY, AUTH, STATUS_CHANGE
    val category: String,
    val title: String,
    val details: String = "",
    val status: String = "success" // success, warning, info, error
)

data class TagItem(
    val name: String,
    val count: Int
)

data class SoloParentDoc(
    val id: String,
    val name: String,
    val category: String,
    val uriString: String,
    val addedAt: Long
)

data class SoloParentTranslation(
    val id: String,
    val label: String,
    val text: String
)

data class SoloParentWidgetConfig(
    val id: String,
    val badge: String,
    val platformTitle: String,
    val title: String,
    val email: String,
    val password: String,
    val accentStartHex: Long,
    val accentEndHex: Long,
    val translations: List<SoloParentTranslation>
)

data class WeatherDayForecast(
    val dateLabel: String,
    val condition: String,
    val iconCode: Int,
    val maxTempC: Double,
    val minTempC: Double,
    val rainChancePercent: Int
)

data class WeatherState(
    val city: String = "Manila",
    val country: String = "Philippines",
    val latitude: Double = 14.5995,
    val longitude: Double = 120.9842,
    val tempC: Double = 31.0,
    val feelsLikeC: Double = 34.0,
    val humidity: Int = 68,
    val windKmh: Double = 14.5,
    val uvIndex: Double = 7.2,
    val condition: String = "Partly Cloudy",
    val weatherCode: Int = 2,
    val forecast: List<WeatherDayForecast> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
    val lastUpdated: Long = 0L
)

data class PaymentMethodInfo(
    val cardholderName: String = "",
    val maskedNumber: String = "",
    val brand: String = "Card",
    val expiry: String = ""
)

data class BillingAddressInfo(
    val street: String = "",
    val city: String = "",
    val state: String = "",
    val postalCode: String = "",
    val country: String = "Philippines"
)

data class NotificationPreferences(
    val emailDigest: Boolean = true,
    val newComments: Boolean = true,
    val pollVotes: Boolean = true,
    val quotaAlerts: Boolean = true,
    val securityAlerts: Boolean = true
)

data class UserProfile(
    val uid: String = "local_user",
    val email: String = "creator@dmm-network.app",
    val fullName: String = "DMM Creator",
    val username: String = "dmmcreator",
    val bio: String = "Digital broadcaster and multimedia producer at DMM Network Philippines.",
    val photoUrl: String = "",
    val avatarHistory: List<String> = emptyList(),
    val lastPhotoUpdateAt: Long = 0L,
    val lastNameUpdateAt: Long = 0L,
    val welfareIdNumber: String = "SP-2026-00419",
    val soloParentMunicipality: String = "Quezon City, Metro Manila",
    val soloParentChildrenCount: Int = 3,
    val paymentMethod: PaymentMethodInfo = PaymentMethodInfo(),
    val billingAddress: BillingAddressInfo = BillingAddressInfo(),
    val notifications: NotificationPreferences = NotificationPreferences(),
    val scheduledDeletionAt: Long? = null,
    val isDeactivated: Boolean = false
)
