package com.dmmnetwork.mediastudio.viewmodel

import android.app.Application
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.speech.tts.TextToSpeech
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dmmnetwork.mediastudio.data.DefaultTVScheduleData
import com.dmmnetwork.mediastudio.data.LocalPreferencesRepository
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.data.RemoteServiceClient
import com.dmmnetwork.mediastudio.model.ActivityLogEntry
import com.dmmnetwork.mediastudio.model.AppLanguage
import com.dmmnetwork.mediastudio.model.BillingAddressInfo
import com.dmmnetwork.mediastudio.model.BillingCycleState
import com.dmmnetwork.mediastudio.model.CartItem
import com.dmmnetwork.mediastudio.model.CatchNowItem
import com.dmmnetwork.mediastudio.model.CatchNowOption
import com.dmmnetwork.mediastudio.model.ChatMessage
import com.dmmnetwork.mediastudio.model.CommentItem
import com.dmmnetwork.mediastudio.model.ContentItem
import com.dmmnetwork.mediastudio.model.ContentSortBy
import com.dmmnetwork.mediastudio.model.ContentViewMode
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.EventItem
import com.dmmnetwork.mediastudio.model.GeneratedImageItem
import com.dmmnetwork.mediastudio.model.NotificationPreferences
import com.dmmnetwork.mediastudio.model.OrderItem
import com.dmmnetwork.mediastudio.model.OrderStatus
import com.dmmnetwork.mediastudio.model.OtherPhotoItem
import com.dmmnetwork.mediastudio.model.PageItem
import com.dmmnetwork.mediastudio.model.PaymentMethodInfo
import com.dmmnetwork.mediastudio.model.PollData
import com.dmmnetwork.mediastudio.model.PollOption
import com.dmmnetwork.mediastudio.model.ProductData
import com.dmmnetwork.mediastudio.model.QuizData
import com.dmmnetwork.mediastudio.model.QuotaResetHistoryEntry
import com.dmmnetwork.mediastudio.model.QuotaTierName
import com.dmmnetwork.mediastudio.model.SavedChatSession
import com.dmmnetwork.mediastudio.model.SoloParentDoc
import com.dmmnetwork.mediastudio.model.SubTab
import com.dmmnetwork.mediastudio.model.TVProgram
import com.dmmnetwork.mediastudio.model.TagItem
import com.dmmnetwork.mediastudio.model.ThemeColorAccent
import com.dmmnetwork.mediastudio.model.ThemeMode
import com.dmmnetwork.mediastudio.model.TimerSession
import com.dmmnetwork.mediastudio.model.UserProfile
import com.dmmnetwork.mediastudio.model.WeatherState
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.util.Locale
import java.util.UUID
import kotlin.math.max
import kotlin.random.Random

class MainViewModel(application: Application) : AndroidViewModel(application), TextToSpeech.OnInitListener {

    private val repo = LocalPreferencesRepository(application)

    // --- Auth & Profile ---
    var isLoggedIn by mutableStateOf(repo.isLoggedIn())
        private set
    var currentUserProfile by mutableStateOf(repo.getUserProfile())
        private set
    var rememberedEmail by mutableStateOf(repo.getRememberedEmail())
        private set
    var testingBypassLocks by mutableStateOf(false)

    // --- Navigation & Layout ---
    var activeSection by mutableStateOf(DashboardSection.Home)
    var activeSubTab by mutableStateOf(SubTab.Videos)
    var themeMode by mutableStateOf(repo.getThemeMode())
        private set
    var themeColor by mutableStateOf(repo.getThemeColor())
        private set
    var appLanguage by mutableStateOf(repo.getLanguage())
        private set
    var showDetailedKpi by mutableStateOf(repo.isShowDetailedKpi())
        private set
    var tourCompleted by mutableStateOf(repo.isTourCompleted())
        private set
    var showTourDialog by mutableStateOf(false)

    // --- Broadcast Status ---
    var isRtmpConnected by mutableStateOf(repo.isRtmpConnected())
        private set

    // --- Search & Content Controls ---
    var searchQuery by mutableStateOf("")
    var recentQueries by mutableStateOf(repo.getRecentQueries())
        private set
    var contentViewMode by mutableStateOf(repo.getContentViewMode())
        private set
    var contentSortBy by mutableStateOf(repo.getContentSortBy())
        private set
    var filterTag by mutableStateOf<String?>(null)

    // --- Core Collections ---
    var contentItems by mutableStateOf(repo.getContentItems())
        private set
    var pages by mutableStateOf(repo.getPages())
        private set
    var events by mutableStateOf(repo.getEvents())
        private set
    var tvPrograms by mutableStateOf(repo.getTVPrograms())
        private set
    var catchNowItems by mutableStateOf(repo.getCatchNowItems())
        private set
    var cartItems by mutableStateOf(repo.getCart())
        private set
    var orders by mutableStateOf(repo.getOrders())
        private set
    var collaborators by mutableStateOf(repo.getCollaborators())
        private set
    var activityLogs by mutableStateOf(repo.getActivityLogs())
        private set
    var soloParentDocs by mutableStateOf(repo.getSoloParentDocs())
        private set

    // --- Quota & Cycle ---
    var activeTier by mutableStateOf(repo.getActiveQuotaTier())
        private set
    var billingCycleState by mutableStateOf(repo.getBillingCycleState())
        private set
    var quotaResetHistory by mutableStateOf(repo.getQuotaResetHistory())
        private set
    var monthlyPromptsUsed by mutableIntStateOf(repo.getMonthlyPromptsUsed(billingCycleState.cycleId))
        private set
    var monthlyImagesUsed by mutableIntStateOf(repo.getMonthlyImagesUsed(billingCycleState.cycleId))
        private set

    // --- Weather ---
    var weatherState by mutableStateOf(WeatherState(city = repo.getWeatherCity()))
        private set

