package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.background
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Air
import androidx.compose.material.icons.filled.Cloud
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.WaterDrop
import androidx.compose.material.icons.filled.WbSunny
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.dmmnetwork.mediastudio.data.StaticContentData
import com.dmmnetwork.mediastudio.model.CatchNowItem
import com.dmmnetwork.mediastudio.model.CatchNowOption
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel

@Composable
fun WeatherScreen(vm: MainViewModel) {
    var cityInput by remember { mutableStateOf(vm.weatherState.city) }
    val w = vm.weatherState
    val quickCities = listOf("Manila", "Quezon City", "Cebu City", "Davao City", "Baguio", "Tokyo", "Singapore")

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = cityInput,
                    onValueChange = { cityInput = it },
                    label = { Text("Search City") },
                    leadingIcon = { Icon(Icons.Default.Search, null) },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp)
                )
                Button(onClick = { vm.refreshWeather(cityInput) }, shape = RoundedCornerShape(14.dp)) {
                    Icon(Icons.Default.Refresh, "Search")
                }
            }
            Row(modifier = Modifier.horizontalScroll(rememberScrollState()).padding(top = 8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                quickCities.forEach { city ->
                    AssistChip(onClick = { cityInput = city; vm.refreshWeather(city) }, label = { Text(city) })
                }
            }
        }

        item {
            Card(shape = RoundedCornerShape(22.dp), colors = CardDefaults.cardColors(containerColor = Color.Transparent)) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Brush.linearGradient(listOf(Color(0xFF0284C7), Color(0xFF0F172A))))
                        .padding(22.dp)
                ) {
                    if (w.isLoading) {
                        CircularProgressIndicator(color = Color.White, modifier = Modifier.align(Alignment.Center))
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text("${w.city}, ${w.country}", color = Color.White, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                            Text("${w.tempC.toInt()}°C", color = Color.White, style = MaterialTheme.typography.displayLarge, fontWeight = FontWeight.Black)
                            Text("${w.condition} • Feels like ${w.feelsLikeC.toInt()}°C", color = Color(0xFFE0F2FE), style = MaterialTheme.typography.titleMedium)
                            Spacer(Modifier.height(6.dp))
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                WeatherMetric("Humidity", "${w.humidity}%", Icons.Default.WaterDrop)
                                WeatherMetric("Wind", "${w.windKmh} km/h", Icons.Default.Air)
                                WeatherMetric("UV Index", "${w.uvIndex}", Icons.Default.WbSunny)
                            }
                        }
                    }
                }
            }
            w.error?.let { err ->
                Text(err, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 6.dp))
            }
        }

        item {
            Text("5-Day Forecast", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
        }

        items(w.forecast) { day ->
            Card(shape = RoundedCornerShape(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth().padding(14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Icon(Icons.Default.Cloud, null, tint = Color(0xFF0284C7))
                        Column {
                            Text(day.dateLabel, fontWeight = FontWeight.Bold)
                            Text("${day.condition} • ${day.rainChancePercent}% rain", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    Text("${day.maxTempC.toInt()}° / ${day.minTempC.toInt()}°", fontWeight = FontWeight.ExtraBold)
                }
            }
        }
    }
}

@Composable
private fun WeatherMetric(label: String, value: String, icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Icon(icon, null, tint = Color(0xFF7DD3FC), modifier = Modifier.size(18.dp))
        Column {
            Text(label, color = Color(0xFFBAE6FD), style = MaterialTheme.typography.labelSmall)
            Text(value, color = Color.White, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
fun CatchNowScreen(vm: MainViewModel) {
    val categories = listOf("All", "Exclusive Story", "Live Catch", "Breaking Story", "Behind The Scenes", "Community Spotlight", "Trending Now")
    var selectedCategory by remember { mutableStateOf("All") }
    var showCreate by remember { mutableStateOf(false) }

    val filtered = vm.catchNowItems.filter {
        selectedCategory == "All" || it.category.equals(selectedCategory, ignoreCase = true)
    }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showCreate = true }) {
                Icon(Icons.Default.Add, "Create Catch Now Story")
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            Row(
                modifier = Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 14.dp, vertical = 10.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                categories.forEach { c ->
                    FilterChip(selected = selectedCategory == c, onClick = { selectedCategory = c }, label = { Text(c) })
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(filtered, key = { it.id }) { item ->
                    val gongBadges = StaticContentData.detectGongBadges("${item.title} ${item.story}")
                    Card(shape = RoundedCornerShape(18.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                        Column {
                            if (item.coverPhoto.isNotBlank()) {
                                AsyncImage(
                                    model = item.coverPhoto,
                                    contentDescription = item.title,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f)
                                )
                            }
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Surface(color = Color(0xFFE11D48).copy(alpha = 0.14f), shape = CircleShape) {
                                            Text(item.category, color = Color(0xFFE11D48), style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp))
                                        }
                                        gongBadges.forEach { badge ->
                                            Surface(color = Color(0xFFF59E0B).copy(alpha = 0.2f), shape = CircleShape) {
                                                Text(badge, color = Color(0xFFB45309), style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp))
                                            }
                                        }
                                    }
                                    Row {
                                        IconButton(onClick = { vm.toggleCatchNowRemind(item.id) }, modifier = Modifier.size(30.dp)) {
                                            Icon(
                                                if (item.isReminded) Icons.Default.NotificationsActive else Icons.Default.Notifications,
                                                "Remind",
                                                tint = if (item.isReminded) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                                modifier = Modifier.size(18.dp)
                                            )
                                        }
                                        IconButton(onClick = { vm.deleteCatchNow(item.id) }, modifier = Modifier.size(30.dp)) {
                                            Icon(Icons.Default.Delete, "Delete", modifier = Modifier.size(18.dp))
                                        }
                                    }
                                }

                                Text(item.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                                Text("${item.date} at ${item.time} • By ${item.authorName}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(item.story, style = MaterialTheme.typography.bodySmall)

                                item.options.forEach { opt ->
                                    Surface(color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f), shape = RoundedCornerShape(10.dp), modifier = Modifier.fillMaxWidth()) {
                                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                            Text("Option ${opt.optionNumber}: ${opt.title}", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium)
                                            Text(opt.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                            opt.translations.forEach { tr ->
                                                Text("[${tr.language}] ${tr.title} — ${tr.description}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                            }
                                        }
                                    }
                                }

                                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                                    OutlinedButton(onClick = { vm.toggleCatchNowLike(item.id) }) {
                                        Icon(if (item.isLiked) Icons.Default.Favorite else Icons.Default.FavoriteBorder, null, tint = Color(0xFFE11D48), modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("${item.likes} Likes")
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreate) {
        var title by remember { mutableStateOf("") }
        var story by remember { mutableStateOf("") }
        var cat by remember { mutableStateOf("Exclusive Story") }
        var optTitle by remember { mutableStateOf("") }
        var optDesc by remember { mutableStateOf("") }
        var cover by remember { mutableStateOf("https://images.unsplash.com/photo-1585829365295-ab7cd400c167?w=800&q=80") }

        AlertDialog(
            onDismissRequest = { showCreate = false },
            title = { Text("Publish Catch Now Story") },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Headline") })
                    OutlinedTextField(value = cat, onValueChange = { cat = it }, label = { Text("Category") })
                    OutlinedTextField(value = cover, onValueChange = { cover = it }, label = { Text("Cover URL") })
                    OutlinedTextField(value = story, onValueChange = { story = it }, label = { Text("Story Body (supports ina/nanay/mama/mother badges)") }, minLines = 3)
                    OutlinedTextField(value = optTitle, onValueChange = { optTitle = it }, label = { Text("Option 1 Title (optional)") })
                    OutlinedTextField(value = optDesc, onValueChange = { optDesc = it }, label = { Text("Option 1 Description") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (title.isNotBlank()) {
                        val opts = if (optTitle.isNotBlank()) listOf(CatchNowOption("opt_${System.currentTimeMillis()}", 1, optTitle.trim(), optDesc.trim())) else emptyList()
                        vm.saveCatchNow(
                            CatchNowItem(
                                id = "",
                                title = title.trim(),
                                story = story.trim(),
                                date = java.time.LocalDate.now().toString(),
                                time = "08:00 PM",
                                category = cat.trim(),
                                coverPhoto = cover.trim(),
                                options = opts
                            ),
                            isNew = true
                        )
                        showCreate = false
                    }
                }) { Text("Publish") }
            },
            dismissButton = { OutlinedButton(onClick = { showCreate = false }) { Text("Cancel") } }
        )
    }
}
