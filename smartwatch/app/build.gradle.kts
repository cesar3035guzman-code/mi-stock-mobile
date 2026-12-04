plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val configuredApiUrl = providers.gradleProperty("MISTOCK_API_BASE_URL").orElse("https://mi-stock-mobile.onrender.com/api/v1").get()

android {
    namespace = "com.mistock.mobile.wear"
    compileSdk = 35

    defaultConfig {
        // Match the existing Expo Android package for Data Layer discovery.
        // The phone applicationId is unchanged; Wear OS installs on a separate device.
        applicationId = "com.mistock.mobile"
        minSdk = 30
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        buildConfigField("String", "API_BASE_URL", "\"$configuredApiUrl\"")
    }

    // El Wearable Data Layer solo comunica apps con el MISMO applicationId y certificado.
    // app/debug.keystore es el keystore debug público de React Native: el mismo con el que
    // Expo firma la app móvil (mobile/android/app/debug.keystore). No es secreto.
    // Para release, firma teléfono y reloj con tu keystore de producción (el mismo en ambos).
    val sharedDebugKeystore = file("debug.keystore")
    signingConfigs {
        getByName("debug") {
            if (sharedDebugKeystore.exists()) {
                storeFile = sharedDebugKeystore
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-ktx:1.10.0")
    implementation("androidx.constraintlayout:constraintlayout:2.2.0")
    implementation("androidx.wear:wear:1.3.0")
    implementation("com.google.android.gms:play-services-wearable:19.0.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
}