    // --- Gemini AI & Image Generator ---
    var savedChats by mutableStateOf(repo.getSavedChats())
        private set
    var activeChatId by mutableStateOf<String?>(null)
    var chatMessages by mutableStateOf(
        listOf(
            ChatMessage(
                id = "welcome-ai",
                isUser = false,
                text = "Welcome to DMM Studio AI! Ask me about show scripts, News RTMP workflows, TV schedule promos, or multi-language translations."
            )
        )
    )
        private set
    var isAiGenerating by mutableStateOf(false)
        private set
    var generatedImages by mutableStateOf(repo.getGeneratedImages())
        private set

    // --- Text to Speech ---
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    var isSpeaking by mutableStateOf(false)
        private set

    // --- Timer & Stopwatch ---
    var timerModeCountdown by mutableStateOf(true)
    var countdownTotalSeconds by mutableLongStateOf(300L)
    var countdownRemainingSeconds by mutableLongStateOf(300L)
    var countdownRunning by mutableStateOf(false)
    var timerLabel by mutableStateOf("Broadcast Segment")
    var stopwatchElapsedSeconds by mutableLongStateOf(0L)
    var stopwatchRunning by mutableStateOf(false)
    var stopwatchLaps by mutableStateOf<List<String>>(emptyList())
    var timerHistory by mutableStateOf(repo.getTimerHistory())
        private set

    // --- Games ---
    var waterSortClearedCount by mutableIntStateOf(repo.getWaterSortCleared())
        private set
    var snakeHighScore by mutableIntStateOf(repo.getSnakeHighScore())
        private set
    var best2048Score by mutableIntStateOf(repo.get2048BestScore())
        private set

    // --- Live Clock Tick (1 second) ---
    var currentTickMillis by mutableLongStateOf(System.currentTimeMillis())
        private set

    // --- Toast / Snackbar Banner ---
    var statusMessage by mutableStateOf<String?>(null)

    init {
        tts = TextToSpeech(application, this)
        checkAndPerformMonthlyResetIfNeeded()
        refreshWeather(weatherState.city)
        startClockAndTimersLoop()
    }

    override fun onInit(status: Int) {
        if (status == TextToSpeech.SUCCESS) {
            tts?.language = Locale.US
            ttsReady = true
        }
    }

    override fun onCleared() {
        super.onCleared()
        tts?.stop()
        tts?.shutdown()
    }

    private fun startClockAndTimersLoop() {
        viewModelScope.launch {
            while (true) {
                delay(1000L)
                currentTickMillis = System.currentTimeMillis()
                checkAndPerformMonthlyResetIfNeeded()

                if (countdownRunning) {
                    if (countdownRemainingSeconds > 1) {
                        countdownRemainingSeconds -= 1
                    } else {
                        countdownRemainingSeconds = 0
                        countdownRunning = false
                        playChime()
                        recordTimerSession("Countdown", timerLabel.ifBlank { "Countdown" }, countdownTotalSeconds, emptyList())
                        showToast("Timer completed: $timerLabel")
                    }
                }
                if (stopwatchRunning) {
                    stopwatchElapsedSeconds += 1
                }
            }
        }
    }

    fun showToast(msg: String) {
        statusMessage = msg
    }

    fun clearToast() {
        statusMessage = null
    }

    fun copyToClipboard(label: String, text: String, confirmation: String) {
        val cm = getApplication<Application>().getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
        showToast(confirmation)
    }

    fun speakText(text: String, useFemalePitch: Boolean = true) {
        if (!ttsReady) {
            showToast("Text-to-Speech initializing...")
            return
        }
        tts?.setPitch(if (useFemalePitch) 1.15f else 0.85f)
        tts?.speak(text.take(2500), TextToSpeech.QUEUE_FLUSH, null, "dmm_tts_${System.currentTimeMillis()}")
        isSpeaking = true
    }

    fun stopSpeaking() {
        tts?.stop()
        isSpeaking = false
    }

    fun playChime() {
        runCatching {
            val tg = ToneGenerator(AudioManager.STREAM_NOTIFICATION, 85)
            tg.startTone(ToneGenerator.TONE_PROP_BEEP2, 600)
        }
    }

    // --- Navigation & Preferences ---
    fun navigate(section: DashboardSection, subTab: SubTab? = null) {
        activeSection = section
        if (subTab != null) {
            activeSubTab = subTab
        } else if (section.supportsContentTabs && section == DashboardSection.News && activeSubTab == SubTab.Videos) {
            activeSubTab = SubTab.ShowbizNews
        } else if (section == DashboardSection.Livestream) {
            activeSubTab = SubTab.NewsRtmp
        }
    }

    fun toggleLightDark() {
        val next = when (themeMode) {
            ThemeMode.Dark -> ThemeMode.Light
            else -> ThemeMode.Dark
        }
        setThemeMode(next)
    }

    fun setThemeMode(mode: ThemeMode) {
        themeMode = mode
        repo.setThemeMode(mode)
    }

    fun setThemeColorAccent(accent: ThemeColorAccent) {
        themeColor = accent
        repo.setThemeColor(accent)
        log("SETTINGS", "Settings", "Changed theme accent color to ${accent.label}")
    }

    fun setLanguage(lang: AppLanguage) {
        appLanguage = lang
        repo.setLanguage(lang)
        log("SETTINGS", "Settings", "Changed studio language to ${lang.label}")
    }

    fun setShowDetailedKpiMetrics(show: Boolean) {
        showDetailedKpi = show
        repo.setShowDetailedKpi(show)
    }

    fun setViewMode(mode: ContentViewMode) {
        contentViewMode = mode
        repo.setContentViewMode(mode)
    }

    fun setSortBy(sort: ContentSortBy) {
        contentSortBy = sort
        repo.setContentSortBy(sort)
    }

