package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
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
import androidx.compose.material.icons.automirrored.filled.Undo
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.ArrowDownward
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Gamepad
import androidx.compose.material.icons.filled.Lightbulb
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Timer
import androidx.compose.material.icons.filled.Zap
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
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
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import kotlinx.coroutines.delay
import java.util.Locale
import kotlin.math.min
import kotlin.random.Random

@Composable
fun GamesScreen(vm: MainViewModel) {
    var selectedGameTab by remember { mutableIntStateOf(0) } // 0=Water Sort, 1=Snake, 2=2048, 3=Blank Page

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = selectedGameTab) {
            Tab(selected = selectedGameTab == 0, onClick = { selectedGameTab = 0 }, text = { Text("Water Sort") })
            Tab(selected = selectedGameTab == 1, onClick = { selectedGameTab = 1 }, text = { Text("Snake") })
            Tab(selected = selectedGameTab == 2, onClick = { selectedGameTab = 2 }, text = { Text("2048") })
            Tab(selected = selectedGameTab == 3, onClick = { selectedGameTab = 3 }, text = { Text("Blank") })
        }
        Box(modifier = Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(14.dp)) {
            when (selectedGameTab) {
                0 -> WaterSortGamePane(vm)
                1 -> SnakeGamePane(vm)
                2 -> Game2048Pane(vm)
                else -> Card(shape = RoundedCornerShape(20.dp), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(32.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Icon(Icons.Default.Gamepad, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(48.dp))
                        Text("Games • Blank Page", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text("Select Water Sort, Snake, or 2048 above to start playing!", textAlign = TextAlign.Center, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

private val WATER_COLORS = mapOf(
    "ocean" to Color(0xFF0EA5E9),
    "crimson" to Color(0xFFEF4444),
    "emerald" to Color(0xFF10B981),
    "amber" to Color(0xFFF59E0B),
    "violet" to Color(0xFF8B5CF6),
    "magenta" to Color(0xFFEC4899),
    "teal" to Color(0xFF14B8A6),
    "orange" to Color(0xFFF97316)
)

private val WATER_LEVELS = listOf(
    "Crystal Dew" to listOf(listOf("ocean", "crimson", "ocean", "crimson"), listOf("crimson", "ocean", "crimson", "ocean"), emptyList()),
    "Citrus Twist" to listOf(listOf("amber", "emerald", "crimson", "ocean"), listOf("ocean", "amber", "emerald", "crimson"), listOf("emerald", "crimson", "ocean", "amber"), listOf("crimson", "ocean", "amber", "emerald"), emptyList(), emptyList()),
    "Prism Alchemy" to listOf(listOf("violet", "ocean", "amber", "crimson"), listOf("emerald", "violet", "crimson", "ocean"), listOf("amber", "emerald", "ocean", "violet"), listOf("crimson", "amber", "violet", "emerald"), listOf("ocean", "crimson", "emerald", "amber"), emptyList(), emptyList()),
    "Mystic Cascade" to listOf(listOf("teal", "magenta", "violet", "amber"), listOf("crimson", "teal", "ocean", "magenta"), listOf("amber", "crimson", "emerald", "violet"), listOf("ocean", "emerald", "magenta", "teal"), listOf("violet", "ocean", "amber", "crimson"), listOf("magenta", "amber", "teal", "emerald"), emptyList(), emptyList()),
    "Vibrant Vortex" to listOf(listOf("magenta", "orange", "teal", "magenta"), listOf("violet", "amber", "emerald", "orange"), listOf("crimson", "violet", "magenta", "amber"), listOf("emerald", "crimson", "orange", "teal"), listOf("amber", "magenta", "violet", "crimson"), listOf("teal", "emerald", "amber", "violet"), listOf("orange", "teal", "emerald", "crimson"), emptyList(), emptyList())
)

@Composable
private fun WaterSortGamePane(vm: MainViewModel) {
    var levelIdx by remember { mutableIntStateOf(0) }
    var tubes by remember { mutableStateOf(WATER_LEVELS[0].second.map { it.toList() }) }
    var selectedTube by remember { mutableStateOf<Int?>(null) }
    var history by remember { mutableStateOf<List<List<List<String>>>>(emptyList()) }
    var moves by remember { mutableIntStateOf(0) }
    var isWon by remember { mutableStateOf(false) }
    var hintPair by remember { mutableStateOf<Pair<Int, Int>?>(null) }

    fun loadLevel(idx: Int) {
        levelIdx = idx
        tubes = WATER_LEVELS[idx % WATER_LEVELS.size].second.map { it.toList() }
        selectedTube = null
        history = emptyList()
        moves = 0
        isWon = false
        hintPair = null
    }

    fun generateRandom() {
        val count = min(4 + levelIdx / 2, 8)
        val colors = WATER_COLORS.keys.take(count)
        val pool = colors.flatMap { c -> List(4) { c } }.shuffled()
        tubes = (0 until count).map { i -> pool.subList(i * 4, (i + 1) * 4) } + listOf(emptyList(), emptyList())
        selectedTube = null
        history = emptyList()
        moves = 0
        isWon = false
        hintPair = null
    }

    fun isComplete(tube: List<String>) = tube.size == 4 && tube.all { it == tube[0] }
    fun checkWin(state: List<List<String>>) = state.all { it.isEmpty() || isComplete(it) }

    Column(verticalArrangement = Arrangement.spacedBy(12.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Card(shape = RoundedCornerShape(18.dp), modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("WATER SORT PUZZLE • LVL ${levelIdx + 1}", style = MaterialTheme.typography.labelSmall, color = Color(0xFF0891B2), fontWeight = FontWeight.ExtraBold)
                        Text(WATER_LEVELS[levelIdx % WATER_LEVELS.size].first, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                    }
                    Text("Moves: $moves • Cleared: ${vm.waterSortClearedCount}", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                }
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    IconButton(onClick = {
                        if (history.isNotEmpty() && !isWon) {
                            tubes = history.last()
                            history = history.dropLast(1)
                            moves = (moves - 1).coerceAtLeast(0)
                            selectedTube = null
                        }
                    }) { Icon(Icons.AutoMirrored.Filled.Undo, "Undo") }
                    IconButton(onClick = {
                        outer@ for (f in tubes.indices) {
                            val src = tubes[f]
                            if (src.isEmpty() || isComplete(src)) continue
                            val topSrc = src.last()
                            for (t in tubes.indices) {
                                if (f == t) continue
                                val dst = tubes[t]
                                if (dst.size < 4 && (dst.isEmpty() || dst.last() == topSrc)) {
                                    hintPair = f to t
                                    break@outer
                                }
                            }
                        }
                    }) { Icon(Icons.Default.Lightbulb, "Hint", tint = Color(0xFFF59E0B)) }
                    IconButton(onClick = {
                        if (!isWon && tubes.size < 12) {
                            history = history + listOf(tubes)
                            tubes = tubes + listOf(emptyList())
                        }
                    }) { Icon(Icons.Default.Add, "Add Tube") }
                    IconButton(onClick = { loadLevel(levelIdx) }) { Icon(Icons.Default.Refresh, "Restart") }
                    FilledTonalButton(onClick = { generateRandom() }) { Text("Random") }
                }
                Row(modifier = Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    WATER_LEVELS.indices.forEach { i ->
                        OutlinedButton(
                            onClick = { loadLevel(i) },
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp)
                        ) { Text("Lvl ${i + 1}") }
                    }
                }
            }
        }

        if (isWon) {
            Surface(color = Color(0xFF10B981), shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
                Row(modifier = Modifier.padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Column {
                        Text("Level Cleared!", color = Color.White, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                        Text("Sorted in $moves moves.", color = Color.White, style = MaterialTheme.typography.bodySmall)
                    }
                    Button(onClick = { loadLevel((levelIdx + 1) % WATER_LEVELS.size) }) {
                        Text("Next Level")
                    }
                }
            }
        }

        // Tubes Grid
        val rows = tubes.chunked(4)
        rows.forEachIndexed { rIdx, rowTubes ->
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                rowTubes.forEachIndexed { localIdx, tube ->
                    val tubeIdx = rIdx * 4 + localIdx
                    val isSel = selectedTube == tubeIdx
                    val isHint = hintPair?.first == tubeIdx || hintPair?.second == tubeIdx
                    val done = isComplete(tube)

                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Box(
                            modifier = Modifier
                                .width(58.dp)
                                .height(160.dp)
                                .clip(RoundedCornerShape(topStart = 10.dp, topEnd = 10.dp, bottomStart = 24.dp, bottomEnd = 24.dp))
                                .border(
                                    width = if (isSel || isHint) 3.dp else 2.dp,
                                    color = when {
                                        isSel -> Color(0xFF06B6D4)
                                        isHint -> Color(0xFFF59E0B)
                                        done -> Color(0xFF10B981)
                                        else -> MaterialTheme.colorScheme.outline
                                    },
                                    shape = RoundedCornerShape(topStart = 10.dp, topEnd = 10.dp, bottomStart = 24.dp, bottomEnd = 24.dp)
                                )
                                .clickable {
                                    if (isWon) return@clickable
                                    hintPair = null
                                    val curSel = selectedTube
                                    if (curSel == null) {
                                        if (tube.isNotEmpty() && !done) selectedTube = tubeIdx
                                    } else if (curSel == tubeIdx) {
                                        selectedTube = null
                                    } else {
                                        val src = tubes[curSel]
                                        val dst = tubes[tubeIdx]
                                        val topSrc = src.lastOrNull()
                                        if (topSrc != null && dst.size < 4 && (dst.isEmpty() || dst.last() == topSrc)) {
                                            var sameCount = 0
                                            for (k in src.indices.reversed()) {
                                                if (src[k] == topSrc) sameCount++ else break
                                            }
                                            val pour = min(sameCount, 4 - dst.size)
                                            history = history + listOf(tubes)
                                            val next = tubes.map { it.toMutableList() }
                                            repeat(pour) {
                                                next[tubeIdx].add(next[curSel].removeAt(next[curSel].lastIndex))
                                            }
                                            tubes = next.map { it.toList() }
                                            moves++
                                            selectedTube = null
                                            if (checkWin(tubes)) {
                                                isWon = true
                                                vm.incrementWaterSortCleared()
                                            }
                                        } else {
                                            selectedTube = if (tube.isNotEmpty() && !done) tubeIdx else null
                                        }
                                    }
                                }
                                .padding(4.dp)
                        ) {
                            Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.Bottom) {
                                for (layer in (3 downTo 0)) {
                                    val cName = tube.getOrNull(layer)
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .fillMaxWidth()
                                            .padding(vertical = 1.dp)
                                            .clip(RoundedCornerShape(6.dp))
                                            .background(WATER_COLORS[cName] ?: Color.Transparent)
                                    )
                                }
                            }
                        }
                        Text("#${tubeIdx + 1}", style = MaterialTheme.typography.labelSmall)
                    }
                }
            }
        }
    }
}

private enum class SnakeDir { UP, DOWN, LEFT, RIGHT }

@Composable
private fun SnakeGamePane(vm: MainViewModel) {
    val grid = 15
    var snake by remember { mutableStateOf(listOf(7 to 7, 7 to 8, 7 to 9)) }
    var dir by remember { mutableStateOf(SnakeDir.UP) }
    var food by remember { mutableStateOf(3 to 3) }
    var score by remember { mutableIntStateOf(0) }
    var isPlaying by remember { mutableStateOf(false) }
    var isOver by remember { mutableStateOf(false) }

    fun spawnFood(current: List<Pair<Int, Int>>): Pair<Int, Int> {
        var f: Pair<Int, Int>
        do {
            f = Random.nextInt(grid) to Random.nextInt(grid)
        } while (f in current)
        return f
    }

    fun reset() {
        snake = listOf(7 to 7, 7 to 8, 7 to 9)
        dir = SnakeDir.UP
        score = 0
        isOver = false
        isPlaying = true
        food = spawnFood(snake)
    }

    LaunchedEffect(isPlaying, isOver) {
        while (isPlaying && !isOver) {
            delay(170L)
            val head = snake.first()
            val nextHead = when (dir) {
                SnakeDir.UP -> head.first to (head.second - 1)
                SnakeDir.DOWN -> head.first to (head.second + 1)
                SnakeDir.LEFT -> (head.first - 1) to head.second
                SnakeDir.RIGHT -> (head.first + 1) to head.second
            }
            if (nextHead.first !in 0 until grid || nextHead.second !in 0 until grid || nextHead in snake) {
                isOver = true
                isPlaying = false
            } else {
                val nextSnake = listOf(nextHead) + snake
                if (nextHead == food) {
                    score += 10
                    vm.updateSnakeHighScore(score)
                    snake = nextSnake
                    food = spawnFood(nextSnake)
                } else {
                    snake = nextSnake.dropLast(1)
                }
            }
        }
    }

    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
        Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Row(modifier = Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Score: $score • Best: ${vm.snakeHighScore}", fontWeight = FontWeight.ExtraBold)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { if (isOver || (!isPlaying && score == 0)) reset() else isPlaying = !isPlaying }) {
                        Text(if (isOver) "Play Again" else if (isPlaying) "Pause" else "Start")
                    }
                    IconButton(onClick = { reset() }) { Icon(Icons.Default.Refresh, "Reset") }
                }
            }
        }

        Surface(color = Color(0xFF09090B), shape = RoundedCornerShape(16.dp), border = BorderStroke(3.dp, Color(0xFF27272A)), modifier = Modifier.size(300.dp)) {
            Column(modifier = Modifier.fillMaxSize().padding(6.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                for (y in 0 until grid) {
                    Row(modifier = Modifier.weight(1f).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                        for (x in 0 until grid) {
                            val pt = x to y
                            val bg = when {
                                pt == snake.first() -> Color(0xFF34D399)
                                pt in snake -> Color(0xFF059669)
                                pt == food -> Color(0xFFF43F5E)
                                else -> Color(0xFF18181B)
                            }
                            Box(modifier = Modifier.weight(1f).fillMaxSize().clip(RoundedCornerShape(3.dp)).background(bg))
                        }
                    }
                }
            }
        }

        // D-Pad
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            FilledTonalButton(onClick = { if (dir != SnakeDir.DOWN) dir = SnakeDir.UP }) { Icon(Icons.Default.ArrowUpward, "Up") }
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                FilledTonalButton(onClick = { if (dir != SnakeDir.RIGHT) dir = SnakeDir.LEFT }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Left") }
                FilledTonalButton(onClick = { if (dir != SnakeDir.UP) dir = SnakeDir.DOWN }) { Icon(Icons.Default.ArrowDownward, "Down") }
                FilledTonalButton(onClick = { if (dir != SnakeDir.LEFT) dir = SnakeDir.RIGHT }) { Icon(Icons.AutoMirrored.Filled.ArrowForward, "Right") }
            }
        }
    }
}

