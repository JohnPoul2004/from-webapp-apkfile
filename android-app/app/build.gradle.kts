plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

val dmmApiBaseUrl: String = (project.findProperty("DMM_API_BASE_URL") as String?) ?: ""
val dmmFirebaseApiKey: String = (project.findProperty("DMM_FIREBASE_API_KEY") as String?) ?: ""
val dmmFirebaseProjectId: String = (project.findProperty("DMM_FIREBASE_PROJECT_ID") as String?) ?: ""
val dmmGeminiApiKey: String = (project.findProperty("DMM_GEMINI_API_KEY") as String?) ?: ""

fun escapeBuildConfig(value: String): String =
    "\"" + value.replace("\\", "\\\\").replace("\"", "\\\"") + "\""

android {
    namespace = "com.dmmnetwork.mediastudio"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.dmmnetwork.mediastudio"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "2.5.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }

        buildConfigField("String", "DMM_API_BASE_URL", escapeBuildConfig(dmmApiBaseUrl))
        buildConfigField("String", "DMM_FIREBASE_API_KEY", escapeBuildConfig(dmmFirebaseApiKey))
        buildConfigField("String", "DMM_FIREBASE_PROJECT_ID", escapeBuildConfig(dmmFirebaseProjectId))
        buildConfigField("String", "DMM_GEMINI_API_KEY", escapeBuildConfig(dmmGeminiApiKey))
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.3")

    implementation(platform("androidx.compose:compose-bom:2024.10.01"))
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("io.coil-kt:coil-compose:2.7.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")

    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
