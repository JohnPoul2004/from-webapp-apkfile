package com.dmmnetwork.mediastudio.ui.screens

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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Movie
import androidx.compose.material.icons.filled.Newspaper
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.Poll
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.ShoppingBag
import androidx.compose.material.icons.filled.TrendingUp
import androidx.compose.material.icons.filled.Whatshot
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.model.ContentItem
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.SubTab
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import java.time.LocalTime
import java.util.Locale

@Composable
fun HomeScreen(
    vm: MainViewModel,
    onOpenItem: (ContentItem) -> Unit,
    onOpenCreate: () -> Unit
) {
    val hour = LocalTime.now().hour
    val greeting = when (hour) {
        in 4..10 -> "Good Morning"
        in 11..12 -> "Good Noontime"
        in 13..17 -> "Good Afternoon"
        else -> "Good Evening"
    }

    val counts = vm.effectiveCounts()
    val totalUsed = vm.totalEffectiveUsedItems()
    val limit = QuotaEngine.getConfig(vm.activeTier).totalItemsLimit.coerceAtLeast(1)
    val usagePct = ((totalUsed.toFloat() / limit.toFloat()) * 100f).coerceIn(0f, 100f)

    val filteredFeed = vm.contentItems.filter { item ->
        item.deletedAt == null && !item.isArchived && (
            vm.searchQuery.isBlank() ||
                item.title.contains(vm.searchQuery, ignoreCase = true) ||
                item.description.contains(vm.searchQuery, ignoreCase = true) ||
                item.tags.any { it.contains(vm.searchQuery, ignoreCase = true) }
            )
    }.sortedByDescending { it.createdAt }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Card(
                shape = RoundedCornerShape(22.dp),
                colors = CardDefaults.cardColors(containerColor = Color.Transparent)
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(
                            Brush.linearGradient(
                                listOf(
                                    MaterialTheme.colorScheme.primary,
                                    MaterialTheme.colorScheme.primary.copy(alpha = 0.72f),
                                    Color(0xFF0F172A)
                                )
                            )
                        )
                        .padding(20.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Surface(
                            color = Color.White.copy(alpha = 0.16f),
                            shape = CircleShape
                        ) {
                            Text(
                                text = "DMM NETWORK PHILIPPINES • ${vm.activeTier.name.uppercase()} PLAN",
                                color = Color.White,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                        Text(
                            text = "$greeting, ${vm.currentUserProfile.fullName}!",
                            color = Color.White,
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = "Manage live RTMP broadcasts, primetime TV schedules, interactive polls, photo albums, and digital merchandise.",
                            color = Color.White.copy(alpha = 0.9f),
                            style = MaterialTheme.typography.bodySmall
                        )
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            modifier = Modifier.padding(top = 6.dp)
                        ) {
                            FilledTonalButton(onClick = onOpenCreate) {
                                Icon(Icons.Default.Add, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Create Content", fontWeight = FontWeight.Bold)
                            }
                            FilledTonalButton(onClick = { vm.navigate(DashboardSection.Livestream, SubTab.NewsRtmp) }) {
                                Icon(Icons.Default.Radio, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("News RTMP", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }

        item {
            OutlinedTextField(
                value = vm.searchQuery,
                onValueChange = { vm.searchQuery = it },
                placeholder = { Text("Search videos, news, photos, products, #tags...") },
                leadingIcon = { Icon(Icons.Default.Search, null) },
                trailingIcon = {
                    if (vm.searchQuery.isNotBlank()) {
                        Text(
                            "Save",
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier
                                .clickable { vm.recordSearchQuery(vm.searchQuery) }
                                .padding(horizontal = 12.dp)
                        )
                    }
                },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp)
            )
            if (vm.recentQueries.isNotEmpty()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState())
                        .padding(top = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    vm.recentQueries.forEach { q ->
                        AssistChip(
                            onClick = { vm.searchQuery = q },
                            label = { Text(q) }
                        )
                    }
                }
            }
        }

        if (vm.showDetailedKpi) {
            item {
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Default.TrendingUp, null, tint = MaterialTheme.colorScheme.primary)
                                Text("Studio KPI Overview", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            }
                            Text(
                                "${String.format(Locale.US, "%.1f", usagePct)}% Quota",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold
                            )
                        }
                        LinearProgressIndicator(
                            progress = { usagePct / 100f },
                            modifier = Modifier.fillMaxWidth().height(8.dp).clip(CircleShape)
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            KpiMiniStat("Videos", counts["videos"] ?: 0)
                            KpiMiniStat("News", counts["news"] ?: 0)
                            KpiMiniStat("Photos", counts["photos"] ?: 0)
                            KpiMiniStat("Products", counts["products"] ?: 0)
                            KpiMiniStat("Orders", vm.orders.size)
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                QuickShortcutCard("TV Schedule", Icons.Default.LiveTv, Color(0xFF0284C7)) {
                    vm.navigate(DashboardSection.TVSchedule)
                }
                QuickShortcutCard("Catch Now", Icons.Default.Whatshot, Color(0xFFE11D48)) {
                    vm.navigate(DashboardSection.CatchNow)
                }
                QuickShortcutCard("${vm.weatherState.tempC.toInt()}°C ${vm.weatherState.city}", Icons.Default.Cloud, Color(0xFF0D9488)) {
                    vm.navigate(DashboardSection.Weather)
                }
                QuickShortcutCard("Entertainment", Icons.Default.Movie, Color(0xFF7C3AED)) {
                    vm.navigate(DashboardSection.Entertainment, SubTab.Videos)
                }
                QuickShortcutCard("Showbiz News", Icons.Default.Newspaper, Color(0xFFEA580C)) {
                    vm.navigate(DashboardSection.News, SubTab.ShowbizNews)
                }
                QuickShortcutCard("Polls & Quiz", Icons.Default.Poll, Color(0xFF2563EB)) {
                    vm.navigate(DashboardSection.Entertainment, SubTab.Polls)
                }
                QuickShortcutCard("Photos", Icons.Default.PhotoLibrary, Color(0xFFDB2777)) {
                    vm.navigate(DashboardSection.Entertainment, SubTab.Photos)
                }
                QuickShortcutCard("Merch Shop", Icons.Default.ShoppingBag, Color(0xFF059669)) {
                    vm.navigate(DashboardSection.Entertainment, SubTab.Products)
                }
            }
        }

        item {
            Text(
                text = "Recent Studio Feed (${filteredFeed.size})",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.ExtraBold
            )
        }

        items(filteredFeed, key = { it.id }) { item ->
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenItem(item) },
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
            ) {
                Column {
                    if (item.coverPhoto.isNotBlank()) {
                        AsyncImage(
                            model = item.coverPhoto,
                            contentDescription = item.title,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .fillMaxWidth()
                                .aspectRatio(16f / 9f)
                        )
                    }
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            Surface(
                                color = MaterialTheme.colorScheme.primaryContainer,
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Text(
                                    "${item.section.title} • ${item.subTab.label}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onPrimaryContainer,
                                    fontWeight = FontWeight.Bold,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                )
                            }
                            if (item.productData != null) {
                                Surface(
                                    color = Color(0xFF10B981).copy(alpha = 0.14f),
                                    shape = RoundedCornerShape(8.dp)
                                ) {
                                    Text(
                                        "${item.productData.currency}${String.format(Locale.US, "%,.2f", item.productData.price)}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFF059669),
                                        fontWeight = FontWeight.ExtraBold,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                    )
                                }
                            }
                        }
                        Text(item.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(
                            item.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(
                                "${item.authorName} • ${item.views} views",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text(
                                "${item.likes} likes • ${item.comments.size} comments",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun KpiMiniStat(label: String, value: Int) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text("$value", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun QuickShortcutCard(
    title: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    tint: Color,
    onClick: () -> Unit
) {
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(14.dp),
        color = tint.copy(alpha = 0.12f),
        border = androidx.compose.foundation.BorderStroke(1.dp, tint.copy(alpha = 0.28f))
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Icon(icon, null, tint = tint, modifier = Modifier.size(18.dp))
            Text(title, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
        }
    }
}