    fun toggleRtmpConnection() {
        isRtmpConnected = !isRtmpConnected
        repo.setRtmpConnected(isRtmpConnected)
        log(
            "STATUS_CHANGE",
            "TV Schedule",
            "Broadcast RTMP status changed to ${if (isRtmpConnected) "CONNECTED" else "OFFLINE"}"
        )
    }

    fun recordSearchQuery(q: String) {
        val clean = q.trim()
        if (clean.isEmpty()) return
        val updated = (listOf(clean) + recentQueries.filterNot { it.equals(clean, ignoreCase = true) }).take(10)
        recentQueries = updated
        repo.saveRecentQueries(updated)
    }

    // --- Authentication ---
    fun signIn(email: String, password: String, remember: Boolean): String? {
        if (!remember) {
            rememberedEmail = ""
            repo.setRememberedEmail("")
        } else {
            rememberedEmail = email.trim()
            repo.setRememberedEmail(rememberedEmail)
        }
        val res = repo.signInAccount(email, password)
        return res.fold(
            onSuccess = {
                currentUserProfile = it
                isLoggedIn = true
                log("AUTH", "Auth", "Signed in as ${it.fullName} (${it.email})")
                null
            },
            onFailure = { it.message ?: "Login failed" }
        )
    }

    fun signUp(fullName: String, email: String, password: String): String? {
        val res = repo.registerAccount(fullName, email, password)
        return res.fold(
            onSuccess = {
                currentUserProfile = it
                isLoggedIn = true
                log("AUTH", "Auth", "Registered account for ${it.fullName} (${it.email})")
                null
            },
            onFailure = { it.message ?: "Registration failed" }
        )
    }

    fun continueAsDemoCreator() {
        currentUserProfile = repo.signInAsDemoCreator()
        isLoggedIn = true
        log("AUTH", "Auth", "Entered studio as Demo Creator (${currentUserProfile.email})")
    }

    fun signOut() {
        log("AUTH", "Auth", "Signed out from DMM Media Studio")
        repo.signOut()
        isLoggedIn = false
    }

    // --- Quota Calculations & Monthly Rollover ---
    fun computeRawCategoryCounts(): Map<String, Int> {
        val active = contentItems.filter { it.deletedAt == null }
        return mapOf(
            "videos" to active.count { it.subTab == SubTab.Videos },
            "news" to active.count { it.subTab == SubTab.ShowbizNews },
            "photos" to active.count { it.subTab == SubTab.Photos },
            "polls" to active.count { it.subTab == SubTab.Polls },
            "quiz" to active.count { it.subTab == SubTab.Quiz },
            "shorts" to active.count { it.subTab == SubTab.Shorts },
            "products" to active.count { it.subTab == SubTab.Products },
            "pages" to pages.size,
            "events" to events.size
        )
    }

    fun computeRawCategorySizes(): Map<String, Long> {
        val counts = computeRawCategoryCounts()
        return mapOf(
            "videos" to (counts["videos"] ?: 0) * 14_500_000L,
            "news" to (counts["news"] ?: 0) * 420_000L,
            "photos" to (counts["photos"] ?: 0) * 3_800_000L,
            "polls" to (counts["polls"] ?: 0) * 85_000L,
            "quiz" to (counts["quiz"] ?: 0) * 120_000L,
            "shorts" to (counts["shorts"] ?: 0) * 8_200_000L,
            "products" to (counts["products"] ?: 0) * 1_600_000L,
            "pages" to (counts["pages"] ?: 0) * 450_000L,
            "events" to (counts["events"] ?: 0) * 550_000L
        )
    }

    fun effectiveCounts(): Map<String, Int> {
        val raw = computeRawCategoryCounts()
        val base = billingCycleState.baselineCounts
        return raw.mapValues { (k, v) -> max(0, v - (base[k] ?: 0)) }
    }

    fun totalEffectiveUsedItems(): Int = effectiveCounts().values.sum()

    fun totalEffectiveUsedBytes(): Long {
        val raw = computeRawCategorySizes()
        val base = billingCycleState.baselineSizes
        return raw.entries.sumOf { (k, v) -> max(0L, v - (base[k] ?: 0L)) }
    }

    fun quotaStatusLabel(): String {
        val limit = QuotaEngine.getConfig(activeTier).totalItemsLimit.coerceAtLeast(1)
        val pct = (totalEffectiveUsedItems().toDouble() / limit) * 100.0
        return when {
            pct > 100.0 -> "Exceeded"
            pct >= 100.0 -> "Limit Reached"
            pct >= 80.0 -> "Almost Reached"
            else -> "Available"
        }
    }

