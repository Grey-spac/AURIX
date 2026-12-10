package com.aurix.space

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** Customer-scoped API client with one secure refresh-and-retry on expired sessions. */
class ApiRepository(private val auth: AuthRepository) {
    suspend fun get(path: String): JSONObject = request(path, "GET", null)
    suspend fun post(path: String, body: JSONObject): JSONObject = request(path, "POST", body)
    suspend fun put(path: String, body: JSONObject): JSONObject = request(path, "PUT", body)
    suspend fun patch(path: String, body: JSONObject): JSONObject = request(path, "PATCH", body)
    suspend fun delete(path: String, body: JSONObject): JSONObject = request(path, "DELETE", body)

    private suspend fun request(path: String, method: String, body: JSONObject?): JSONObject =
        withContext(Dispatchers.IO) {
            var token = auth.accessToken() ?: error("Please sign in to continue.")
            var refreshed = false
            while (true) {
                val connection = (URL("$SITE$path").openConnection() as HttpURLConnection).apply {
                    requestMethod = method
                    connectTimeout = 12000
                    readTimeout = 15000
                    setRequestProperty("Accept", "application/json")
                    setRequestProperty("Authorization", "Bearer $token")
                    if (body != null) {
                        doOutput = true
                        setRequestProperty("Content-Type", "application/json")
                    }
                }
                try {
                    if (body != null) connection.outputStream.use {
                        it.write(body.toString().toByteArray(Charsets.UTF_8))
                    }
                    val code = connection.responseCode
                    val stream = if (code in 200..299) connection.inputStream else connection.errorStream
                    val text = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
                    if (code == 401 && !refreshed) {
                        auth.refresh()
                        token = auth.accessToken() ?: error("Please sign in again.")
                        refreshed = true
                        continue
                    }
                    val result = if (text.isBlank()) JSONObject() else JSONObject(text)
                    if (code !in 200..299) {
                        if (code == 401) error("Your session has expired. Please sign in again.")
                        error(result.optString("error", "Request failed ($code)."))
                    }
                    return@withContext result
                } finally {
                    connection.disconnect()
                }
            }
            error("Request failed.")
        }
}
