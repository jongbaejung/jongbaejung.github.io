plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.haesun.watchswing"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.haesun.watchswing"
        minSdk = 30
        targetSdk = 33
        versionCode = 11
        versionName = "1.10"
    }

    signingConfigs {
        create("rel") {
            storeFile = file("../watchswing.jks")
            storePassword = "watchswing"
            keyAlias = "watchswing"
            keyPassword = "watchswing"
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("rel")
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("rel")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    lint {
        abortOnError = false
    }
}

dependencies {
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
}
