plugins {
    alias(libs.plugins.kotlin.jvm)
}

repositories { mavenCentral() }

dependencies {
    implementation(libs.coroutines.core)
    testImplementation(kotlin("test"))
    testImplementation(libs.coroutines.test)
}

kotlin { jvmToolchain(21) }

tasks.test { useJUnitPlatform() }

// ./gradlew ver -Pclase=Nulos  ejecuta src/main/kotlin/ver/Nulos.kt
tasks.register<JavaExec>("ver") {
    classpath = sourceSets.main.get().runtimeClasspath
    jvmArgs("-Dstdout.encoding=UTF-8", "-Dstderr.encoding=UTF-8")
    mainClass = "ver.${providers.gradleProperty("clase").getOrElse("Nulos")}Kt"
}