    fun checkAndPerformMonthlyResetIfNeeded(forceNow: Boolean = false) {
        val rawCounts = computeRawCategoryCounts()
        val rawSizes = computeRawCategorySizes()
        val prevUsed = totalEffectiveUsedItems()

        if (forceNow) {
            val forcedTarget = billingCycleState.copy(nextResetAt = System.currentTimeMillis() - 1000L)
            val (rolled, _) = QuotaEngine.evaluateMonthlyRollover(forcedTarget, rawCounts, rawSizes)
            billingCycleState = rolled
            repo.saveBillingCycleState(rolled)
            monthlyPromptsUsed = 0
            monthlyImagesUsed = 0
            repo.setMonthlyPromptsUsed(rolled.cycleId, 0)
            repo.setMonthlyImagesUsed(rolled.cycleId, 0)
            val hist = listOf(
                QuotaResetHistoryEntry(
                    id = "rst_${System.currentTimeMillis()}",
                    resetAt = System.currentTimeMillis(),
                    cycleId = rolled.cycleId,
                    tierName = activeTier.name,
                    previousUsed = prevUsed,
                    note = "Manual/Cycle billing reset executed; counters restored to 0."
                )
            ) + quotaResetHistory
            quotaResetHistory = hist
            repo.saveQuotaResetHistory(hist)
            log("SETTINGS", "System", "Monthly quota reset executed for cycle ${rolled.cycleId}")
            showToast("Monthly quota cycle rolled over to ${rolled.cycleId} (Used reset to 0).")
            return
        }

        val (rolled, didRoll) = QuotaEngine.evaluateMonthlyRollover(billingCycleState, rawCounts, rawSizes)
        if (didRoll) {
            billingCycleState = rolled
            repo.saveBillingCycleState(rolled)
            monthlyPromptsUsed = repo.getMonthlyPromptsUsed(rolled.cycleId)
            monthlyImagesUsed = repo.getMonthlyImagesUsed(rolled.cycleId)
            val hist = listOf(
                QuotaResetHistoryEntry(
                    id = "rst_${System.currentTimeMillis()}",
                    resetAt = System.currentTimeMillis(),
                    cycleId = rolled.cycleId,
                    tierName = activeTier.name,
                    previousUsed = prevUsed,
                    note = "Automatic monthly billing cycle rollover (${rolled.timeZoneId})."
                )
            ) + quotaResetHistory
            quotaResetHistory = hist
            repo.saveQuotaResetHistory(hist)
            log("SETTINGS", "System", "Automatic monthly quota reset completed for ${rolled.cycleId}")
        }
    }

    fun selectQuotaTier(tier: QuotaTierName) {
        activeTier = tier
        repo.setActiveQuotaTier(tier)
        log("SETTINGS", "System", "Membership plan updated to ${tier.name}")
        showToast("Plan updated to ${tier.name} (${QuotaEngine.getConfig(tier).totalItemsLimit} items)")
    }

    // --- Content CRUD ---
    fun saveContentItem(item: ContentItem, isNew: Boolean) {
        val now = System.currentTimeMillis()
        val updated = if (isNew) {
            val newItem = item.copy(
                id = "item_${now}_${Random.nextInt(100, 999)}",
                createdAt = now,
                updatedAt = now,
                authorName = currentUserProfile.fullName
            )
            listOf(newItem) + contentItems
        } else {
            contentItems.map { if (it.id == item.id) item.copy(updatedAt = now) else it }
        }
        contentItems = updated
        repo.saveContentItems(updated)
        log(if (isNew) "CREATE" else "UPDATE", item.subTab.label, "${if (isNew) "Created" else "Updated"} ${item.title}")
        showToast(if (isNew) "Published '${item.title}'" else "Saved changes to '${item.title}'")
    }

    fun toggleLikeContent(id: String) {
        val updated = contentItems.map {
            if (it.id == id) {
                val nowLiked = !it.isLiked
                it.copy(isLiked = nowLiked, likes = if (nowLiked) it.likes + 1 else max(0, it.likes - 1))
            } else it
        }
        contentItems = updated
        repo.saveContentItems(updated)
    }

    fun incrementViewContent(id: String) {
        val updated = contentItems.map { if (it.id == id) it.copy(views = it.views + 1) else it }
        contentItems = updated
        repo.saveContentItems(updated)
    }

    fun addCommentToContent(id: String, commentText: String) {
        val clean = commentText.trim()
        if (clean.isEmpty()) return
        val comment = CommentItem(
            id = "cmt_${System.currentTimeMillis()}",
            authorName = currentUserProfile.fullName,
            text = clean,
            createdAt = System.currentTimeMillis()
        )
        val updated = contentItems.map {
            if (it.id == id) it.copy(comments = listOf(comment) + it.comments) else it
        }
        contentItems = updated
        repo.saveContentItems(updated)
        log("CREATE", "Comment Submitted", "Commented on item $id")
    }

    fun voteInPoll(itemId: String, optionId: String) {
        val updated = contentItems.map { item ->
            if (item.id == itemId && item.pollData != null) {
                val prevVote = item.pollData.votedOptionId
                val newOptions = item.pollData.options.map { opt ->
                    var votes = opt.votes
                    if (opt.id == prevVote) votes = max(0, votes - 1)
                    if (opt.id == optionId) votes += 1
                    opt.copy(votes = votes)
                }
                item.copy(pollData = item.pollData.copy(options = newOptions, votedOptionId = optionId))
            } else item
        }
        contentItems = updated
        repo.saveContentItems(updated)
    }

    fun recordQuizResult(itemId: String, scorePercent: Int) {
        val updated = contentItems.map { item ->
            if (item.id == itemId && item.quizData != null) {
                item.copy(quizData = item.quizData.copy(lastScore = scorePercent))
            } else item
        }
        contentItems = updated
        repo.saveContentItems(updated)
    }

    fun moveToTrash(id: String) {
        val target = contentItems.find { it.id == id }
        val updated = contentItems.map { if (it.id == id) it.copy(deletedAt = System.currentTimeMillis()) else it }
        contentItems = updated
        repo.saveContentItems(updated)
        log("DELETE", target?.subTab?.label ?: "Content", "Moved '${target?.title}' to Trash")
        showToast("Moved to Trash (recoverable for 100 days)")
    }

    fun bulkMoveToTrash(ids: Set<String>) {
        if (ids.isEmpty()) return
        val now = System.currentTimeMillis()
        val updated = contentItems.map { if (it.id in ids) it.copy(deletedAt = now) else it }
        contentItems = updated
        repo.saveContentItems(updated)
        log("DELETE", "Bulk Action", "Moved ${ids.size} items to Trash")
        showToast("Moved ${ids.size} items to Trash")
    }

    fun toggleArchive(id: String) {
        val updated = contentItems.map { if (it.id == id) it.copy(isArchived = !it.isArchived) else it }
        contentItems = updated
        repo.saveContentItems(updated)
        showToast("Updated Archive status")
    }