@Composable
private fun Game2048Pane(vm: MainViewModel) {
    fun emptyBoard() = List(4) { List(4) { 0 } }
    fun addTile(b: List<List<Int>>): List<List<Int>> {
        val empty = mutableListOf<Pair<Int, Int>>()
        for (r in 0..3) for (c in 0..3) if (b[r][c] == 0) empty += r to c
        if (empty.isEmpty()) return b
        val (r, c) = empty.random()
        return b.mapIndexed { ri, row -> row.mapIndexed { ci, v -> if (ri == r && ci == c) (if (Random.nextFloat() < 0.9f) 2 else 4) else v } }
    }

    var board by remember { mutableStateOf(addTile(addTile(emptyBoard()))) }
    var score by remember { mutableIntStateOf(0) }

    fun slideRow(row: List<Int>): Pair<List<Int>, Int> {
        val filtered = row.filter { it != 0 }.toMutableList()
        var pts = 0
        var i = 0
        while (i < filtered.size - 1) {
            if (filtered[i] == filtered[i + 1]) {
                filtered[i] *= 2
                pts += filtered[i]
                filtered[i + 1] = 0
                i += 2
            } else i++
        }
        val merged = filtered.filter { it != 0 }.toMutableList()
        while (merged.size < 4) merged.add(0)
        return merged to pts
    }

    fun move(dir: SnakeDir) {
        val mut = board.map { it.toMutableList() }
        var gained = 0
        var moved = false
        when (dir) {
            SnakeDir.LEFT -> for (r in 0..3) {
                val (nr, p) = slideRow(mut[r])
                if (nr != mut[r]) moved = true
                mut[r] = nr.toMutableList()
                gained += p
            }
            SnakeDir.RIGHT -> for (r in 0..3) {
                val (nr, p) = slideRow(mut[r].reversed())
                val rest = nr.reversed()
                if (rest != mut[r]) moved = true
                mut[r] = rest.toMutableList()
                gained += p
            }
            SnakeDir.UP -> for (c in 0..3) {
                val col = (0..3).map { mut[it][c] }
                val (nr, p) = slideRow(col)
                if (nr != col) moved = true
                for (r in 0..3) mut[r][c] = nr[r]
                gained += p
            }
            SnakeDir.DOWN -> for (c in 0..3) {
                val col = (0..3).map { mut[it][c] }
                val (nr, p) = slideRow(col.reversed())
                val rest = nr.reversed()
                if (rest != col) moved = true
                for (r in 0..3) mut[r][c] = rest[r]
                gained += p
            }
        }
        if (moved) {
            board = addTile(mut.map { it.toList() })
            score += gained
            vm.update2048BestScore(score)
        }
    }

    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
        Card(shape = RoundedCornerShape(16.dp), modifier = Modifier.fillMaxWidth()) {
            Row(modifier = Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Score: $score • Best: ${vm.best2048Score}", fontWeight = FontWeight.ExtraBold)
                Button(onClick = {
                    score = 0
                    board = addTile(addTile(emptyBoard()))
                }) { Text("New Game") }
            }
        }

        Surface(color = Color(0xFF27272A), shape = RoundedCornerShape(16.dp), modifier = Modifier.size(300.dp)) {
            Column(modifier = Modifier.fillMaxSize().padding(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                for (r in 0..3) {
                    Row(modifier = Modifier.weight(1f).fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        for (c in 0..3) {
                            val v = board[r][c]
                            val bg = when {
                                v == 0 -> Color(0xFF3F3F46)
                                v <= 4 -> Color(0xFFFDE68A)
                                v <= 16 -> Color(0xFFF97316)
                                v <= 64 -> Color(0xFFEF4444)
                                v <= 512 -> Color(0xFFEAB308)
                                else -> Color(0xFF10B981)
                            }
                            Box(modifier = Modifier.weight(1f).fillMaxSize().clip(RoundedCornerShape(10.dp)).background(bg), contentAlignment = Alignment.Center) {
                                if (v > 0) {
                                    Text("$v", fontWeight = FontWeight.Black, color = if (v <= 4) Color(0xFF18181B) else Color.White, style = MaterialTheme.typography.titleMedium)
                                }
                            }
                        }
                    }
                }
            }
        }

        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
            FilledTonalButton(onClick = { move(SnakeDir.UP) }) { Icon(Icons.Default.ArrowUpward, "Up") }
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                FilledTonalButton(onClick = { move(SnakeDir.LEFT) }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Left") }
                FilledTonalButton(onClick = { move(SnakeDir.DOWN) }) { Icon(Icons.Default.ArrowDownward, "Down") }
                FilledTonalButton(onClick = { move(SnakeDir.RIGHT) }) { Icon(Icons.AutoMirrored.Filled.ArrowForward, "Right") }
            }
        }
    }
}

