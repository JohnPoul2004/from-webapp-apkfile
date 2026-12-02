package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.LiveTv
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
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
import com.dmmnetwork.mediastudio.data.DefaultTVScheduleData
import com.dmmnetwork.mediastudio.model.ParentalRating
import com.dmmnetwork.mediastudio.model.ProgramTimingState
import com.dmmnetwork.mediastudio.model.TVProgram
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import java.time.Instant
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

@Composable
fun TVScheduleScreen(vm: MainViewModel) {
    var viewTab by remember { mutableIntStateOf(0) } // 0 = Today, 1 = Full Week
    var selectedCategory by remember { mutableStateOf("All") }
    var search by remember { mutableStateOf("") }
    var selectedProgram by remember { mutableStateOf<TVProgram?>(null) }
    var showAddProgramDialog by remember { mutableStateOf(false) }

    val now = ZonedDateTime.ofInstant(Instant.ofEpochMilli(vm.currentTickMillis), ZoneId.systemDefault())
    val todayName = now.dayOfWeek.getDisplayName(TextStyle.FULL, Locale.ENGLISH)
    val clockString = DateTimeFormatter.ofPattern("EEEE, hh:mm:ss a", Locale.US).format(now)

    val filteredPrograms = vm.tvPrograms.filter { prog ->
        (viewTab == 1 || prog.days.any { it.equals(todayName, ignoreCase = true) }) &&
            (selectedCategory == "All" || prog.category.equals(selectedCategory, ignoreCase = true)) &&
            (search.isBlank() || prog.title.contains(search, ignoreCase = true) || prog.hostOrStar.contains(search, ignoreCase = true))
    }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showAddProgramDialog = true }) {
                Icon(Icons.Default.Add, "Add TV Show")
            }
        }
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            Surface(color = MaterialTheme.colorScheme.surface, tonalElevation = 2.dp, modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Icon(Icons.Default.LiveTv, null, tint = MaterialTheme.colorScheme.primary)
                            Text("DMM TV Guide", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
                        }
                        Text(clockString, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                    }
                    TabRow(selectedTabIndex = viewTab) {
                        Tab(selected = viewTab == 0, onClick = { viewTab = 0 }, text = { Text("Today ($todayName)") })
                        Tab(selected = viewTab == 1, onClick = { viewTab = 1 }, text = { Text("Full Week (${vm.tvPrograms.size})") })
                    }
                    OutlinedTextField(
                        value = search,
                        onValueChange = { search = it },
                        placeholder = { Text("Search programs or hosts...") },
                        leadingIcon = { Icon(Icons.Default.Search, null, modifier = Modifier.size(18.dp)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        DefaultTVScheduleData.TV_CATEGORIES.forEach { cat ->
                            FilterChip(
                                selected = selectedCategory == cat,
                                onClick = { selectedCategory = cat },
                                label = { Text(cat) }
                            )
                        }
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(filteredPrograms, key = { it.id }) { prog ->
                    val timing = DefaultTVScheduleData.computeTimingInfo(prog, now)
                    val isLive = timing.state == ProgramTimingState.LIVE
                    val badgeColor = when (timing.state) {
                        ProgramTimingState.LIVE -> Color(0xFFE11D48)
                        ProgramTimingState.NEXT -> Color(0xFF0284C7)
                        ProgramTimingState.FINISHED -> Color(0xFF64748B)
                        ProgramTimingState.SCHEDULED -> Color(0xFF7C3AED)
                    }
                    Card(
                        onClick = { selectedProgram = prog },
                        shape = RoundedCornerShape(16.dp),
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                    ) {
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Surface(color = badgeColor.copy(alpha = 0.14f), shape = CircleShape) {
                                        Text(
                                            timing.label,
                                            color = badgeColor,
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.ExtraBold,
                                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                                        )
                                    }
                                    Text(prog.time, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                                    Surface(color = MaterialTheme.colorScheme.surfaceVariant, shape = RoundedCornerShape(6.dp)) {
                                        Text(prog.rating.name, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp))
                                    }
                                }
                                Row {
                                    IconButton(onClick = { vm.toggleTvReminder(prog.id) }, modifier = Modifier.size(32.dp)) {
                                        Icon(
                                            if (prog.isReminded) Icons.Default.NotificationsActive else Icons.Default.Notifications,
                                            "Remind",
                                            tint = if (prog.isReminded) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp)
                                        )
                                    }
                                    if (prog.isCustom) {
                                        IconButton(onClick = { vm.deleteTvProgram(prog.id) }, modifier = Modifier.size(32.dp)) {
                                            Icon(Icons.Default.Delete, "Delete", modifier = Modifier.size(18.dp))
                                        }
                                    }
                                }
                            }
                            Text(prog.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text("${prog.hostOrStar} • ${prog.channel}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                            Text(prog.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2)
                            if (isLive) {
                                LinearProgressIndicator(
                                    progress = { timing.progressFraction },
                                    color = badgeColor,
                                    modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape)
                                )
                            }
                            Text("${timing.detail} • ${prog.week}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
            }
        }
    }

    selectedProgram?.let { prog ->
        AlertDialog(
            onDismissRequest = { selectedProgram = null },
            title = { Text(prog.title, fontWeight = FontWeight.ExtraBold) },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("${prog.time} (${prog.week}) • ${prog.channel} [${prog.rating.name}]", fontWeight = FontWeight.Bold)
                    Text(prog.hostOrStar, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall)
                    Text(prog.description, style = MaterialTheme.typography.bodyMedium)
                    if (prog.cast.isNotEmpty()) {
                        Spacer(Modifier.height(4.dp))
                        Text("Lead Cast", fontWeight = FontWeight.Bold)
                        prog.cast.forEach { c -> Text("• ${c.actor} as ${c.character}", style = MaterialTheme.typography.bodySmall) }
                    }
                    if (prog.supportingCast.isNotEmpty()) {
                        Spacer(Modifier.height(4.dp))
                        Text("Supporting Cast", fontWeight = FontWeight.Bold)
                        prog.supportingCast.forEach { c -> Text("• ${c.actor} as ${c.character}", style = MaterialTheme.typography.bodySmall) }
                    }
                }
            },
            confirmButton = {
                Button(onClick = { vm.toggleTvReminder(prog.id); selectedProgram = null }) {
                    Text(if (prog.isReminded) "Remove Reminder" else "Set Reminder")
                }
            },
            dismissButton = { OutlinedButton(onClick = { selectedProgram = null }) { Text("Close") } }
        )
    }

    if (showAddProgramDialog) {
        var title by remember { mutableStateOf("") }
        var time by remember { mutableStateOf("08:00 PM") }
        var host by remember { mutableStateOf("Hosted by DMM Studio") }
        var category by remember { mutableStateOf("Entertainment") }
        var desc by remember { mutableStateOf("") }

        AlertDialog(
            onDismissRequest = { showAddProgramDialog = false },
            title = { Text("Add Custom TV Program") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Show Title") }, singleLine = true)
                    OutlinedTextField(value = time, onValueChange = { time = it }, label = { Text("Airtime (e.g. 08:00 PM)") }, singleLine = true)
                    OutlinedTextField(value = host, onValueChange = { host = it }, label = { Text("Host / Cast") }, singleLine = true)
                    OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category") }, singleLine = true)
                    OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Description") }, minLines = 2)
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (title.isNotBlank()) {
                        vm.addCustomTvProgram(
                            TVProgram(
                                id = "",
                                title = title.trim(),
                                time = time.trim(),
                                week = "Monday - Sunday",
                                hostOrStar = host.trim(),
                                description = desc.trim(),
                                category = category.trim(),
                                channel = DefaultTVScheduleData.getDefaultChannelForCategory(category.trim()),
                                days = DefaultTVScheduleData.DAYS_OF_WEEK,
                                rating = ParentalRating.PG
                            )
                        )
                        showAddProgramDialog = false
                    }
                }) { Text("Add Show") }
            },
            dismissButton = { OutlinedButton(onClick = { showAddProgramDialog = false }) { Text("Cancel") } }
        )
    }
}