    fun restoreFromTrash(id: String) {
        val target = contentItems.find { it.id == id }
        val updated = contentItems.map { if (it.id == id) it.copy(deletedAt = null) else it }
        contentItems = updated
        repo.saveContentItems(updated)
        log("RESTORE", target?.subTab?.label ?: "Content", "Restored '${target?.title}' from Trash")
        showToast("Restored '${target?.title}'")
    }

    fun permanentlyDelete(id: String) {
        val target = contentItems.find { it.id == id }
        val updated = contentItems.filterNot { it.id == id }
        contentItems = updated
        repo.saveContentItems(updated)
        log("DELETE", "Trash", "Permanently deleted '${target?.title}'")
    }

    fun emptyTrash() {
        val count = contentItems.count { it.deletedAt != null }
        val updated = contentItems.filter { it.deletedAt == null }
        contentItems = updated
        repo.saveContentItems(updated)
        log("CLEAR", "Trash", "Emptied $count trashed items permanently")
        showToast("Trash emptied")
    }

    // --- Pages & Events ---
    fun savePage(page: PageItem, isNew: Boolean) {
        val updated = if (isNew) {
            listOf(page.copy(id = "page_${System.currentTimeMillis()}")) + pages
        } else {
            pages.map { if (it.id == page.id) page else it }
        }
        pages = updated
        repo.savePages(updated)
        log(if (isNew) "CREATE" else "UPDATE", "Pages", "${if (isNew) "Created" else "Updated"} page '${page.name}'")
        showToast("Saved page '${page.name}'")
    }

    fun deletePage(id: String) {
        pages = pages.filterNot { it.id == id }
        repo.savePages(pages)
        log("DELETE", "Pages", "Deleted page $id")
    }

    fun toggleFollowPage(id: String) {
        pages = pages.map {
            if (it.id == id) {
                val follow = !it.isFollowing
                it.copy(isFollowing = follow, followers = if (follow) it.followers + 1 else max(0, it.followers - 1))
            } else it
        }
        repo.savePages(pages)
    }

    fun saveEvent(event: EventItem, isNew: Boolean) {
        val updated = if (isNew) {
            listOf(event.copy(id = "evt_${System.currentTimeMillis()}")) + events
        } else {
            events.map { if (it.id == event.id) event else it }
        }
        events = updated
        repo.saveEvents(updated)
        log(if (isNew) "CREATE" else "UPDATE", "Events", "${if (isNew) "Scheduled" else "Updated"} event '${event.title}'")
        showToast("Saved event '${event.title}'")
    }

    fun deleteEvent(id: String) {
        events = events.filterNot { it.id == id }
        repo.saveEvents(events)
        log("DELETE", "Events", "Deleted event $id")
    }

    fun toggleGoingEvent(id: String) {
        events = events.map {
            if (it.id == id) {
                val going = !it.isGoing
                it.copy(isGoing = going, attendees = if (going) it.attendees + 1 else max(0, it.attendees - 1))
            } else it
        }
        repo.saveEvents(events)
    }

    fun toggleRemindEvent(id: String) {
        events = events.map { if (it.id == id) it.copy(isReminded = !it.isReminded) else it }
        repo.saveEvents(events)
    }

    // --- TV Schedule ---
    fun toggleTvReminder(programId: String) {
        tvPrograms = tvPrograms.map { if (it.id == programId) it.copy(isReminded = !it.isReminded) else it }
        repo.saveTVPrograms(tvPrograms)
        val prog = tvPrograms.find { it.id == programId }
        if (prog != null) {
            showToast(if (prog.isReminded) "Reminder set for ${prog.title}" else "Reminder removed")
        }
    }

    fun addCustomTvProgram(program: TVProgram) {
        tvPrograms = listOf(program.copy(id = "tv_${System.currentTimeMillis()}", isCustom = true)) + tvPrograms
        repo.saveTVPrograms(tvPrograms)
        log("CREATE", "TV Schedule", "Added custom TV program '${program.title}'")
        showToast("Added '${program.title}' to TV Schedule")
    }

    fun deleteTvProgram(id: String) {
        tvPrograms = tvPrograms.filterNot { it.id == id }
        repo.saveTVPrograms(tvPrograms)
        log("DELETE", "TV Schedule", "Removed program $id")
    }

    // --- Commerce: Cart & Checkout ---
    fun addToCart(item: ContentItem) {
        val prod = item.productData ?: return
        val existing = cartItems.find { it.id == item.id }
        val updated = if (existing != null) {
            cartItems.map { if (it.id == item.id) it.copy(quantity = it.quantity + 1) else it }
        } else {
            cartItems + CartItem(
                id = item.id,
                title = item.title,
                price = prod.price,
                image = item.coverPhoto,
                quantity = 1,
                currency = prod.currency
            )
        }
        cartItems = updated
        repo.saveCart(updated)
        showToast("Added '${item.title}' to Cart")
    }

    fun updateCartQuantity(id: String, delta: Int) {
        val updated = cartItems.mapNotNull {
            if (it.id == id) {
                val nextQ = it.quantity + delta
                if (nextQ <= 0) null else it.copy(quantity = nextQ)
            } else it
        }
        cartItems = updated
        repo.saveCart(updated)
    }

    fun removeFromCart(id: String) {
        cartItems = cartItems.filterNot { it.id == id }
        repo.saveCart(cartItems)
    }

    fun clearCart() {
        cartItems = emptyList()
        repo.saveCart(emptyList())
    }

