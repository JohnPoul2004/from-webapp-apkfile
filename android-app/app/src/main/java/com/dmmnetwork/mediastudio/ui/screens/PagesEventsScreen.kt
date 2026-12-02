package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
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
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.dmmnetwork.mediastudio.model.EventItem
import com.dmmnetwork.mediastudio.model.PageItem
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel

@Composable
fun PagesScreen(vm: MainViewModel) {
    var editingPage by remember { mutableStateOf<PageItem?>(null) }
    var showCreate by remember { mutableStateOf(false) }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showCreate = true }) {
                Icon(Icons.Default.Add, "Create Page")
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Text("Creator Pages & Hubs (${vm.pages.size})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            }
            items(vm.pages, key = { it.id }) { page ->
                val linkedItems = vm.contentItems.filter { it.pageId == page.id && it.deletedAt == null }
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column {
                        if (page.coverPhoto.isNotBlank()) {
                            AsyncImage(
                                model = page.coverPhoto,
                                contentDescription = page.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f)
                            )
                        }
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(page.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                    Text("${page.handle} • ${page.category}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                }
                                Row {
                                    IconButton(onClick = { editingPage = page }) { Icon(Icons.Default.Edit, "Edit") }
                                    IconButton(onClick = { vm.deletePage(page.id) }) { Icon(Icons.Default.Delete, "Delete") }
                                }
                            }
                            Text(page.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("${page.followers} followers • ${linkedItems.size} linked posts", style = MaterialTheme.typography.labelSmall)
                                FilledTonalButton(onClick = { vm.toggleFollowPage(page.id) }) {
                                    Text(if (page.isFollowing) "Following" else "Follow")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreate || editingPage != null) {
        val initial = editingPage ?: PageItem("", "", "@", "Entertainment", "")
        var name by remember(initial) { mutableStateOf(initial.name) }
        var handle by remember(initial) { mutableStateOf(initial.handle) }
        var category by remember(initial) { mutableStateOf(initial.category) }
        var description by remember(initial) { mutableStateOf(initial.description) }
        var cover by remember(initial) { mutableStateOf(initial.coverPhoto) }

        AlertDialog(
            onDismissRequest = { showCreate = false; editingPage = null },
            title = { Text(if (editingPage == null) "Create Page" else "Edit Page") },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Page Name") }, singleLine = true)
                    OutlinedTextField(value = handle, onValueChange = { handle = it }, label = { Text("Handle (@name)") }, singleLine = true)
                    OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category") }, singleLine = true)
                    OutlinedTextField(value = cover, onValueChange = { cover = it }, label = { Text("Cover Image URL") }, singleLine = true)
                    OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Description") }, minLines = 3)
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (name.isNotBlank()) {
                        vm.savePage(
                            initial.copy(name = name.trim(), handle = handle.trim(), category = category.trim(), description = description.trim(), coverPhoto = cover.trim()),
                            isNew = editingPage == null
                        )
                        showCreate = false
                        editingPage = null
                    }
                }) { Text("Save") }
            },
            dismissButton = {
                OutlinedButton(onClick = { showCreate = false; editingPage = null }) { Text("Cancel") }
            }
        )
    }
}

@Composable
fun EventsScreen(vm: MainViewModel) {
    var editingEvent by remember { mutableStateOf<EventItem?>(null) }
    var showCreate by remember { mutableStateOf(false) }

    Scaffold(
        floatingActionButton = {
            FloatingActionButton(onClick = { showCreate = true }) {
                Icon(Icons.Default.Add, "Create Event")
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Text("Public & Broadcast Events (${vm.events.size})", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.ExtraBold)
            }
            items(vm.events, key = { it.id }) { evt ->
                val linkedItems = vm.contentItems.filter { it.eventId == evt.id && it.deletedAt == null }
                Card(
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)
                ) {
                    Column {
                        if (evt.coverPhoto.isNotBlank()) {
                            AsyncImage(
                                model = evt.coverPhoto,
                                contentDescription = evt.title,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.fillMaxWidth().aspectRatio(16f / 9f)
                            )
                        }
                        Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = RoundedCornerShape(8.dp)) {
                                    Text(evt.category, style = MaterialTheme.typography.labelSmall, fontWeight = FontWeight.Bold, modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp))
                                }
                                Row {
                                    IconButton(onClick = { vm.toggleRemindEvent(evt.id) }) {
                                        Icon(
                                            if (evt.isReminded) Icons.Default.NotificationsActive else Icons.Default.Notifications,
                                            "Remind",
                                            tint = if (evt.isReminded) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    IconButton(onClick = { editingEvent = evt }) { Icon(Icons.Default.Edit, "Edit") }
                                    IconButton(onClick = { vm.deleteEvent(evt.id) }) { Icon(Icons.Default.Delete, "Delete") }
                                }
                            }
                            Text(evt.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Default.CalendarToday, null, modifier = Modifier.height(14.dp))
                                Text("${evt.date} at ${evt.time}", style = MaterialTheme.typography.labelMedium)
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Default.LocationOn, null, modifier = Modifier.height(14.dp))
                                Text(evt.location, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text(evt.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text("${evt.attendees} going • ${linkedItems.size} polls/quizzes", style = MaterialTheme.typography.labelSmall)
                                FilledTonalButton(onClick = { vm.toggleGoingEvent(evt.id) }) {
                                    Text(if (evt.isGoing) "Going ✓" else "RSVP Going")
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showCreate || editingEvent != null) {
        val initial = editingEvent ?: EventItem("", "", "2026-12-20", "06:00 PM", "", "Entertainment", "")
        var title by remember(initial) { mutableStateOf(initial.title) }
        var date by remember(initial) { mutableStateOf(initial.date) }
        var time by remember(initial) { mutableStateOf(initial.time) }
        var location by remember(initial) { mutableStateOf(initial.location) }
        var category by remember(initial) { mutableStateOf(initial.category) }
        var description by remember(initial) { mutableStateOf(initial.description) }
        var cover by remember(initial) { mutableStateOf(initial.coverPhoto) }

        AlertDialog(
            onDismissRequest = { showCreate = false; editingEvent = null },
            title = { Text(if (editingEvent == null) "Schedule Event" else "Edit Event") },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Event Title") }, singleLine = true)
                    OutlinedTextField(value = date, onValueChange = { date = it }, label = { Text("Date (YYYY-MM-DD)") }, singleLine = true)
                    OutlinedTextField(value = time, onValueChange = { time = it }, label = { Text("Time") }, singleLine = true)
                    OutlinedTextField(value = location, onValueChange = { location = it }, label = { Text("Venue / Link") }, singleLine = true)
                    OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Category") }, singleLine = true)
                    OutlinedTextField(value = cover, onValueChange = { cover = it }, label = { Text("Cover Image URL") }, singleLine = true)
                    OutlinedTextField(value = description, onValueChange = { description = it }, label = { Text("Description") }, minLines = 3)
                }
            },
            confirmButton = {
                Button(onClick = {
                    if (title.isNotBlank()) {
                        vm.saveEvent(
                            initial.copy(
                                title = title.trim(),
                                date = date.trim(),
                                time = time.trim(),
                                location = location.trim(),
                                category = category.trim(),
                                description = description.trim(),
                                coverPhoto = cover.trim()
                            ),
                            isNew = editingEvent == null
                        )
                        showCreate = false
                        editingEvent = null
                    }
                }) { Text("Save") }
            },
            dismissButton = {
                OutlinedButton(onClick = { showCreate = false; editingEvent = null }) { Text("Cancel") }
            }
        )
    }
}
