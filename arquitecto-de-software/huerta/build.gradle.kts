plugins { java }

repositories { mavenCentral() }

java { toolchain { languageVersion = JavaLanguageVersion.of(21) } }

dependencies {
    implementation("org.postgresql:postgresql:42.7.15")
    implementation("com.rabbitmq:amqp-client:5.39.0")
    implementation("com.fasterxml.jackson.core:jackson-databind:2.23.1")
    implementation("com.nimbusds:nimbus-jose-jwt:10.11.1")
    testImplementation("com.fasterxml.jackson.dataformat:jackson-dataformat-yaml:2.23.1")
    testImplementation("com.structurizr:structurizr-dsl:6.2.4")
    runtimeOnly("org.slf4j:slf4j-nop:2.0.18")

    testImplementation(platform("org.junit:junit-bom:6.1.3"))
    testImplementation("org.junit.jupiter:junit-jupiter")
    testImplementation("com.tngtech.archunit:archunit-junit5:1.5.1")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

tasks.withType<JavaCompile> { options.encoding = "UTF-8" }

tasks.test {
    useJUnitPlatform()
    testLogging { events("failed"); showExceptions = true }
    outputs.upToDateWhen { false }
}

// ./gradlew -q probar -Pclase=es.huerta.pedidos.SeisALaVez
tasks.register<JavaExec>("probar") {
    classpath = sourceSets["test"].runtimeClasspath
    mainClass = providers.gradleProperty("clase")
    args = providers.gradleProperty("con").orNull?.split(" ") ?: listOf()
    jvmArgs("-Dstdout.encoding=UTF-8", "-Duser.language=es", "-Duser.country=ES")
    standardInput = System.`in`
}