    fun placeOrder(shippingAddress: String, paymentLabel: String): OrderItem? {
        if (cartItems.isEmpty()) return null
        val subtotal = cartItems.sumOf { it.price * it.quantity }
        val tax = subtotal * 0.08
        val total = subtotal + tax
        val tracking = "PH-${Random.nextInt(100_000_000, 999_999_999)}"
        val order = OrderItem(
            id = "ord_${System.currentTimeMillis()}",
            trackingNumber = tracking,
            items = cartItems.toList(),
            subtotal = subtotal,
            tax = tax,
            total = total,
            status = OrderStatus.Pending,
            shippingAddress = shippingAddress,
            paymentLabel = paymentLabel,
            createdAt = System.currentTimeMillis()
        )
        orders = listOf(order) + orders
        repo.saveOrders(orders)
        clearCart()
        log("CREATE", "Products", "Placed order $tracking (Total ₱${String.format(Locale.US, "%.2f", total)})")
        showToast("Order placed! Tracking #$tracking")
        return order
    }

    fun advanceOrderStatus(orderId: String) {
        orders = orders.map { ord ->
            if (ord.id == orderId) {
                val next = when (ord.status) {
                    OrderStatus.Pending -> OrderStatus.Processing
                    OrderStatus.Processing -> OrderStatus.InTransit
                    OrderStatus.InTransit -> OrderStatus.Delivered
                    OrderStatus.Delivered -> OrderStatus.Delivered
                }
                ord.copy(status = next)
            } else ord
        }
        repo.saveOrders(orders)
    }

    // --- Weather ---
    fun refreshWeather(cityQuery: String = weatherState.city) {
        weatherState = weatherState.copy(isLoading = true, error = null)
        viewModelScope.launch {
            val result = RemoteServiceClient.fetchWeatherForCity(cityQuery)
            weatherState = result
            repo.setWeatherCity(result.city)
        }
    }

    // --- Catch Now ---
    fun saveCatchNow(item: CatchNowItem, isNew: Boolean) {
        val updated = if (isNew) {
            listOf(item.copy(id = "catch_${System.currentTimeMillis()}", authorName = currentUserProfile.fullName)) + catchNowItems
        } else {
            catchNowItems.map { if (it.id == item.id) item else it }
        }
        catchNowItems = updated
        repo.saveCatchNowItems(updated)
        showToast(if (isNew) "Published Catch Now story" else "Updated Catch Now story")
    }

    fun toggleCatchNowLike(id: String) {
        catchNowItems = catchNowItems.map {
            if (it.id == id) {
                val liked = !it.isLiked
                it.copy(isLiked = liked, likes = if (liked) it.likes + 1 else max(0, it.likes - 1))
            } else it
        }
        repo.saveCatchNowItems(catchNowItems)
    }

    fun toggleCatchNowRemind(id: String) {
        catchNowItems = catchNowItems.map { if (it.id == id) it.copy(isReminded = !it.isReminded) else it }
        repo.saveCatchNowItems(catchNowItems)
    }

    fun deleteCatchNow(id: String) {
        catchNowItems = catchNowItems.filterNot { it.id == id }
        repo.saveCatchNowItems(catchNowItems)
    }

    // --- Gemini AI & Image Studio ---
    fun sendChatMessage(prompt: String, modelAlias: String, language: String) {
        val clean = prompt.trim()
        if (clean.isEmpty() || isAiGenerating) return
        val (promptLimit, isUnlimited) = QuotaEngine.getGeminiPromptLimit(activeTier)
        if (!isUnlimited && monthlyPromptsUsed >= promptLimit) {
            showToast("Monthly prompt quota reached ($monthlyPromptsUsed/$promptLimit). Upgrade plan for more.")
            return
        }

        val userMsg = ChatMessage("u_${System.currentTimeMillis()}", true, clean)
        chatMessages = chatMessages + userMsg
        monthlyPromptsUsed += 1
        repo.setMonthlyPromptsUsed(billingCycleState.cycleId, monthlyPromptsUsed)

        isAiGenerating = true
        viewModelScope.launch {
            val reply = RemoteServiceClient.askStudioAssistant(clean, modelAlias, language)
            val aiMsg = ChatMessage("a_${System.currentTimeMillis()}", false, reply)
            chatMessages = chatMessages + aiMsg
            isAiGenerating = false
            saveCurrentChatSession(modelAlias)
        }
    }

    fun startNewChat() {
        activeChatId = null
        chatMessages = listOf(
            ChatMessage(
                id = "new_${System.currentTimeMillis()}",
                isUser = false,
                text = "Started a new DMM Studio AI conversation. How can I help your broadcast today?"
            )
        )
    }

    fun loadChatSession(session: SavedChatSession) {
        activeChatId = session.id
        chatMessages = session.messages
    }

    fun deleteChatSession(id: String) {
        savedChats = savedChats.filterNot { it.id == id }
        repo.saveChats(savedChats)
        if (activeChatId == id) startNewChat()
    }

    private fun saveCurrentChatSession(modelName: String) {
        val firstUser = chatMessages.firstOrNull { it.isUser }?.text ?: "Studio Chat"
        val id = activeChatId ?: "chat_${System.currentTimeMillis()}".also { activeChatId = it }
        val session = SavedChatSession(
            id = id,
            name = firstUser.take(32),
            modelName = modelName,
            messages = chatMessages,
            updatedAt = System.currentTimeMillis()
        )
        savedChats = listOf(session) + savedChats.filterNot { it.id == id }
        repo.saveChats(savedChats)
    }

    fun generateStudioImage(prompt: String, style: String, aspectRatio: String, quality: String) {
        val clean = prompt.trim()
        if (clean.isEmpty()) return
        val (imgLimit, isUnlimited) = QuotaEngine.getGeminiImageLimit(activeTier)
        if (!isUnlimited && monthlyImagesUsed >= imgLimit) {
            showToast("Monthly AI image quota reached ($monthlyImagesUsed/$imgLimit).")
            return
        }
        val item = GeneratedImageItem(
            id = "genimg_${System.currentTimeMillis()}",
            prompt = clean,
            style = style,
            aspectRatio = aspectRatio,
            quality = quality,
            seed = Random.nextInt(1000, 99999)
        )
        generatedImages = listOf(item) + generatedImages
        repo.saveGeneratedImages(generatedImages)
        monthlyImagesUsed += 1
        repo.setMonthlyImagesUsed(billingCycleState.cycleId, monthlyImagesUsed)
        log("CREATE", "Generate AI Image", "Generated $style graphic ($aspectRatio)")
        showToast("Generated AI artwork in studio gallery")
    }

