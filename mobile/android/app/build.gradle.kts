plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.aurix.space"
    compileSdk = 35
    defaultConfig {
        applicationId = "com.aurix.space"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
    }
    buildFeatures { compose = true }
    sourceSets.getByName("main").res.srcDir(layout.buildDirectory.dir("generated/res/aurixBrand"))
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

val aurixBrandResDir = layout.buildDirectory.dir("generated/res/aurixBrand")
val copyAurixBrandAssets by tasks.registering {
    val outputDir = aurixBrandResDir.map { it.dir("drawable-nodpi") }
    val logo = rootProject.file("../../public/brand/aurix-logo.png")
    val icon = rootProject.file("../../public/brand/aurix-icon.png")
    inputs.files(logo, icon)
    outputs.dir(outputDir)
    doLast {
        val dir = outputDir.get().asFile
        dir.mkdirs()
        check(logo.exists() && logo.length() > 1024L) { "Original AURIX logo is missing: $logo" }
        check(icon.exists() && icon.length() > 1024L) { "Original AURIX icon is missing: $icon" }
        logo.copyTo(dir.resolve("aurix_brand_logo.png"), overwrite = true)
        icon.copyTo(dir.resolve("aurix_launcher_foreground.png"), overwrite = true)
        icon.copyTo(dir.resolve("aurix_splash_logo.png"), overwrite = true)
    }
}
tasks.named("preBuild").configure { dependsOn(copyAurixBrandAssets) }

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.12.01"))
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.5")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    implementation("io.coil-kt:coil-compose:2.7.0")
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-moshi:2.11.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
}
