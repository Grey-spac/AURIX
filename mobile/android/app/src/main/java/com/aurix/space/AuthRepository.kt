package com.aurix.space

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/**
 * Stores only Supabase session tokens using Android Keystore-backed encryption.
 * Passwords are never persisted. The Supabase secret/service-role key is never
 * shipped in the Android application.
 */
class AuthRepository(context: Context) {
    private val prefs by lazy {
        val masterKey = MasterKey.Builder(context.applicationContext)
            .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
            .build()
        EncryptedSharedPreferences.create(
            context.applicationContext,
            "aurix_secure_session",
            masterKey,
            EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
            EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
        )
    }

    fun accessToken(): String? = prefs.getString("access_token", null)
    fun refreshToken(): String? = prefs.getString("refresh_token", null)
    fun email(): String = prefs.getString("email", "").orEmpty()
    fun isSignedIn(): Boolean = !accessToken().isNullOrBlank()

    fun saveSession(json: JSONObject) {
        val access = json.optString("access_token")
        val refresh = json.optString("refresh_token")
        require(access.isNotBlank() && refresh.isNotBlank()) { "The authentication response did not contain a valid session." }
        prefs.edit().putString("access_token", access).putString("refresh_token", refresh)
            .putString("email", json.optJSONObject("user")?.optString("email").orEmpty()).apply()
    }

    fun clearSession() { prefs.edit().clear().apply() }

    suspend fun authenticate(action: String, email: String = "", password: String = ""): JSONObject =
        request(JSONObject().put("action", action).put("email", email).put("password", password))

    suspend fun refresh(): JSONObject {
        val token = refreshToken() ?: error("Please sign in again.")
        return request(JSONObject().put("action", "refresh").put("refresh_token", token)).also { saveSession(it) }
    }

    private suspend fun request(body: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val connection = (URL("$SITE/api/mobile/auth").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 12000
            readTimeout = 15000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
            setRequestProperty("Accept", "application/json")
        }
        try {
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            val response = JSONObject(stream.bufferedReader().use { it.readText() })
            if (connection.responseCode !in 200..299) error(response.optString("error", "Authentication failed."))
            response
        } finally { connection.disconnect() }
    }
}
