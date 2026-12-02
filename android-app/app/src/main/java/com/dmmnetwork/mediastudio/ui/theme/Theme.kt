package com.dmmnetwork.mediastudio.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.dmmnetwork.mediastudio.model.ThemeColorAccent
import com.dmmnetwork.mediastudio.model.ThemeMode

// News RTMP Broadcast Surface Palette (matching Dark Slate #0F141C / #171F2B / #263244 & clean Light slate)
object RtmpBroadcastColors {
    val DarkBg = Color(0xFF0F141C)
    val DarkCard = Color(0xFF171F2B)
    val DarkBorder = Color(0xFF263244)
    val DarkInputBg = Color(0xFF0B1017)

    val LightBg = Color(0xFFF8FAFC)
    val LightCard = Color(0xFFFFFFFF)
    val LightBorder = Color(0xFFE2E8F0)
    val LightInputBg = Color(0xFFF8FAFC)
}

private val StudioTypography = Typography(
    headlineMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 24.sp,
        lineHeight = 30.sp
    ),
    titleLarge = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 20.sp,
        lineHeight = 26.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FontFamily.SansSerif,
        fontWeight = FontWeight.Bold,
        fontSize = 12.sp,
        lineHeight = 16.sp
    )
)

@Composable
fun DMMMediaStudioTheme(
    themeMode: ThemeMode,
    accent: ThemeColorAccent,
    content: @Composable () -> Unit
) {
    val isDark = when (themeMode) {
        ThemeMode.Light -> false
        ThemeMode.Dark -> true
        ThemeMode.System -> isSystemInDarkTheme()
    }

    val primary = Color(accent.hexColor)
    val colorScheme = if (isDark) {
        darkColorScheme(
            primary = primary,
            onPrimary = Color.White,
            primaryContainer = primary.copy(alpha = 0.2f),
            onPrimaryContainer = Color.White,
            secondary = Color(0xFF38BDF8),
            onSecondary = Color(0xFF082F49),
            background = Color(0xFF09090B),
            onBackground = Color(0xFFF4F4F5),
            surface = Color(0xFF18181B),
            onSurface = Color(0xFFF4F4F5),
            surfaceVariant = Color(0xFF27272A),
            onSurfaceVariant = Color(0xFFA1A1AA),
            outline = Color(0xFF3F3F46),
            error = Color(0xFFF87171)
        )
    } else {
        lightColorScheme(
            primary = primary,
            onPrimary = Color.White,
            primaryContainer = primary.copy(alpha = 0.12f),
            onPrimaryContainer = primary,
            secondary = Color(0xFF0284C7),
            onSecondary = Color.White,
            background = Color(0xFFF4F4F5),
            onBackground = Color(0xFF09090B),
            surface = Color.White,
            onSurface = Color(0xFF09090B),
            surfaceVariant = Color(0xFFE4E4E7),
            onSurfaceVariant = Color(0xFF52525B),
            outline = Color(0xFFD4D4D8),
            error = Color(0xFFDC2626)
        )
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = StudioTypography,
        content = content
    )
}
