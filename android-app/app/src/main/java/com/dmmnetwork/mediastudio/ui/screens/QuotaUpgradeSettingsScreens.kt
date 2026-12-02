package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Autorenew
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CreditCard
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.model.AppLanguage
import com.dmmnetwork.mediastudio.model.BillingAddressInfo
import com.dmmnetwork.mediastudio.model.BillingCycle
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.PlanCategory
import com.dmmnetwork.mediastudio.model.QuotaTierName
import com.dmmnetwork.mediastudio.model.ThemeColorAccent
import com.dmmnetwork.mediastudio.model.ThemeMode
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun QuotaScreen(vm: MainViewModel) {
    val tierConfig = QuotaEngine.getConfig(vm.activeTier)
    val effective = vm.effectiveCounts()
    val usedItems = vm.totalEffectiveUsedItems()
    val limit = tierConfig.totalItemsLimit.coerceAtLeast(1)
    val usagePct = ((usedItems.toDouble() / limit) * 100.0).coerceIn(0.0, 100.0)
    val usedBytes = vm.totalEffectiveUsedBytes()
    val storagePct = ((usedBytes.toDouble() / tierConfig.totalStorageBytes) * 100.0).coerceIn(0.0, 100.0)

    val (aiPromptLimit, aiPromptUnlim) = QuotaEngine.getGeminiPromptLimit(vm.activeTier)
    val (aiImageLimit, aiImageUnlim) = QuotaEngine.getGeminiImageLimit(vm.activeTier)

    val countdown = QuotaEngine.formatCountdown(vm.billingCycleState.nextResetAt, vm.currentTickMillis)
    val fmt = DateTimeFormatter.ofPattern("MMM dd, yyyy • hh:mm a", Locale.US)
    val zone = runCatching { ZoneId.of(vm.billingCycleState.timeZoneId) }.getOrDefault(ZoneId.systemDefault())
    val nextResetLabel = fmt.format(Instant.ofEpochMilli(vm.billingCycleState.nextResetAt).atZone(zone))

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(modifier = Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column {
                            Text("QUOTA OVERVIEW", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.ExtraBold)
                            Text("${tierConfig.name.name} Plan (${vm.quotaStatusLabel()})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                        }
                        Button(onClick = { vm.navigate(DashboardSection.Upgrade) }) {
                            Text("Upgrade")
                        }
                    }

                    Text("Used: $usedItems / $limit items (${String.format(Locale.US, "%.1f", usagePct)}%)", fontWeight = FontWeight.Bold)
                    LinearProgressIndicator(progress = { (usagePct / 100.0).toFloat() }, modifier = Modifier.fillMaxWidth().height(8.dp).clip(CircleShape))

                    Text("Storage: ${QuotaEngine.formatStorageSize(usedBytes)} / ${QuotaEngine.formatStorageSize(tierConfig.totalStorageBytes)}", style = MaterialTheme.typography.bodySmall)
                    LinearProgressIndicator(progress = { (storagePct / 100.0).toFloat() }, modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape))

                    Surface(color = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f), shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Default.Autorenew, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp))
                                Text("Automatic Monthly Reset Active (${vm.billingCycleState.timeZoneId})", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                            }
                            Text("Cycle: ${vm.billingCycleState.cycleId} • Next Reset in $countdown", style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                            Text("Scheduled: $nextResetLabel (Anchor Day ${vm.billingCycleState.anchorDay})", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }

                    OutlinedButton(onClick = { vm.checkAndPerformMonthlyResetIfNeeded(forceNow = true) }, modifier = Modifier.fillMaxWidth()) {
                        Icon(Icons.Default.Refresh, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Trigger Monthly Cycle Reset Now")
                    }
                }
            }
        }

        item {
            Card(shape = RoundedCornerShape(18.dp)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Category Allowances", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    QuotaCategoryRow("Videos", effective["videos"] ?: 0, tierConfig.limits.videos)
                    QuotaCategoryRow("Showbiz News", effective["news"] ?: 0, tierConfig.limits.news)
                    QuotaCategoryRow("Photos", effective["photos"] ?: 0, tierConfig.limits.photos)
                    QuotaCategoryRow("Polls", effective["polls"] ?: 0, tierConfig.limits.polls)
                    QuotaCategoryRow("Quizzes", effective["quiz"] ?: 0, tierConfig.limits.quiz)
                    QuotaCategoryRow("Shorts", effective["shorts"] ?: 0, tierConfig.limits.shorts)
                    QuotaCategoryRow("Products", effective["products"] ?: 0, tierConfig.limits.products)
                    QuotaCategoryRow("Pages", effective["pages"] ?: 0, tierConfig.limits.pages)
                    QuotaCategoryRow("Events", effective["events"] ?: 0, tierConfig.limits.events)
                    QuotaCategoryRow("AI Prompts (Monthly)", vm.monthlyPromptsUsed, if (aiPromptUnlim) 10000 else aiPromptLimit, isUnlimited = aiPromptUnlim)
                    QuotaCategoryRow("AI Images (Monthly)", vm.monthlyImagesUsed, if (aiImageUnlim) 5000 else aiImageLimit, isUnlimited = aiImageUnlim)
                }
            }
        }

        item {
            Text("Monthly Reset History (${vm.quotaResetHistory.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        }

        items(vm.quotaResetHistory, key = { it.id }) { hist ->
            Card(shape = RoundedCornerShape(12.dp)) {
                Column(modifier = Modifier.fillMaxWidth().padding(12.dp)) {
                    Text("Cycle ${hist.cycleId} • ${hist.tierName} Plan", fontWeight = FontWeight.Bold)
                    Text("${hist.note} (Prev used: ${hist.previousUsed})", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable
private fun QuotaCategoryRow(label: String, used: Int, limit: Int, isUnlimited: Boolean = false) {
    val pct = if (isUnlimited) 0.1f else (used.toFloat() / limit.coerceAtLeast(1).toFloat()).coerceIn(0f, 1f)
    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
            Text(if (isUnlimited) "$used / Unlimited" else "$used / $limit", style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold)
        }
        LinearProgressIndicator(progress = { pct }, modifier = Modifier.fillMaxWidth().height(5.dp).clip(CircleShape))
    }
}

@Composable
fun UpgradeScreen(vm: MainViewModel) {
    var billingCycle by remember { mutableStateOf(BillingCycle.Monthly) }
    var selectedCategory by remember { mutableStateOf<PlanCategory?>(null) }
    var checkoutTier by remember { mutableStateOf<QuotaTierName?>(null) }

    val plans = QuotaTierName.entries.filter { selectedCategory == null || QuotaEngine.getPlanCategory(it) == selectedCategory }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Choose Your Studio Plan", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            Spacer(Modifier.height(6.dp))
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                BillingCycle.entries.forEach { cycle ->
                    FilterChip(selected = billingCycle == cycle, onClick = { billingCycle = cycle }, label = { Text(cycle.label) })
                }
            }
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                FilterChip(selected = selectedCategory == null, onClick = { selectedCategory = null }, label = { Text("All 13 Plans") })
                PlanCategory.entries.forEach { cat ->
                    FilterChip(selected = selectedCategory == cat, onClick = { selectedCategory = cat }, label = { Text(cat.label) })
                }
            }
        }

        items(plans, key = { it.name }) { tierName ->
            val cfg = QuotaEngine.getConfig(tierName)
            val isActive = vm.activeTier == tierName
            val accent = Color(cfg.accentHex)
            Card(
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(if (isActive || cfg.isPopular) 2.dp else 1.dp, if (isActive) accent else MaterialTheme.colorScheme.outline)
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Surface(color = accent.copy(alpha = 0.14f), shape = CircleShape) {
                                Icon(Icons.Default.Star, null, tint = accent, modifier = Modifier.padding(6.dp).size(18.dp))
                            }
                            Column {
                                Text(cfg.name.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                                Text(cfg.tagline, style = MaterialTheme.typography.labelSmall, color = accent, fontWeight = FontWeight.Bold)
                            }
                        }
                        Text("${QuotaEngine.getPriceForCycle(tierName, billingCycle)}${billingCycle.suffix}", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Black)
                    }
                    Text(cfg.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(
                        "${cfg.totalStorageLabel} • ${QuotaEngine.formatStorageSize(cfg.totalStorageBytes)} • Videos: ${cfg.limits.videos} • Photos: ${cfg.limits.photos}",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold
                    )
                    Button(
                        onClick = {
                            if (tierName == QuotaTierName.Free) vm.selectQuotaTier(QuotaTierName.Free)
                            else checkoutTier = tierName
                        },
                        enabled = !isActive,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp)
                    ) {
                        Text(if (isActive) "Current Active Plan" else "Select ${tierName.name}")
                    }
                }
            }
        }
    }

    checkoutTier?.let { target ->
        var holder by remember { mutableStateOf(vm.currentUserProfile.fullName) }
        var cardNum by remember { mutableStateOf("") }
        var expiry by remember { mutableStateOf("") }
        var cvv by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { checkoutTier = null },
            title = { Text("Upgrade to ${target.name} Plan") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Billing: ${QuotaEngine.getPriceForCycle(target, billingCycle)}${billingCycle.suffix}", fontWeight = FontWeight.Bold)
                    OutlinedTextField(value = holder, onValueChange = { holder = it }, label = { Text("Cardholder Name") }, singleLine = true)
                    OutlinedTextField(value = cardNum, onValueChange = { cardNum = it.filter { c -> c.isDigit() || c == ' ' }.take(19) }, label = { Text("Card Number (Luhn validated)") }, singleLine = true)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(value = expiry, onValueChange = { expiry = it.take(5) }, label = { Text("MM/YY") }, singleLine = true, modifier = Modifier.weight(1f))
                        OutlinedTextField(value = cvv, onValueChange = { cvv = it.filter { c -> c.isDigit() }.take(4) }, label = { Text("CVV") }, singleLine = true, modifier = Modifier.weight(1f))
                    }
                    err?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                }
            },
            confirmButton = {
                Button(onClick = {
                    val digits = cardNum.filter { it.isDigit() }
                    when {
                        holder.isBlank() -> err = "Enter cardholder name."
                        !QuotaEngine.isValidLuhn(digits) -> err = "Enter a valid card number (Luhn check failed)."
                        !QuotaEngine.validateExpiryMMYY(expiry) -> err = "Enter valid future MM/YY expiry."
                        cvv.length !in 3..4 -> err = "Enter 3 or 4 digit CVV."
                        else -> {
                            vm.selectQuotaTier(target)
                            checkoutTier = null
                        }
                    }
                }) { Text("Confirm & Upgrade") }
            },
            dismissButton = { OutlinedButton(onClick = { checkoutTier = null }) { Text("Cancel") } }
        )
    }
}

