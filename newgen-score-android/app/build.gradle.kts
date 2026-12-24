plugins {
    id("com.android.application")
}

android {
    namespace = "kr.co.newgen365.score"
    compileSdk = 36

    defaultConfig {
        applicationId = "kr.co.newgen365.score"
        minSdk = 24
        targetSdk = 36
        versionCode = 2
        versionName = "1.0.1"
    }

    signingConfigs {
        create("release") {
            storeFile = file("${rootDir}/keystore/newgen-score.jks")
            storePassword = "newgen365"
            keyAlias = "newgen365"
            keyPassword = "newgen365"
        }
    }

    buildTypes {
        getByName("release") {
            isMinifyEnabled = false
            isShrinkResources = false
            signingConfig = signingConfigs.getByName("release")
        }
        getByName("debug") {
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
    }
}
