plugins {
    alias(libs.plugins.android.application)      // trae Kotlin dentro desde AGP 9
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.ksp)
}

android {
    namespace = "es.senda.app"
    compileSdk { version = release(37) { minorApiLevel = 2 } }
    defaultConfig {
        applicationId = "es.senda.app"
        minSdk = 26
        targetSdk = 36
        versionCode = (providers.environmentVariable("NUMERO").orNull ?: "1").toInt()   // sube en cada envío
        versionName = "1.0.0"                                                          // lo que ve la persona
    }
    val almacen = providers.environmentVariable("SENDA_ALMACEN").orNull
    signingConfigs {
        if (almacen != null) create("subida") {
            storeFile = file(almacen)
            storePassword = System.getenv("SENDA_CLAVE")
            keyAlias = "subida"
            keyPassword = System.getenv("SENDA_CLAVE")
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.findByName("subida")      // sin almacén, sale sin firmar
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "reglas.pro")
        }
    }
    buildFeatures { compose = true; buildConfig = true }
    // ./gradlew installDebug -PconServidor   usa la API de senda/api en vez de los datos de prueba
    val conServidor = providers.gradleProperty("conServidor").isPresent
    defaultConfig {
        buildConfigField("boolean", "CON_SERVIDOR", "$conServidor")
        buildConfigField("String", "API", "\"http://10.0.2.2:8080/\"")   // el ordenador, visto desde el emulador
    }
    testOptions.unitTests.isIncludeAndroidResources = true
}

composeCompiler {
    stabilityConfigurationFiles.add(layout.projectDirectory.file("estables.conf"))
}

dependencies {
    implementation(project(":nucleo"))
    implementation(platform(libs.compose.bom))       // fija las versiones de Compose
    implementation(libs.compose.material3)
    implementation(libs.compose.preview)
    debugImplementation(libs.compose.tooling)
    implementation(libs.activity.compose)
    implementation(libs.lifecycle.compose)
    implementation(libs.lifecycle.viewmodel)
    implementation(libs.lifecycle.nav3)
    implementation(libs.nav3.runtime)
    implementation(libs.nav3.ui)
    implementation(libs.serialization.json)
    implementation(libs.room3.runtime)
    ksp(libs.room3.compiler)
    implementation(libs.sqlite.framework)
    implementation(libs.datastore)
    implementation(libs.okhttp)
    implementation(libs.okhttp.coroutines)
    implementation(libs.work)
    implementation(libs.browser)

    testImplementation(kotlin("test-junit"))
    testImplementation(libs.coroutines.test)
    testImplementation(platform(libs.compose.bom))
    testImplementation(libs.compose.test)
    debugImplementation(libs.compose.test.manifest)
    testImplementation(libs.robolectric)
    testImplementation(libs.okhttp.mock)
    testImplementation(libs.work.testing)
}