@Composable
fun SettingsScreen(vm: MainViewModel) {
    val tabs = listOf("Profile", "Appearance", "Billing", "Notifications", "Data", "Security")
    var selectedTab by remember { mutableIntStateOf(0) }

    Column(modifier = Modifier.fillMaxSize()) {
        ScrollableTabRow(selectedTabIndex = selectedTab, edgePadding = 12.dp) {
            tabs.forEachIndexed { idx, title ->
                Tab(selected = selectedTab == idx, onClick = { selectedTab = idx }, text = { Text(title) })
            }
        }
        Column(modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            when (selectedTab) {
                0 -> {
                    var fullName by remember { mutableStateOf(vm.currentUserProfile.fullName) }
                    var username by remember { mutableStateOf(vm.currentUserProfile.username) }
                    var bio by remember { mutableStateOf(vm.currentUserProfile.bio) }
                    var photoUrl by remember { mutableStateOf(vm.currentUserProfile.photoUrl) }
                    var msg by remember { mutableStateOf<String?>(null) }

                    OutlinedTextField(value = fullName, onValueChange = { fullName = it }, label = { Text("Display Name (100-day lock)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = username, onValueChange = { username = it }, label = { Text("@Username") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = photoUrl, onValueChange = { photoUrl = it }, label = { Text("Avatar URL (1-year lock)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = bio, onValueChange = { bio = it }, label = { Text("Creator Bio") }, minLines = 3, modifier = Modifier.fillMaxWidth())

                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Testing: Bypass 1-yr / 100-day locks", style = MaterialTheme.typography.bodySmall)
                        Switch(checked = vm.testingBypassLocks, onCheckedChange = { vm.testingBypassLocks = it })
                    }
                    msg?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                    Button(onClick = { msg = vm.updateProfileInfo(fullName, username, bio, photoUrl) }, modifier = Modifier.fillMaxWidth()) {
                        Text("Save Profile Changes")
                    }
                }
                1 -> {
                    Text("Theme Mode", fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        ThemeMode.entries.forEach { m ->
                            FilterChip(selected = vm.themeMode == m, onClick = { vm.setThemeMode(m) }, label = { Text(m.label) })
                        }
                    }
                    Text("Studio Accent Color", fontWeight = FontWeight.Bold)
                    ThemeColorAccent.entries.forEach { accent ->
                        Row(
                            modifier = Modifier.fillMaxWidth().clickable { vm.setThemeColorAccent(accent) }.padding(vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Box(modifier = Modifier.size(22.dp).clip(CircleShape).background(Color(accent.hexColor)))
                                Text(accent.label)
                            }
                            if (vm.themeColor == accent) Icon(Icons.Default.Check, null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                    Text("App Language", fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        AppLanguage.entries.forEach { lang ->
                            FilterChip(selected = vm.appLanguage == lang, onClick = { vm.setLanguage(lang) }, label = { Text(lang.label) })
                        }
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("Show Detailed KPI Metrics on Home")
                        Switch(checked = vm.showDetailedKpi, onCheckedChange = { vm.setShowDetailedKpiMetrics(it) })
                    }
                }
                2 -> {
                    var holder by remember { mutableStateOf(vm.currentUserProfile.paymentMethod.cardholderName) }
                    var cardNum by remember { mutableStateOf("") }
                    var expiry by remember { mutableStateOf(vm.currentUserProfile.paymentMethod.expiry) }
                    var street by remember { mutableStateOf(vm.currentUserProfile.billingAddress.street) }
                    var city by remember { mutableStateOf(vm.currentUserProfile.billingAddress.city) }
                    var country by remember { mutableStateOf(vm.currentUserProfile.billingAddress.country) }
                    var err by remember { mutableStateOf<String?>(null) }

                    if (vm.currentUserProfile.paymentMethod.maskedNumber.isNotBlank()) {
                        Surface(color = MaterialTheme.colorScheme.surfaceVariant, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                            Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                                Icon(Icons.Default.CreditCard, null)
                                Text("Saved: ${vm.currentUserProfile.paymentMethod.brand} ${vm.currentUserProfile.paymentMethod.maskedNumber} (Exp ${vm.currentUserProfile.paymentMethod.expiry})", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                    OutlinedTextField(value = holder, onValueChange = { holder = it }, label = { Text("Cardholder Name") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = cardNum, onValueChange = { cardNum = it }, label = { Text("New Card Number (optional)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = expiry, onValueChange = { expiry = it }, label = { Text("Expiry (MM/YY)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = street, onValueChange = { street = it }, label = { Text("Street Address") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("City") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = country, onValueChange = { country = it }, label = { Text("Country") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    err?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }
                    Button(onClick = {
                        err = vm.updatePaymentAndBilling(holder, cardNum, expiry, BillingAddressInfo(street, city, "", "", country))
                    }, modifier = Modifier.fillMaxWidth()) {
                        Text("Save Payment & Billing")
                    }
                }
                3 -> {
                    val np = vm.currentUserProfile.notifications
                    NotificationToggleRow("Email Activity Digest", np.emailDigest) { vm.updateNotificationPrefs(np.copy(emailDigest = it)) }
                    NotificationToggleRow("New Comments Alerts", np.newComments) { vm.updateNotificationPrefs(np.copy(newComments = it)) }
                    NotificationToggleRow("Poll & Quiz Participation", np.pollVotes) { vm.updateNotificationPrefs(np.copy(pollVotes = it)) }
                    NotificationToggleRow("Quota Threshold Alerts", np.quotaAlerts) { vm.updateNotificationPrefs(np.copy(quotaAlerts = it)) }
                    NotificationToggleRow("Security Login Alerts", np.securityAlerts) { vm.updateNotificationPrefs(np.copy(securityAlerts = it)) }
                }
                4 -> {
                    var inviteEmail by remember { mutableStateOf("") }
                    Button(onClick = { vm.exportAllData() }, modifier = Modifier.fillMaxWidth()) {
                        Icon(Icons.Default.Download, null)
                        Spacer(Modifier.width(8.dp))
                        Text("Export Full Studio JSON Snapshot")
                    }
                    Text("Workspace Collaborators (${vm.collaborators.size})", fontWeight = FontWeight.Bold)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        OutlinedTextField(value = inviteEmail, onValueChange = { inviteEmail = it }, label = { Text("Collaborator Email") }, singleLine = true, modifier = Modifier.weight(1f))
                        Button(onClick = { vm.inviteCollaborator(inviteEmail); inviteEmail = "" }) { Text("Invite") }
                    }
                    vm.collaborators.forEach { email ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(email)
                            IconButton(onClick = { vm.removeCollaborator(email) }) { Icon(Icons.Default.Delete, "Remove") }
                        }
                    }
                }
                5 -> {
                    var newEmail by remember { mutableStateOf(vm.currentUserProfile.email) }
                    var newPass by remember { mutableStateOf("") }
                    var secMsg by remember { mutableStateOf<String?>(null) }

                    OutlinedTextField(value = newEmail, onValueChange = { newEmail = it }, label = { Text("Account Email") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Button(onClick = { secMsg = vm.changeAccountEmail(newEmail) }, modifier = Modifier.fillMaxWidth()) { Text("Update Email") }

                    OutlinedTextField(value = newPass, onValueChange = { newPass = it }, label = { Text("New Strong Password") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Button(onClick = { secMsg = vm.changePassword(newPass); if (secMsg == null) newPass = "" }, modifier = Modifier.fillMaxWidth()) { Text("Change Password") }

                    secMsg?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall) }

                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(onClick = { vm.deactivateAccount() }, modifier = Modifier.fillMaxWidth()) {
                        Text("Deactivate Account (Pause Access)")
                    }
                    if (vm.currentUserProfile.scheduledDeletionAt == null) {
                        OutlinedButton(onClick = { vm.scheduleAccountDeletion() }, modifier = Modifier.fillMaxWidth()) {
                            Text("Schedule Account Deletion (100-Day Window)", color = MaterialTheme.colorScheme.error)
                        }
                    } else {
                        Button(onClick = { vm.cancelScheduledDeletion() }, modifier = Modifier.fillMaxWidth()) {
                            Text("Cancel Scheduled Deletion & Restore")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NotificationToggleRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyMedium)
        Switch(checked = checked, onCheckedChange = onChange)
    }
}
