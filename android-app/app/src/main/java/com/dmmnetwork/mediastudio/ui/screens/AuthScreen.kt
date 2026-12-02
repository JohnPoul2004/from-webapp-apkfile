package com.dmmnetwork.mediastudio.ui.screens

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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Brightness4
import androidx.compose.material.icons.filled.Brightness7
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.dmmnetwork.mediastudio.R
import com.dmmnetwork.mediastudio.data.QuotaEngine
import com.dmmnetwork.mediastudio.data.StaticContentData
import com.dmmnetwork.mediastudio.model.ThemeMode
import com.dmmnetwork.mediastudio.viewmodel.MainViewModel

@Composable
fun AuthScreen(vm: MainViewModel) {
    var modeTab by remember { mutableIntStateOf(0) } // 0 = Login, 1 = Sign Up, 2 = Forgot
    var email by remember { mutableStateOf(vm.rememberedEmail) }
    var password by remember { mutableStateOf("") }
    var fullName by remember { mutableStateOf("") }
    var rememberMe by remember { mutableStateOf(vm.rememberedEmail.isNotBlank()) }
    var agreedTerms by remember { mutableStateOf(true) }
    var showPassword by remember { mutableStateOf(false) }
    var errorMsg by remember { mutableStateOf<String?>(null) }
    var infoMsg by remember { mutableStateOf<String?>(null) }
    var showPolicyDialog by remember { mutableStateOf<String?>(null) }

    val (strengthScore, strengthLabel) = QuotaEngine.calculatePasswordStrength(password)
    val strengthColor = when {
        strengthScore <= 2 -> Color(0xFFEF4444)
        strengthScore == 3 -> Color(0xFFF59E0B)
        else -> Color(0xFF10B981)
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .padding(16.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 460.dp)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Image(
                        painter = painterResource(R.drawable.brand_logo),
                        contentDescription = "DMM Media Studio Logo",
                        modifier = Modifier
                            .size(44.dp)
                            .clip(RoundedCornerShape(12.dp))
                    )
                    Column {
                        Text(
                            text = "DMM Media Studio",
                            style = MaterialTheme.typography.titleLarge,
                            fontWeight = FontWeight.ExtraBold
                        )
                        Text(
                            text = "DMM Network Philippines",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }
                }

                IconButton(onClick = { vm.toggleLightDark() }) {
                    Icon(
                        imageVector = if (vm.themeMode == ThemeMode.Dark) Icons.Default.Brightness7 else Icons.Default.Brightness4,
                        contentDescription = "Toggle Theme"
                    )
                }
            }

            Spacer(Modifier.height(16.dp))

            Card(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
            ) {
                Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    TabRow(selectedTabIndex = modeTab.coerceAtMost(1)) {
                        Tab(
                            selected = modeTab == 0,
                            onClick = { modeTab = 0; errorMsg = null; infoMsg = null },
                            text = { Text("Sign In", fontWeight = FontWeight.Bold) }
                        )
                        Tab(
                            selected = modeTab == 1,
                            onClick = { modeTab = 1; errorMsg = null; infoMsg = null },
                            text = { Text("Create Account", fontWeight = FontWeight.Bold) }
                        )
                    }

                    if (modeTab == 2) {
                        Text(
                            "Reset Password",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                        Text(
                            "Enter your registered email address to send a local recovery confirmation.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                    }

                    if (modeTab == 1) {
                        OutlinedTextField(
                            value = fullName,
                            onValueChange = { fullName = it },
                            label = { Text("Full Name") },
                            leadingIcon = { Icon(Icons.Default.Person, null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(14.dp)
                        )
                    }

                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Email Address") },
                        leadingIcon = { Icon(Icons.Default.Email, null) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp)
                    )

                    if (modeTab != 2) {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Password") },
                            leadingIcon = { Icon(Icons.Default.Lock, null) },
                            trailingIcon = {
                                IconButton(onClick = { showPassword = !showPassword }) {
                                    Icon(
                                        if (showPassword) Icons.Default.VisibilityOff else Icons.Default.Visibility,
                                        contentDescription = "Toggle password"
                                    )
                                }
                            },
                            visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(14.dp)
                        )
                    }

                    if (modeTab == 1 && password.isNotEmpty()) {
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text("Password Strength", style = MaterialTheme.typography.labelSmall)
                                Text(strengthLabel, style = MaterialTheme.typography.labelSmall, color = strengthColor, fontWeight = FontWeight.Bold)
                            }
                            LinearProgressIndicator(
                                progress = { (strengthScore / 5f).coerceIn(0f, 1f) },
                                color = strengthColor,
                                modifier = Modifier.fillMaxWidth().height(6.dp).clip(CircleShape)
                            )
                            Text(
                                "Use 8+ chars with upper, lower, number, and symbol.",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }

                    if (modeTab == 0) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                modifier = Modifier.clickable { rememberMe = !rememberMe }
                            ) {
                                Checkbox(checked = rememberMe, onCheckedChange = { rememberMe = it })
                                Text("Remember Me", style = MaterialTheme.typography.bodySmall)
                            }
                            TextButton(onClick = { modeTab = 2; errorMsg = null; infoMsg = null }) {
                                Text("Forgot Password?")
                            }
                        }
                    } else if (modeTab == 1) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Checkbox(checked = agreedTerms, onCheckedChange = { agreedTerms = it })
                            Text(
                                "I agree to DMM ",
                                style = MaterialTheme.typography.bodySmall
                            )
                            Text(
                                "Terms",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.clickable { showPolicyDialog = "Terms" }
                            )
                            Text(" & ", style = MaterialTheme.typography.bodySmall)
                            Text(
                                "Privacy Policy",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.Bold,
                                modifier = Modifier.clickable { showPolicyDialog = "Privacy" }
                            )
                        }
                    }

                    errorMsg?.let { err ->
                        Text(err, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                    }
                    infoMsg?.let { info ->
                        Text(info, color = Color(0xFF10B981), style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                    }

                    Button(
                        onClick = {
                            errorMsg = null
                            infoMsg = null
                            val emailRegex = Regex("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")
                            when (modeTab) {
                                0 -> {
                                    if (!emailRegex.matches(email.trim())) {
                                        errorMsg = "Enter a valid email address."
                                    } else if (password.isEmpty()) {
                                        errorMsg = "Enter your password."
                                    } else {
                                        errorMsg = vm.signIn(email, password, rememberMe)
                                    }
                                }
                                1 -> {
                                    if (fullName.trim().length < 2) {
                                        errorMsg = "Full name must be at least 2 characters."
                                    } else if (!emailRegex.matches(email.trim())) {
                                        errorMsg = "Enter a valid email address."
                                    } else if (strengthScore < 3) {
                                        errorMsg = "Please choose a Medium or Strong password."
                                    } else if (!agreedTerms) {
                                        errorMsg = "You must accept the Terms of Service & Privacy Policy."
                                    } else {
                                        errorMsg = vm.signUp(fullName, email, password)
                                    }
                                }
                                2 -> {
                                    if (!emailRegex.matches(email.trim())) {
                                        errorMsg = "Enter a valid email address."
                                    } else {
                                        infoMsg = "Recovery instructions sent to ${email.trim()}."
                                    }
                                }
                            }
                        },
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text(
                            when (modeTab) {
                                0 -> "Sign In to Studio"
                                1 -> "Create Studio Account"
                                else -> "Send Reset Link"
                            },
                            fontWeight = FontWeight.Bold
                        )
                    }

                    if (modeTab == 2) {
                        TextButton(onClick = { modeTab = 0 }, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                            Text("Back to Sign In")
                        }
                    }

                    FilledTonalButton(
                        onClick = { vm.continueAsDemoCreator() },
                        modifier = Modifier.fillMaxWidth().height(46.dp),
                        shape = RoundedCornerShape(14.dp)
                    ) {
                        Text("Enter Demo Broadcast Workspace", fontWeight = FontWeight.Bold)
                    }
                }
            }

            Spacer(Modifier.height(14.dp))
            Text(
                "DMM Network Philippines • Catch Now & Broadcast Dashboard",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center
            )
        }
    }

    showPolicyDialog?.let { kind ->
        val sections = if (kind == "Terms") StaticContentData.TERMS_SECTIONS else StaticContentData.PRIVACY_SECTIONS
        AlertDialog(
            onDismissRequest = { showPolicyDialog = null },
            title = { Text(if (kind == "Terms") "Terms of Service" else "Privacy Policy") },
            text = {
                Column(modifier = Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    sections.forEach { s ->
                        Text("${s.number}. ${s.title}", fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleSmall)
                        Text(s.body, style = MaterialTheme.typography.bodySmall)
                    }
                }
            },
            confirmButton = {
                OutlinedButton(onClick = { showPolicyDialog = null }) { Text("Close") }
            }
        )
    }
}
