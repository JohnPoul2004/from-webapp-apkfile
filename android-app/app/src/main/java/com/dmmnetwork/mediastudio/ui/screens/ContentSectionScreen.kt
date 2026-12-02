package com.dmmnetwork.mediastudio.ui.screens

import android.content.Intent
import android.net.Uri
import android.widget.MediaController
import android.widget.VideoView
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
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.ArrowForward
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Archive
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.OpenInNew
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.RestoreFromTrash
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.Sort
import androidx.compose.material.icons.filled.ViewAgenda
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import coil.compose.AsyncImage
import com.dmmnetwork.mediastudio.model.ContentItem
import com.dmmnetwork.mediastudio.model.ContentSortBy
import com.dmmnetwork.mediastudio.model.ContentViewMode
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.OtherPhotoItem
import com.dmmnetwork.mediastudio.model.PollData
import com.dmmnetwork.mediastudio.model.PollOption
import com.dmmnetwork.mediastudio.model.ProductData
import com.dmmnetwork.mediastudio.model.QuizData
import com.dmmnetwork.mediastudio.model.QuizQuestion
import com.dmmnetwork.mediastudio.model.SubTab
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import kotlinx.coroutines.delay
import java.util.Locale

@Composable
fun ContentSectionScreen(
    vm: MainViewModel,
    selectedItemForView: ContentItem?,
    onSelectItemForView: (ContentItem?) -> Unit,
    showCreateEditor: Boolean,
    onSetShowCreateEditor: (Boolean) -> Unit
) {
    var editingItem by remember { mutableStateOf<ContentItem?>(null) }
    var showTrashArchiveDialog by remember { mutableStateOf(false) }
    var bulkMode by remember { mutableStateOf(false) }
    var selectedIds by remember { mutableStateOf<Set<String>>(emptySet()) }
    var showSortMenu by remember { mutableStateOf(false) }
    var localSearch by remember { mutableStateOf("") }

    Column(modifier = Modifier.fillMaxSize()) {
        // SubTab Strip
        ScrollableTabRow(
            selectedTabIndex = SubTab.entries.indexOf(vm.activeSubTab),
            edgePadding = 12.dp
        ) {
            SubTab.entries.forEach { tab ->
                Tab(
                    selected = vm.activeSubTab == tab,
                    onClick = {
                        vm.activeSubTab = tab
                        selectedIds = emptySet()
                    },
                    text = { Text(tab.label, fontWeight = FontWeight.Bold) }
                )
            }
        }

        if (vm.activeSubTab == SubTab.NewsRtmp) {
            NewsRtmpEndpointsScreen(vm)
            return
        }

        // Toolbar
        Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = localSearch,
                    onValueChange = { localSearch = it },
                    placeholder = { Text("Search ${vm.activeSubTab.label}...") },
                    leadingIcon = { Icon(Icons.Default.Search, null, modifier = Modifier.size(18.dp)) },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp)
                )
                Button(
                    onClick = {
                        editingItem = null
                        onSetShowCreateEditor(true)
                    },
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Icon(Icons.Default.Add, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Create", fontWeight = FontWeight.Bold)
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Box {
                    OutlinedButton(onClick = { showSortMenu = true }, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)) {
                        Icon(Icons.Default.Sort, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(vm.contentSortBy.label, style = MaterialTheme.typography.labelMedium)
                    }
                    DropdownMenu(expanded = showSortMenu, onDismissRequest = { showSortMenu = false }) {
                        ContentSortBy.entries.forEach { sort ->
                            DropdownMenuItem(
                                text = { Text(sort.label) },
                                onClick = {
                                    vm.setSortBy(sort)
                                    showSortMenu = false
                                }
                            )
                        }
                    }
                }

                FilterChip(
                    selected = vm.contentViewMode == ContentViewMode.Card,
                    onClick = { vm.setViewMode(ContentViewMode.Card) },
                    label = { Icon(Icons.Default.ViewAgenda, "Card", modifier = Modifier.size(16.dp)) }
                )
                FilterChip(
                    selected = vm.contentViewMode == ContentViewMode.Grid,
                    onClick = { vm.setViewMode(ContentViewMode.Grid) },
                    label = { Icon(Icons.Default.GridView, "Grid", modifier = Modifier.size(16.dp)) }
                )
                FilterChip(
                    selected = vm.contentViewMode == ContentViewMode.List,
                    onClick = { vm.setViewMode(ContentViewMode.List) },
                    label = { Icon(Icons.Default.List, "List", modifier = Modifier.size(16.dp)) }
                )

                FilterChip(
                    selected = bulkMode,
                    onClick = {
                        bulkMode = !bulkMode
                        selectedIds = emptySet()
                    },
                    label = { Text("Select") }
                )

                OutlinedButton(
                    onClick = { showTrashArchiveDialog = true },
                    contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Default.DeleteOutline, null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    val trashedCount = vm.contentItems.count { it.deletedAt != null }
                    Text("Trash ($trashedCount)", style = MaterialTheme.typography.labelMedium)
                }

                vm.filterTag?.let { activeTag ->
                    FilterChip(
                        selected = true,
                        onClick = { vm.filterTag = null },
                        label = { Text("#$activeTag ✕") }
                    )
                }
            }

            if (bulkMode && selectedIds.isNotEmpty()) {
                Surface(
                    color = MaterialTheme.colorScheme.errorContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("${selectedIds.size} selected", fontWeight = FontWeight.Bold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = {
                                vm.bulkMoveToTrash(selectedIds)
                                selectedIds = emptySet()
                                bulkMode = false
                            }) {
                                Text("Trash Selected")
                            }
                        }
                    }
                }
            }
        }

        val itemsList = remember(vm.contentItems, vm.activeSection, vm.activeSubTab, localSearch, vm.contentSortBy, vm.filterTag) {
            val base = vm.contentItems.filter { item ->
                item.deletedAt == null &&
                    !item.isArchived &&
                    (item.section == vm.activeSection || vm.activeSection == DashboardSection.Entertainment && item.subTab == vm.activeSubTab) &&
                    item.subTab == vm.activeSubTab &&
                    (localSearch.isBlank() || item.title.contains(localSearch, ignoreCase = true) || item.description.contains(localSearch, ignoreCase = true)) &&
                    (vm.filterTag == null || item.tags.any { it.equals(vm.filterTag, ignoreCase = true) })
            }
            when (vm.contentSortBy) {
                ContentSortBy.Newest -> base.sortedByDescending { it.createdAt }
                ContentSortBy.Oldest -> base.sortedBy { it.createdAt }
                ContentSortBy.TitleAZ -> base.sortedBy { it.title.lowercase() }
                ContentSortBy.PriceHigh -> base.sortedByDescending { it.productData?.price ?: 0.0 }
                ContentSortBy.PriceLow -> base.sortedBy { it.productData?.price ?: Double.MAX_VALUE }
            }
        }

        if (itemsList.isEmpty()) {
            Box(modifier = Modifier.fillMaxSize().padding(32.dp), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text(
                        "No ${vm.activeSubTab.label} in ${vm.activeSection.title} yet",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Button(onClick = {
                        editingItem = null
                        onSetShowCreateEditor(true)
                    }) {
                        Icon(Icons.Default.Add, null)
                        Spacer(Modifier.width(6.dp))
                        Text("Create ${vm.activeSubTab.label}")
                    }
                }
            }
        } else {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                if (vm.contentViewMode == ContentViewMode.Grid) {
                    val rows = itemsList.chunked(2)
                    items(rows) { rowItems ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            rowItems.forEach { item ->
                                Box(modifier = Modifier.weight(1f)) {
                                    ContentItemCard(
                                        item = item,
                                        compact = true,
                                        bulkMode = bulkMode,
                                        isSelected = item.id in selectedIds,
                                        onToggleSelect = {
                                            selectedIds = if (item.id in selectedIds) selectedIds - item.id else selectedIds + item.id
                                        },
                                        onOpen = {
                                            vm.incrementViewContent(item.id)
                                            onSelectItemForView(item)
                                        },
                                        onEdit = { editingItem = item; onSetShowCreateEditor(true) },
                                        onDelete = { vm.moveToTrash(item.id) },
                                        onArchive = { vm.toggleArchive(item.id) },
                                        onAddToCart = { vm.addToCart(item) }
                                    )
                                }
                            }
                            if (rowItems.size == 1) Spacer(modifier = Modifier.weight(1f))
                        }
                    }
                } else {
                    items(itemsList, key = { it.id }) { item ->
                        ContentItemCard(
                            item = item,
                            compact = vm.contentViewMode == ContentViewMode.List,
                            bulkMode = bulkMode,
                            isSelected = item.id in selectedIds,
                            onToggleSelect = {
                                selectedIds = if (item.id in selectedIds) selectedIds - item.id else selectedIds + item.id
                            },
                            onOpen = {
                                vm.incrementViewContent(item.id)
                                onSelectItemForView(item)
                            },
                            onEdit = { editingItem = item; onSetShowCreateEditor(true) },
                            onDelete = { vm.moveToTrash(item.id) },
                            onArchive = { vm.toggleArchive(item.id) },
                            onAddToCart = { vm.addToCart(item) }
                        )
                    }
                }
            }
        }
    }

    if (showCreateEditor) {
        ContentEditorDialog(
            vm = vm,
            existing = editingItem,
            onDismiss = {
                editingItem = null
                onSetShowCreateEditor(false)
            }
        )
    }

    selectedItemForView?.let { viewed ->
        val freshItem = vm.contentItems.find { it.id == viewed.id } ?: viewed
        ContentDetailViewerDialog(
            vm = vm,
            item = freshItem,
            onDismiss = { onSelectItemForView(null) }
        )
    }

    if (showTrashArchiveDialog) {
        TrashAndArchivesDialog(vm = vm, onDismiss = { showTrashArchiveDialog = false })
    }
}