    fun deleteGeneratedImage(id: String) {
        generatedImages = generatedImages.filterNot { it.id == id }
        repo.saveGeneratedImages(generatedImages)
    }

    // --- Timer ---
    fun setCountdownPreset(seconds: Long, label: String) {
        countdownRunning = false
        countdownTotalSeconds = seconds.coerceAtLeast(1L)
        countdownRemainingSeconds = countdownTotalSeconds
        timerLabel = label
    }

    fun addStopwatchLap() {
        val s = stopwatchElapsedSeconds
        val formatted = String.format(Locale.US, "%02d:%02d:%02d", s / 3600, (s % 3600) / 60, s % 60)
        stopwatchLaps = listOf("Lap ${stopwatchLaps.size + 1} • $formatted") + stopwatchLaps
    }

    fun recordTimerSession(mode: String, label: String, seconds: Long, laps: List<String>) {
        val entry = TimerSession(
            id = "tm_${System.currentTimeMillis()}",
            mode = mode,
            label = label,
            durationSeconds = seconds,
            laps = laps
        )
        timerHistory = listOf(entry) + timerHistory
        repo.saveTimerHistory(timerHistory)
    }

    fun clearTimerHistory() {
        timerHistory = emptyList()
        repo.saveTimerHistory(emptyList())
    }

    // --- Games Stats ---
    fun incrementWaterSortCleared() {
        waterSortClearedCount += 1
        repo.setWaterSortCleared(waterSortClearedCount)
    }

    fun updateSnakeHighScore(score: Int) {
        if (score > snakeHighScore) {
            snakeHighScore = score
            repo.setSnakeHighScore(score)
        }
    }

    fun update2048BestScore(score: Int) {
        if (score > best2048Score) {
            best2048Score = score
            repo.set2048BestScore(score)
        }
    }

    // --- Solo Parent ---
    fun addSoloParentDoc(name: String, category: String, uriString: String) {
        val doc = SoloParentDoc("sp_${System.currentTimeMillis()}", name, category, uriString, System.currentTimeMillis())
        soloParentDocs = listOf(doc) + soloParentDocs
        repo.saveSoloParentDocs(soloParentDocs)
        log("CREATE", "Solo Parent", "Attached welfare document '$name'")
        showToast("Saved document '$name'")
    }

    fun deleteSoloParentDoc(id: String) {
        soloParentDocs = soloParentDocs.filterNot { it.id == id }
        repo.saveSoloParentDocs(soloParentDocs)
    }

    fun updateSoloParentInfo(welfareId: String, municipality: String, childrenCount: Int) {
        currentUserProfile = currentUserProfile.copy(
            welfareIdNumber = welfareId.trim(),
            soloParentMunicipality = municipality.trim(),
            soloParentChildrenCount = childrenCount.coerceAtLeast(1)
        )
        repo.saveUserProfile(currentUserProfile)
        showToast("Updated Solo Parent profile details")
    }

    // --- Tags Aggregation & Management ---
    fun computedTags(): List<TagItem> {
        val map = mutableMapOf<String, Int>()
        contentItems.filter { it.deletedAt == null }.forEach { item ->
            item.tags.forEach { t ->
                val clean = t.trim()
                if (clean.isNotEmpty()) map[clean] = (map[clean] ?: 0) + 1
            }
        }
        return map.entries.sortedByDescending { it.value }.map { TagItem(it.key, it.value) }
    }

    fun renameTag(oldTag: String, newTag: String) {
        val cleanNew = newTag.trim()
        if (cleanNew.isEmpty()) return
        contentItems = contentItems.map { item ->
            if (item.tags.any { it.equals(oldTag, ignoreCase = true) }) {
                item.copy(tags = item.tags.map { if (it.equals(oldTag, ignoreCase = true)) cleanNew else it }.distinct())
            } else item
        }
        repo.saveContentItems(contentItems)
        log("UPDATE", "Tags", "Renamed tag #$oldTag to #$cleanNew")
        showToast("Renamed #$oldTag -> #$cleanNew")
    }

    fun deleteTagEverywhere(tagName: String) {
        contentItems = contentItems.map { item ->
            item.copy(tags = item.tags.filterNot { it.equals(tagName, ignoreCase = true) })
        }
        repo.saveContentItems(contentItems)
        log("DELETE", "Tags", "Removed tag #$tagName from all items")
        showToast("Deleted tag #$tagName")
    }

