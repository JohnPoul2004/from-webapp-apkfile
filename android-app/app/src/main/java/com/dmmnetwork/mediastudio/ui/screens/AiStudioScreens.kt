package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.Canvas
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Image
import androidx.compose.material.icons.filled.Send
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel

@Composable
fun GeminiChatScreen(vm: MainViewModel) {
    val models = listOf("Gemini 2.5 Flash", "Gemini 2.5 Pro", "Broadcast Script Assistant")
    val languages = listOf("English", "Filipino", "Spanish", "Japanese", "Korean")
    var selectedModel by remember { mutableStateOf(models.first()) }
    var selectedLang by remember { mutableStateOf(languages.first()) }
    var input by remember { mutableStateOf("") }
    var showSavedDialog by remember { mutableStateOf(false) }

    val (limit, isUnlimited) = QuotaEngine.getGeminiPromptLimit(vm.activeTier)
    val quotaLabel = if (isUnlimited) "${vm.monthlyPromptsUsed} / Unlimited" else "${vm.monthlyPromptsUsed} / $limit prompts"

    Column(modifier = Modifier.fillMaxSize()) {
        Surface(color = MaterialTheme.colorScheme.surface, tonalElevation = 2.dp, modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Default.AutoAwesome, null, tint = MaterialTheme.colorScheme.primary)
                        Column {
                            Text("DMM Gemini AI Studio", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                            Text("Monthly Usage: $quotaLabel", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                    Row {
                        IconButton(onClick = { showSavedDialog = true }) { Icon(Icons.Default.History, "Saved Chats") }
                        IconButton(onClick = { vm.startNewChat() }) { Icon(Icons.Default.Add, "New Chat") }
                    }
                }
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    models.forEach { m -> FilterChip(selected = selectedModel == m, onClick = { selectedModel = m }, label = { Text(m) }) }
                    languages.forEach { l -> FilterChip(selected = selectedLang == l, onClick = { selectedLang = l }, label = { Text(l) }) }
                }
            }
        }

        LazyColumn(
            modifier = Modifier.weight(1f).fillMaxWidth(),
            contentPadding = PaddingValues(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            items(vm.chatMessages, key = { it.id }) { msg ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = if (msg.isUser) Arrangement.End else Arrangement.Start
                ) {
                    Surface(
                        color = if (msg.isUser) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
                        contentColor = if (msg.isUser) Color.White else MaterialTheme.colorScheme.onSurface,
                        shape = RoundedCornerShape(16.dp),
                        tonalElevation = if (msg.isUser) 0.dp else 2.dp,
                        modifier = Modifier.fillMaxWidth(0.86f)
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text(msg.text, style = MaterialTheme.typography.bodyMedium)
                            if (!msg.isUser) {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    TextButton(
                                        onClick = { vm.speakText(msg.text, useFemalePitch = true) },
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                    ) {
                                        Icon(Icons.Default.VolumeUp, null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Speak", style = MaterialTheme.typography.labelSmall)
                                    }
                                    if (vm.isSpeaking) {
                                        TextButton(
                                            onClick = { vm.stopSpeaking() },
                                            contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp)
                                        ) {
                                            Icon(Icons.Default.Stop, null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Stop", style = MaterialTheme.typography.labelSmall)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            if (vm.isAiGenerating) {
                item {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        CircularProgressIndicator(modifier = Modifier.size(18.dp), strokeWidth = 2.dp)
                        Text("Generating studio response...", style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.surface)
                .padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            OutlinedTextField(
                value = input,
                onValueChange = { input = it },
                placeholder = { Text("Ask for scripts, RTMP help, headlines...") },
                modifier = Modifier.weight(1f),
                singleLine = true,
                shape = RoundedCornerShape(16.dp)
            )
            IconButton(
                onClick = {
                    vm.sendChatMessage(input, selectedModel, selectedLang)
                    input = ""
                },
                enabled = !vm.isAiGenerating && input.isNotBlank()
            ) {
                Icon(Icons.Default.Send, "Send", tint = MaterialTheme.colorScheme.primary)
            }
        }
    }

    if (showSavedDialog) {
        AlertDialog(
            onDismissRequest = { showSavedDialog = false },
            title = { Text("Saved Chats (${vm.savedChats.size})") },
            text = {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (vm.savedChats.isEmpty()) {
                        item { Text("No saved chats yet.") }
                    }
                    items(vm.savedChats, key = { it.id }) { session ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            TextButton(onClick = { vm.loadChatSession(session); showSavedDialog = false }, modifier = Modifier.weight(1f)) {
                                Text("${session.name} (${session.messages.size} msgs)")
                            }
                            IconButton(onClick = { vm.deleteChatSession(session.id) }) { Icon(Icons.Default.Delete, "Delete") }
                        }
                    }
                }
            },
            confirmButton = { OutlinedButton(onClick = { showSavedDialog = false }) { Text("Close") } }
        )
    }
}

@Composable
fun GenerateAiImageScreen(vm: MainViewModel) {
    val styles = listOf("Broadcast Studio 3D", "Cinematic Editorial", "Photorealistic", "Digital Neon", "Minimal Graphic")
    val ratios = listOf("16:9", "1:1", "9:16", "4:3")
    val qualities = listOf("Standard", "High Detail", "Ultra HD")

    var prompt by remember { mutableStateOf("") }
    var selectedStyle by remember { mutableStateOf(styles.first()) }
    var selectedRatio by remember { mutableStateOf(ratios.first()) }
    var selectedQuality by remember { mutableStateOf(qualities[1]) }

    val (limit, isUnlimited) = QuotaEngine.getGeminiImageLimit(vm.activeTier)
    val quotaLabel = if (isUnlimited) "${vm.monthlyImagesUsed} / Unlimited" else "${vm.monthlyImagesUsed} / $limit images"

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Card(shape = RoundedCornerShape(18.dp)) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            Icon(Icons.Default.Image, null, tint = MaterialTheme.colorScheme.primary)
                            Text("Generate AI Artwork", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                        }
                        Text(quotaLabel, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                    }
                    OutlinedTextField(
                        value = prompt,
                        onValueChange = { prompt = it },
                        label = { Text("Describe broadcast banner or thumbnail") },
                        minLines = 2,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )
                    Text("Style", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        styles.forEach { s -> FilterChip(selected = selectedStyle == s, onClick = { selectedStyle = s }, label = { Text(s) }) }
                    }
                    Text("Aspect Ratio & Quality", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                    Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        ratios.forEach { r -> FilterChip(selected = selectedRatio == r, onClick = { selectedRatio = r }, label = { Text(r) }) }
                        qualities.forEach { q -> FilterChip(selected = selectedQuality == q, onClick = { selectedQuality = q }, label = { Text(q) }) }
                    }
                    Button(
                        onClick = {
                            vm.generateStudioImage(prompt, selectedStyle, selectedRatio, selectedQuality)
                            prompt = ""
                        },
                        enabled = prompt.isNotBlank(),
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Icon(Icons.Default.AutoAwesome, null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("Generate Artwork", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        item {
            Text("Studio Generated Gallery (${vm.generatedImages.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
        }

        items(vm.generatedImages, key = { it.id }) { img ->
            val ratioFloat = when (img.aspectRatio) {
                "1:1" -> 1f
                "9:16" -> 9f / 14f
                "4:3" -> 4f / 3f
                else -> 16f / 9f
            }
            Card(shape = RoundedCornerShape(18.dp)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .aspectRatio(ratioFloat)
                            .clip(RoundedCornerShape(12.dp))
                    ) {
                        val c1 = Color((0xFF000000L or ((img.seed * 123457L) and 0xFFFFFFL))).copy(alpha = 1f)
                        val c2 = Color((0xFF000000L or ((img.seed * 654321L) and 0xFFFFFFL))).copy(alpha = 1f)
                        Canvas(modifier = Modifier.fillMaxSize()) {
                            drawRect(Brush.linearGradient(listOf(c1, Color(0xFF0F172A), c2)))
                            drawCircle(Color.White.copy(alpha = 0.14f), radius = size.minDimension * 0.38f, center = Offset(size.width * 0.25f, size.height * 0.35f))
                            drawCircle(c2.copy(alpha = 0.35f), radius = size.minDimension * 0.45f, center = Offset(size.width * 0.78f, size.height * 0.68f))
                        }
                        Surface(
                            color = Color.Black.copy(alpha = 0.55f),
                            shape = CircleShape,
                            modifier = Modifier.align(Alignment.TopStart).padding(10.dp)
                        ) {
                            Text("${img.style} • ${img.aspectRatio}", color = Color.White, style = MaterialTheme.typography.labelSmall, modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp))
                        }
                    }
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(img.prompt, fontWeight = FontWeight.Bold)
                            Text("Quality: ${img.quality} • Seed #${img.seed}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        IconButton(onClick = { vm.deleteGeneratedImage(img.id) }) {
                            Icon(Icons.Default.Delete, "Delete")
                        }
                    }
                }
            }
        }
    }
}
