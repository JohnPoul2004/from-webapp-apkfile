package com.dmmnetwork.mediastudio

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ExitToApp
import androidx.compose.material.icons.automirrored.filled.Help
import androidx.compose.material.icons.filled.Brightness4
import androidx.compose.material.icons.filled.Brightness7
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.LocalShipping
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material.icons.filled.ShoppingCart
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.data.StaticContentData
import com.dmmnetwork.mediastudio.model.ContentItem
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.SectionGroup
import com.dmmnetwork.mediastudio.model.SubTab
import com.dmmnetwork.mediastudio.model.ThemeMode
import com.dmmnetwork.mediastudio.ui.screens.AboutScreen
import com.dmmnetwork.mediastudio.ui.screens.ActivityLogScreen
import com.dmmnetwork.mediastudio.ui.screens.AuthScreen
import com.dmmnetwork.mediastudio.ui.screens.CartAndOrdersDialog
import com.dmmnetwork.mediastudio.ui.screens.CatchNowScreen
import com.dmmnetwork.mediastudio.ui.screens.ContentDetailViewerDialog
import com.dmmnetwork.mediastudio.ui.screens.ContentSectionScreen
import com.dmmnetwork.mediastudio.ui.screens.EventsScreen
import com.dmmnetwork.mediastudio.ui.screens.GamesScreen
import com.dmmnetwork.mediastudio.ui.screens.GeminiChatScreen
import com.dmmnetwork.mediastudio.ui.screens.GenerateAiImageScreen
import com.dmmnetwork.mediastudio.ui.screens.HelpScreen
import com.dmmnetwork.mediastudio.ui.screens.HomeScreen
import com.dmmnetwork.mediastudio.ui.screens.PagesScreen
import com.dmmnetwork.mediastudio.ui.screens.PolicyDocumentScreen
import com.dmmnetwork.mediastudio.ui.screens.QuotaScreen
import com.dmmnetwork.mediastudio.ui.screens.SettingsScreen
import com.dmmnetwork.mediastudio.ui.screens.SoloParentScreen
import com.dmmnetwork.mediastudio.ui.screens.TVScheduleScreen
import com.dmmnetwork.mediastudio.ui.screens.TagsScreen
import com.dmmnetwork.mediastudio.ui.screens.TimerScreen
import com.dmmnetwork.mediastudio.ui.screens.UpgradeScreen
import com.dmmnetwork.mediastudio.ui.screens.WeatherScreen
import com.dmmnetwork.mediastudio.ui.theme.DMMMediaStudioTheme
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val vm: MainViewModel = viewModel()
            DMMMediaStudioTheme(themeMode = vm.themeMode, accent = vm.themeColor) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    if (!vm.isLoggedIn) {
                        AuthScreen(vm)
                    } else {
                        MainWorkspaceHost(vm)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MainWorkspaceHost(vm: MainViewModel) {
    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    var showCartOrdersDialog by remember { mutableStateOf<Int?>(null) }
    var selectedHomeItem by remember { mutableStateOf<ContentItem?>(null) }
    var showContentCreateEditor by remember { mutableStateOf(false) }
    var showOptionsMenu by remember { mutableStateOf(false) }

    LaunchedEffect(vm.statusMessage) {
        vm.statusMessage?.let { msg ->
            snackbarHostState.showSnackbar(msg)
            vm.clearToast()
        }
    }

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(modifier = Modifier.width(300.dp)) {
                Column(modifier = Modifier.fillMaxSize()) {
                    // Drawer Brand Header
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Image(
                            painter = painterResource(R.drawable.brand_logo),
                            contentDescription = "DMM Brand Logo",
                            modifier = Modifier.size(40.dp).clip(RoundedCornerShape(10.dp))
                        )
                        Column {
                            Text("DMM Media Studio", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .clip(CircleShape)
                                        .background(if (vm.isRtmpConnected) Color(0xFF10B981) else Color(0xFF94A3B8))
                                )
                                Text(
                                    if (vm.isRtmpConnected) "RTMP CONNECTED" else "RTMP OFFLINE",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = if (vm.isRtmpConnected) Color(0xFF10B981) else MaterialTheme.colorScheme.onSurfaceVariant,
                                    fontWeight = FontWeight.Bold
                                )
                            }
                        }
                    }

                    HorizontalDivider()

                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .verticalScroll(rememberScrollState())
                            .padding(vertical = 8.dp)
                    ) {
                        SectionGroup.entries.forEach { group ->
                            Text(
                                text = group.label.uppercase(),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                fontWeight = FontWeight.ExtraBold,
                                modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp)
                            )
                            DashboardSection.entries.filter { it.group == group }.forEach { section ->
                                NavigationDrawerItem(
                                    label = { Text(section.title, fontWeight = if (vm.activeSection == section) FontWeight.Bold else FontWeight.Medium) },
                                    selected = vm.activeSection == section,
                                    onClick = {
                                        vm.navigate(section)
                                        scope.launch { drawerState.close() }
                                    },
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 1.dp)
                                )
                            }
                        }
                    }

                    HorizontalDivider()

                    // Drawer Footer Profile & Quota pill
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                vm.navigate(DashboardSection.Settings)
                                scope.launch { drawerState.close() }
                            }
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
                            Surface(color = MaterialTheme.colorScheme.primaryContainer, shape = CircleShape, modifier = Modifier.size(36.dp)) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(Icons.Default.Person, null, tint = MaterialTheme.colorScheme.onPrimaryContainer)
                                }
                            }
                            Column {
                                Text(vm.currentUserProfile.fullName, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                                Text("${vm.activeTier.name} • ${vm.totalEffectiveUsedItems()}/${QuotaEngine.getConfig(vm.activeTier).totalItemsLimit}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                        IconButton(onClick = { vm.signOut() }) {
                            Icon(Icons.AutoMirrored.Filled.ExitToApp, "Sign Out")
                        }
                    }
                }
            }
        }
    ) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            topBar = {
                TopAppBar(
                    navigationIcon = {
                        IconButton(onClick = { scope.launch { drawerState.open() } }) {
                            Icon(Icons.Default.Menu, "Open Studio Menu")
                        }
                    },
                    title = {
                        Column {
                            Text(vm.activeSection.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.ExtraBold)
                            Text("DMM Network Philippines", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    },
                    actions = {
                        IconButton(onClick = { vm.navigate(DashboardSection.Livestream, SubTab.NewsRtmp) }) {
                            Icon(
                                Icons.Default.Radio,
                                "News RTMP",
                                tint = if (vm.isRtmpConnected) Color(0xFF10B981) else MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                        IconButton(onClick = { vm.toggleLightDark() }) {
                            Icon(
                                if (vm.themeMode == ThemeMode.Dark) Icons.Default.Brightness7 else Icons.Default.Brightness4,
                                "Toggle Light/Dark Mode"
                            )
                        }
                        val cartCount = vm.cartItems.sumOf { it.quantity }
                        IconButton(onClick = { showCartOrdersDialog = 0 }) {
                            BadgedBox(badge = { if (cartCount > 0) Badge { Text("$cartCount") } }) {
                                Icon(Icons.Default.ShoppingCart, "Cart")
                            }
                        }
                        Box {
                            IconButton(onClick = { showOptionsMenu = true }) {
                                Icon(Icons.Default.MoreVert, "More Options")
                            }
                            DropdownMenu(expanded = showOptionsMenu, onDismissRequest = { showOptionsMenu = false }) {
                                DropdownMenuItem(
                                    text = { Text("My Orders (${vm.orders.size})") },
                                    leadingIcon = { Icon(Icons.Default.LocalShipping, null) },
                                    onClick = { showOptionsMenu = false; showCartOrdersDialog = 1 }
                                )
                                DropdownMenuItem(
                                    text = { Text("Get Started Tour") },
                                    leadingIcon = { Icon(Icons.Default.CheckCircle, null) },
                                    onClick = { showOptionsMenu = false; vm.showTourDialog = true }
                                )
                                DropdownMenuItem(
                                    text = { Text("Help Center") },
                                    leadingIcon = { Icon(Icons.AutoMirrored.Filled.Help, null) },
                                    onClick = { showOptionsMenu = false; vm.navigate(DashboardSection.Help) }
                                )
                                DropdownMenuItem(
                                    text = { Text("Sign Out") },
                                    leadingIcon = { Icon(Icons.AutoMirrored.Filled.ExitToApp, null) },
                                    onClick = { showOptionsMenu = false; vm.signOut() }
                                )
                            }
                        }
                    }
                )
            }
        ) { innerPadding ->
            Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
                val sec = vm.activeSection
                when {
                    sec == DashboardSection.Home -> HomeScreen(
                        vm = vm,
                        onOpenItem = { item -> selectedHomeItem = item },
                        onOpenCreate = {
                            vm.navigate(DashboardSection.Entertainment, SubTab.Videos)
                            showContentCreateEditor = true
                        }
                    )
                    sec == DashboardSection.Pages -> PagesScreen(vm)
                    sec == DashboardSection.Events -> EventsScreen(vm)
                    sec == DashboardSection.TVSchedule -> TVScheduleScreen(vm)
                    sec.supportsContentTabs -> ContentSectionScreen(
                        vm = vm,
                        selectedItemForView = selectedHomeItem,
                        onSelectItemForView = { selectedHomeItem = it },
                        showCreateEditor = showContentCreateEditor,
                        onSetShowCreateEditor = { showContentCreateEditor = it }
                    )
                    sec == DashboardSection.Tags -> TagsScreen(vm)
                    sec == DashboardSection.Weather -> WeatherScreen(vm)
                    sec == DashboardSection.CatchNow -> CatchNowScreen(vm)
                    sec == DashboardSection.Gemini -> GeminiChatScreen(vm)
                    sec == DashboardSection.GenerateImage -> GenerateAiImageScreen(vm)
                    sec == DashboardSection.Games -> GamesScreen(vm)
                    sec == DashboardSection.Timer -> TimerScreen(vm)
                    sec == DashboardSection.SoloParent -> SoloParentScreen(vm)
                    sec == DashboardSection.Quota -> QuotaScreen(vm)
                    sec == DashboardSection.Upgrade -> UpgradeScreen(vm)
                    sec == DashboardSection.ActivityLog -> ActivityLogScreen(vm)
                    sec == DashboardSection.Settings -> SettingsScreen(vm)
                    sec == DashboardSection.Help -> HelpScreen(vm)
                    sec == DashboardSection.About -> AboutScreen(vm)
                    sec == DashboardSection.CommunityStandards -> PolicyDocumentScreen("Community Standards", StaticContentData.COMMUNITY_STANDARDS)
                    sec == DashboardSection.Terms -> PolicyDocumentScreen("Terms of Service", StaticContentData.TERMS_SECTIONS)
                    sec == DashboardSection.Privacy -> PolicyDocumentScreen("Privacy Policy", StaticContentData.PRIVACY_SECTIONS)
                }
            }
        }
    }

    if (vm.activeSection == DashboardSection.Home && selectedHomeItem != null) {
        val current = selectedHomeItem!!
        val fresh = vm.contentItems.find { it.id == current.id } ?: current
        ContentDetailViewerDialog(vm = vm, item = fresh, onDismiss = { selectedHomeItem = null })
    }

    showCartOrdersDialog?.let { initTab ->
        CartAndOrdersDialog(vm = vm, initialTab = initTab, onDismiss = { showCartOrdersDialog = null })
    }

    if (vm.showTourDialog) {
        AlertDialog(
            onDismissRequest = { vm.showTourDialog = false },
            title = { Text("DMM Media Studio Quick Tour") },
            text = {
                Text(
                    "• Open the top-left menu to switch between Home, Pages, Events, TV Schedule, News RTMP, Weather, Catch Now, AI Studio, Games, Timer, Solo Parent, Quota & Settings.\n\n" +
                        "• Tap the Sun/Moon button anytime to toggle Light Mode and Dark Mode cleanly.\n\n" +
                        "• Inside Content Categories, switch across Videos, Showbiz News, Photos, Polls, Quiz, Shorts, Products, and News RTMP."
                )
            },
            confirmButton = {
                Button(onClick = { vm.showTourDialog = false }) { Text("Got It") }
            }
        )
    }
}
