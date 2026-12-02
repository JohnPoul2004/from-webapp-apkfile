package com.dmmnetwork.mediastudio.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.ExpandLess
import androidx.compose.material.icons.filled.ExpandMore
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material.icons.filled.Tag
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dmmnetwork.mediastudio.R
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.data.StaticContentData
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.OrderStatus
import com.dmmnetwork.mediastudio.model.SoloParentWidgetConfig
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

@Composable
fun SoloParentScreen(vm: MainViewModel) {
    var welfareId by remember { mutableStateOf(vm.currentUserProfile.welfareIdNumber) }
    var municipality by remember { mutableStateOf(vm.currentUserProfile.soloParentMunicipality) }
    var kidsCount by remember { mutableStateOf(vm.currentUserProfile.soloParentChildrenCount.toString()) }
    var docCategory by remember { mutableStateOf("Solo Parent ID / Certificate") }

    val filePicker = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) {
            val fileName = uri.lastPathSegment ?: "WelfareDocument_${System.currentTimeMillis()}"
            vm.addSoloParentDoc(fileName, docCategory, uri.toString())
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Solo Parent Welfare & Social Portal", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                    OutlinedTextField(value = welfareId, onValueChange = { welfareId = it }, label = { Text("Welfare / DSWD ID Number") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = municipality, onValueChange = { municipality = it }, label = { Text("Municipality / City") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    OutlinedTextField(value = kidsCount, onValueChange = { kidsCount = it.filter { c -> c.isDigit() } }, label = { Text("Dependents Count") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { vm.updateSoloParentInfo(welfareId, municipality, kidsCount.toIntOrNull() ?: 1) }, modifier = Modifier.weight(1f)) {
                            Text("Save Welfare Info")
                        }
                        OutlinedButton(onClick = { filePicker.launch("*/*") }, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Default.AttachFile, null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Attach Doc")
                        }
                    }
                }
            }
        }

        if (vm.soloParentDocs.isNotEmpty()) {
            item {
                Text("Attached Welfare Documents (${vm.soloParentDocs.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
            items(vm.soloParentDocs, key = { it.id }) { doc ->
                Card(shape = RoundedCornerShape(12.dp)) {
                    Row(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(doc.name, fontWeight = FontWeight.Bold)
                            Text(doc.category, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        IconButton(onClick = { vm.deleteSoloParentDoc(doc.id) }) { Icon(Icons.Default.Delete, "Delete") }
                    }
                }
            }
        }

        item {
            Text("Solo Parent Channel Widgets (${StaticContentData.SOLO_PARENT_WIDGETS.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
        }

        items(StaticContentData.SOLO_PARENT_WIDGETS, key = { it.id }) { widget ->
            SoloParentWidgetCard(vm = vm, widget = widget)
        }
    }
}

@Composable
private fun SoloParentWidgetCard(vm: MainViewModel, widget: SoloParentWidgetConfig) {
    var activeLang by remember { mutableStateOf(widget.translations.first().id) }
    var showPass by remember { mutableStateOf(false) }

    Card(shape = RoundedCornerShape(20.dp)) {
        Column {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .background(Brush.horizontalGradient(listOf(Color(widget.accentStartHex), Color(widget.accentEndHex))))
            )
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Surface(color = Color(widget.accentStartHex).copy(alpha = 0.14f), shape = RoundedCornerShape(6.dp)) {
                        Text(widget.badge, color = Color(widget.accentStartHex), style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp))
                    }
                    Text(widget.platformTitle, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(widget.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                Text("DMM Modified Replay • Translations", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)

                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    widget.translations.forEach { t ->
                        FilterChip(selected = activeLang == t.id, onClick = { activeLang = t.id }, label = { Text(t.id) })
                    }
                    FilterChip(selected = activeLang == "All", onClick = { activeLang = "All" }, label = { Text("All") })
                }

                widget.translations.filter { activeLang == "All" || it.id == activeLang }.forEach { t ->
                    Surface(color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), shape = RoundedCornerShape(10.dp), modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Text(t.label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                            Text(t.text, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }

                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Email", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(widget.email, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                    }
                    IconButton(onClick = { vm.copyToClipboard("Email", widget.email, "Copied ${widget.email}") }) {
                        Icon(Icons.Default.ContentCopy, "Copy Email", modifier = Modifier.size(18.dp))
                    }
                }

                Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text("Password", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(if (showPass) widget.password else "••••••••••••••", fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                    }
                    Row {
                        IconButton(onClick = { showPass = !showPass }) {
                            Icon(if (showPass) Icons.Default.VisibilityOff else Icons.Default.Visibility, "Toggle", modifier = Modifier.size(18.dp))
                        }
                        IconButton(onClick = { vm.copyToClipboard("Password", widget.password, "Copied widget password") }) {
                            Icon(Icons.Default.ContentCopy, "Copy Password", modifier = Modifier.size(18.dp))
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun TagsScreen(vm: MainViewModel) {
    val tags = vm.computedTags()
    var renamingTag by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        item {
            Text("Tags Management (${tags.size})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            Text("Tap any #tag to filter studio content, or rename/delete globally.", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        items(tags, key = { it.name }) { tag ->
            Card(
                onClick = {
                    vm.filterTag = tag.name
                    vm.navigate(DashboardSection.Entertainment)
                },
                shape = RoundedCornerShape(14.dp)
            ) {
                Row(modifier = Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Icon(Icons.Default.Tag, null, tint = MaterialTheme.colorScheme.primary)
                        Column {
                            Text("#${tag.name}", fontWeight = FontWeight.Bold)
                            Text("${tag.count} linked items", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    Row {
                        IconButton(onClick = { renamingTag = tag.name }) { Icon(Icons.Default.Edit, "Rename") }
                        IconButton(onClick = { vm.deleteTagEverywhere(tag.name) }) { Icon(Icons.Default.Delete, "Delete") }
                    }
                }
            }
        }
    }

    renamingTag?.let { oldName ->
        var newName by remember(oldName) { mutableStateOf(oldName) }
        AlertDialog(
            onDismissRequest = { renamingTag = null },
            title = { Text("Rename #$oldName") },
            text = { OutlinedTextField(value = newName, onValueChange = { newName = it }, label = { Text("New Tag Name") }, singleLine = true) },
            confirmButton = {
                Button(onClick = {
                    vm.renameTag(oldName, newName)
                    renamingTag = null
                }) { Text("Rename") }
            },
            dismissButton = { OutlinedButton(onClick = { renamingTag = null }) { Text("Cancel") } }
        )
    }
}

@Composable
fun ActivityLogScreen(vm: MainViewModel) {
    val cats = listOf("All", "CREATE", "UPDATE", "DELETE", "AUTH", "SETTINGS", "STATUS_CHANGE")
    var selectedAction by remember { mutableStateOf("All") }
    val fmt = DateTimeFormatter.ofPattern("MMM dd, hh:mm a", Locale.US)

    val filtered = vm.activityLogs.filter { selectedAction == "All" || it.action == selectedAction }

    Column(modifier = Modifier.fillMaxSize()) {
        Row(modifier = Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text("Activity Log (${filtered.size})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            if (vm.activityLogs.isNotEmpty()) {
                OutlinedButton(onClick = { vm.clearActivityLogs() }) { Text("Clear All") }
            }
        }
        Row(modifier = Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            cats.forEach { c -> FilterChip(selected = selectedAction == c, onClick = { selectedAction = c }, label = { Text(c) }) }
        }
        LazyColumn(modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            items(filtered, key = { it.id }) { log ->
                val dateTxt = fmt.format(Instant.ofEpochMilli(log.timestamp).atZone(ZoneId.systemDefault()))
                Card(shape = RoundedCornerShape(12.dp)) {
                    Column(modifier = Modifier.fillMaxWidth().padding(12.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("${log.action} • ${log.category}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                            Text(dateTxt, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(log.title, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}

@Composable
fun CartAndOrdersDialog(vm: MainViewModel, initialTab: Int, onDismiss: () -> Unit) {
    var tab by remember { mutableIntStateOf(initialTab) } // 0 = Cart, 1 = Orders
    var showCheckout by remember { mutableStateOf(false) }

    val subtotal = vm.cartItems.sumOf { it.price * it.quantity }
    val tax = subtotal * 0.08
    val total = subtotal + tax

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            TabRow(selectedTabIndex = tab) {
                Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text("Cart (${vm.cartItems.sumOf { it.quantity }})") })
                Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("Orders (${vm.orders.size})") })
            }
        },
        text = {
            Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                if (tab == 0) {
                    if (vm.cartItems.isEmpty()) {
                        Text("Your shopping cart is empty. Add products from any Products sub-tab!")
                    } else {
                        vm.cartItems.forEach { ci ->
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(ci.title, fontWeight = FontWeight.Bold)
                                    Text("₱${String.format(Locale.US, "%,.2f", ci.price)} x ${ci.quantity}", style = MaterialTheme.typography.bodySmall)
                                }
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    TextButton(onClick = { vm.updateCartQuantity(ci.id, -1) }) { Text("-") }
                                    Text("${ci.quantity}", fontWeight = FontWeight.Bold)
                                    TextButton(onClick = { vm.updateCartQuantity(ci.id, 1) }) { Text("+") }
                                }
                            }
                        }
                        Surface(color = MaterialTheme.colorScheme.surfaceVariant, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Subtotal: ₱${String.format(Locale.US, "%,.2f", subtotal)}")
                                Text("Tax (8%): ₱${String.format(Locale.US, "%,.2f", tax)}")
                                Text("Total: ₱${String.format(Locale.US, "%,.2f", total)}", fontWeight = FontWeight.ExtraBold)
                            }
                        }
                        Button(onClick = { showCheckout = true }, modifier = Modifier.fillMaxWidth()) {
                            Text("Proceed to Checkout")
                        }
                    }
                } else {
                    if (vm.orders.isEmpty()) {
                        Text("No orders placed yet.")
                    } else {
                        vm.orders.forEach { ord ->
                            Card(shape = RoundedCornerShape(12.dp)) {
                                Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text(ord.trackingNumber, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                                        Text(ord.status.label, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                                    }
                                    Text("${ord.items.size} items • Total ₱${String.format(Locale.US, "%,.2f", ord.total)}", style = MaterialTheme.typography.bodySmall)
                                    Text("Ship to: ${ord.shippingAddress}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    if (ord.status != OrderStatus.Delivered) {
                                        TextButton(onClick = { vm.advanceOrderStatus(ord.id) }) {
                                            Icon(Icons.Default.LocalShipping, null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Advance Fulfillment Step")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = { OutlinedButton(onClick = onDismiss) { Text("Close") } }
    )

    if (showCheckout) {
        var street by remember { mutableStateOf(vm.currentUserProfile.billingAddress.street.ifBlank { "123 Broadcast Ave, Quezon City" }) }
        var holder by remember { mutableStateOf(vm.currentUserProfile.fullName) }
        var cardNum by remember { mutableStateOf("") }
        var expiry by remember { mutableStateOf("") }
        var cvv by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { showCheckout = false },
            title = { Text("Secure Card Checkout") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Order Total: ₱${String.format(Locale.US, "%,.2f", total)}", fontWeight = FontWeight.ExtraBold)
                    OutlinedTextField(value = street, onValueChange = { street = it }, label = { Text("Shipping Address") })
                    OutlinedTextField(value = holder, onValueChange = { holder = it }, label = { Text("Cardholder Name") }, singleLine = true)
                    OutlinedTextField(value = cardNum, onValueChange = { cardNum = it.filter { c -> c.isDigit() || c == ' ' }.take(19) }, label = { Text("Card Number (Luhn check)") }, singleLine = true)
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
                        street.isBlank() || holder.isBlank() -> err = "Enter shipping address and cardholder name."
                        !QuotaEngine.isValidLuhn(digits) -> err = "Invalid card number (failed Luhn check)."
                        !QuotaEngine.validateExpiryMMYY(expiry) -> err = "Enter valid future MM/YY."
                        cvv.length !in 3..4 -> err = "Enter 3 or 4 digit CVV."
                        else -> {
                            val brand = QuotaEngine.detectCardBrand(digits)
                            vm.placeOrder(street, "$brand •••• ${digits.takeLast(4)}")
                            showCheckout = false
                            tab = 1
                        }
                    }
                }) { Text("Place Order") }
            },
            dismissButton = { OutlinedButton(onClick = { showCheckout = false }) { Text("Cancel") } }
        )
    }
}

@Composable
fun HelpScreen(vm: MainViewModel) {
    var faqQuery by remember { mutableStateOf("") }
    var expandedFaqId by remember { mutableStateOf<String?>(null) }

    LazyColumn(modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text("DMM Help Center", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            Spacer(Modifier.height(6.dp))
            OutlinedTextField(
                value = faqQuery,
                onValueChange = { faqQuery = it },
                placeholder = { Text("Search FAQs...") },
                leadingIcon = { Icon(Icons.Default.Search, null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(14.dp)
            )
        }
        items(StaticContentData.HELP_TOPICS, key = { it.id }) { topic ->
            Card(shape = RoundedCornerShape(16.dp)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(topic.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text(topic.summary, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    topic.steps.forEachIndexed { idx, s -> Text("${idx + 1}. $s", style = MaterialTheme.typography.bodySmall) }
                    TextButton(onClick = { vm.navigate(topic.target) }) { Text("Open ${topic.target.title} →") }
                }
            }
        }
        item { Text("Frequently Asked Questions", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold) }
        val faqs = StaticContentData.HELP_FAQS.filter { faqQuery.isBlank() || it.question.contains(faqQuery, true) || it.answer.contains(faqQuery, true) }
        items(faqs, key = { it.id }) { faq ->
            val open = expandedFaqId == faq.id
            Card(onClick = { expandedFaqId = if (open) null else faq.id }, shape = RoundedCornerShape(14.dp)) {
                Column(modifier = Modifier.fillMaxWidth().padding(14.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(faq.question, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                        Icon(if (open) Icons.Default.ExpandLess else Icons.Default.ExpandMore, null)
                    }
                    if (open) {
                        Spacer(Modifier.height(6.dp))
                        Text(faq.answer, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@Composable
fun AboutScreen(vm: MainViewModel) {
    LazyColumn(modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Card(shape = RoundedCornerShape(20.dp)) {
                Column(modifier = Modifier.fillMaxWidth().padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Image(painter = painterResource(R.drawable.brand_logo), contentDescription = "DMM Logo", modifier = Modifier.size(64.dp).clip(RoundedCornerShape(14.dp)))
                    Text("DMM Media Studio", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                    Text("DMM Network Philippines • v2.5.0", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(
                        "A unified native digital broadcasting, publishing, catch-now storytelling, RTMP stream management, and community workspace.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                }
            }
        }
        item {
            Card(shape = RoundedCornerShape(16.dp)) {
                Row(modifier = Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("Official Support Email", fontWeight = FontWeight.Bold)
                        Text("support@dmm-network.app", style = MaterialTheme.typography.bodySmall)
                    }
                    OutlinedButton(onClick = { vm.copyToClipboard("Support Email", "support@dmm-network.app", "Copied support email") }) {
                        Text("Copy")
                    }
                }
            }
        }
    }
}

@Composable
fun PolicyDocumentScreen(title: String, sections: List<StaticContentData.PolicySection>) {
    LazyColumn(modifier = Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            Text("DMM Network Philippines • Official Platform Guidelines", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        items(sections, key = { it.number }) { sec ->
            Card(shape = RoundedCornerShape(16.dp)) {
                Column(modifier = Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text("${sec.number}. ${sec.title}", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text(sec.body, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}
