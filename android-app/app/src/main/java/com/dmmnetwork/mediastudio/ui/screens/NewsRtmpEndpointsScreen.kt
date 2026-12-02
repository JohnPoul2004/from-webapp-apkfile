package com.dmmnetwork.mediastudio.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.Public
import androidx.compose.material.icons.filled.Radio
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.dmmnetwork.mediastudio.data.RtmpEndpointsData
import com.dmmnetwork.mediastudio.model.DashboardSection
import com.dmmnetwork.mediastudio.model.RtmpEndpoint
import com.dmmnetwork.mediastudio.model.ThemeMode
import com.dmmnetwork.mediastudio.ui.theme.RtmpBroadcastColors
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel

@Composable
fun NewsRtmpEndpointsScreen(vm: MainViewModel) {
    val isDark = when (vm.themeMode) {
        ThemeMode.Dark -> true
        ThemeMode.Light -> false
        ThemeMode.System -> isSystemInDarkTheme()
    }

    val bgColor = if (isDark) RtmpBroadcastColors.DarkBg else RtmpBroadcastColors.LightBg
    val cardColor = if (isDark) RtmpBroadcastColors.DarkCard else RtmpBroadcastColors.LightCard
    val borderColor = if (isDark) RtmpBroadcastColors.DarkBorder else RtmpBroadcastColors.LightBorder
    val inputBg = if (isDark) RtmpBroadcastColors.DarkInputBg else RtmpBroadcastColors.LightInputBg
    val headingColor = if (isDark) Color.White else Color(0xFF0F172A)
    val subtitleColor = if (isDark) Color(0xFFCBD5E1) else Color(0xFF475569)

    var copiedId by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(bgColor),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        // Broadcast Control Header Card
        item {
            Surface(
                color = cardColor,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, borderColor),
                modifier = Modifier.fillMaxWidth()
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp, vertical = 24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(14.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(64.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(if (isDark) Color(0x1F10B981) else Color(0xFFECFDF5)),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.Public,
                            contentDescription = "Broadcast Globe",
                            tint = if (isDark) Color(0xFF34D399) else Color(0xFF059669),
                            modifier = Modifier.size(32.dp)
                        )
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Surface(
                            color = if (isDark) Color(0xFF101722) else Color(0xFFF1F5F9),
                            shape = CircleShape,
                            border = BorderStroke(1.dp, borderColor)
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Icon(
                                    Icons.Default.Radio,
                                    null,
                                    tint = if (isDark) Color(0xFF38BDF8) else Color(0xFF0284C7),
                                    modifier = Modifier.size(14.dp)
                                )
                                Text(
                                    "RTMP BROADCAST STREAM",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Bold,
                                    letterSpacing = 1.sp,
                                    color = if (isDark) Color(0xFFE2E8F0) else Color(0xFF334155)
                                )
                            }
                        }

                        val connected = vm.isRtmpConnected
                        val dotColor = if (connected) (if (isDark) Color(0xFF34D399) else Color(0xFF10B981)) else Color(0xFF94A3B8)
                        Surface(
                            onClick = { vm.toggleRtmpConnection() },
                            shape = CircleShape,
                            color = when {
                                connected && isDark -> Color(0x2610B981)
                                connected && !isDark -> Color(0xFFECFDF5)
                                !connected && isDark -> Color(0xFF1E293B)
                                else -> Color(0xFFF1F5F9)
                            },
                            border = BorderStroke(
                                1.dp,
                                if (connected) (if (isDark) Color(0x7334D399) else Color(0xFF6EE7B7))
                                else (if (isDark) Color(0xFF475569) else Color(0xFFCBD5E1))
                            )
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(8.dp)
                                        .shadow(if (connected) 6.dp else 0.dp, CircleShape, ambientColor = dotColor, spotColor = dotColor)
                                        .clip(CircleShape)
                                        .background(dotColor)
                                )
                                Text(
                                    if (connected) "CONNECTED" else "OFFLINE",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    letterSpacing = 0.8.sp,
                                    color = if (connected) (if (isDark) Color(0xFF6EE7B7) else Color(0xFF065F46))
                                    else (if (isDark) Color(0xFFCBD5E1) else Color(0xFF475569))
                                )
                            }
                        }
                    }

                    Text(
                        text = "NEWS RTMP & BROADCAST ENDPOINTS",
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 0.8.sp,
                        color = headingColor,
                        textAlign = TextAlign.Center
                    )

                    Text(
                        text = "Real-time RTMP stream endpoints and social media replacement keys for live broadcasts and multi-platform distribution.",
                        fontSize = 13.sp,
                        color = subtitleColor,
                        textAlign = TextAlign.Center
                    )
                }
            }
        }

        items(RtmpEndpointsData.BROADCAST_ENDPOINTS, key = { it.id }) { endpoint ->
            val isCopied = copiedId == endpoint.id
            RtmpEndpointCard(
                endpoint = endpoint,
                isCopied = isCopied,
                isDark = isDark,
                cardColor = cardColor,
                borderColor = borderColor,
                inputBg = inputBg,
                headingColor = headingColor,
                onCopy = {
                    copiedId = endpoint.id
                    vm.copyToClipboard(endpoint.label, endpoint.value, endpoint.copiedMessage)
                }
            )
        }

        item {
            Spacer(Modifier.height(4.dp))
            Button(
                onClick = { vm.navigate(DashboardSection.Home) },
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (isDark) Color(0xFFF1F5F9) else Color(0xFF0F172A),
                    contentColor = if (isDark) Color(0xFF0F141C) else Color.White
                ),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
            ) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("RETURN TO DASHBOARD", fontWeight = FontWeight.ExtraBold, letterSpacing = 0.8.sp)
            }
        }
    }
}