@Composable
fun TimerScreen(vm: MainViewModel) {
    var modeTab by remember { mutableIntStateOf(if (vm.timerModeCountdown) 0 else 1) }
    var minutesInput by remember { mutableStateOf("5") }

    val totalSecs = if (modeTab == 0) vm.countdownRemainingSeconds else vm.stopwatchElapsedSeconds
    val h = totalSecs / 3600
    val m = (totalSecs % 3600) / 60
    val s = totalSecs % 60
    val timeText = String.format(Locale.US, "%02d:%02d:%02d", h, m, s)

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            TabRow(selectedTabIndex = modeTab) {
                Tab(selected = modeTab == 0, onClick = { modeTab = 0; vm.timerModeCountdown = true }, text = { Text("Countdown") })
                Tab(selected = modeTab == 1, onClick = { modeTab = 1; vm.timerModeCountdown = false }, text = { Text("Stopwatch") })
            }
        }

        item {
            Card(shape = RoundedCornerShape(22.dp)) {
                Column(modifier = Modifier.fillMaxWidth().padding(22.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Icon(Icons.Default.Timer, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(32.dp))
                    Text(timeText, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.displayMedium, fontWeight = FontWeight.Black)

                    if (modeTab == 0) {
                        OutlinedTextField(
                            value = vm.timerLabel,
                            onValueChange = { vm.timerLabel = it },
                            label = { Text("Segment Label") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                            listOf(60L to "1m", 300L to "5m", 600L to "10m", 1500L to "25m").forEach { (sec, lbl) ->
                                FilledTonalButton(onClick = { vm.setCountdownPreset(sec, "Preset $lbl") }) { Text(lbl) }
                            }
                        }
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = minutesInput,
                                onValueChange = { minutesInput = it.filter { ch -> ch.isDigit() } },
                                label = { Text("Custom mins") },
                                singleLine = true,
                                modifier = Modifier.weight(1f)
                            )
                            OutlinedButton(onClick = {
                                val mins = minutesInput.toLongOrNull() ?: 5L
                                vm.setCountdownPreset(mins * 60L, "$mins min Segment")
                            }) { Text("Set") }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            Button(onClick = { vm.countdownRunning = !vm.countdownRunning }) {
                                Icon(if (vm.countdownRunning) Icons.Default.Pause else Icons.Default.PlayArrow, null)
                                Spacer(Modifier.width(6.dp))
                                Text(if (vm.countdownRunning) "Pause" else "Start")
                            }
                            OutlinedButton(onClick = {
                                vm.countdownRunning = false
                                vm.countdownRemainingSeconds = vm.countdownTotalSeconds
                            }) { Text("Reset") }
                        }
                    } else {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { vm.stopwatchRunning = !vm.stopwatchRunning }) {
                                Text(if (vm.stopwatchRunning) "Pause" else "Start")
                            }
                            FilledTonalButton(onClick = { vm.addStopwatchLap() }, enabled = vm.stopwatchElapsedSeconds > 0) {
                                Icon(Icons.Default.Flag, null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Lap")
                            }
                            OutlinedButton(onClick = {
                                if (vm.stopwatchElapsedSeconds > 0) {
                                    vm.recordTimerSession("Stopwatch", "Stopwatch Session", vm.stopwatchElapsedSeconds, vm.stopwatchLaps)
                                }
                                vm.stopwatchRunning = false
                                vm.stopwatchElapsedSeconds = 0
                                vm.stopwatchLaps = emptyList()
                            }) { Text("Save & Reset") }
                        }
                        vm.stopwatchLaps.forEach { lap ->
                            Text(lap, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                Text("Timer History (${vm.timerHistory.size})", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                if (vm.timerHistory.isNotEmpty()) {
                    IconButton(onClick = { vm.clearTimerHistory() }) { Icon(Icons.Default.Delete, "Clear History") }
                }
            }
        }

        items(vm.timerHistory, key = { it.id }) { sess ->
            Card(shape = RoundedCornerShape(12.dp)) {
                Row(modifier = Modifier.fillMaxWidth().padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    Column {
                        Text(sess.label, fontWeight = FontWeight.Bold)
                        Text("${sess.mode} • ${sess.durationSeconds}s", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("${sess.laps.size} laps", style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}
