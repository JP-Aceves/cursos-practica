pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositories { google(); mavenCentral() }
}
rootProject.name = "senda-android"
include(":app", ":nucleo")
project(":nucleo").projectDir = file("../nucleo")      // el del módulo 01, sin tocar