@Composable
private fun ContentItemCard(
    item: ContentItem,
    compact: Boolean,
    bulkMode: Boolean,
    isSelected: Boolean,
    onToggleSelect: () -> Unit,
    onOpen: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    onArchive: () -> Unit,
    onAddToCart: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable { if (bulkMode) onToggleSelect() else onOpen() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
    ) {
        Column {
            if (!compact && item.coverPhoto.isNotBlank()) {
                AsyncImage(
                    model = item.coverPhoto,
                    contentDescription = item.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f)
                )
            }
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (bulkMode) {
                            Checkbox(checked = isSelected, onCheckedChange = { onToggleSelect() })
                        }
                        Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(6.dp)) {
                            Text(
                                item.status,
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                            )
                        }
                    }
                    Row {
                        IconButton(onClick = onEdit, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Default.Edit, "Edit", modifier = Modifier.size(16.dp))
                        }
                        IconButton(onClick = onArchive, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Default.Archive, "Archive", modifier = Modifier.size(16.dp))
                        }
                        IconButton(onClick = onDelete, modifier = Modifier.size(30.dp)) {
                            Icon(Icons.Default.Delete, "Trash", modifier = Modifier.size(16.dp))
                        }
                    }
                }

                Text(item.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(item.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2, overflow = TextOverflow.Ellipsis)

                if (item.productData != null) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text(
                                "${item.productData.currency}${String.format(Locale.US, "%,.2f", item.productData.price)}",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = Color(0xFF059669)
                            )
                            item.productData.originalPrice?.let { orig ->
                                Text(
                                    "${item.productData.currency}${String.format(Locale.US, "%,.2f", orig)}",
                                    style = MaterialTheme.typography.bodySmall,
                                    textDecoration = TextDecoration.LineThrough,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                        FilledTonalButton(onClick = onAddToCart, contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)) {
                            Icon(Icons.Default.ShoppingBag, null, modifier = Modifier.size(15.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Add", style = MaterialTheme.typography.labelMedium)
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ContentDetailViewerDialog(
    vm: MainViewModel,
    item: ContentItem,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var commentText by remember { mutableStateOf("") }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false)
    ) {
        Surface(
            modifier = Modifier.fillMaxSize(),
            color = MaterialTheme.colorScheme.background
        ) {
            Column(modifier = Modifier.fillMaxSize()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(MaterialTheme.colorScheme.surface)
                        .padding(horizontal = 12.dp, vertical = 10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.weight(1f)) {
                        IconButton(onClick = onDismiss) { Icon(Icons.Default.Close, "Close") }
                        Column {
                            Text(item.subTab.label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                            Text(item.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                    }
                    IconButton(onClick = { vm.toggleLikeContent(item.id) }) {
                        Icon(
                            if (item.isLiked) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                            "Like",
                            tint = if (item.isLiked) Color(0xFFE11D48) else MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    // 1. Videos / Shorts native player OR External app launch
                    if (item.subTab == SubTab.Videos || item.subTab == SubTab.Shorts) {
                        val isDirectVideo = item.mediaUrl.endsWith(".mp4", true) ||
                            item.mediaUrl.endsWith(".webm", true) ||
                            item.mediaUrl.contains("gtv-videos-bucket")
                        if (isDirectVideo) {
                            Surface(
                                shape = RoundedCornerShape(16.dp),
                                color = Color.Black,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .aspectRatio(if (item.subTab == SubTab.Shorts) 9f / 14f else 16f / 9f)
                            ) {
                                AndroidView(
                                    factory = { ctx ->
                                        VideoView(ctx).apply {
                                            setVideoURI(Uri.parse(item.mediaUrl))
                                            val controller = MediaController(ctx)
                                            controller.setAnchorView(this)
                                            setMediaController(controller)
                                            start()
                                        }
                                    },
                                    modifier = Modifier.fillMaxSize()
                                )
                            }
                        } else if (item.coverPhoto.isNotBlank()) {
                            AsyncImage(
                                model = item.coverPhoto,
                                contentDescription = item.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(16.dp))
                            )
                        }

                        if (item.mediaUrl.isNotBlank()) {
                            OutlinedButton(
                                onClick = {
                                    runCatching {
                                        context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(item.mediaUrl)))
                                    }.onFailure {
                                        vm.copyToClipboard("Media URL", item.mediaUrl, "Copied media URL to clipboard")
                                    }
                                },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Icon(Icons.Default.OpenInNew, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(6.dp))
                                Text("Open Stream Source Externally")
                            }
                        }
                    }

                    // 2. Photos: Slideshow + Stacked View ("Number Badge -> 16:9 Photo -> Title -> Description")
                    if (item.subTab == SubTab.Photos) {
                        val photos = item.extraPhotos.ifEmpty {
                            if (item.coverPhoto.isNotBlank()) listOf(OtherPhotoItem("cover", item.coverPhoto, item.title, item.description)) else emptyList()
                        }
                        if (photos.isNotEmpty()) {
                            SlideshowCard(photos)
                            Text("Stacked Photo Gallery (${photos.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                            photos.forEachIndexed { index, photo ->
                                Card(
                                    shape = RoundedCornerShape(16.dp),
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                                ) {
                                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                        // 1. Number Badge
                                        Surface(
                                            color = MaterialTheme.colorScheme.primaryContainer,
                                            shape = CircleShape
                                        ) {
                                            Text(
                                                text = "${index + 1} of ${photos.size}",
                                                style = MaterialTheme.typography.labelSmall,
                                                fontWeight = FontWeight.ExtraBold,
                                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                            )
                                        }
                                        // 2. 16:9 Photo
                                        AsyncImage(
                                            model = photo.url,
                                            contentDescription = photo.title,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .aspectRatio(16f / 9f)
                                                .clip(RoundedCornerShape(12.dp))
                                        )
                                        // 3. Title
                                        Text(
                                            text = photo.title.ifBlank { item.title },
                                            style = MaterialTheme.typography.titleMedium,
                                            fontWeight = FontWeight.Bold
                                        )
                                        // 4. Description
                                        Text(
                                            text = photo.description.ifBlank { item.description },
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                }
                            }
                        }
                    } else if (item.subTab != SubTab.Videos && item.subTab != SubTab.Shorts && item.coverPhoto.isNotBlank()) {
                        AsyncImage(
                            model = item.coverPhoto,
                            contentDescription = item.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(16.dp))
                        )
                    }

                    // 3. Poll Viewer
                    item.pollData?.let { poll ->
                        val totalVotes = poll.options.sumOf { it.votes }.coerceAtLeast(1)
                        Card(shape = RoundedCornerShape(16.dp)) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Text(poll.question, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                poll.options.forEach { opt ->
                                    val pct = (opt.votes * 100f / totalVotes)
                                    val selected = poll.votedOptionId == opt.id
                                    Surface(
                                        onClick = { vm.voteInPoll(item.id, opt.id) },
                                        shape = RoundedCornerShape(12.dp),
                                        border = BorderStroke(
                                            if (selected) 2.dp else 1.dp,
                                            if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline
                                        )
                                    ) {
                                        Column(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                                Text(opt.text, fontWeight = FontWeight.SemiBold)
                                                Text("${opt.votes} (${pct.toInt()}%)", fontWeight = FontWeight.Bold)
                                            }
                                            LinearProgressIndicator(
                                                progress = { (pct / 100f).coerceIn(0f, 1f) },
                                                modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape)
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }

                    // 4. Quiz Viewer
                    item.quizData?.let { quiz ->
                        QuizInteractiveCard(quiz = quiz, onSubmitScore = { pct -> vm.recordQuizResult(item.id, pct) })
                    }

                    // 5. Product Viewer
                    item.productData?.let { prod ->
                        Card(shape = RoundedCornerShape(16.dp)) {
                            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Text(
                                        "${prod.currency}${String.format(Locale.US, "%,.2f", prod.price)}",
                                        style = MaterialTheme.typography.headlineSmall,
                                        fontWeight = FontWeight.ExtraBold,
                                        color = Color(0xFF059669)
                                    )
                                    Text("Stock: ${prod.stock}", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                }
                                Button(
                                    onClick = { vm.addToCart(item) },
                                    modifier = Modifier.fillMaxWidth().height(48.dp),
                                    shape = RoundedCornerShape(14.dp)
                                ) {
                                    Icon(Icons.Default.ShoppingBag, null)
                                    Spacer(Modifier.width(8.dp))
                                    Text("Add to Shopping Cart", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }

                    // Common Metadata & Description
                    if (item.subTab != SubTab.Photos) {
                        Text(item.title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                        Text(item.description, style = MaterialTheme.typography.bodyMedium)
                    }

                    if (item.tags.isNotEmpty()) {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.horizontalScroll(rememberScrollState())) {
                            item.tags.forEach { t ->
                                Surface(color = MaterialTheme.colorScheme.surfaceVariant, shape = CircleShape) {
                                    Text("#$t", style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
                                }
                            }
                        }
                    }

                    // Comments Section
                    Text("Comments (${item.comments.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = commentText,
                            onValueChange = { commentText = it },
                            placeholder = { Text("Add a comment...") },
                            modifier = Modifier.weight(1f),
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp)
                        )
                        IconButton(onClick = {
                            vm.addCommentToContent(item.id, commentText)
                            commentText = ""
                        }) {
                            Icon(Icons.Default.Send, "Post Comment", tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                    item.comments.forEach { c ->
                        Card(shape = RoundedCornerShape(12.dp)) {
                            Column(modifier = Modifier.fillMaxWidth().padding(10.dp)) {
                                Text(c.authorName, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                Text(c.text, style = MaterialTheme.typography.bodySmall)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SlideshowCard(photos: List<OtherPhotoItem>) {
    var index by remember { mutableIntStateOf(0) }
    var isPlaying by remember { mutableStateOf(false) }

    LaunchedEffect(isPlaying, photos.size) {
        while (isPlaying && photos.size > 1) {
            delay(3000L)
            index = (index + 1) % photos.size
        }
    }

    val safeIndex = index.coerceIn(0, photos.lastIndex)
    val current = photos[safeIndex]

    Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = CircleShape) {
                    Text("${safeIndex + 1} of ${photos.size}", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp))
                }
                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    IconButton(onClick = { index = if (safeIndex == 0) photos.lastIndex else safeIndex - 1 }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Previous")
                    }
                    FilledTonalButton(onClick = { isPlaying = !isPlaying }) {
                        Icon(if (isPlaying) Icons.Default.Pause else Icons.Default.PlayArrow, null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(if (isPlaying) "Pause" else "Play")
                    }
                    IconButton(onClick = { index = (safeIndex + 1) % photos.size }) {
                        Icon(Icons.AutoMirrored.Filled.ArrowForward, "Next")
                    }
                }
            }
            AsyncImage(
                model = current.url,
                contentDescription = current.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f).clip(RoundedCornerShape(12.dp))
            )
            Text(current.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text(current.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun QuizInteractiveCard(quiz: QuizData, onSubmitScore: (Int) -> Unit) {
    var answers by remember { mutableStateOf<Map<String, Int>>(emptyMap()) }
    var submittedScore by remember { mutableStateOf(quiz.lastScore) }

    Card(shape = RoundedCornerShape(16.dp)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Interactive Quiz (${quiz.questions.size} Questions)", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            quiz.questions.forEachIndexed { qIdx, q ->
                Text("${qIdx + 1}. ${q.prompt}", fontWeight = FontWeight.SemiBold)
                q.choices.forEachIndexed { cIdx, choice ->
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { answers = answers + (q.id to cIdx) }
                    ) {
                        RadioButton(selected = answers[q.id] == cIdx, onClick = { answers = answers + (q.id to cIdx) })
                        Text(choice, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
            Button(
                onClick = {
                    val correctCount = quiz.questions.count { q -> answers[q.id] == q.correctIndex }
                    val pct = if (quiz.questions.isEmpty()) 100 else (correctCount * 100) / quiz.questions.size
                    submittedScore = pct
                    onSubmitScore(pct)
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Submit Quiz Answers", fontWeight = FontWeight.Bold)
            }
            submittedScore?.let { score ->
                val passed = score >= quiz.passingPercent
                Surface(
                    color = if (passed) Color(0xFF10B981).copy(alpha = 0.15f) else Color(0xFFEF4444).copy(alpha = 0.15f),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.CheckCircle, null, tint = if (passed) Color(0xFF059669) else Color(0xFFDC2626))
                        Text(
                            "Score: $score% — ${if (passed) "Passed! 🎉" else "Try again (Need ${quiz.passingPercent}%)"}",
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ContentEditorDialog(
    vm: MainViewModel,
    existing: ContentItem?,
    onDismiss: () -> Unit
) {
    val subTab = existing?.subTab ?: vm.activeSubTab
    var title by remember { mutableStateOf(existing?.title ?: "") }
    var description by remember { mutableStateOf(existing?.description ?: "") }
    var coverPhoto by remember { mutableStateOf(existing?.coverPhoto ?: "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=800&q=80") }
    var mediaUrl by remember { mutableStateOf(existing?.mediaUrl ?: "") }
    var tagsInput by remember { mutableStateOf(existing?.tags?.joinToString(", ") ?: "") }
    var status by remember { mutableStateOf(existing?.status ?: "Published") }

    // Extra fields
    var extraPhotosUrls by remember { mutableStateOf(existing?.extraPhotos?.joinToString("\n") { it.url } ?: coverPhoto) }
    var pollQuestion by remember { mutableStateOf(existing?.pollData?.question ?: "What topic should we cover next?") }
    var pollOptionsInput by remember { mutableStateOf(existing?.pollData?.options?.joinToString("\n") { it.text } ?: "Option A\nOption B\nOption C") }
    var quizPrompt by remember { mutableStateOf(existing?.quizData?.questions?.firstOrNull()?.prompt ?: "Sample Broadcast Question?") }
    var quizChoicesInput by remember { mutableStateOf(existing?.quizData?.questions?.firstOrNull()?.choices?.joinToString("\n") ?: "Answer 1 (Correct)\nAnswer 2\nAnswer 3") }
    var productPrice by remember { mutableStateOf(existing?.productData?.price?.toString() ?: "499") }
    var productStock by remember { mutableStateOf(existing?.productData?.stock?.toString() ?: "20") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("${if (existing == null) "Create" else "Edit"} ${subTab.label}") },
        text = {
            Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, singleLine = true)
                OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Description") }, minLines = 3)
                OutlinedTextField(value = coverPhoto, onValueChange = { coverPhoto = it }, label = { Text("Cover Image URL (16:9)") }, singleLine = true)
                if (subTab == SubTab.Videos || subTab == SubTab.Shorts) {
                    OutlinedTextField(value = mediaUrl, onValueChange = { mediaUrl = it }, label = { Text("Video / Stream URL (.mp4 or link)") }, singleLine = true)
                }
                if (subTab == SubTab.Photos) {
                    OutlinedTextField(value = extraPhotosUrls, onValueChange = { extraPhotosUrls = it }, label = { Text("Additional Photo URLs (one per line)") }, minLines = 3)
                }
                if (subTab == SubTab.Polls) {
                    OutlinedTextField(value = pollQuestion, onValueChange = { pollQuestion = it }, label = { Text("Poll Question") })
                    OutlinedTextField(value = pollOptionsInput, onValueChange = { pollOptionsInput = it }, label = { Text("Poll Options (one per line)") }, minLines = 3)
                }
                if (subTab == SubTab.Quiz) {
                    OutlinedTextField(value = quizPrompt, onValueChange = { quizPrompt = it }, label = { Text("Quiz Question") })
                    OutlinedTextField(value = quizChoicesInput, onValueChange = { quizChoicesInput = it }, label = { Text("Choices (1st choice is correct)") }, minLines = 3)
                }
                if (subTab == SubTab.Products) {
                    OutlinedTextField(value = productPrice, onValueChange = { productPrice = it }, label = { Text("Price (₱)") }, singleLine = true)
                    OutlinedTextField(value = productStock, onValueChange = { productStock = it }, label = { Text("Stock Qty") }, singleLine = true)
                }
                OutlinedTextField(value = tagsInput, onValueChange = { tagsInput = it }, label = { Text("Tags (comma separated)") }, singleLine = true)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(selected = status == "Published", onClick = { status = "Published" }, label = { Text("Published") })
                    FilterChip(selected = status == "Draft", onClick = { status = "Draft" }, label = { Text("Draft") })
                }
            }
        },
        confirmButton = {
            Button(onClick = {
                if (title.isBlank()) return@Button
                val tags = tagsInput.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                val photosList = if (subTab == SubTab.Photos) {
                    extraPhotosUrls.lines().map { it.trim() }.filter { it.isNotEmpty() }.mapIndexed { idx, url ->
                        OtherPhotoItem("ep_${System.currentTimeMillis()}_$idx", url, "${title.trim()} (${idx + 1})", description.trim())
                    }
                } else existing?.extraPhotos ?: emptyList()

                val poll = if (subTab == SubTab.Polls) {
                    val opts = pollOptionsInput.lines().map { it.trim() }.filter { it.isNotEmpty() }
                        .mapIndexed { idx, txt -> PollOption("po_${System.currentTimeMillis()}_$idx", txt, 0) }
                    PollData(pollQuestion.trim(), opts)
                } else existing?.pollData

                val quiz = if (subTab == SubTab.Quiz) {
                    val ch = quizChoicesInput.lines().map { it.trim() }.filter { it.isNotEmpty() }
                    QuizData(listOf(QuizQuestion("qq_${System.currentTimeMillis()}", quizPrompt.trim(), ch, 0)), 60)
                } else existing?.quizData

                val prod = if (subTab == SubTab.Products) {
                    ProductData(
                        price = productPrice.toDoubleOrNull() ?: 499.0,
                        stock = productStock.toIntOrNull() ?: 20
                    )
                } else existing?.productData

                val newItem = (existing ?: ContentItem(id = "", section = vm.activeSection, subTab = subTab, title = "", description = "")).copy(
                    title = title.trim(),
                    description = description.trim(),
                    coverPhoto = coverPhoto.trim(),
                    mediaUrl = mediaUrl.trim(),
                    tags = tags,
                    status = status,
                    extraPhotos = photosList,
                    pollData = poll,
                    quizData = quiz,
                    productData = prod
                )
                vm.saveContentItem(newItem, isNew = existing == null)
                onDismiss()
            }) { Text(if (existing == null) "Publish" else "Save Changes") }
        },
        dismissButton = {
            OutlinedButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
private fun TrashAndArchivesDialog(vm: MainViewModel, onDismiss: () -> Unit) {
    val trashed = vm.contentItems.filter { it.deletedAt != null }
    val archived = vm.contentItems.filter { it.isArchived && it.deletedAt == null }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Trash (${trashed.size}) & Archives (${archived.size})") },
        text = {
            Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                if (trashed.isEmpty() && archived.isEmpty()) {
                    Text("Trash & Archives are currently empty.")
                }
                trashed.forEach { t ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(t.title, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Row {
                            IconButton(onClick = { vm.restoreFromTrash(t.id) }) { Icon(Icons.Default.RestoreFromTrash, "Restore") }
                            IconButton(onClick = { vm.permanentlyDelete(t.id) }) { Icon(Icons.Default.Delete, "Delete Forever") }
                        }
                    }
                }
                archived.forEach { a ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text("[Archived] ${a.title}", modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        TextButton(onClick = { vm.toggleArchive(a.id) }) { Text("Unarchive") }
                    }
                }
            }
        },
        confirmButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (trashed.isNotEmpty()) {
                    TextButton(onClick = { vm.emptyTrash() }) { Text("Empty Trash") }
                }
                Button(onClick = onDismiss) { Text("Done") }
            }
        }
    )
}