    // --- Settings Updates ---
    fun updateProfileInfo(fullName: String, username: String, bio: String, photoUrl: String): String? {
        val now = System.currentTimeMillis()
        val oneYearMs = 365L * 86400_000L
        val hundredDaysMs = 100L * 86400_000L

        val nameChanged = !fullName.trim().equals(currentUserProfile.fullName, ignoreCase = false)
        val photoChanged = photoUrl.trim() != currentUserProfile.photoUrl

        if (nameChanged && !testingBypassLocks && currentUserProfile.lastNameUpdateAt > 0L &&
            (now - currentUserProfile.lastNameUpdateAt) < hundredDaysMs
        ) {
            return "Display name is locked for 100 days after your last change (enable Testing Bypass to test)."
        }

        if (photoChanged && !testingBypassLocks && currentUserProfile.lastPhotoUpdateAt > 0L &&
            (now - currentUserProfile.lastPhotoUpdateAt) < oneYearMs
        ) {
            return "Profile photo is locked for 1 year after your last change (enable Testing Bypass to test)."
        }

        val updatedHistory = if (photoChanged && photoUrl.isNotBlank()) {
            (listOf(photoUrl.trim()) + currentUserProfile.avatarHistory).distinct().take(12)
        } else currentUserProfile.avatarHistory

        currentUserProfile = currentUserProfile.copy(
            fullName = fullName.trim().ifBlank { currentUserProfile.fullName },
            username = username.trim().ifBlank { currentUserProfile.username },
            bio = bio.trim(),
            photoUrl = photoUrl.trim(),
            avatarHistory = updatedHistory,
            lastNameUpdateAt = if (nameChanged) now else currentUserProfile.lastNameUpdateAt,
            lastPhotoUpdateAt = if (photoChanged) now else currentUserProfile.lastPhotoUpdateAt
        )
        repo.saveUserProfile(currentUserProfile)
        log("UPDATE", "Profile", "Updated profile settings for ${currentUserProfile.fullName}")
        showToast("Profile updated successfully")
        return null
    }

    fun updatePaymentAndBilling(
        holder: String,
        cardNumber: String,
        expiry: String,
        address: BillingAddressInfo
    ): String? {
        val cleanDigits = cardNumber.filter { it.isDigit() }
        if (cleanDigits.isNotEmpty()) {
            if (!QuotaEngine.isValidLuhn(cleanDigits)) {
                return "Invalid card number (failed Luhn verification)."
            }
            if (!QuotaEngine.validateExpiryMMYY(expiry)) {
                return "Card expiry must be valid future MM/YY."
            }
        }
        val brand = if (cleanDigits.isNotEmpty()) QuotaEngine.detectCardBrand(cleanDigits) else currentUserProfile.paymentMethod.brand
        val masked = if (cleanDigits.length >= 4) "•••• •••• •••• ${cleanDigits.takeLast(4)}" else currentUserProfile.paymentMethod.maskedNumber

        currentUserProfile = currentUserProfile.copy(
            paymentMethod = PaymentMethodInfo(
                cardholderName = holder.trim(),
                maskedNumber = masked,
                brand = brand,
                expiry = expiry.trim()
            ),
            billingAddress = address
        )
        repo.saveUserProfile(currentUserProfile)
        log("SETTINGS", "Settings", "Updated payment method & billing address")
        showToast("Saved billing & payment details")
        return null
    }

    fun updateNotificationPrefs(prefs: NotificationPreferences) {
        currentUserProfile = currentUserProfile.copy(notifications = prefs)
        repo.saveUserProfile(currentUserProfile)
        log("SETTINGS", "Settings", "Updated notification preferences")
    }

    fun changeAccountEmail(newEmail: String): String? {
        val clean = newEmail.trim()
        if (!clean.contains("@") || !clean.contains(".")) return "Enter a valid email address."
        currentUserProfile = currentUserProfile.copy(email = clean)
        repo.saveUserProfile(currentUserProfile)
        log("SECURITY", "Security", "Updated account email to $clean")
        showToast("Email updated to $clean")
        return null
    }

    fun changePassword(newPassword: String): String? {
        val (score, _) = QuotaEngine.calculatePasswordStrength(newPassword)
        if (score < 4) return "Password must be Strong (8+ chars, upper, lower, digit, symbol)."
        repo.updateAccountPassword(currentUserProfile.email, newPassword)
        log("SECURITY", "Security", "Updated account password")
        showToast("Password changed cleanly")
        return null
    }

    fun deactivateAccount() {
        currentUserProfile = currentUserProfile.copy(isDeactivated = true)
        repo.saveUserProfile(currentUserProfile)
        log("SECURITY", "Security", "Account deactivated")
        signOut()
    }

    fun scheduleAccountDeletion() {
        val target = System.currentTimeMillis() + 100L * 86400_000L
        currentUserProfile = currentUserProfile.copy(scheduledDeletionAt = target)
        repo.saveUserProfile(currentUserProfile)
        log("SECURITY", "Security", "Scheduled account deletion (100-day recovery window)")
        showToast("Deletion scheduled in 100 days. Sign back in anytime to restore.")
    }

    fun cancelScheduledDeletion() {
        currentUserProfile = currentUserProfile.copy(scheduledDeletionAt = null)
        repo.saveUserProfile(currentUserProfile)
        showToast("Account deletion cancelled")
    }

    fun exportAllData(): String {
        val json = repo.exportAllDataJson()
        copyToClipboard("DMM Export JSON", json, "Copied studio JSON export to clipboard")
        return json
    }

    // --- Collaborators ---
    fun inviteCollaborator(email: String) {
        val clean = email.trim()
        if (!clean.contains("@") || collaborators.any { it.equals(clean, ignoreCase = true) }) return
        collaborators = listOf(clean) + collaborators
        repo.saveCollaborators(collaborators)
        log("CREATE", "Settings", "Invited collaborator $clean")
        showToast("Invited $clean to studio")
    }

    fun removeCollaborator(email: String) {
        collaborators = collaborators.filterNot { it == email }
        repo.saveCollaborators(collaborators)
    }

    // --- Activity Logging ---
    fun log(action: String, category: String, title: String, details: String = "", status: String = "success") {
        val entry = ActivityLogEntry(
            id = "act_${UUID.randomUUID().toString().take(8)}",
            timestamp = System.currentTimeMillis(),
            action = action,
            category = category,
            title = title,
            details = details,
            status = status
        )
        activityLogs = listOf(entry) + activityLogs
        repo.saveActivityLogs(activityLogs)
    }

    fun clearActivityLogs() {
        activityLogs = emptyList()
        repo.saveActivityLogs(emptyList())
        showToast("Activity log cleared")
    }
}