@Composable
private fun RtmpEndpointCard(
    endpoint: RtmpEndpoint,
    isCopied: Boolean,
    isDark: Boolean,
    cardColor: Color,
    borderColor: Color,
    inputBg: Color,
    headingColor: Color,
    onCopy: () -> Unit
) {
    Surface(
        color = cardColor,
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.dp, borderColor),
        modifier = Modifier.fillMaxWidth()
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = endpoint.label.uppercase(),
                    fontSize = 12.sp,
                    fontWeight = FontWeight.ExtraBold,
                    letterSpacing = 0.7.sp,
                    color = headingColor,
                    modifier = Modifier.weight(1f)
                )
                if (endpoint.hasAnotherWidgetBadge) {
                    Spacer(Modifier.width(8.dp))
                    Surface(
                        color = if (isDark) Color(0x260EA5E9) else Color(0xFFF0F9FF),
                        shape = RoundedCornerShape(6.dp),
                        border = BorderStroke(1.dp, if (isDark) Color(0x5938BDF8) else Color(0xFFBAE6FD))
                    ) {
                        Text(
                            text = "ANOTHER WIDGET",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.ExtraBold,
                            letterSpacing = 0.7.sp,
                            color = if (isDark) Color(0xFF7DD3FC) else Color(0xFF0369A1),
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp)
                        )
                    }
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Surface(
                    color = inputBg,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, if (isDark) Color(0xFF222E40) else Color(0xFFCBD5E1)),
                    modifier = Modifier.weight(1f)
                ) {
                    Text(
                        text = endpoint.value,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Medium,
                        color = if (isDark) Color(0xFFF1F5F9) else Color(0xFF0F172A),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 12.dp)
                    )
                }

                Button(
                    onClick = onCopy,
                    shape = RoundedCornerShape(12.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = when {
                            isCopied && isDark -> Color(0x3310B981)
                            isCopied && !isDark -> Color(0xFFECFDF5)
                            !isCopied && isDark -> Color(0xFF222E40)
                            else -> Color(0xFF0F172A)
                        },
                        contentColor = when {
                            isCopied && isDark -> Color(0xFF6EE7B7)
                            isCopied && !isDark -> Color(0xFF047857)
                            else -> Color.White
                        }
                    ),
                    border = if (isCopied) BorderStroke(1.dp, Color(0xFF10B981)) else null,
                    contentPadding = PaddingValues(horizontal = 14.dp, vertical = 11.dp)
                ) {
                    Icon(
                        imageVector = if (isCopied) Icons.Default.Check else Icons.Default.ContentCopy,
                        contentDescription = "Copy",
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(Modifier.width(5.dp))
                    Text(
                        if (isCopied) "COPIED" else "COPY",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.ExtraBold
                    )
                }
            }

            if (isCopied) {
                Text(
                    text = "✓ ${endpoint.copiedMessage}",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = if (isDark) Color(0xFF34D399) else Color(0xFF047857)
                )
            }
        }
    }
}
